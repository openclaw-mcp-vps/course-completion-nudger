export type CampaignTrigger = "inactivity" | "low_progress" | "deadline";

export type NudgeChannel = "email" | "sms" | "both";

export interface Campaign {
  id: string;
  name: string;
  triggerType: CampaignTrigger;
  thresholdDays?: number;
  minProgress?: number;
  deadlineHours?: number;
  channel: NudgeChannel;
  subject: string;
  messageTemplate: string;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface StudentProgress {
  id: string;
  platform: "teachable" | "thinkific" | "manual";
  courseId: string;
  courseTitle: string;
  studentId: string;
  email: string;
  phone?: string | null;
  name: string;
  progressPercent: number;
  lastActiveAt: string;
  deadlineAt?: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface NudgeEvent {
  id: string;
  campaignId: string;
  studentProgressId: string;
  channel: "email" | "sms";
  status: "sent" | "failed" | "simulated";
  reason: string;
  message: string;
  provider: "resend" | "twilio";
  providerMessageId?: string;
  sentAt: string;
}

export interface PurchaseRecord {
  id: string;
  email: string;
  source: "stripe" | "manual";
  grantedAt: string;
}

export interface DataStore {
  campaigns: Campaign[];
  students: StudentProgress[];
  nudgeEvents: NudgeEvent[];
  purchases: PurchaseRecord[];
}

export interface NormalizedProgressUpdate {
  platform: "teachable" | "thinkific";
  courseId: string;
  courseTitle: string;
  studentId: string;
  email: string;
  phone?: string | null;
  name: string;
  progressPercent: number;
  lastActiveAt: string;
  deadlineAt?: string | null;
}

export interface ProposedNudge {
  campaignId: string;
  studentProgressId: string;
  recipientEmail: string;
  recipientPhone?: string | null;
  channels: Array<"email" | "sms">;
  subject: string;
  message: string;
  reason: string;
}
