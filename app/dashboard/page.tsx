import { formatDistanceToNowStrict, parseISO } from "date-fns";

import { CampaignBuilder } from "@/components/campaign-builder";
import { ProgressAnalytics } from "@/components/progress-analytics";
import { getDashboardSnapshot } from "@/lib/db";

export const dynamic = "force-dynamic";

export default async function DashboardPage() {
  const { campaigns, students, nudgeEvents } = await getDashboardSnapshot();

  const activeCampaigns = campaigns.filter((campaign) => campaign.isActive).length;

  return (
    <main className="mx-auto max-w-7xl px-6 pb-14 pt-8 sm:px-8">
      <header className="rounded-2xl border border-slate-800 bg-[#111a2a]/75 p-7">
        <p className="text-sm uppercase tracking-[0.18em] text-blue-300">Dashboard</p>
        <h1 className="mt-3 text-3xl font-bold text-white">Completion Nudge Operations</h1>
        <p className="mt-3 max-w-3xl text-sm leading-relaxed text-slate-300">
          Configure trigger campaigns, monitor at-risk students, and run nudge cycles from one
          control center. Connect your course platform webhook to keep this data fresh in near real
          time.
        </p>

        <div className="mt-6 grid gap-3 text-sm md:grid-cols-4">
          <div className="rounded-lg border border-slate-700 bg-slate-900/60 p-4">
            <p className="text-xs text-slate-400">Tracked Students</p>
            <p className="mt-1 text-2xl font-semibold text-white">{students.length}</p>
          </div>
          <div className="rounded-lg border border-slate-700 bg-slate-900/60 p-4">
            <p className="text-xs text-slate-400">Active Campaigns</p>
            <p className="mt-1 text-2xl font-semibold text-white">{activeCampaigns}</p>
          </div>
          <div className="rounded-lg border border-slate-700 bg-slate-900/60 p-4">
            <p className="text-xs text-slate-400">Total Nudges Logged</p>
            <p className="mt-1 text-2xl font-semibold text-white">{nudgeEvents.length}</p>
          </div>
          <div className="rounded-lg border border-slate-700 bg-slate-900/60 p-4">
            <p className="text-xs text-slate-400">Webhook Endpoint</p>
            <p className="mt-1 break-all text-xs text-blue-200">
              /api/webhooks/course-platform?platform=teachable
            </p>
          </div>
        </div>
      </header>

      <section className="mt-6">
        <CampaignBuilder initialCampaigns={campaigns} />
      </section>

      <section className="mt-6">
        <ProgressAnalytics students={students} nudgeEvents={nudgeEvents} />
      </section>

      <section className="mt-6 rounded-2xl border border-slate-800 bg-[#111a2a]/70 p-6">
        <h2 className="text-xl font-semibold text-white">Students Requiring Attention</h2>
        <p className="mt-2 text-sm text-slate-300">
          Prioritize students with low progress and long inactivity windows for manual intervention.
        </p>

        <div className="mt-5 overflow-x-auto">
          <table className="w-full min-w-[680px] border-collapse text-sm">
            <thead>
              <tr className="border-b border-slate-700 text-left text-slate-400">
                <th className="px-3 py-3">Student</th>
                <th className="px-3 py-3">Course</th>
                <th className="px-3 py-3">Progress</th>
                <th className="px-3 py-3">Last Active</th>
                <th className="px-3 py-3">Platform</th>
              </tr>
            </thead>
            <tbody>
              {students.map((student) => (
                <tr key={student.id} className="border-b border-slate-800/80 text-slate-200">
                  <td className="px-3 py-3">
                    <p className="font-medium">{student.name}</p>
                    <p className="text-xs text-slate-400">{student.email}</p>
                  </td>
                  <td className="px-3 py-3">{student.courseTitle}</td>
                  <td className="px-3 py-3">{student.progressPercent}%</td>
                  <td className="px-3 py-3 text-slate-400">
                    {formatDistanceToNowStrict(parseISO(student.lastActiveAt), {
                      addSuffix: true
                    })}
                  </td>
                  <td className="px-3 py-3 capitalize">{student.platform}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </main>
  );
}
