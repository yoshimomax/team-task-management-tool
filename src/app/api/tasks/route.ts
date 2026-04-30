import { NextRequest, NextResponse } from "next/server";
import { Prisma } from "@prisma/client";
import { z } from "zod";
import { prisma } from "@/lib/db";
import { requireUser } from "@/lib/auth";
import { handleApiError } from "@/lib/api";
import { visibleTaskWhere } from "@/lib/visibility";

const STATUSES = ["todo", "in_progress", "done"] as const;
const PRIORITIES = ["low", "medium", "high"] as const;
const VISIBILITIES = ["team", "private"] as const;

const createSchema = z.object({
  title: z.string().min(1).max(200),
  description: z.string().max(4000).optional(),
  status: z.enum(STATUSES).optional(),
  priority: z.enum(PRIORITIES).optional(),
  visibility: z.enum(VISIBILITIES).optional(),
  dueDate: z.string().datetime().optional().nullable(),
  projectId: z.string().nullable().optional(),
  assigneeId: z.string().nullable().optional(),
});

export async function GET(req: NextRequest) {
  try {
    const user = await requireUser();
    const { searchParams } = new URL(req.url);
    const scope = searchParams.get("scope"); // "mine" | "team" | undefined
    const projectId = searchParams.get("projectId");
    const status = searchParams.get("status");

    const filters: Prisma.TaskWhereInput[] = [];
    if (scope === "mine") filters.push({ assigneeId: user.id });
    else if (scope === "team") filters.push({ visibility: "team" });
    if (projectId === "null") filters.push({ projectId: null });
    else if (projectId) filters.push({ projectId });
    if (status && (STATUSES as readonly string[]).includes(status)) {
      filters.push({ status });
    }

    const tasks = await prisma.task.findMany({
      where: { AND: [visibleTaskWhere(user.id), ...filters] },
      orderBy: [{ status: "asc" }, { updatedAt: "desc" }],
      include: {
        assignee: { select: { id: true, name: true } },
        creator: { select: { id: true, name: true } },
        project: { select: { id: true, name: true } },
      },
    });

    return NextResponse.json({ tasks });
  } catch (err) {
    return handleApiError(err);
  }
}

export async function POST(req: NextRequest) {
  try {
    const user = await requireUser();
    const data = createSchema.parse(await req.json());
    const task = await prisma.task.create({
      data: {
        title: data.title,
        description: data.description,
        status: data.status ?? "todo",
        priority: data.priority ?? "medium",
        visibility: data.visibility ?? "team",
        dueDate: data.dueDate ? new Date(data.dueDate) : null,
        projectId: data.projectId ?? null,
        assigneeId: data.assigneeId ?? null,
        creatorId: user.id,
      },
      include: {
        assignee: { select: { id: true, name: true } },
        creator: { select: { id: true, name: true } },
        project: { select: { id: true, name: true } },
      },
    });
    return NextResponse.json({ task });
  } catch (err) {
    return handleApiError(err);
  }
}
