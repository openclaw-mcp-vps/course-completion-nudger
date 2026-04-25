import { differenceInDays, differenceInHours, parseISO } from "date-fns";

import type { Campaign, NudgeEvent, ProposedNudge, StudentProgress } from "@/lib/types";

const NUDGE_COOLDOWN_HOURS = 24;

function resolveChannels(channel: Campaign["channel"]): Array<"email" | "sms"> {
  if (channel === "both") {
    return ["email", "sms"];
  }

  return [channel];
}

function renderTemplate(template: string, student: StudentProgress) {
  return template
    .replaceAll("{{name}}", student.name)
    .replaceAll("{{courseTitle}}", student.courseTitle)
    .replaceAll("{{progressPercent}}", String(student.progressPercent));
}

function hasRecentNudge(
  campaignId: string,
  studentId: string,
  events: NudgeEvent[],
  now: Date
) {
  const latest = events.find(
    (event) => event.campaignId === campaignId && event.studentProgressId === studentId
  );

  if (!latest) {
    return false;
  }

  return differenceInHours(now, parseISO(latest.sentAt)) < NUDGE_COOLDOWN_HOURS;
}

function evaluateTrigger(campaign: Campaign, student: StudentProgress, now: Date): string | null {
  if (student.progressPercent >= 100) {
    return null;
  }

  if (campaign.triggerType === "inactivity") {
    const thresholdDays = campaign.thresholdDays ?? 5;
    const daysInactive = differenceInDays(now, parseISO(student.lastActiveAt));

    if (daysInactive >= thresholdDays) {
      return `Inactive for ${daysInactive} days (threshold: ${thresholdDays})`;
    }
  }

  if (campaign.triggerType === "low_progress") {
    const minProgress = campaign.minProgress ?? 35;

    if (student.progressPercent <= minProgress) {
      return `Progress is ${student.progressPercent}% (threshold: ${minProgress}% max)`;
    }
  }

  if (campaign.triggerType === "deadline" && student.deadlineAt) {
    const deadline = parseISO(student.deadlineAt);
    const hoursUntilDeadline = differenceInHours(deadline, now);
    const threshold = campaign.deadlineHours ?? 72;

    if (hoursUntilDeadline >= 0 && hoursUntilDeadline <= threshold) {
      return `Deadline in ${hoursUntilDeadline} hours (threshold: ${threshold})`;
    }
  }

  return null;
}

export function generateNudgeQueue(input: {
  campaigns: Campaign[];
  students: StudentProgress[];
  existingEvents: NudgeEvent[];
  now?: Date;
}): ProposedNudge[] {
  const now = input.now ?? new Date();
  const queue: ProposedNudge[] = [];

  for (const campaign of input.campaigns) {
    if (!campaign.isActive) {
      continue;
    }

    for (const student of input.students) {
      const reason = evaluateTrigger(campaign, student, now);

      if (!reason) {
        continue;
      }

      if (hasRecentNudge(campaign.id, student.id, input.existingEvents, now)) {
        continue;
      }

      queue.push({
        campaignId: campaign.id,
        studentProgressId: student.id,
        recipientEmail: student.email,
        recipientPhone: student.phone,
        channels: resolveChannels(campaign.channel),
        subject: renderTemplate(campaign.subject, student),
        message: renderTemplate(campaign.messageTemplate, student),
        reason
      });
    }
  }

  return queue;
}
