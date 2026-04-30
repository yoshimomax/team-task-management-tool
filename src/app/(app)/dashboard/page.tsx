import Link from "next/link";
import { prisma } from "@/lib/db";
import { requireUser } from "@/lib/auth";
import { visibleTaskWhere } from "@/lib/visibility";

export const dynamic = "force-dynamic";

export default async function DashboardPage() {
  const user = await requireUser();

  const [projects, myTasks, teamCounts, recent] = await Promise.all([
    prisma.project.findMany({
      where: { status: "active" },
      orderBy: { updatedAt: "desc" },
      take: 5,
      include: {
        owner: { select: { name: true } },
        tasks: { select: { status: true } },
      },
    }),
    prisma.task.findMany({
      where: {
        assigneeId: user.id,
        status: { not: "done" },
        AND: visibleTaskWhere(user.id),
      },
      orderBy: [{ dueDate: "asc" }, { updatedAt: "desc" }],
      take: 8,
      include: { project: { select: { id: true, name: true } } },
    }),
    prisma.task.groupBy({
      by: ["status"],
      where: { visibility: "team" },
      _count: { _all: true },
    }),
    prisma.task.findMany({
      where: { AND: [visibleTaskWhere(user.id), { visibility: "team" }] },
      orderBy: { updatedAt: "desc" },
      take: 6,
      include: {
        assignee: { select: { name: true } },
        project: { select: { id: true, name: true } },
      },
    }),
  ]);

  const totals = { todo: 0, in_progress: 0, done: 0 } as Record<string, number>;
  for (const row of teamCounts) totals[row.status] = row._count._all;
  const total = totals.todo + totals.in_progress + totals.done;

  return (
    <div className="space-y-8">
      <header>
        <h1 className="text-2xl font-semibold">こんにちは、{user.name}</h1>
        <p className="text-sm text-slate-500">
          今日の進捗とプロジェクトの様子を確認しましょう。
        </p>
      </header>

      <section className="grid gap-4 sm:grid-cols-3">
        <StatCard label="To do" value={totals.todo ?? 0} />
        <StatCard label="In progress" value={totals.in_progress ?? 0} />
        <StatCard
          label="Done"
          value={totals.done ?? 0}
          hint={total ? `${Math.round((totals.done / total) * 100)}% complete` : undefined}
        />
      </section>

      <section className="grid gap-6 lg:grid-cols-2">
        <Panel title="My open tasks" linkHref="/my-tasks" linkLabel="View all">
          {myTasks.length === 0 ? (
            <Empty>残っているタスクはありません 🎉</Empty>
          ) : (
            <ul className="divide-y divide-slate-100">
              {myTasks.map((t) => (
                <li
                  key={t.id}
                  className="flex items-center justify-between py-2 text-sm"
                >
                  <div>
                    <div className="font-medium">{t.title}</div>
                    <div className="text-xs text-slate-500">
                      {t.project ? (
                        <Link
                          href={`/projects/${t.project.id}`}
                          className="hover:underline"
                        >
                          {t.project.name}
                        </Link>
                      ) : (
                        "Standalone"
                      )}
                      {t.dueDate &&
                        ` · due ${new Date(t.dueDate).toLocaleDateString()}`}
                    </div>
                  </div>
                  <StatusBadge status={t.status} />
                </li>
              ))}
            </ul>
          )}
        </Panel>

        <Panel title="Active projects" linkHref="/projects" linkLabel="View all">
          {projects.length === 0 ? (
            <Empty>プロジェクトがまだありません</Empty>
          ) : (
            <ul className="space-y-3">
              {projects.map((p) => {
                const total = p.tasks.length;
                const done = p.tasks.filter((t) => t.status === "done").length;
                const pct = total ? Math.round((done / total) * 100) : 0;
                return (
                  <li key={p.id}>
                    <Link
                      href={`/projects/${p.id}`}
                      className="group flex items-center justify-between"
                    >
                      <div>
                        <div className="text-sm font-medium group-hover:text-brand-700">
                          {p.name}
                        </div>
                        <div className="text-xs text-slate-500">
                          {done}/{total} done · {p.owner.name}
                        </div>
                      </div>
                      <div className="ml-4 w-28">
                        <div className="h-1.5 rounded bg-slate-100">
                          <div
                            className="h-1.5 rounded bg-brand-500"
                            style={{ width: `${pct}%` }}
                          />
                        </div>
                      </div>
                    </Link>
                  </li>
                );
              })}
            </ul>
          )}
        </Panel>
      </section>

      <Panel title="Team activity">
        {recent.length === 0 ? (
          <Empty>まだチームのアクティビティはありません</Empty>
        ) : (
          <ul className="divide-y divide-slate-100">
            {recent.map((t) => (
              <li
                key={t.id}
                className="flex items-center justify-between py-2 text-sm"
              >
                <div>
                  <div className="font-medium">{t.title}</div>
                  <div className="text-xs text-slate-500">
                    {t.project ? t.project.name : "Standalone"} ·{" "}
                    {t.assignee ? `@${t.assignee.name}` : "unassigned"}
                  </div>
                </div>
                <StatusBadge status={t.status} />
              </li>
            ))}
          </ul>
        )}
      </Panel>
    </div>
  );
}

function StatCard({
  label,
  value,
  hint,
}: {
  label: string;
  value: number;
  hint?: string;
}) {
  return (
    <div className="rounded-lg border border-slate-200 bg-white p-4">
      <div className="text-xs uppercase tracking-wide text-slate-500">
        {label}
      </div>
      <div className="mt-1 text-2xl font-semibold">{value}</div>
      {hint && <div className="text-xs text-slate-500">{hint}</div>}
    </div>
  );
}

function Panel({
  title,
  linkHref,
  linkLabel,
  children,
}: {
  title: string;
  linkHref?: string;
  linkLabel?: string;
  children: React.ReactNode;
}) {
  return (
    <div className="rounded-lg border border-slate-200 bg-white">
      <div className="flex items-center justify-between border-b border-slate-100 px-4 py-3">
        <h2 className="text-sm font-semibold text-slate-700">{title}</h2>
        {linkHref && (
          <Link
            href={linkHref}
            className="text-xs text-brand-600 hover:underline"
          >
            {linkLabel}
          </Link>
        )}
      </div>
      <div className="p-4">{children}</div>
    </div>
  );
}

function Empty({ children }: { children: React.ReactNode }) {
  return <p className="text-sm text-slate-500">{children}</p>;
}

function StatusBadge({ status }: { status: string }) {
  const styles: Record<string, string> = {
    todo: "bg-slate-100 text-slate-600",
    in_progress: "bg-amber-100 text-amber-700",
    done: "bg-emerald-100 text-emerald-700",
  };
  const labels: Record<string, string> = {
    todo: "To do",
    in_progress: "In progress",
    done: "Done",
  };
  return (
    <span
      className={`rounded px-2 py-0.5 text-xs font-medium ${styles[status] ?? ""}`}
    >
      {labels[status] ?? status}
    </span>
  );
}
