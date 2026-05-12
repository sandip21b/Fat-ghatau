import { Injectable } from "@nestjs/common";
import type { StepLogInput } from "@trimtrack/shared";
import { PrismaService } from "../prisma/prisma.service";
import { parseDateOnly } from "../common/date.util";

@Injectable()
export class StepsService {
  constructor(private prisma: PrismaService) {}

  /** Upsert by (userId, date) so the user can update today's step count. */
  upsert(userId: string, input: StepLogInput) {
    const date = parseDateOnly(input.date);
    return this.prisma.stepLog.upsert({
      where: { userId_date: { userId, date } },
      create: { userId, date, steps: input.steps },
      update: { steps: input.steps },
    });
  }

  forDate(userId: string, date: string) {
    return this.prisma.stepLog.findUnique({
      where: { userId_date: { userId, date: parseDateOnly(date) } },
    });
  }

  history(userId: string, days = 7) {
    const since = new Date();
    since.setUTCDate(since.getUTCDate() - (days - 1));
    since.setUTCHours(0, 0, 0, 0);
    return this.prisma.stepLog.findMany({
      where: { userId, date: { gte: since } },
      orderBy: { date: "asc" },
    });
  }
}
