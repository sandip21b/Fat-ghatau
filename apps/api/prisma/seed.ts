import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();

const SEED_PLANS = [
  {
    name: "Balanced 1500 kcal",
    description:
      "A well-rounded meal plan aimed at moderate weight loss with even macro distribution.",
    totalCalories: 1500,
    meals: [
      {
        type: "BREAKFAST",
        items: [
          { name: "Oatmeal with berries", calories: 320 },
          { name: "Black coffee", calories: 5 },
        ],
      },
      {
        type: "LUNCH",
        items: [
          { name: "Grilled chicken salad", calories: 450 },
          { name: "Apple", calories: 95 },
        ],
      },
      {
        type: "DINNER",
        items: [
          { name: "Baked salmon, brown rice, broccoli", calories: 520 },
        ],
      },
      {
        type: "SNACK",
        items: [{ name: "Greek yogurt + nuts", calories: 110 }],
      },
    ],
  },
  {
    name: "High-Protein 1800 kcal",
    description:
      "Higher protein targets to preserve muscle while losing fat. Ideal for active individuals.",
    totalCalories: 1800,
    meals: [
      {
        type: "BREAKFAST",
        items: [
          { name: "Egg-white omelette + toast", calories: 380 },
          { name: "Protein shake", calories: 150 },
        ],
      },
      {
        type: "LUNCH",
        items: [
          { name: "Turkey wrap with veggies", calories: 520 },
        ],
      },
      {
        type: "DINNER",
        items: [
          { name: "Lean steak, sweet potato, asparagus", calories: 620 },
        ],
      },
      {
        type: "SNACK",
        items: [{ name: "Cottage cheese + pineapple", calories: 130 }],
      },
    ],
  },
  {
    name: "Mediterranean 1600 kcal",
    description:
      "Olive oil, fish, whole grains and vegetables. Heart-friendly and satiating.",
    totalCalories: 1600,
    meals: [
      {
        type: "BREAKFAST",
        items: [
          { name: "Greek yogurt, honey, walnuts", calories: 350 },
        ],
      },
      {
        type: "LUNCH",
        items: [
          { name: "Tuna & chickpea salad", calories: 480 },
        ],
      },
      {
        type: "DINNER",
        items: [
          { name: "Whole-wheat pasta with olive oil + sardines", calories: 600 },
        ],
      },
      {
        type: "SNACK",
        items: [{ name: "Hummus + carrot sticks", calories: 170 }],
      },
    ],
  },
  {
    name: "Plant-Based 1500 kcal",
    description:
      "Vegan meal plan with complete protein from legumes, tofu and grains.",
    totalCalories: 1500,
    meals: [
      {
        type: "BREAKFAST",
        items: [{ name: "Tofu scramble + whole-grain toast", calories: 380 }],
      },
      {
        type: "LUNCH",
        items: [{ name: "Lentil soup + side salad", calories: 460 }],
      },
      {
        type: "DINNER",
        items: [{ name: "Tempeh stir-fry with quinoa", calories: 540 }],
      },
      {
        type: "SNACK",
        items: [{ name: "Edamame", calories: 120 }],
      },
    ],
  },
  {
    name: "Low-Carb 1400 kcal",
    description:
      "Reduced carbohydrate intake. Good for individuals with insulin sensitivity goals.",
    totalCalories: 1400,
    meals: [
      {
        type: "BREAKFAST",
        items: [{ name: "Spinach & feta omelette", calories: 340 }],
      },
      {
        type: "LUNCH",
        items: [{ name: "Chicken caesar (no croutons)", calories: 440 }],
      },
      {
        type: "DINNER",
        items: [{ name: "Beef stir-fry with cauliflower rice", calories: 520 }],
      },
      {
        type: "SNACK",
        items: [{ name: "Cheese cubes + olives", calories: 100 }],
      },
    ],
  },
];

async function main() {
  console.log("Seeding diet plans…");
  for (const plan of SEED_PLANS) {
    const existing = await prisma.dietPlan.findFirst({
      where: { name: plan.name, isPublic: true, userId: null },
    });
    if (existing) {
      await prisma.dietPlan.update({
        where: { id: existing.id },
        data: {
          description: plan.description,
          totalCalories: plan.totalCalories,
          meals: plan.meals,
        },
      });
    } else {
      await prisma.dietPlan.create({
        data: {
          name: plan.name,
          description: plan.description,
          totalCalories: plan.totalCalories,
          meals: plan.meals,
          isPublic: true,
        },
      });
    }
  }
  console.log(`✓ Seeded ${SEED_PLANS.length} public diet plans`);
}

main()
  .then(() => prisma.$disconnect())
  .catch(async (err) => {
    console.error(err);
    await prisma.$disconnect();
    process.exit(1);
  });
