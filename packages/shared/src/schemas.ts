import { z } from "zod";
import { GENDERS, MEAL_TYPES, REMINDER_TYPES } from "./constants";

// ---------- Auth ----------
export const registerSchema = z.object({
  email: z.string().email().max(254).toLowerCase().trim(),
  password: z
    .string()
    .min(8, "Password must be at least 8 characters")
    .max(128)
    .regex(/[A-Z]/, "Must contain an uppercase letter")
    .regex(/[a-z]/, "Must contain a lowercase letter")
    .regex(/[0-9]/, "Must contain a number"),
});
export type RegisterInput = z.infer<typeof registerSchema>;

export const loginSchema = z.object({
  email: z.string().email().toLowerCase().trim(),
  password: z.string().min(1).max(128),
});
export type LoginInput = z.infer<typeof loginSchema>;

// ---------- Profile ----------
export const activityLevelSchema = z.enum([
  "SEDENTARY",
  "LIGHTLY_ACTIVE",
  "MODERATELY_ACTIVE",
  "VERY_ACTIVE",
  "EXTRA_ACTIVE",
]);

export const profileSchema = z.object({
  name: z.string().min(1).max(80).trim(),
  age: z.number().int().min(13).max(120),
  gender: z.enum(GENDERS),
  heightCm: z.number().min(50).max(272),
  weightKg: z.number().min(20).max(500),
  goalWeightKg: z.number().min(20).max(500),
  activityLevel: activityLevelSchema,
});
export type ProfileInput = z.infer<typeof profileSchema>;

// ---------- Food ----------
export const mealTypeSchema = z.enum(MEAL_TYPES);

export const foodEntrySchema = z.object({
  date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  mealType: mealTypeSchema,
  foodName: z.string().min(1).max(120).trim(),
  quantity: z.number().positive().max(1000),
  unit: z.string().min(1).max(20).default("serving"),
  calories: z.number().int().min(0).max(20000),
  proteinG: z.number().min(0).max(1000).optional(),
  carbsG: z.number().min(0).max(1000).optional(),
  fatG: z.number().min(0).max(1000).optional(),
});
export type FoodEntryInput = z.infer<typeof foodEntrySchema>;

export const foodScanSchema = z.object({
  barcode: z.string().optional(),
  imageUrl: z.string().url().optional(),
});
export type FoodScanInput = z.infer<typeof foodScanSchema>;

// ---------- Water ----------
export const waterLogSchema = z.object({
  date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  amountMl: z.number().int().min(1).max(10000),
});
export type WaterLogInput = z.infer<typeof waterLogSchema>;

// ---------- Steps ----------
export const stepLogSchema = z.object({
  date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  steps: z.number().int().min(0).max(200000),
});
export type StepLogInput = z.infer<typeof stepLogSchema>;

// ---------- Weight ----------
export const weightEntrySchema = z.object({
  recordedOn: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  weightKg: z.number().min(20).max(500),
});
export type WeightEntryInput = z.infer<typeof weightEntrySchema>;

// ---------- Diet plans ----------
export const dietPlanMealSchema = z.object({
  type: mealTypeSchema,
  items: z
    .array(
      z.object({
        name: z.string().min(1).max(120),
        calories: z.number().int().min(0).max(5000),
      }),
    )
    .min(1),
});
export type DietPlanMeal = z.infer<typeof dietPlanMealSchema>;

export const dietPlanSchema = z.object({
  name: z.string().min(1).max(80).trim(),
  description: z.string().min(1).max(2000),
  meals: z.array(dietPlanMealSchema).min(1).max(10),
});
export type DietPlanInput = z.infer<typeof dietPlanSchema>;

// ---------- Reminders ----------
export const reminderSchema = z.object({
  type: z.enum(REMINDER_TYPES),
  timeOfDay: z
    .string()
    .regex(/^([01]\d|2[0-3]):[0-5]\d$/, "Time must be HH:MM (24h)"),
  enabled: z.boolean().default(true),
});
export type ReminderInput = z.infer<typeof reminderSchema>;
