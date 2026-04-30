export type TaskStatus = "todo" | "in_progress" | "done";
export type TaskPriority = "low" | "medium" | "high";
export type TaskVisibility = "team" | "private";

export interface UserSummary {
  id: string;
  name: string;
  email?: string;
}

export interface ProjectSummary {
  id: string;
  name: string;
  description: string | null;
  status: string;
  ownerId: string;
  owner?: { id: string; name: string };
  createdAt: string;
  updatedAt: string;
  taskCount?: number;
  doneCount?: number;
}

export interface Task {
  id: string;
  title: string;
  description: string | null;
  status: TaskStatus;
  priority: TaskPriority;
  visibility: TaskVisibility;
  dueDate: string | null;
  projectId: string | null;
  project?: { id: string; name: string } | null;
  creatorId: string;
  creator?: { id: string; name: string };
  assigneeId: string | null;
  assignee?: { id: string; name: string } | null;
  createdAt: string;
  updatedAt: string;
}
