import Link from "next/link";
import { prisma } from "@/lib/db";
import { requireUser } from "@/lib/auth";
import NewProjectButton from "./NewProjectButton";

export const dynamic = "force-dynamic";

export default async function ProjectsPage() {
  await requireUser();
  const projects = await prisma.project.findMany({
    orderBy: { updatedAt: "desc" },
    include: {
      owner: { select: { id: true, name: true } },
      tasks: { select: { status: true } },
    },
  });

  return (
    <div className="space-y-6">
      <header className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-semibold">Projects</h1>
          <p className="text-sm text-slate-500">
            タスクの集合体としてプロジェクトを管理。
          </p>
        </div>
        <NewProjectButton />
      </header>

      {projects.length === 0 ? (
        <div className="rounded-lg border border-dashed border-slate-300 bg-white p-10 text-center text-sm text-slate-500">
          まだプロジェクトがありません。「+ New project」から作成してください。
        </div>
      ) : (
        <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {projects.map((p) => {
            const total = p.tasks.length;
            const done = p.tasks.filter((t) => t.status === "done").length;
            const pct = total ? Math.round((done / total) * 100) : 0;
            return (
              <li key={p.id}>
                <Link
                  href={`/projects/${p.id}`}
                  className="block rounded-lg border border-slate-200 bg-white p-4 transition hover:border-brand-300 hover:shadow-sm"
                >
                  <div className="flex items-start justify-between">
                    <h2 className="text-sm font-semibold text-slate-800">
                      {p.name}
                    </h2>
                    {p.status === "archived" && (
                      <span className="rounded bg-slate-100 px-1.5 py-0.5 text-[10px] uppercase text-slate-500">
                        archived
                      </span>
                    )}
                  </div>
                  {p.description && (
                    <p className="mt-1 line-clamp-2 text-xs text-slate-500">
                      {p.description}
                    </p>
                  )}
                  <div className="mt-3 flex items-center justify-between text-xs text-slate-500">
                    <span>Owner: {p.owner.name}</span>
                    <span>
                      {done}/{total} done
                    </span>
                  </div>
                  <div className="mt-2 h-1.5 rounded bg-slate-100">
                    <div
                      className="h-1.5 rounded bg-brand-500"
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                </Link>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
