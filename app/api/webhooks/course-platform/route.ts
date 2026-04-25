import { NextRequest, NextResponse } from "next/server";

import {
  normalizeTeachableProgressEvent,
  verifyTeachableSignature
} from "@/lib/integrations/teachable";
import {
  normalizeThinkificProgressEvent,
  verifyThinkificSignature
} from "@/lib/integrations/thinkific";
import { upsertStudentProgress } from "@/lib/db";

export const runtime = "nodejs";

export async function POST(request: NextRequest) {
  const platform =
    request.nextUrl.searchParams.get("platform") ??
    request.headers.get("x-course-platform");

  if (!platform || (platform !== "teachable" && platform !== "thinkific")) {
    return NextResponse.json(
      {
        message:
          "Provide platform=teachable or platform=thinkific in query string or x-course-platform header"
      },
      { status: 400 }
    );
  }

  const rawBody = await request.text();
  let payload: unknown;

  try {
    payload = JSON.parse(rawBody);
  } catch {
    return NextResponse.json({ message: "Webhook payload must be valid JSON" }, { status: 400 });
  }

  if (platform === "teachable") {
    const signature =
      request.headers.get("x-teachable-hmac-sha256") ??
      request.headers.get("x-teachable-signature");

    if (!verifyTeachableSignature(rawBody, signature)) {
      return NextResponse.json({ message: "Invalid Teachable signature" }, { status: 401 });
    }

    const normalized = normalizeTeachableProgressEvent(payload);

    if (!normalized) {
      return NextResponse.json({
        status: "ignored",
        reason: "Unsupported Teachable webhook payload"
      });
    }

    const student = await upsertStudentProgress(normalized);

    return NextResponse.json({
      status: "processed",
      platform,
      student
    });
  }

  const signature =
    request.headers.get("x-thinkific-hmac-sha256") ??
    request.headers.get("x-thinkific-signature");

  if (!verifyThinkificSignature(rawBody, signature)) {
    return NextResponse.json({ message: "Invalid Thinkific signature" }, { status: 401 });
  }

  const normalized = normalizeThinkificProgressEvent(payload);

  if (!normalized) {
    return NextResponse.json({
      status: "ignored",
      reason: "Unsupported Thinkific webhook payload"
    });
  }

  const student = await upsertStudentProgress(normalized);

  return NextResponse.json({
    status: "processed",
    platform,
    student
  });
}
