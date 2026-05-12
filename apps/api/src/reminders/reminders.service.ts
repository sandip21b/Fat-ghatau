import { ForbiddenException, Injectable, NotFoundException } from "@nestjs/common";
import type { ReminderInput } from "@trimtrack/shared";
import { PrismaService } from "../prisma/prisma.service";

@Injectable()
export class RemindersService {
  constructor(private prisma: PrismaService) {}

  list(userId: string) {
    return this.prisma.reminder.findMany({
      where: { userId },
      orderBy: { timeOfDay: "asc" },
    });
  }

  create(userId: string, input: ReminderInput) {
    return this.prisma.reminder.create({
      data: {
        userId,
        type: input.type,
        timeOfDay: input.timeOfDay,
        enabled: input.enabled ?? true,
      },
    });
  }

  async update(userId: string, id: string, input: Partial<ReminderInput>) {
    const row = await this.prisma.reminder.findUnique({ where: { id } });
    if (!row) throw new NotFoundException();
    if (row.userId !== userId) throw new ForbiddenException();
    return this.prisma.reminder.update({
      where: { id },
      data: {
        ...(input.type && { type: input.type }),
        ...(input.timeOfDay && { timeOfDay: input.timeOfDay }),
        ...(input.enabled !== undefined && { enabled: input.enabled }),
      },
    });
  }

  async remove(userId: string, id: string) {
    const row = await this.prisma.reminder.findUnique({ where: { id } });
    if (!row) throw new NotFoundException();
    if (row.userId !== userId) throw new ForbiddenException();
    await this.prisma.reminder.delete({ where: { id } });
  }
}
