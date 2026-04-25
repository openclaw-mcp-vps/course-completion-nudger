import { randomUUID } from "node:crypto";
import { mkdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";

import type {
  Campaign,
  CampaignTrigger,
  DataStore,
  NudgeChannel,
  NudgeEvent,
  PurchaseRecord,
  StudentProgress
} from "@/lib/types";
import { normalizeEmail } from "@/lib/access";

const DATA_FILE_PATH = path.join(process.cwd(), "data", "store.json");

let writeQueue: Promise<void> = Promise.resolve();

function buildSeedStore(): DataStore {
  const now = new Date();
  const day = 24 * 60 * 60 * 1000;

  return {
    campaigns: [
      {
        id: "cmp-inactivity-001",
        name: "Re-Engage After 5 Days",
        triggerType: "inactivity",
        thresholdDays: 5,
        channel: "email",
        subject: "{{name}}, your {{courseTitle}} momentum is waiting",
        messageTemplate:
          "Hi {{name}}, you were making progress in {{courseTitle}} and are {{progressPercent}}% complete. Jump back in today to keep your streak alive.",
        isActive: true,
        createdAt: now.toISOString(),
        updatedAt: now.toISOString()
      },
      {
        id: "cmp-deadline-001",
        name: "Deadline Saver",
        triggerType: "deadline",
        deadlineHours: 72,
        channel: "both",
        subject: "Final push: finish {{courseTitle}} before your deadline",
        messageTemplate:
          "You are {{progressPercent}}% through {{courseTitle}}. Your deadline is close, and one focused session can move you past the finish line.",
        isActive: true,
        createdAt: now.toISOString(),
        updatedAt: now.toISOString()
      }
    ],
    students: [
      {
        id: "sp-teachable-001",
        platform: "teachable",
        courseId: "course-sales-bootcamp",
        courseTitle: "Sales Funnel Bootcamp",
        studentId: "student-1091",
        email: "maria.lopez@example.com",
        phone: "+14155550123",
        name: "Maria Lopez",
        progressPercent: 28,
        lastActiveAt: new Date(now.getTime() - day * 8).toISOString(),
        deadlineAt: new Date(now.getTime() + day * 2).toISOString(),
        createdAt: now.toISOString(),
        updatedAt: now.toISOString()
      },
      {
        id: "sp-thinkific-001",
        platform: "thinkific",
        courseId: "course-youtube-growth",
        courseTitle: "YouTube Growth Masterclass",
        studentId: "student-2094",
        email: "devin.cho@example.com",
        phone: "+14155550124",
        name: "Devin Cho",
        progressPercent: 67,
        lastActiveAt: new Date(now.getTime() - day * 2).toISOString(),
        deadlineAt: new Date(now.getTime() + day * 12).toISOString(),
        createdAt: now.toISOString(),
        updatedAt: now.toISOString()
      },
      {
        id: "sp-teachable-002",
        platform: "teachable",
        courseId: "course-sales-bootcamp",
        courseTitle: "Sales Funnel Bootcamp",
        studentId: "student-4410",
        email: "alina.patel@example.com",
        phone: "+14155550125",
        name: "Alina Patel",
        progressPercent: 91,
        lastActiveAt: new Date(now.getTime() - day).toISOString(),
        deadlineAt: new Date(now.getTime() + day * 3).toISOString(),
        createdAt: now.toISOString(),
        updatedAt: now.toISOString()
      }
    ],
    nudgeEvents: [],
    purchases: []
  };
}

async function ensureStoreFile() {
  await mkdir(path.dirname(DATA_FILE_PATH), { recursive: true });

  try {
    await readFile(DATA_FILE_PATH, "utf8");
  } catch {
    const seedStore = buildSeedStore();
    await writeFile(DATA_FILE_PATH, JSON.stringify(seedStore, null, 2), "utf8");
  }
}

export async function readStore(): Promise<DataStore> {
  await ensureStoreFile();
  const content = await readFile(DATA_FILE_PATH, "utf8");
  return JSON.parse(content) as DataStore;
}

export async function writeStore(store: DataStore): Promise<void> {
  writeQueue = writeQueue.then(async () => {
    await writeFile(DATA_FILE_PATH, JSON.stringify(store, null, 2), "utf8");
  });

  await writeQueue;
}

export async function updateStore(
  mutate: (store: DataStore) => DataStore
): Promise<DataStore> {
  const store = await readStore();
  const nextStore = mutate(structuredClone(store));
  await writeStore(nextStore);
  return nextStore;
}

export async function listCampaigns() {
  const { campaigns } = await readStore();
  return campaigns;
}

export async function createCampaign(input: {
  name: string;
  triggerType: CampaignTrigger;
  thresholdDays?: number;
  minProgress?: number;
  deadlineHours?: number;
  channel: NudgeChannel;
  subject: string;
  messageTemplate: string;
  isActive?: boolean;
}) {
  const now = new Date().toISOString();

  const campaign: Campaign = {
    id: randomUUID(),
    name: input.name,
    triggerType: input.triggerType,
    thresholdDays: input.thresholdDays,
    minProgress: input.minProgress,
    deadlineHours: input.deadlineHours,
    channel: input.channel,
    subject: input.subject,
    messageTemplate: input.messageTemplate,
    isActive: input.isActive ?? true,
    createdAt: now,
    updatedAt: now
  };

  await updateStore((store) => {
    store.campaigns.unshift(campaign);
    return store;
  });

  return campaign;
}

export async function listStudents() {
  const { students } = await readStore();
  return students;
}

export async function upsertStudentProgress(input: {
  platform: StudentProgress["platform"];
  courseId: string;
  courseTitle: string;
  studentId: string;
  email: string;
  phone?: string | null;
  name: string;
  progressPercent: number;
  lastActiveAt: string;
  deadlineAt?: string | null;
}) {
  const normalizedEmail = normalizeEmail(input.email);
  const now = new Date().toISOString();

  let updatedStudent: StudentProgress | undefined;

  await updateStore((store) => {
    const existingIndex = store.students.findIndex(
      (student) =>
        student.courseId === input.courseId &&
        student.studentId === input.studentId &&
        normalizeEmail(student.email) === normalizedEmail
    );

    if (existingIndex >= 0) {
      const existing = store.students[existingIndex];
      const next: StudentProgress = {
        ...existing,
        ...input,
        email: normalizedEmail,
        progressPercent: Math.max(0, Math.min(100, input.progressPercent)),
        updatedAt: now
      };
      store.students[existingIndex] = next;
      updatedStudent = next;
      return store;
    }

    const created: StudentProgress = {
      id: randomUUID(),
      ...input,
      email: normalizedEmail,
      progressPercent: Math.max(0, Math.min(100, input.progressPercent)),
      createdAt: now,
      updatedAt: now
    };

    store.students.unshift(created);
    updatedStudent = created;
    return store;
  });

  return updatedStudent as StudentProgress;
}

export async function listNudgeEvents() {
  const { nudgeEvents } = await readStore();
  return nudgeEvents;
}

export async function recordNudgeEvent(event: Omit<NudgeEvent, "id" | "sentAt">) {
  const nudgeEvent: NudgeEvent = {
    id: randomUUID(),
    sentAt: new Date().toISOString(),
    ...event
  };

  await updateStore((store) => {
    store.nudgeEvents.unshift(nudgeEvent);
    return store;
  });

  return nudgeEvent;
}

export async function grantPurchaseAccess(email: string, source: PurchaseRecord["source"]) {
  const normalized = normalizeEmail(email);
  const now = new Date().toISOString();

  let purchase: PurchaseRecord | undefined;

  await updateStore((store) => {
    const existing = store.purchases.find((entry) => normalizeEmail(entry.email) === normalized);

    if (existing) {
      purchase = existing;
      return store;
    }

    const created: PurchaseRecord = {
      id: randomUUID(),
      email: normalized,
      source,
      grantedAt: now
    };

    store.purchases.unshift(created);
    purchase = created;
    return store;
  });

  return purchase as PurchaseRecord;
}

export async function hasPurchaseAccess(email: string) {
  const normalized = normalizeEmail(email);
  const { purchases } = await readStore();

  return purchases.some((entry) => normalizeEmail(entry.email) === normalized);
}

export async function getDashboardSnapshot() {
  const store = await readStore();

  return {
    campaigns: store.campaigns,
    students: store.students,
    nudgeEvents: store.nudgeEvents
  };
}
