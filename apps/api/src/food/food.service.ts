import { ForbiddenException, Injectable, NotFoundException } from "@nestjs/common";
import type { FoodEntryInput } from "@trimtrack/shared";
import { PrismaService } from "../prisma/prisma.service";
import { parseDateOnly } from "../common/date.util";

type FoodTotals = {
  calories: number;
  proteinG: number;
  carbsG: number;
  fatG: number;
};

type FoodRow = {
  calories: number;
  proteinG: number | null;
  carbsG: number | null;
  fatG: number | null;
};

@Injectable()
export class FoodService {
  constructor(private prisma: PrismaService) {}

  list(userId: string, date: string) {
    return this.prisma.foodEntry.findMany({
      where: { userId, date: parseDateOnly(date) },
      orderBy: { createdAt: "asc" },
    });
  }

  create(userId: string, input: FoodEntryInput) {
    return this.prisma.foodEntry.create({
      data: {
        userId,
        date: parseDateOnly(input.date),
        mealType: input.mealType,
        foodName: input.foodName,
        quantity: input.quantity,
        unit: input.unit,
        calories: input.calories,
        proteinG: input.proteinG,
        carbsG: input.carbsG,
        fatG: input.fatG,
      },
    });
  }

  async update(userId: string, id: string, input: Partial<FoodEntryInput>) {
    const existing = await this.prisma.foodEntry.findUnique({ where: { id } });
    if (!existing) throw new NotFoundException();
    if (existing.userId !== userId) throw new ForbiddenException();
    return this.prisma.foodEntry.update({
      where: { id },
      data: {
        ...(input.mealType && { mealType: input.mealType }),
        ...(input.foodName && { foodName: input.foodName }),
        ...(input.quantity !== undefined && { quantity: input.quantity }),
        ...(input.unit && { unit: input.unit }),
        ...(input.calories !== undefined && { calories: input.calories }),
        ...(input.proteinG !== undefined && { proteinG: input.proteinG }),
        ...(input.carbsG !== undefined && { carbsG: input.carbsG }),
        ...(input.fatG !== undefined && { fatG: input.fatG }),
        ...(input.date && { date: parseDateOnly(input.date) }),
      },
    });
  }

  async remove(userId: string, id: string) {
    const existing = await this.prisma.foodEntry.findUnique({ where: { id } });
    if (!existing) throw new NotFoundException();
    if (existing.userId !== userId) throw new ForbiddenException();
    await this.prisma.foodEntry.delete({ where: { id } });
  }

  async dailyTotals(userId: string, date: string): Promise<FoodTotals> {
    const entries = await this.prisma.foodEntry.findMany({
      where: { userId, date: parseDateOnly(date) },
      select: { calories: true, proteinG: true, carbsG: true, fatG: true },
    });
    const initial: FoodTotals = { calories: 0, proteinG: 0, carbsG: 0, fatG: 0 };
    return (entries as FoodRow[]).reduce<FoodTotals>(
      (acc, e) => ({
        calories: acc.calories + e.calories,
        proteinG: acc.proteinG + (e.proteinG ?? 0),
        carbsG: acc.carbsG + (e.carbsG ?? 0),
        fatG: acc.fatG + (e.fatG ?? 0),
      }),
      initial,
    );
  }

  /** Mock food-scan endpoint — placeholder for future barcode/image integration. */
  scanMock(barcode?: string) {
    return {
      foodName: barcode ? `Scanned item ${barcode.slice(-4)}` : "Unknown food",
      calories: 200,
      proteinG: 8,
      carbsG: 24,
      fatG: 6,
      source: "mock",
    };
  }
}
