import { prisma } from "@/lib/db";
import { requireUser } from "@/lib/auth";
import TaskBoard from "@/components/TaskBoard";
import type { Task } from "@/lib/types";

export const dynamic = "force-dynamic";

export default async function MyTasksPage() {
  const user = await requireUser();

  const [tasks, users] = await Promise.all([
    prisma.task.findMany({
      where: {
        OR: [
          { assigneeId: user.id },
          { creatorId: user.id, visibility: "private" },
        ],
      },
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

  const privateCount = tasks.filter((t) => t.visibility === "private").length;
  const teamCount = tasks.length - privateCount;

  return (
    <div className="space-y-6">
      <header>
        <h1 className="text-2xl font-semibold">My Task Box</h1>
        <p className="text-sm text-slate-500">
          自分にアサインされたタスク + 自分専用の private タスク。
        </p>
        <p className="mt-2 text-xs text-slate-500">
          Team: {teamCount} · Private: {privateCount}
        </p>
      </header>
      <TaskBoard
        tasks={tasks as unknown as Task[]}
        users={users}
        defaults={{ visibility: "private" }}
        showProjectBadge
        newTaskLabel="+ New private task"
        emptyMessage="まだ自分のタスクはありません。「+ New private task」から追加できます。"
      />
    </div>
  );
}
