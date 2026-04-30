"use client";

import { useState } from "react";
import type { Task, TaskStatus, UserSummary } from "@/lib/types";

const STATUS_LABEL: Record<TaskStatus, string> = {
  todo: "To do",
  in_progress: "In progress",
  done: "Done",
};

const PRIORITY_STYLES: Record<string, string> = {
  low: "bg-slate-100 text-slate-600",
  medium: "bg-amber-100 text-amber-700",
  high: "bg-red-100 text-red-700",
};

interface Props {
  task: Task;
  users: UserSummary[];
  showProject?: boolean;
  onChange?: () => void;
}

export default function TaskCard({ task, users, showProject, onChange }: Props) {
  const [busy, setBusy] = useState(false);
  const [expanded, setExpanded] = useState(false);

  async function patch(body: Record<string, unknown>) {
    setBusy(true);
    const res = await fetch(`/api/tasks/${task.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    });
    setBusy(false);
    if (res.ok) onChange?.();
  }

  async function destroy() {
    if (!confirm(`Delete "${task.title}"?`)) return;
    setBusy(true);
    const res = await fetch(`/api/tasks/${task.id}`, { method: "DELETE" });
    setBusy(false);
    if (res.ok) onChange?.();
  }

  const due = task.dueDate ? new Date(task.dueDate) : null;
  const overdue = due && task.status !== "done" && due.getTime() < Date.now();

  return (
    <div className="rounded-md border border-slate-200 p-3 text-sm hover:border-slate-300">
      <div className="flex items-start justify-between gap-2">
        <button
          onClick={() => setExpanded((v) => !v)}
          className="flex-1 text-left font-medium text-slate-800 hover:text-brand-700"
        >
          {task.title}
        </button>
        {task.visibility === "private" && (
          <span className="rounded bg-slate-100 px-1.5 py-0.5 text-[10px] font-medium uppercase tracking-wide text-slate-500">
            private
          </span>
        )}
      </div>

      <div className="mt-2 flex flex-wrap items-center gap-2 text-xs">
        <span
          className={`rounded px-1.5 py-0.5 font-medium ${PRIORITY_STYLES[task.priority] ?? ""}`}
        >
          {task.priority}
        </span>
        {task.assignee && (
          <span className="text-slate-500">@{task.assignee.name}</span>
        )}
        {due && (
          <span className={overdue ? "text-red-600" : "text-slate-500"}>
            {due.toLocaleDateString()}
          </span>
        )}
        {showProject && task.project && (
          <span className="rounded bg-brand-50 px-1.5 py-0.5 text-brand-700">
            {task.project.name}
          </span>
        )}
      </div>

      {expanded && (
        <div className="mt-3 space-y-3 border-t border-slate-100 pt-3">
          {task.description && (
            <p className="whitespace-pre-wrap text-xs text-slate-600">
              {task.description}
            </p>
          )}
          <div className="flex flex-wrap gap-2">
            <select
              disabled={busy}
              value={task.status}
              onChange={(e) => patch({ status: e.target.value })}
              className="rounded border border-slate-300 px-2 py-1 text-xs"
            >
              {(Object.keys(STATUS_LABEL) as TaskStatus[]).map((s) => (
                <option key={s} value={s}>
                  {STATUS_LABEL[s]}
                </option>
              ))}
            </select>
            <select
              disabled={busy}
              value={task.assigneeId ?? ""}
              onChange={(e) =>
                patch({ assigneeId: e.target.value || null })
              }
              className="rounded border border-slate-300 px-2 py-1 text-xs"
            >
              <option value="">Unassigned</option>
              {users.map((u) => (
                <option key={u.id} value={u.id}>
                  {u.name}
                </option>
              ))}
            </select>
            <select
              disabled={busy}
              value={task.priority}
              onChange={(e) => patch({ priority: e.target.value })}
              className="rounded border border-slate-300 px-2 py-1 text-xs"
            >
              <option value="low">low</option>
              <option value="medium">medium</option>
              <option value="high">high</option>
            </select>
            <button
              onClick={destroy}
              disabled={busy}
              className="ml-auto text-xs text-red-600 hover:underline"
            >
              Delete
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
