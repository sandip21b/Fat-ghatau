import { Injectable } from "@nestjs/common";
import { PrismaService } from "../prisma/prisma.service";
import { MetricsService } from "../metrics/metrics.service";
import { FoodService } from "../food/food.service";
import { WaterService } from "../water/water.service";
import { StepsService } from "../steps/steps.service";
import { WeightService } from "../weight/weight.service";
import { DietPlansService } from "../diet-plans/diet-plans.service";
import { DEFAULT_WATER_GOAL_ML } from "@trimtrack/shared";
import { todayUtc, formatDateOnly } from "../common/date.util";

@Injectable()
export class DashboardService {
  constructor(
    private prisma: PrismaService,
    private metrics: MetricsService,
    private food: FoodService,
    private water: WaterService,
    private steps: StepsService,
    private weight: WeightService,
    private plans: DietPlansService,
  ) {}

  async today(userId: string) {
    const date = formatDateOnly(todayUtc());
    const profile = await this.prisma.profile.findUnique({
      where: { userId },
    });
    if (!profile) {
      return { profileSetup: false };
    }

    const [bmi, calories, foodTotals, waterMl, stepRow, activePlan] =
      await Promise.all([
        Promise.resolve(this.metrics.calcBmi(profile.heightCm, profile.weightKg)),
        Promise.resolve(this.metrics.calcCalories(profile)),
        this.food.dailyTotals(userId, date),
        this.water.dailyTotal(userId, date),
        this.steps.forDate(userId, date),
        this.plans.active(userId),
      ]);

    return {
      profileSetup: true,
      date,
      name: profile.name,
      bmi,
      calorieGoal: calories.dailyCalorieTarget,
      macros: {
        proteinG: calories.proteinG,
        carbsG: calories.carbsG,
        fatG: calories.fatG,
      },
      consumed: foodTotals,
      remainingCalories: Math.max(
        calories.dailyCalorieTarget - foodTotals.calories,
        0,
      ),
      water: { totalMl: waterMl, goalMl: DEFAULT_WATER_GOAL_ML },
      steps: stepRow?.steps ?? 0,
      activePlan: activePlan
        ? {
            id: activePlan.dietPlan.id,
            name: activePlan.dietPlan.name,
            totalCalories: activePlan.dietPlan.totalCalories,
          }
        : null,
      profile: {
        weightKg: profile.weightKg,
        goalWeightKg: profile.goalWeightKg,
      },
    };
  }

  async historySummary(userId: string, days = 30) {
    const since = new Date();
    since.setUTCDate(since.getUTCDate() - (days - 1));
    since.setUTCHours(0, 0, 0, 0);

    const [weights, steps, foods] = await Promise.all([
      this.prisma.weightEntry.findMany({
        where: { userId, recordedOn: { gte: since } },
        orderBy: { recordedOn: "asc" },
        select: { recordedOn: true, weightKg: true },
      }),
      this.prisma.stepLog.findMany({
        where: { userId, date: { gte: since } },
        orderBy: { date: "asc" },
        select: { date: true, steps: true },
      }),
      this.prisma.foodEntry.findMany({
        where: { userId, date: { gte: since } },
        select: { date: true, calories: true },
      }),
    ]);

    // Aggregate food calories per day
    const caloriesByDay: Record<string, number> = {};
    for (const f of foods) {
      const k = formatDateOnly(f.date);
      caloriesByDay[k] = (caloriesByDay[k] ?? 0) + f.calories;
    }

    return {
      weight: weights.map((w: { recordedOn: Date; weightKg: number }) => ({
        date: formatDateOnly(w.recordedOn),
        weightKg: w.weightKg,
      })),
      steps: steps.map((s: { date: Date; steps: number }) => ({
        date: formatDateOnly(s.date),
        steps: s.steps,
      })),
      calories: Object.entries(caloriesByDay)
        .sort(([a], [b]) => a.localeCompare(b))
        .map(([date, calories]) => ({ date, calories })),
    };
  }
}
