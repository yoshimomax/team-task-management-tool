import Link from "next/link";
import { notFound } from "next/navigation";
import { prisma } from "@/lib/db";
import { requireUser } from "@/lib/auth";
import { visibleTaskWhere } from "@/lib/visibility";
import TaskBoard from "@/components/TaskBoard";
import type { Task } from "@/lib/types";

export const dynamic = "force-dynamic";

export default async function ProjectDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const user = await requireUser();
  const { id } = await params;

  const project = await prisma.project.findUnique({
    where: { id },
    include: { owner: { select: { id: true, name: true } } },
  });
  if (!project) notFound();

  const [tasks, users] = await Promise.all([
    prisma.task.findMany({
      where: { projectId: id, AND: visibleTaskWhere(user.id) },
      orderBy: [{ updatedAt: "desc" }],
      include: {
        assignee: { select: { id: true, name: true } },
        creator: { select: { id: true, name: true } },
        project: { select: { id: true, name: true } },
      },
    }),
    prisma.user.findMany({
      orderBy: { name: "asc" },
      select: { id: true, name: true },
    }),
  ]);

  const total = tasks.length;
  const done = tasks.filter((t) => t.status === "done").length;
  const pct = total ? Math.round((done / total) * 100) : 0;

  return (
    <div className="space-y-6">
      <div>
        <Link
          href="/projects"
          className="text-xs text-slate-500 hover:text-slate-800"
        >
          ← Projects
        </Link>
      </div>
      <header className="rounded-lg border border-slate-200 bg-white p-5">
        <div className="flex items-start justify-between gap-4">
          <div>
            <h1 className="text-2xl font-semibold">{project.name}</h1>
            {project.description && (
              <p className="mt-2 max-w-2xl whitespace-pre-wrap text-sm text-slate-600">
                {project.description}
              </p>
            )}
            <p className="mt-2 text-xs text-slate-500">
              Owner: {project.owner.name}
            </p>
          </div>
          <div className="w-48">
            <div className="text-xs text-slate-500">Progress</div>
            <div className="mt-1 flex items-center justify-between text-sm">
              <span className="font-semibold">{pct}%</span>
              <span className="text-xs text-slate-500">
                {done}/{total}
              </span>
            </div>
            <div className="mt-1 h-2 rounded bg-slate-100">
              <div
                className="h-2 rounded bg-brand-500"
                style={{ width: `${pct}%` }}
              />
            </div>
          </div>
        </div>
      </header>

      <TaskBoard
        tasks={tasks as unknown as Task[]}
        users={users}
        defaults={{ projectId: id, visibility: "team" }}
        emptyMessage="まだタスクがありません。「+ New task」から追加してください。"
      />
    </div>
  );
}
