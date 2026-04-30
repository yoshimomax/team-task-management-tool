import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/db";
import { requireUser } from "@/lib/auth";
import { handleApiError } from "@/lib/api";

const createSchema = z.object({
  name: z.string().min(1).max(120),
  description: z.string().max(2000).optional(),
});

export async function GET() {
  try {
    await requireUser();
    const projects = await prisma.project.findMany({
      orderBy: { updatedAt: "desc" },
      include: {
        owner: { select: { id: true, name: true } },
        _count: { select: { tasks: true } },
      },
    });

    // Compute progress (done / total) per project for the dashboard view.
    const ids = projects.map((p) => p.id);
    const doneCounts = ids.length
      ? await prisma.task.groupBy({
          by: ["projectId"],
          where: { projectId: { in: ids }, status: "done" },
          _count: { _all: true },
        })
      : [];
    const doneByProject = new Map<string, number>();
    for (const row of doneCounts) {
      if (row.projectId) doneByProject.set(row.projectId, row._count._all);
    }

    return NextResponse.json({
      projects: projects.map((p) => ({
        ...p,
        doneCount: doneByProject.get(p.id) ?? 0,
        taskCount: p._count.tasks,
      })),
    });
  } catch (err) {
    return handleApiError(err);
  }
}

export async function POST(req: NextRequest) {
  try {
    const user = await requireUser();
    const data = createSchema.parse(await req.json());
    const project = await prisma.project.create({
      data: { ...data, ownerId: user.id },
    });
    return NextResponse.json({ project });
  } catch (err) {
    return handleApiError(err);
  }
}
