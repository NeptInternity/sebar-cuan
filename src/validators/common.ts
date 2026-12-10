import { z } from "zod";
import { PLATFORMS } from "@/lib/sebar/constants";

export const idSchema = z.uuid();
export const platformSchema = z.enum(PLATFORMS);
