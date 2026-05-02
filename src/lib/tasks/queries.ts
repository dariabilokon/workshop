import type { Task } from "@/generated/prisma/client";
import { getPrisma } from "@/lib/prisma";

export async function getAllTasks(): Promise<Task[]> {
  return getPrisma().task.findMany({
    orderBy: { createdAt: "desc" },
  });
}
