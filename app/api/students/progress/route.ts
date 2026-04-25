import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";

import { hasAccessCookie } from "@/lib/access";
import { listStudents, upsertStudentProgress } from "@/lib/db";

const ProgressBodySchema = z.object({
  platform: z.enum(["teachable", "thinkific", "manual"]),
  courseId: z.string().min(2),
  courseTitle: z.string().min(3),
  studentId: z.string().min(1),
  email: z.string().email(),
  phone: z.string().optional().nullable(),
  name: z.string().min(2),
  progressPercent: z.number().min(0).max(100),
  lastActiveAt: z.string().datetime(),
  deadlineAt: z.string().datetime().optional().nullable()
});

export async function GET(request: NextRequest) {
  if (!hasAccessCookie(request)) {
    return NextResponse.json({ message: "Unauthorized" }, { status: 401 });
  }

  const students = await listStudents();
  const courseId = request.nextUrl.searchParams.get("courseId");

  const filtered = courseId
    ? students.filter((student) => student.courseId === courseId)
    : students;

  return NextResponse.json({ students: filtered });
}

export async function POST(request: NextRequest) {
  if (!hasAccessCookie(request)) {
    return NextResponse.json({ message: "Unauthorized" }, { status: 401 });
  }

  try {
    const body = await request.json();
    const parsed = ProgressBodySchema.safeParse(body);

    if (!parsed.success) {
      return NextResponse.json(
        {
          message: parsed.error.issues[0]?.message ?? "Invalid payload"
        },
        { status: 400 }
      );
    }

    const student = await upsertStudentProgress(parsed.data);

    return NextResponse.json({ student }, { status: 201 });
  } catch {
    return NextResponse.json({ message: "Unable to upsert student progress" }, { status: 500 });
  }
}
