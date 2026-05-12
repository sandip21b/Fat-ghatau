import { ForbiddenException, Injectable, NotFoundException } from "@nestjs/common";
import type { WaterLogInput } from "@trimtrack/shared";
import { PrismaService } from "../prisma/prisma.service";
import { parseDateOnly } from "../common/date.util";

@Injectable()
export class WaterService {
  constructor(private prisma: PrismaService) {}

  list(userId: string, date: string) {
    return this.prisma.waterLog.findMany({
      where: { userId, date: parseDateOnly(date) },
      orderBy: { loggedAt: "asc" },
    });
  }

  create(userId: string, input: WaterLogInput) {
    return this.prisma.waterLog.create({
      data: {
        userId,
        date: parseDateOnly(input.date),
        amountMl: input.amountMl,
      },
    });
  }

  async remove(userId: string, id: string) {
    const row = await this.prisma.waterLog.findUnique({ where: { id } });
    if (!row) throw new NotFoundException();
    if (row.userId !== userId) throw new ForbiddenException();
    await this.prisma.waterLog.delete({ where: { id } });
  }

  async dailyTotal(userId: string, date: string): Promise<number> {
    const rows = await this.prisma.waterLog.findMany({
      where: { userId, date: parseDateOnly(date) },
      select: { amountMl: true },
    });
    return (rows as Array<{ amountMl: number }>).reduce<number>(
      (sum, r) => sum + r.amountMl,
      0,
    );
  }
}
