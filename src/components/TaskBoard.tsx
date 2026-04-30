"use client";

import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import type { Task, TaskStatus, UserSummary } from "@/lib/types";
import TaskCard from "./TaskCard";
import TaskFormModal from "./TaskFormModal";

const COLUMNS: { key: TaskStatus; label: string }[] = [
  { key: "todo", label: "To do" },
  { key: "in_progress", label: "In progress" },
  { key: "done", label: "Done" },
];

interface Props {
  tasks: Task[];
  users: UserSummary[];
  defaults?: { projectId?: string | null; visibility?: "team" | "private" };
  showProjectBadge?: boolean;
  emptyMessage?: string;
  newTaskLabel?: string;
}

export default function TaskBoard({
  tasks,
  users,
  defaults,
  showProjectBadge,
  emptyMessage,
  newTaskLabel = "+ New task",
}: Props) {
  const router = useRouter();
  const [open, setOpen] = useState(false);

  const grouped = useMemo(() => {
    const map: Record<TaskStatus, Task[]> = {
      todo: [],
      in_progress: [],
      done: [],
    };
    for (const t of tasks) map[t.status].push(t);
    return map;
  }, [tasks]);

  return (
    <div>
      <div className="mb-4 flex items-center justify-end">
        <button
          onClick={() => setOpen(true)}
          className="rounded-md bg-brand-600 px-3 py-1.5 text-sm font-medium text-white hover:bg-brand-700"
        >
          {newTaskLabel}
        </button>
      </div>

      {tasks.length === 0 && emptyMessage && (
        <p className="mb-4 rounded-md border border-dashed border-slate-300 bg-white px-4 py-6 text-center text-sm text-slate-500">
          {emptyMessage}
        </p>
      )}

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {COLUMNS.map((col) => (
          <div
            key={col.key}
            className="rounded-lg border border-slate-200 bg-white"
          >
            <div className="flex items-center justify-between border-b border-slate-100 px-4 py-3">
              <h3 className="text-sm font-semibold text-slate-700">
                {col.label}
              </h3>
              <span className="text-xs text-slate-500">
                {grouped[col.key].length}
              </span>
            </div>
            <div className="space-y-2 p-3">
              {grouped[col.key].length === 0 ? (
                <p className="px-1 py-4 text-center text-xs text-slate-400">
                  No tasks
                </p>
              ) : (
                grouped[col.key].map((t) => (
                  <TaskCard
                    key={t.id}
                    task={t}
                    users={users}
                    showProject={showProjectBadge}
                    onChange={() => router.refresh()}
                  />
                ))
              )}
            </div>
          </div>
        ))}
      </div>

      {open && (
        <TaskFormModal
          users={users}
          defaults={defaults}
          onClose={() => setOpen(false)}
          onCreated={() => {
            setOpen(false);
            router.refresh();
          }}
        />
      )}
    </div>
  );
}
