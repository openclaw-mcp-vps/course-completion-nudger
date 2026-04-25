"use client";

import { useMemo } from "react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Legend,
  Line,
  LineChart,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis
} from "recharts";
import {
  format,
  isAfter,
  parseISO,
  startOfDay,
  subDays
} from "date-fns";

import type { NudgeEvent, StudentProgress } from "@/lib/types";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle
} from "@/components/ui/card";

const PIE_COLORS = ["#3b82f6", "#22c55e", "#f97316"];

export function ProgressAnalytics({
  students,
  nudgeEvents
}: {
  students: StudentProgress[];
  nudgeEvents: NudgeEvent[];
}) {
  const completionRate = useMemo(() => {
    if (!students.length) {
      return 0;
    }

    const completed = students.filter((student) => student.progressPercent >= 100).length;
    return Math.round((completed / students.length) * 100);
  }, [students]);

  const atRiskCount = useMemo(() => {
    const now = new Date();

    return students.filter((student) => {
      const lastActive = parseISO(student.lastActiveAt);
      const isInactive = !isAfter(lastActive, subDays(now, 6));
      const isLowProgress = student.progressPercent < 40;
      return isInactive || isLowProgress;
    }).length;
  }, [students]);

  const averageProgress = useMemo(() => {
    if (!students.length) {
      return 0;
    }

    return Math.round(
      students.reduce((sum, student) => sum + student.progressPercent, 0) / students.length
    );
  }, [students]);

  const progressByCourse = useMemo(() => {
    const map = new Map<string, { total: number; count: number }>();

    for (const student of students) {
      const entry = map.get(student.courseTitle) ?? { total: 0, count: 0 };
      entry.total += student.progressPercent;
      entry.count += 1;
      map.set(student.courseTitle, entry);
    }

    return Array.from(map.entries()).map(([courseTitle, values]) => ({
      courseTitle,
      avgProgress: Math.round(values.total / values.count),
      students: values.count
    }));
  }, [students]);

  const nudgeStatusData = useMemo(() => {
    const totals = {
      sent: 0,
      failed: 0,
      simulated: 0
    };

    for (const event of nudgeEvents) {
      totals[event.status] += 1;
    }

    return [
      { name: "Sent", value: totals.sent },
      { name: "Failed", value: totals.failed },
      { name: "Simulated", value: totals.simulated }
    ];
  }, [nudgeEvents]);

  const nudgeHistory = useMemo(() => {
    const today = startOfDay(new Date());
    const windowStart = subDays(today, 6);

    const days = Array.from({ length: 7 }).map((_, index) => {
      const date = subDays(today, 6 - index);
      return {
        day: format(date, "EEE"),
        dateKey: format(date, "yyyy-MM-dd"),
        nudges: 0
      };
    });

    for (const event of nudgeEvents) {
      const sentDate = parseISO(event.sentAt);
      if (isAfter(windowStart, sentDate)) {
        continue;
      }

      const key = format(sentDate, "yyyy-MM-dd");
      const bucket = days.find((day) => day.dateKey === key);
      if (bucket) {
        bucket.nudges += 1;
      }
    }

    return days;
  }, [nudgeEvents]);

  return (
    <div className="space-y-6">
      <div className="grid gap-4 md:grid-cols-3">
        <Card>
          <CardHeader>
            <CardDescription>Average Progress</CardDescription>
            <CardTitle className="text-3xl">{averageProgress}%</CardTitle>
          </CardHeader>
        </Card>

        <Card>
          <CardHeader>
            <CardDescription>Completion Rate</CardDescription>
            <CardTitle className="text-3xl">{completionRate}%</CardTitle>
          </CardHeader>
        </Card>

        <Card>
          <CardHeader>
            <CardDescription>At-Risk Students</CardDescription>
            <CardTitle className="text-3xl">{atRiskCount}</CardTitle>
          </CardHeader>
        </Card>
      </div>

      <div className="grid gap-4 xl:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>Average Progress by Course</CardTitle>
            <CardDescription>
              Track which cohorts need additional nudging support.
            </CardDescription>
          </CardHeader>
          <CardContent className="h-72">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={progressByCourse}>
                <CartesianGrid stroke="#334155" strokeDasharray="3 3" />
                <XAxis dataKey="courseTitle" stroke="#94a3b8" fontSize={12} />
                <YAxis stroke="#94a3b8" />
                <Tooltip
                  contentStyle={{
                    backgroundColor: "#0f172a",
                    border: "1px solid #334155",
                    color: "#f8fafc"
                  }}
                />
                <Bar dataKey="avgProgress" fill="#3b82f6" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Nudge Delivery Status</CardTitle>
            <CardDescription>
              Monitor delivery quality to maintain student trust.
            </CardDescription>
          </CardHeader>
          <CardContent className="h-72">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={nudgeStatusData}
                  dataKey="value"
                  nameKey="name"
                  outerRadius={95}
                  cx="50%"
                  cy="50%"
                  label
                >
                  {nudgeStatusData.map((entry, index) => (
                    <Cell key={entry.name} fill={PIE_COLORS[index % PIE_COLORS.length]} />
                  ))}
                </Pie>
                <Legend />
                <Tooltip
                  contentStyle={{
                    backgroundColor: "#0f172a",
                    border: "1px solid #334155",
                    color: "#f8fafc"
                  }}
                />
              </PieChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Last 7 Days Nudge Volume</CardTitle>
          <CardDescription>
            Spot cadence gaps before completion rates begin to dip.
          </CardDescription>
        </CardHeader>
        <CardContent className="h-72">
          <ResponsiveContainer width="100%" height="100%">
            <LineChart data={nudgeHistory}>
              <CartesianGrid stroke="#334155" strokeDasharray="3 3" />
              <XAxis dataKey="day" stroke="#94a3b8" />
              <YAxis stroke="#94a3b8" allowDecimals={false} />
              <Tooltip
                contentStyle={{
                  backgroundColor: "#0f172a",
                  border: "1px solid #334155",
                  color: "#f8fafc"
                }}
              />
              <Line
                type="monotone"
                dataKey="nudges"
                stroke="#22c55e"
                strokeWidth={3}
                dot={{ fill: "#22c55e", r: 4 }}
              />
            </LineChart>
          </ResponsiveContainer>
        </CardContent>
      </Card>
    </div>
  );
}
