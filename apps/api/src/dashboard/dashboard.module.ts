import { Module } from "@nestjs/common";
import { DashboardController } from "./dashboard.controller";
import { DashboardService } from "./dashboard.service";
import { MetricsModule } from "../metrics/metrics.module";
import { FoodModule } from "../food/food.module";
import { WaterModule } from "../water/water.module";
import { StepsModule } from "../steps/steps.module";
import { WeightModule } from "../weight/weight.module";
import { DietPlansModule } from "../diet-plans/diet-plans.module";

@Module({
  imports: [
    MetricsModule,
    FoodModule,
    WaterModule,
    StepsModule,
    WeightModule,
    DietPlansModule,
  ],
  controllers: [DashboardController],
  providers: [DashboardService],
})
export class DashboardModule {}
