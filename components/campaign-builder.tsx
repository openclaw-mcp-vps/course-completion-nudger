"use client";

import { useMemo, useState } from "react";
import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import { z } from "zod";

import type { Campaign } from "@/lib/types";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle
} from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";

const CampaignFormSchema = z
  .object({
    name: z.string().min(3, "Campaign name must be at least 3 characters"),
    triggerType: z.enum(["inactivity", "low_progress", "deadline"]),
    thresholdDays: z.coerce.number().min(1).max(45).optional(),
    minProgress: z.coerce.number().min(1).max(99).optional(),
    deadlineHours: z.coerce.number().min(1).max(240).optional(),
    channel: z.enum(["email", "sms", "both"]),
    subject: z.string().min(8, "Email subject should be at least 8 characters"),
    messageTemplate: z
      .string()
      .min(20, "Message template should give enough context to the student")
  })
  .superRefine((value, ctx) => {
    if (value.triggerType === "inactivity" && !value.thresholdDays) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: "Set inactivity days for this trigger",
        path: ["thresholdDays"]
      });
    }

    if (value.triggerType === "low_progress" && !value.minProgress) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: "Set maximum progress percentage for this trigger",
        path: ["minProgress"]
      });
    }

    if (value.triggerType === "deadline" && !value.deadlineHours) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: "Set the deadline window in hours",
        path: ["deadlineHours"]
      });
    }
  });

type CampaignFormValues = z.infer<typeof CampaignFormSchema>;

type NudgeRunSummary = {
  generated: number;
  sent: number;
  failed: number;
  simulated: number;
};

export function CampaignBuilder({ initialCampaigns }: { initialCampaigns: Campaign[] }) {
  const [campaigns, setCampaigns] = useState(initialCampaigns);
  const [error, setError] = useState<string | null>(null);
  const [status, setStatus] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isRunning, setIsRunning] = useState(false);
  const [runSummary, setRunSummary] = useState<NudgeRunSummary | null>(null);

  const form = useForm<CampaignFormValues>({
    resolver: zodResolver(CampaignFormSchema),
    defaultValues: {
      name: "",
      triggerType: "inactivity",
      thresholdDays: 5,
      minProgress: 30,
      deadlineHours: 72,
      channel: "email",
      subject: "{{name}}, ready for your next lesson in {{courseTitle}}?",
      messageTemplate:
        "Hi {{name}}, you're currently at {{progressPercent}}% in {{courseTitle}}. A 15-minute session today can move you closer to completion.",
    }
  });

  const triggerType = form.watch("triggerType");

  const activeCampaigns = useMemo(
    () => campaigns.filter((campaign) => campaign.isActive).length,
    [campaigns]
  );

  async function handleCreateCampaign(values: CampaignFormValues) {
    setIsSubmitting(true);
    setError(null);
    setStatus(null);

    const payload = {
      ...values,
      thresholdDays: values.triggerType === "inactivity" ? values.thresholdDays : undefined,
      minProgress: values.triggerType === "low_progress" ? values.minProgress : undefined,
      deadlineHours: values.triggerType === "deadline" ? values.deadlineHours : undefined
    };

    try {
      const response = await fetch("/api/campaigns", {
        method: "POST",
        headers: {
          "Content-Type": "application/json"
        },
        body: JSON.stringify(payload)
      });

      const json = (await response.json()) as { campaign?: Campaign; message?: string };

      if (!response.ok || !json.campaign) {
        throw new Error(json.message ?? "Unable to create campaign");
      }

      setCampaigns((current) => [json.campaign as Campaign, ...current]);
      setStatus("Campaign saved. New students will be evaluated in the next nudge cycle.");
      form.reset({
        ...form.getValues(),
        name: ""
      });
    } catch (requestError) {
      setError(
        requestError instanceof Error
          ? requestError.message
          : "Failed to save campaign"
      );
    } finally {
      setIsSubmitting(false);
    }
  }

  async function runNudgeCycle(dryRun: boolean) {
    setIsRunning(true);
    setError(null);
    setStatus(null);

    try {
      const response = await fetch("/api/nudges/send", {
        method: "POST",
        headers: {
          "Content-Type": "application/json"
        },
        body: JSON.stringify({ dryRun })
      });

      const json = (await response.json()) as {
        generated: number;
        sent: number;
        failed: number;
        simulated: number;
        message?: string;
      };

      if (!response.ok) {
        throw new Error(json.message ?? "Nudge cycle failed");
      }

      setRunSummary({
        generated: json.generated,
        sent: json.sent,
        failed: json.failed,
        simulated: json.simulated
      });

      setStatus(
        dryRun
          ? "Dry run complete. Review generated nudges before sending."
          : "Nudges processed successfully."
      );
    } catch (requestError) {
      setError(
        requestError instanceof Error
          ? requestError.message
          : "Failed to execute nudge cycle"
      );
    } finally {
      setIsRunning(false);
    }
  }

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <CardTitle>Campaign Builder</CardTitle>
          <CardDescription>
            Configure targeted nudges for inactivity, low progress, or upcoming deadlines.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <form
            className="grid gap-4 md:grid-cols-2"
            onSubmit={form.handleSubmit(handleCreateCampaign)}
          >
            <div className="md:col-span-2">
              <Label htmlFor="name">Campaign Name</Label>
              <Input id="name" {...form.register("name")} placeholder="Re-engage dormant students" />
              {form.formState.errors.name ? (
                <p className="mt-1 text-xs text-red-400">{form.formState.errors.name.message}</p>
              ) : null}
            </div>

            <div>
              <Label htmlFor="triggerType">Trigger</Label>
              <Select id="triggerType" {...form.register("triggerType")}>
                <option value="inactivity">Inactivity</option>
                <option value="low_progress">Low progress</option>
                <option value="deadline">Deadline approaching</option>
              </Select>
            </div>

            <div>
              <Label htmlFor="channel">Channel</Label>
              <Select id="channel" {...form.register("channel")}>
                <option value="email">Email</option>
                <option value="sms">SMS</option>
                <option value="both">Email + SMS</option>
              </Select>
            </div>

            {triggerType === "inactivity" ? (
              <div>
                <Label htmlFor="thresholdDays">Inactive Days Threshold</Label>
                <Input id="thresholdDays" type="number" min={1} max={45} {...form.register("thresholdDays")} />
                {form.formState.errors.thresholdDays ? (
                  <p className="mt-1 text-xs text-red-400">
                    {form.formState.errors.thresholdDays.message}
                  </p>
                ) : null}
              </div>
            ) : null}

            {triggerType === "low_progress" ? (
              <div>
                <Label htmlFor="minProgress">Maximum Progress %</Label>
                <Input id="minProgress" type="number" min={1} max={99} {...form.register("minProgress")} />
                {form.formState.errors.minProgress ? (
                  <p className="mt-1 text-xs text-red-400">
                    {form.formState.errors.minProgress.message}
                  </p>
                ) : null}
              </div>
            ) : null}

            {triggerType === "deadline" ? (
              <div>
                <Label htmlFor="deadlineHours">Deadline Window (hours)</Label>
                <Input id="deadlineHours" type="number" min={1} max={240} {...form.register("deadlineHours")} />
                {form.formState.errors.deadlineHours ? (
                  <p className="mt-1 text-xs text-red-400">
                    {form.formState.errors.deadlineHours.message}
                  </p>
                ) : null}
              </div>
            ) : null}

            <div className="md:col-span-2">
              <Label htmlFor="subject">Email Subject</Label>
              <Input
                id="subject"
                {...form.register("subject")}
                placeholder="{{name}}, your course progress can jump this week"
              />
              {form.formState.errors.subject ? (
                <p className="mt-1 text-xs text-red-400">{form.formState.errors.subject.message}</p>
              ) : null}
            </div>

            <div className="md:col-span-2">
              <Label htmlFor="messageTemplate">Message Template</Label>
              <Textarea
                id="messageTemplate"
                {...form.register("messageTemplate")}
                placeholder="Use {{name}}, {{courseTitle}}, and {{progressPercent}} placeholders"
              />
              {form.formState.errors.messageTemplate ? (
                <p className="mt-1 text-xs text-red-400">
                  {form.formState.errors.messageTemplate.message}
                </p>
              ) : null}
            </div>

            <div className="md:col-span-2 flex flex-wrap gap-3">
              <Button type="submit" disabled={isSubmitting}>
                {isSubmitting ? "Saving campaign..." : "Save Campaign"}
              </Button>
              <Button
                type="button"
                variant="secondary"
                disabled={isRunning}
                onClick={() => runNudgeCycle(true)}
              >
                {isRunning ? "Running..." : "Preview Nudge Cycle"}
              </Button>
              <Button
                type="button"
                variant="secondary"
                disabled={isRunning}
                onClick={() => runNudgeCycle(false)}
              >
                Send Nudges Now
              </Button>
            </div>
          </form>

          {status ? <p className="mt-4 text-sm text-emerald-300">{status}</p> : null}
          {error ? <p className="mt-4 text-sm text-red-400">{error}</p> : null}

          {runSummary ? (
            <div className="mt-4 grid gap-2 text-sm text-slate-300 md:grid-cols-4">
              <div className="rounded border border-slate-700 bg-slate-900/70 p-3">
                <p className="text-xs text-slate-400">Generated</p>
                <p className="mt-1 text-xl font-semibold">{runSummary.generated}</p>
              </div>
              <div className="rounded border border-slate-700 bg-slate-900/70 p-3">
                <p className="text-xs text-slate-400">Sent</p>
                <p className="mt-1 text-xl font-semibold">{runSummary.sent}</p>
              </div>
              <div className="rounded border border-slate-700 bg-slate-900/70 p-3">
                <p className="text-xs text-slate-400">Simulated</p>
                <p className="mt-1 text-xl font-semibold">{runSummary.simulated}</p>
              </div>
              <div className="rounded border border-slate-700 bg-slate-900/70 p-3">
                <p className="text-xs text-slate-400">Failed</p>
                <p className="mt-1 text-xl font-semibold">{runSummary.failed}</p>
              </div>
            </div>
          ) : null}
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-3">
            Existing Campaigns
            <Badge>{activeCampaigns} active</Badge>
          </CardTitle>
          <CardDescription>
            Your active campaigns are automatically evaluated in each nudge cycle.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-3">
          {campaigns.map((campaign) => (
            <div
              key={campaign.id}
              className="rounded-lg border border-slate-700 bg-slate-900/70 p-4"
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h4 className="text-sm font-semibold text-slate-100">{campaign.name}</h4>
                <Badge className="border-slate-600 text-slate-200">
                  {campaign.triggerType.replaceAll("_", " ")} • {campaign.channel}
                </Badge>
              </div>
              <p className="mt-2 text-sm text-slate-400">{campaign.subject}</p>
            </div>
          ))}
        </CardContent>
      </Card>
    </div>
  );
}
