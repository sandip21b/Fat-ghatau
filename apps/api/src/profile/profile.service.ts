import { Injectable } from "@nestjs/common";
import type { ProfileInput } from "@trimtrack/shared";
import { PrismaService } from "../prisma/prisma.service";
import { MetricsService } from "../metrics/metrics.service";

@Injectable()
export class ProfileService {
  constructor(
    private prisma: PrismaService,
    private metrics: MetricsService,
  ) {}

  async get(userId: string) {
    return this.prisma.profile.findUnique({ where: { userId } });
  }

  async upsert(userId: string, input: ProfileInput) {
    const cals = this.metrics.calcCalories(input);
    const data = {
      name: input.name,
      age: input.age,
      gender: input.gender,
      heightCm: input.heightCm,
      weightKg: input.weightKg,
      goalWeightKg: input.goalWeightKg,
      activityLevel: input.activityLevel,
      dailyCalorieTarget: cals.dailyCalorieTarget,
      proteinG: cals.proteinG,
      carbsG: cals.carbsG,
      fatG: cals.fatG,
    };
    const profile = await this.prisma.profile.upsert({
      where: { userId },
      create: { userId, ...data },
      update: data,
    });
    // Also append a weight entry so progress charts have data
    await this.prisma.weightEntry.create({
      data: {
        userId,
        weightKg: input.weightKg,
        recordedOn: new Date(new Date().toISOString().slice(0, 10)),
      },
    });
    return profile;
  }
}
