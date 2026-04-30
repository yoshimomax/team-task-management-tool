import { PrismaClient } from "@prisma/client";
import bcrypt from "bcryptjs";

const prisma = new PrismaClient();

async function main() {
  const passwordHash = await bcrypt.hash("password", 10);

  const alice = await prisma.user.upsert({
    where: { email: "alice@example.com" },
    update: {},
    create: { email: "alice@example.com", name: "Alice", passwordHash },
  });
  const bob = await prisma.user.upsert({
    where: { email: "bob@example.com" },
    update: {},
    create: { email: "bob@example.com", name: "Bob", passwordHash },
  });

  const project = await prisma.project.create({
    data: {
      name: "Sample Project",
      description: "Demo project to show how tasks group under a project.",
      ownerId: alice.id,
      tasks: {
        create: [
          {
            title: "Write spec",
            status: "done",
            priority: "high",
            creatorId: alice.id,
            assigneeId: alice.id,
          },
          {
            title: "Implement API",
            status: "in_progress",
            priority: "high",
            creatorId: alice.id,
            assigneeId: bob.id,
          },
          {
            title: "QA",
            status: "todo",
            priority: "medium",
            creatorId: alice.id,
          },
        ],
      },
    },
  });

  await prisma.task.createMany({
    data: [
      {
        title: "Daily standup notes",
        status: "todo",
        priority: "low",
        visibility: "team",
        creatorId: alice.id,
        assigneeId: alice.id,
      },
      {
        title: "(private) Read paper",
        status: "todo",
        priority: "low",
        visibility: "private",
        creatorId: bob.id,
        assigneeId: bob.id,
      },
    ],
  });

  console.log("Seeded:", { alice: alice.email, bob: bob.email, project: project.name });
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
