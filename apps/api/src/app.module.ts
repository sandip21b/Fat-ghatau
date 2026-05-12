import { Module } from "@nestjs/common";
import { ThrottlerModule } from "@nestjs/throttler";
import { PrismaModule } from "./prisma/prisma.module";
import { AuthModule } from "./auth/auth.module";
import { ProfileModule } from "./profile/profile.module";
import { MetricsModule } from "./metrics/metrics.module";
import { FoodModule } from "./food/food.module";
import { WaterModule } from "./water/water.module";
import { StepsModule } from "./steps/steps.module";
import { WeightModule } from "./weight/weight.module";
import { DietPlansModule } from "./diet-plans/diet-plans.module";
import { RemindersModule } from "./reminders/reminders.module";
import { DashboardModule } from "./dashboard/dashboard.module";

@Module({
  imports: [
    ThrottlerModule.forRoot([
      {
        ttl: 60_000,
        limit: 100, // global default
      },
    ]),
    PrismaModule,
    AuthModule,
    ProfileModule,
    MetricsModule,
    FoodModule,
    WaterModule,
    StepsModule,
    WeightModule,
    DietPlansModule,
    RemindersModule,
    DashboardModule,
  ],
})
export class AppModule {}
