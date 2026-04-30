import { Prisma } from "@prisma/client";

/**
 * A task is visible to a user if it is a team task, or if the user
 * is the creator/assignee of a private task.
 */
export function visibleTaskWhere(userId: string): Prisma.TaskWhereInput {
  return {
    OR: [
      { visibility: "team" },
      { visibility: "private", creatorId: userId },
      { visibility: "private", assigneeId: userId },
    ],
  };
}
