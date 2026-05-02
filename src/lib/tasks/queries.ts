import { prisma } from "@/lib/prisma";
import type { Task } from "@/generated/prisma/client";

export async function getAllTasks(): Promise<Task[]> {
  return prisma.task.findMany({
    orderBy: { createdAt: "desc" },
  });
}
