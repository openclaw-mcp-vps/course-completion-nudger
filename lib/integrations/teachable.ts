import { createHmac, timingSafeEqual } from "node:crypto";

import { z } from "zod";

import type { NormalizedProgressUpdate } from "@/lib/types";

const TeachablePayloadSchema = z
  .object({
    event: z.string().optional(),
    data: z.record(z.any()).optional()
  })
  .passthrough();

function extractNumber(value: unknown, fallback = 0) {
  if (typeof value === "number" && Number.isFinite(value)) {
    return value;
  }

  if (typeof value === "string") {
    const parsed = Number.parseFloat(value);
    if (Number.isFinite(parsed)) {
      return parsed;
    }
  }

  return fallback;
}

function normalizeSignature(signature: string | null) {
  if (!signature) {
    return null;
  }

  const trimmed = signature.trim();

  if (trimmed.startsWith("sha256=")) {
    return trimmed.slice("sha256=".length);
  }

  return trimmed;
}

export function verifyTeachableSignature(rawBody: string, signatureHeader: string | null) {
  const secret = process.env.TEACHABLE_WEBHOOK_SECRET;

  if (!secret) {
    return true;
  }

  const normalized = normalizeSignature(signatureHeader);

  if (!normalized) {
    return false;
  }

  const digest = createHmac("sha256", secret).update(rawBody).digest("hex");

  const digestBuffer = Buffer.from(digest, "hex");
  const signatureBuffer = Buffer.from(normalized, "hex");

  if (digestBuffer.length !== signatureBuffer.length) {
    return false;
  }

  return timingSafeEqual(digestBuffer, signatureBuffer);
}

export function normalizeTeachableProgressEvent(payload: unknown): NormalizedProgressUpdate | null {
  const parsed = TeachablePayloadSchema.safeParse(payload);

  if (!parsed.success) {
    return null;
  }

  const data = parsed.data.data ?? {};

  const course = (data.course ?? data.product ?? {}) as Record<string, unknown>;
  const user = (data.user ?? data.student ?? {}) as Record<string, unknown>;
  const enrollment = (data.enrollment ?? data.progress ?? {}) as Record<string, unknown>;

  const email =
    typeof user.email === "string"
      ? user.email
      : typeof enrollment.email === "string"
        ? enrollment.email
        : null;

  const studentId =
    typeof user.id === "string" || typeof user.id === "number"
      ? String(user.id)
      : typeof enrollment.user_id === "string" || typeof enrollment.user_id === "number"
        ? String(enrollment.user_id)
        : null;

  const courseId =
    typeof course.id === "string" || typeof course.id === "number"
      ? String(course.id)
      : typeof enrollment.course_id === "string" || typeof enrollment.course_id === "number"
        ? String(enrollment.course_id)
        : null;

  if (!email || !studentId || !courseId) {
    return null;
  }

  const progress = extractNumber(
    enrollment.percent_completed ?? enrollment.completed_percent ?? data.percent_completed,
    0
  );

  const lastActiveAt =
    (typeof enrollment.last_activity_at === "string" && enrollment.last_activity_at) ||
    (typeof data.timestamp === "string" && data.timestamp) ||
    new Date().toISOString();

  const deadlineAt =
    (typeof enrollment.deadline_at === "string" && enrollment.deadline_at) ||
    (typeof enrollment.ends_at === "string" && enrollment.ends_at) ||
    null;

  return {
    platform: "teachable",
    courseId,
    courseTitle:
      (typeof course.name === "string" && course.name) ||
      (typeof enrollment.course_name === "string" && enrollment.course_name) ||
      "Untitled Teachable Course",
    studentId,
    email,
    phone: typeof user.phone === "string" ? user.phone : null,
    name:
      (typeof user.name === "string" && user.name) ||
      (typeof user.full_name === "string" && user.full_name) ||
      "Student",
    progressPercent: Math.max(0, Math.min(100, progress)),
    lastActiveAt,
    deadlineAt
  };
}
