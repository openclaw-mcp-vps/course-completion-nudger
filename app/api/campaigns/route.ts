import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";

import { hasAccessCookie } from "@/lib/access";
import { createCampaign, listCampaigns } from "@/lib/db";

const CampaignBodySchema = z
  .object({
    name: z.string().min(3),
    triggerType: z.enum(["inactivity", "low_progress", "deadline"]),
    thresholdDays: z.number().int().min(1).max(45).optional(),
    minProgress: z.number().int().min(1).max(99).optional(),
    deadlineHours: z.number().int().min(1).max(240).optional(),
    channel: z.enum(["email", "sms", "both"]),
    subject: z.string().min(8),
    messageTemplate: z.string().min(20)
  })
  .superRefine((value, ctx) => {
    if (value.triggerType === "inactivity" && !value.thresholdDays) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["thresholdDays"],
        message: "thresholdDays is required for inactivity campaigns"
      });
    }

    if (value.triggerType === "low_progress" && !value.minProgress) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["minProgress"],
        message: "minProgress is required for low progress campaigns"
      });
    }

    if (value.triggerType === "deadline" && !value.deadlineHours) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["deadlineHours"],
        message: "deadlineHours is required for deadline campaigns"
      });
    }
  });

export async function GET(request: NextRequest) {
  if (!hasAccessCookie(request)) {
    return NextResponse.json({ message: "Unauthorized" }, { status: 401 });
  }

  const campaigns = await listCampaigns();

  return NextResponse.json({ campaigns });
}

export async function POST(request: NextRequest) {
  if (!hasAccessCookie(request)) {
    return NextResponse.json({ message: "Unauthorized" }, { status: 401 });
  }

  try {
    const body = await request.json();
    const parsed = CampaignBodySchema.safeParse(body);

    if (!parsed.success) {
      return NextResponse.json(
        {
          message: parsed.error.issues[0]?.message ?? "Invalid campaign"
        },
        { status: 400 }
      );
    }

    const campaign = await createCampaign(parsed.data);

    return NextResponse.json({ campaign }, { status: 201 });
  } catch {
    return NextResponse.json({ message: "Unable to create campaign" }, { status: 500 });
  }
}
