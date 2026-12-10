import { spawn } from "node:child_process";
import { copyFile, mkdtemp, rm, stat, writeFile } from "node:fs/promises";
import { existsSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { RENDER_RULES, VIDEO_RULES } from "@/lib/sebar/constants";
import { putFile, readableSource } from "@/lib/storage";
import { notify } from "@/services/audit.service";
import {
  loadMediaForWorker,
  markMediaFailed,
  markMediaReady,
  setMediaProgress,
} from "@/services/media.service";

// Video work for the worker: checking uploads with ffprobe and rendering
// product slideshows with ffmpeg (PRD: Studio video).

const FFMPEG = "ffmpeg";
const FFPROBE = "ffprobe";
const SLIDE_COLORS = [
  "#F6E7D8",
  "#E5EEE4",
  "#E8E6F4",
  "#F7E3E6",
  "#E3EEF4",
  "#F4EFD9",
];
const FONT_CANDIDATES = [
  process.env.RENDER_FONT_PATH,
  "/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf",
  "/usr/share/fonts/dejavu/DejaVuSans-Bold.ttf",
  "/usr/share/fonts/TTF/DejaVuSans-Bold.ttf",
  "/usr/share/fonts/noto/NotoSans-Bold.ttf",
  "/System/Library/Fonts/Supplemental/Arial Bold.ttf",
  "C:/Windows/Fonts/arialbd.ttf",
  "C:/Windows/Fonts/segoeuib.ttf",
];

function run(
  binary: string,
  args: string[],
  options: {
    cwd?: string;
    timeoutMs: number;
    onStdout?: (text: string) => void;
  },
) {
  return new Promise<string>((resolve, reject) => {
    const child = spawn(binary, args, { cwd: options.cwd, windowsHide: true });
    let stdout = "";
    let stderr = "";
    const timer = setTimeout(() => {
      child.kill("SIGKILL");
      reject(new Error("Proses video terlalu lama dan dihentikan."));
    }, options.timeoutMs);
    child.stdout.on("data", (chunk: Buffer) => {
      const text = chunk.toString();
      stdout += text;
      options.onStdout?.(text);
      if (stdout.length > 2_000_000) stdout = stdout.slice(-200_000);
    });
    child.stderr.on("data", (chunk: Buffer) => {
      stderr = (stderr + chunk.toString()).slice(-4000);
    });
    child.on("error", (error) => {
      clearTimeout(timer);
      reject(
        new Error(
          error.message.includes("ENOENT")
            ? `${binary} tidak ditemukan. Pasang FFmpeg di mesin worker.`
            : error.message,
        ),
      );
    });
    child.on("close", (code) => {
      clearTimeout(timer);
      if (code === 0) resolve(stdout);
      else
        reject(
          new Error(
            `${binary} gagal (kode ${code}): ${stderr.split("\n").filter(Boolean).slice(-2).join(" ")}`,
          ),
        );
    });
  });
}

type Probe = {
  durationSec: number;
  width: number;
  height: number;
  codec: string | null;
  sizeBytes: number | null;
};

async function probe(source: string): Promise<Probe> {
  const output = await run(
    FFPROBE,
    [
      "-v",
      "error",
      "-print_format",
      "json",
      "-show_format",
      "-show_streams",
      source,
    ],
    { timeoutMs: 60_000 },
  );
  const data = JSON.parse(output) as {
    format?: { duration?: string; size?: string };
    streams?: {
      codec_type?: string;
      codec_name?: string;
      width?: number;
      height?: number;
      tags?: { rotate?: string };
      side_data_list?: { rotation?: number }[];
    }[];
  };
  const video = data.streams?.find((stream) => stream.codec_type === "video");
  if (!video?.width || !video.height)
    throw new Error("File ini tidak berisi video yang bisa dibaca.");
  const rotation =
    Math.abs(
      Number(
        video.tags?.rotate ??
          video.side_data_list?.find((side) => side.rotation !== undefined)
            ?.rotation ??
          0,
      ),
    ) % 180;
  const [width, height] =
    rotation === 90 ? [video.height, video.width] : [video.width, video.height];
  return {
    durationSec: Math.round(Number(data.format?.duration ?? 0) * 100) / 100,
    width,
    height,
    codec: video.codec_name ?? null,
    sizeBytes: data.format?.size ? Number(data.format.size) : null,
  };
}

async function fail(mediaId: string, userId: string, message: string) {
  await markMediaFailed(mediaId, message);
  await notify(userId, "media_failed", "Video belum bisa dipakai", message);
}

// Uploaded videos must be vertical 9:16, 3–90 seconds, H.264/HEVC, ≤ 300 MB.
export async function probeMedia(mediaId: string) {
  const asset = await loadMediaForWorker(mediaId);
  if (!asset || asset.status === "ready" || asset.status === "failed") return;
  try {
    const info = await probe(readableSource(asset.storageKey));
    const problems: string[] = [];
    if (
      info.durationSec < VIDEO_RULES.minSeconds ||
      info.durationSec > VIDEO_RULES.maxSeconds
    )
      problems.push(
        `durasi harus ${VIDEO_RULES.minSeconds}–${VIDEO_RULES.maxSeconds} detik (sekarang ${info.durationSec} detik)`,
      );
    if (
      Math.abs(info.width / info.height - VIDEO_RULES.aspect) >
      VIDEO_RULES.aspectTolerance
    )
      problems.push(
        `rasio harus 9:16 vertikal (sekarang ${info.width}×${info.height})`,
      );
    if (info.codec && !["h264", "hevc"].includes(info.codec))
      problems.push(`codec harus H.264 atau HEVC (sekarang ${info.codec})`);
    const size = info.sizeBytes ?? asset.sizeBytes ?? 0;
    if (size > VIDEO_RULES.maxBytes) problems.push("ukuran maksimal 300 MB");
    if (problems.length)
      return fail(
        mediaId,
        asset.userId,
        `Video "${asset.fileName ?? "unggahan"}" ditolak: ${problems.join("; ")}.`,
      );
    await markMediaReady(mediaId, {
      durationSec: info.durationSec,
      width: info.width,
      height: info.height,
      sizeBytes: size,
      storageKey: asset.storageKey,
    });
  } catch (error) {
    await fail(
      mediaId,
      asset.userId,
      error instanceof Error ? error.message : "Video tidak bisa diperiksa.",
    );
  }
}

async function download(url: string, target: string) {
  if (!/^https:\/\//.test(url)) return false;
  try {
    const response = await fetch(url, {
      signal: AbortSignal.timeout(15_000),
      redirect: "follow",
    });
    const type = response.headers.get("content-type") ?? "";
    if (!response.ok || !/^image\/(jpeg|png|webp)/.test(type)) return false;
    const buffer = Buffer.from(await response.arrayBuffer());
    if (buffer.length > 10 * 1024 * 1024) return false;
    await writeFile(target, buffer);
    return true;
  } catch {
    return false;
  }
}

function wrap(text: string, width: number, maxLines: number) {
  const lines: string[] = [];
  let line = "";
  for (const word of text.split(/\s+/)) {
    if (`${line} ${word}`.trim().length > width && line) {
      lines.push(line.trim());
      line = word;
    } else line = `${line} ${word}`;
  }
  if (line.trim()) lines.push(line.trim());
  if (lines.length > maxLines) {
    lines.length = maxLines;
    lines[maxLines - 1] = `${lines[maxLines - 1].slice(0, width - 1)}…`;
  }
  return lines;
}

// Renders 3–6 product images into a 1080×1920 H.264 video with title, price,
// selling points, a closing call to action and an optional affiliate label.
export async function renderVideo(mediaId: string) {
  const asset = await loadMediaForWorker(mediaId);
  if (!asset || asset.status === "ready" || !asset.renderSpec) return;
  const spec = asset.renderSpec;
  const dir = await mkdtemp(join(tmpdir(), "sebar-render-"));
  try {
    await setMediaProgress(mediaId, 2);
    const total = RENDER_RULES.durations.includes(
      spec.durationSec as 15 | 20 | 30,
    )
      ? spec.durationSec
      : 15;
    const slides = spec.imageUrls.slice(0, RENDER_RULES.maxImages);
    const each = Math.round((total / slides.length) * 1000) / 1000;
    const inputs: string[] = [];
    for (const [index, url] of slides.entries()) {
      const file = `img${index}`;
      if (await download(url, join(dir, file)))
        inputs.push("-loop", "1", "-t", String(each), "-i", file);
      else
        inputs.push(
          "-f",
          "lavfi",
          "-t",
          String(each),
          "-i",
          `color=c=${SLIDE_COLORS[index % SLIDE_COLORS.length]}:s=1080x1920:r=30`,
        );
    }
    inputs.push(
      "-f",
      "lavfi",
      "-t",
      String(total),
      "-i",
      "anullsrc=channel_layout=stereo:sample_rate=44100",
    );

    const filters = slides.map(
      (_, index) =>
        `[${index}:v]scale=1080:1920:force_original_aspect_ratio=increase,crop=1080:1920,setsar=1,fps=30,format=yuv420p[v${index}]`,
    );
    filters.push(
      `${slides.map((_, index) => `[v${index}]`).join("")}concat=n=${slides.length}:v=1:a=0[base]`,
    );

    // Text goes through files in the work folder, so no path or text needs
    // filter escaping, and expansion=none keeps "%" literal.
    const font = FONT_CANDIDATES.find(
      (candidate) => candidate && existsSync(candidate),
    );
    const overlays: string[] = [];
    if (font) {
      await copyFile(font, join(dir, "font.ttf"));
      let count = 0;
      const text = async (value: string, options: string) => {
        const name = `t${count++}.txt`;
        await writeFile(join(dir, name), value, "utf8");
        overlays.push(
          `drawtext=fontfile=font.ttf:textfile=${name}:expansion=none:${options}`,
        );
      };
      const box = (color: string) => `box=1:boxcolor=${color}:boxborderw=22`;
      if (spec.affiliateLabel)
        await text(
          "#affiliate · link komisi",
          `fontsize=34:fontcolor=white:x=48:y=64:${box("black@0.55")}`,
        );
      for (const [index, line] of wrap(spec.title, 20, 3).entries())
        await text(
          line,
          `fontsize=68:fontcolor=white:x=(w-text_w)/2:y=${200 + index * 96}:${box("black@0.5")}`,
        );
      await text(
        spec.price,
        `fontsize=92:fontcolor=white:x=(w-text_w)/2:y=1380:${box("0xE0773A@0.95")}`,
      );
      for (const [index, point] of spec.points.slice(0, 3).entries())
        await text(
          `• ${point}`.slice(0, 40),
          `fontsize=46:fontcolor=white:x=(w-text_w)/2:y=${1540 + index * 82}:${box("black@0.5")}`,
        );
      await text(
        spec.cta,
        `fontsize=74:fontcolor=white:x=(w-text_w)/2:y=(h-text_h)/2:${box("0x1F1D1A@0.85")}:enable='gte(t,${Math.max(0, total - 3)})'`,
      );
    }
    filters.push(
      overlays.length ? `[base]${overlays.join(",")}[out]` : "[base]null[out]",
    );

    let lastUpdate = 0;
    await run(
      FFMPEG,
      [
        "-y",
        "-hide_banner",
        "-loglevel",
        "error",
        "-nostats",
        "-progress",
        "pipe:1",
        ...inputs,
        "-filter_complex",
        filters.join(";"),
        "-map",
        "[out]",
        "-map",
        `${slides.length}:a`,
        "-c:v",
        "libx264",
        "-preset",
        "veryfast",
        "-profile:v",
        "high",
        "-crf",
        "22",
        "-maxrate",
        "8M",
        "-bufsize",
        "16M",
        "-pix_fmt",
        "yuv420p",
        "-r",
        "30",
        "-c:a",
        "aac",
        "-b:a",
        "128k",
        "-t",
        String(total),
        "-movflags",
        "+faststart",
        "out.mp4",
      ],
      {
        cwd: dir,
        timeoutMs: 5 * 60_000,
        onStdout: (chunk) => {
          const match = /out_time_us=(\d+)/.exec(chunk);
          if (!match || Date.now() - lastUpdate < 1500) return;
          lastUpdate = Date.now();
          void setMediaProgress(
            mediaId,
            5 + (Number(match[1]) / (total * 1e6)) * 85,
          ).catch(() => undefined);
        },
      },
    );
    const output = join(dir, "out.mp4");
    const info = await probe(output);
    await setMediaProgress(mediaId, 95);
    await putFile(asset.storageKey, output, "video/mp4");
    await markMediaReady(mediaId, {
      durationSec: info.durationSec,
      width: info.width,
      height: info.height,
      sizeBytes: (await stat(output)).size,
      storageKey: asset.storageKey,
    });
    await notify(
      asset.userId,
      "media_ready",
      "Video siap",
      `Video "${spec.title}" selesai dirender (${info.durationSec} detik).`,
    );
  } catch (error) {
    await fail(
      mediaId,
      asset.userId,
      error instanceof Error
        ? error.message.slice(0, 400)
        : "Render video gagal.",
    );
  } finally {
    await rm(dir, { recursive: true, force: true }).catch(() => undefined);
  }
}
