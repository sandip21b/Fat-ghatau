import { Injectable, NotFoundException } from "@nestjs/common";
import {
  ACTIVITY_FACTORS,
  BMI_CATEGORIES,
  MIN_DAILY_CALORIES,
  WEIGHT_LOSS_DEFICIT_KCAL,
  type ActivityLevel,
  type Gender,
} from "@trimtrack/shared";
import { PrismaService } from "../prisma/prisma.service";

export interface BmiResult {
  bmi: number;
  category: string;
}
export interface CalorieResult {
  bmr: number;
  tdee: number;
  dailyCalorieTarget: number;
  proteinG: number;
  carbsG: number;
  fatG: number;
}

@Injectable()
export class MetricsService {
  constructor(private prisma: PrismaService) {}

  /** BMI = kg / m^2 */
  calcBmi(heightCm: number, weightKg: number): BmiResult {
    const m = heightCm / 100;
    const bmi = +(weightKg / (m * m)).toFixed(1);
    let category = "Obese";
    if (bmi < BMI_CATEGORIES.UNDERWEIGHT.max) category = "Underweight";
    else if (bmi < BMI_CATEGORIES.NORMAL.max) category = "Normal";
    else if (bmi < BMI_CATEGORIES.OVERWEIGHT.max) category = "Overweight";
    return { bmi, category };
  }

  /**
   * Mifflin–St Jeor BMR + activity multiplier + weight-loss deficit if goal < current.
   * Macros: 30% protein, 40% carbs, 30% fat by default.
   */
  calcCalories(input: {
    age: number;
    gender: Gender;
    heightCm: number;
    weightKg: number;
    goalWeightKg: number;
    activityLevel: ActivityLevel;
  }): CalorieResult {
    let bmr =
      10 * input.weightKg +
      6.25 * input.heightCm -
      5 * input.age +
      (input.gender === "MALE" ? 5 : input.gender === "FEMALE" ? -161 : -78);
    bmr = Math.round(bmr);

    const factor = ACTIVITY_FACTORS[input.activityLevel];
    const tdee = Math.round(bmr * factor);

    const lossGoal = input.goalWeightKg < input.weightKg;
    let target = lossGoal ? tdee - WEIGHT_LOSS_DEFICIT_KCAL : tdee;
    if (target < MIN_DAILY_CALORIES) target = MIN_DAILY_CALORIES;

    // 30/40/30 macro split — protein/carbs/fat (g = kcal / kcal-per-g)
    const proteinG = Math.round((target * 0.3) / 4);
    const carbsG = Math.round((target * 0.4) / 4);
    const fatG = Math.round((target * 0.3) / 9);

    return {
      bmr,
      tdee,
      dailyCalorieTarget: target,
      proteinG,
      carbsG,
      fatG,
    };
  }

  async getBmiForUser(userId: string): Promise<BmiResult> {
    const p = await this.prisma.profile.findUnique({ where: { userId } });
    if (!p) throw new NotFoundException("Profile not set up yet");
    return this.calcBmi(p.heightCm, p.weightKg);
  }

  async getCaloriesForUser(userId: string): Promise<CalorieResult> {
    const p = await this.prisma.profile.findUnique({ where: { userId } });
    if (!p) throw new NotFoundException("Profile not set up yet");
    return this.calcCalories(p);
  }
}
