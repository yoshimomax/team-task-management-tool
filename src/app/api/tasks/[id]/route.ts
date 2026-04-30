import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/db";
import { requireUser } from "@/lib/auth";
import { handleApiError, jsonError } from "@/lib/api";
import { visibleTaskWhere } from "@/lib/visibility";

const STATUSES = ["todo", "in_progress", "done"] as const;
const PRIORITIES = ["low", "medium", "high"] as const;
const VISIBILITIES = ["team", "private"] as const;

const updateSchema = z.object({
  title: z.string().min(1).max(200).optional(),
  description: z.string().max(4000).nullable().optional(),
  status: z.enum(STATUSES).optional(),
  priority: z.enum(PRIORITIES).optional(),
  visibility: z.enum(VISIBILITIES).optional(),
  dueDate: z.string().datetime().nullable().optional(),
  projectId: z.string().nullable().optional(),
  assigneeId: z.string().nullable().optional(),
});

async function loadTaskForUser(taskId: string, userId: string) {
  const task = await prisma.task.findFirst({
    where: { id: taskId, AND: visibleTaskWhere(userId) },
  });
  return task;
}

function canMutate(
  task: { creatorId: string; assigneeId: string | null; visibility: string },
  userId: string
) {
  // Anyone on the team can update team tasks; private tasks only by the
  // creator or assignee.
  if (task.visibility === "team") return true;
  return task.creatorId === userId || task.assigneeId === userId;
}

export async function GET(
  _req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const user = await requireUser();
    const { id } = await params;
    const task = await prisma.task.findFirst({
      where: { id, AND: visibleTaskWhere(user.id) },
      include: {
        assignee: { select: { id: true, name: true } },
        creator: { select: { id: true, name: true } },
        project: { select: { id: true, name: true } },
      },
    });
    if (!task) return jsonError("Not found", 404);
    return NextResponse.json({ task });
  } catch (err) {
    return handleApiError(err);
  }
}

export async function PATCH(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const user = await requireUser();
    const { id } = await params;
    const existing = await loadTaskForUser(id, user.id);
    if (!existing) return jsonError("Not found", 404);
    if (!canMutate(existing, user.id)) return jsonError("Forbidden", 403);

    const data = updateSchema.parse(await req.json());
    const updated = await prisma.task.update({
      where: { id },
      data: {
        ...data,
        dueDate:
          data.dueDate === undefined
            ? undefined
            : data.dueDate === null
              ? null
              : new Date(data.dueDate),
      },
      include: {
        assignee: { select: { id: true, name: true } },
        creator: { select: { id: true, name: true } },
        project: { select: { id: true, name: true } },
      },
    });
    return NextResponse.json({ task: updated });
  } catch (err) {
    return handleApiError(err);
  }
}

export async function DELETE(
  _req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const user = await requireUser();
    const { id } = await params;
    const existing = await loadTaskForUser(id, user.id);
    if (!existing) return jsonError("Not found", 404);
    if (!canMutate(existing, user.id)) return jsonError("Forbidden", 403);
    await prisma.task.delete({ where: { id } });
    return NextResponse.json({ ok: true });
  } catch (err) {
    return handleApiError(err);
  }
}
