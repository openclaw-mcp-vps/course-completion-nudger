import { createHmac, timingSafeEqual } from "node:crypto";

import { z } from "zod";

import type { NormalizedProgressUpdate } from "@/lib/types";

const ThinkificPayloadSchema = z
  .object({
    event: z.string().optional(),
    payload: z.record(z.any()).optional(),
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

export function verifyThinkificSignature(rawBody: string, signatureHeader: string | null) {
  const secret = process.env.THINKIFIC_WEBHOOK_SECRET;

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

export function normalizeThinkificProgressEvent(payload: unknown): NormalizedProgressUpdate | null {
  const parsed = ThinkificPayloadSchema.safeParse(payload);

  if (!parsed.success) {
    return null;
  }

  const source = parsed.data.payload ?? parsed.data.data ?? {};

  const student = (source.student ?? source.user ?? {}) as Record<string, unknown>;
  const course = (source.course ?? source.product ?? {}) as Record<string, unknown>;
  const enrollment = (source.enrollment ?? source.progress ?? source) as Record<string, unknown>;

  const email =
    typeof student.email === "string"
      ? student.email
      : typeof enrollment.student_email === "string"
        ? enrollment.student_email
        : null;

  const studentId =
    typeof student.id === "string" || typeof student.id === "number"
      ? String(student.id)
      : typeof enrollment.student_id === "string" || typeof enrollment.student_id === "number"
        ? String(enrollment.student_id)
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
    enrollment.completion_percentage ?? enrollment.percent_complete ?? enrollment.progress,
    0
  );

  const lastActiveAt =
    (typeof enrollment.last_sign_in_at === "string" && enrollment.last_sign_in_at) ||
    (typeof enrollment.updated_at === "string" && enrollment.updated_at) ||
    new Date().toISOString();

  const deadlineAt =
    (typeof enrollment.expires_at === "string" && enrollment.expires_at) ||
    (typeof enrollment.deadline_at === "string" && enrollment.deadline_at) ||
    null;

  return {
    platform: "thinkific",
    courseId,
    courseTitle:
      (typeof course.name === "string" && course.name) ||
      (typeof enrollment.course_name === "string" && enrollment.course_name) ||
      "Untitled Thinkific Course",
    studentId,
    email,
    phone:
      typeof student.phone_number === "string"
        ? student.phone_number
        : typeof student.phone === "string"
          ? student.phone
          : null,
    name:
      (typeof student.name === "string" && student.name) ||
      (typeof student.full_name === "string" && student.full_name) ||
      "Student",
    progressPercent: Math.max(0, Math.min(100, progress)),
    lastActiveAt,
    deadlineAt
  };
}
