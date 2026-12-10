// Indonesian labels for statuses returned by the API. Safe in browser code.

export const TARGET_STATUS_LABEL: Record<string, string> = {
  draft: "Draf",
  pending: "Menunggu",
  processing: "Diproses",
  published: "Berhasil",
  failed: "Gagal",
  cancelled: "Dibatalkan",
};

export const TASK_STATUS_LABEL: Record<string, string> = {
  queued: "Diantrekan",
  waiting_limit: "Menunggu batas",
  awaiting_approval: "Perlu persetujuan",
  sent: "Terkirim",
  failed: "Gagal",
  skipped: "Dilewati",
  rejected: "Ditolak",
};

export const PLATFORM_LABEL: Record<string, string> = {
  instagram: "Instagram",
  facebook: "Facebook Page",
  threads: "Threads",
  bio: "Link-in-bio",
  direct: "Link langsung",
};

export const TARGET_TYPE_LABEL: Record<string, string> = {
  reels: "Reels",
  feed: "Feed",
  carousel: "Carousel",
  story: "Story",
  reel: "Reel",
  video: "Video",
  photo: "Foto",
  text: "Teks",
  image: "Gambar",
};
