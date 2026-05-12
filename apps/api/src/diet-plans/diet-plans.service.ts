import { ForbiddenException, Injectable, NotFoundException } from "@nestjs/common";
import type { DietPlanInput } from "@trimtrack/shared";
import { PrismaService } from "../prisma/prisma.service";

@Injectable()
export class DietPlansService {
  constructor(private prisma: PrismaService) {}

  list(userId: string) {
    return this.prisma.dietPlan.findMany({
      where: { OR: [{ isPublic: true }, { userId }] },
      orderBy: [{ isPublic: "desc" }, { name: "asc" }],
    });
  }

  async create(userId: string, input: DietPlanInput) {
    const totalCalories = input.meals.reduce(
      (s, m) => s + m.items.reduce((s2, i) => s2 + i.calories, 0),
      0,
    );
    return this.prisma.dietPlan.create({
      data: {
        userId,
        name: input.name,
        description: input.description,
        meals: input.meals,
        totalCalories,
        isPublic: false,
      },
    });
  }

  async activate(userId: string, planId: string) {
    const plan = await this.prisma.dietPlan.findUnique({
      where: { id: planId },
    });
    if (!plan) throw new NotFoundException();
    if (!plan.isPublic && plan.userId !== userId) {
      throw new ForbiddenException();
    }
    return this.prisma.activeDietPlan.upsert({
      where: { userId },
      create: { userId, dietPlanId: planId },
      update: { dietPlanId: planId, activatedAt: new Date() },
      include: { dietPlan: true },
    });
  }

  active(userId: string) {
    return this.prisma.activeDietPlan.findUnique({
      where: { userId },
      include: { dietPlan: true },
    });
  }

  async deactivate(userId: string) {
    await this.prisma.activeDietPlan
      .delete({ where: { userId } })
      .catch(() => undefined);
  }
}
