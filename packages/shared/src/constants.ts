export const ACTIVITY_FACTORS = {
  SEDENTARY: 1.2,
  LIGHTLY_ACTIVE: 1.375,
  MODERATELY_ACTIVE: 1.55,
  VERY_ACTIVE: 1.725,
  EXTRA_ACTIVE: 1.9,
} as const;

export type ActivityLevel = keyof typeof ACTIVITY_FACTORS;

export const GENDERS = ["MALE", "FEMALE", "OTHER"] as const;
export type Gender = (typeof GENDERS)[number];

export const MEAL_TYPES = ["BREAKFAST", "LUNCH", "DINNER", "SNACK"] as const;
export type MealType = (typeof MEAL_TYPES)[number];

export const REMINDER_TYPES = [
  "WATER",
  "BREAKFAST",
  "LUNCH",
  "DINNER",
  "SNACK",
] as const;
export type ReminderType = (typeof REMINDER_TYPES)[number];

export const DEFAULT_WATER_GOAL_ML = 2000;
export const WEIGHT_LOSS_DEFICIT_KCAL = 500;
export const MIN_DAILY_CALORIES = 1200;

export const BMI_CATEGORIES = {
  UNDERWEIGHT: { max: 18.5, label: "Underweight" },
  NORMAL: { max: 25, label: "Normal" },
  OVERWEIGHT: { max: 30, label: "Overweight" },
  OBESE: { max: Infinity, label: "Obese" },
} as const;
export type BmiCategory = keyof typeof BMI_CATEGORIES;
