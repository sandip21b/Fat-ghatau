import { Injectable } from "@nestjs/common";
import type { WeightEntryInput } from "@trimtrack/shared";
import { PrismaService } from "../prisma/prisma.service";
import { parseDateOnly } from "../common/date.util";

@Injectable()
export class WeightService {
  constructor(private prisma: PrismaService) {}

  async create(userId: string, input: WeightEntryInput) {
    const recordedOn = parseDateOnly(input.recordedOn);
    const entry = await this.prisma.weightEntry.create({
      data: { userId, weightKg: input.weightKg, recordedOn },
    });
    // Update the profile's current weight to reflect the latest log
    await this.prisma.profile
      .update({
        where: { userId },
        data: { weightKg: input.weightKg },
      })
      .catch(() => undefined);
    return entry;
  }

  history(userId: string, days = 30) {
    const since = new Date();
    since.setUTCDate(since.getUTCDate() - (days - 1));
    since.setUTCHours(0, 0, 0, 0);
    return this.prisma.weightEntry.findMany({
      where: { userId, recordedOn: { gte: since } },
      orderBy: { recordedOn: "asc" },
    });
  }
}
