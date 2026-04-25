import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";

import { hasAccessCookie } from "@/lib/access";
import { readStore, recordNudgeEvent } from "@/lib/db";
import { sendEmailNudge, sendSmsNudge } from "@/lib/email-service";
import { generateNudgeQueue } from "@/lib/nudge-engine";

const SendNudgesSchema = z.object({
  dryRun: z.boolean().optional()
});

export async function POST(request: NextRequest) {
  if (!hasAccessCookie(request)) {
    return NextResponse.json({ message: "Unauthorized" }, { status: 401 });
  }

  try {
    const payload = await request.json().catch(() => ({}));
    const parsed = SendNudgesSchema.safeParse(payload);

    if (!parsed.success) {
      return NextResponse.json(
        { message: parsed.error.issues[0]?.message ?? "Invalid request body" },
        { status: 400 }
      );
    }

    const dryRun = parsed.data.dryRun ?? false;

    const store = await readStore();
    const queue = generateNudgeQueue({
      campaigns: store.campaigns,
      students: store.students,
      existingEvents: store.nudgeEvents
    });

    if (dryRun) {
      return NextResponse.json({
        generated: queue.length,
        sent: 0,
        failed: 0,
        simulated: 0,
        sample: queue.slice(0, 5)
      });
    }

    let sent = 0;
    let failed = 0;
    let simulated = 0;

    for (const nudge of queue) {
      for (const channel of nudge.channels) {
        if (channel === "email") {
          const delivery = await sendEmailNudge({
            to: nudge.recipientEmail,
            subject: nudge.subject,
            message: nudge.message
          });

          if (delivery.status === "sent") {
            sent += 1;
          }

          if (delivery.status === "failed") {
            failed += 1;
          }

          if (delivery.status === "simulated") {
            simulated += 1;
          }

          await recordNudgeEvent({
            campaignId: nudge.campaignId,
            studentProgressId: nudge.studentProgressId,
            channel: "email",
            status: delivery.status,
            reason: nudge.reason,
            message: nudge.message,
            provider: "resend",
            providerMessageId: delivery.providerMessageId
          });
        }

        if (channel === "sms") {
          if (!nudge.recipientPhone) {
            failed += 1;
            await recordNudgeEvent({
              campaignId: nudge.campaignId,
              studentProgressId: nudge.studentProgressId,
              channel: "sms",
              status: "failed",
              reason: `${nudge.reason}; phone number missing`,
              message: nudge.message,
              provider: "twilio"
            });
            continue;
          }

          const delivery = await sendSmsNudge({
            to: nudge.recipientPhone,
            message: nudge.message
          });

          if (delivery.status === "sent") {
            sent += 1;
          }

          if (delivery.status === "failed") {
            failed += 1;
          }

          if (delivery.status === "simulated") {
            simulated += 1;
          }

          await recordNudgeEvent({
            campaignId: nudge.campaignId,
            studentProgressId: nudge.studentProgressId,
            channel: "sms",
            status: delivery.status,
            reason: nudge.reason,
            message: nudge.message,
            provider: "twilio",
            providerMessageId: delivery.providerMessageId
          });
        }
      }
    }

    return NextResponse.json({
      generated: queue.length,
      sent,
      failed,
      simulated
    });
  } catch {
    return NextResponse.json({ message: "Unable to process nudges" }, { status: 500 });
  }
}
