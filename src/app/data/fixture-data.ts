import { MealLogRow, MealPlanRow } from '../models/nutrition.models';
import { formatBerlinToday } from '../utils';

export function buildFixtureRows(): { mealLog: MealLogRow[]; mealPlan: MealPlanRow[] } {
  const day = formatBerlinToday();

  const mealPlan: MealPlanRow[] = [
    { day, meal: 'Breakfast', calories: 450, carbsCategory: 'Medium', suggestions: 'Oats + berries + whey' },
    { day, meal: 'Morning Snack', calories: 200, carbsCategory: 'Low', suggestions: 'Greek yogurt + walnuts' },
    { day, meal: 'Lunch', calories: 650, carbsCategory: 'High', suggestions: 'Rice bowl with lean protein' },
    { day, meal: 'Afternoon Snack', calories: 220, carbsCategory: 'Low', suggestions: 'Fruit + cottage cheese' },
    { day, meal: 'Dinner', calories: 600, carbsCategory: 'Medium', suggestions: 'Salmon, potatoes, salad' },
    { day, meal: 'Evening Snack', calories: 180, carbsCategory: 'Low', suggestions: 'Skyr with chia seeds' },
    { day, meal: 'Training', calories: 280, carbsCategory: 'High', suggestions: 'Carb drink around workout' }
  ];

  const mealLog: MealLogRow[] = [
    { day, meal: 'Breakfast', item: 'Oats', calories: 410, carbs: 56, fat: 9, protein: 25, fiber: 8 },
    { day, meal: 'Morning Snack', item: 'Yogurt', calories: 180, carbs: 12, fat: 5, protein: 18, fiber: 1 },
    { day, meal: 'Lunch', item: 'Rice Bowl', calories: 620, carbs: 78, fat: 18, protein: 41, fiber: 6 },
    { day, meal: 'Afternoon Snack', item: 'Apple', calories: 120, carbs: 24, fat: 0, protein: 0, fiber: 4 },
    { day, meal: 'Dinner', item: 'Salmon', calories: 580, carbs: 28, fat: 24, protein: 47, fiber: 5 },
    { day, meal: 'Training', item: 'Intra Workout Drink', calories: 140, carbs: 30, fat: 0, protein: 0, fiber: 0 }
  ];

  return { mealLog, mealPlan };
}
