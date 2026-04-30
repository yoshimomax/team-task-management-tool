import { prisma } from "@/lib/db";
import { requireUser } from "@/lib/auth";
import { visibleTaskWhere } from "@/lib/visibility";
import TaskBoard from "@/components/TaskBoard";
import type { Task } from "@/lib/types";

export const dynamic = "force-dynamic";

export default async function AllTasksPage() {
  const user = await requireUser();

  const [tasks, users] = await Promise.all([
    prisma.task.findMany({
      where: { AND: [visibleTaskWhere(user.id), { visibility: "team" }] },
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

  return (
    <div className="space-y-6">
      <header>
        <h1 className="text-2xl font-semibold">All team tasks</h1>
        <p className="text-sm text-slate-500">
          チーム全員が見える、プロジェクト配下と単独タスクの両方。
        </p>
      </header>
      <TaskBoard
        tasks={tasks as unknown as Task[]}
        users={users}
        defaults={{ visibility: "team" }}
        showProjectBadge
        emptyMessage="チームタスクがまだありません。"
      />
    </div>
  );
}
