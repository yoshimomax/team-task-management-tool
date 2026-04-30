import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/db";
import { requireUser } from "@/lib/auth";
import { handleApiError, jsonError } from "@/lib/api";
import { visibleTaskWhere } from "@/lib/visibility";

const updateSchema = z.object({
  name: z.string().min(1).max(120).optional(),
  description: z.string().max(2000).nullable().optional(),
  status: z.enum(["active", "archived"]).optional(),
});

export async function GET(
  _req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const user = await requireUser();
    const { id } = await params;
    const project = await prisma.project.findUnique({
      where: { id },
      include: { owner: { select: { id: true, name: true } } },
    });
    if (!project) return jsonError("Not found", 404);

    const tasks = await prisma.task.findMany({
      where: { projectId: id, AND: visibleTaskWhere(user.id) },
      orderBy: [{ status: "asc" }, { updatedAt: "desc" }],
      include: {
        assignee: { select: { id: true, name: true } },
        creator: { select: { id: true, name: true } },
      },
    });

    return NextResponse.json({ project, tasks });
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
    const project = await prisma.project.findUnique({ where: { id } });
    if (!project) return jsonError("Not found", 404);
    if (project.ownerId !== user.id) return jsonError("Forbidden", 403);

    const data = updateSchema.parse(await req.json());
    const updated = await prisma.project.update({ where: { id }, data });
    return NextResponse.json({ project: updated });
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
    const project = await prisma.project.findUnique({ where: { id } });
    if (!project) return jsonError("Not found", 404);
    if (project.ownerId !== user.id) return jsonError("Forbidden", 403);
    await prisma.project.delete({ where: { id } });
    return NextResponse.json({ ok: true });
  } catch (err) {
    return handleApiError(err);
  }
}
