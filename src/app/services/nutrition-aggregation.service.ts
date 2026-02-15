import { Injectable } from '@angular/core';
import {
  DashboardData,
  MealLogRow,
  MealMetrics,
  MealPlanRow,
  MEAL_TYPES,
  MealType
} from '../models/nutrition.models';

@Injectable({ providedIn: 'root' })
export class NutritionAggregationService {
  private static readonly PROTEIN_GOAL = 150;
  private static readonly FIBER_GOAL = 30;

  aggregateToday(day: string, mealLog: MealLogRow[], mealPlan: MealPlanRow[]): DashboardData {
    const todaysLog = mealLog.filter((row) => row.day === day);
    const todaysPlan = mealPlan.filter((row) => row.day === day);
    const hasData = todaysLog.length > 0 || todaysPlan.length > 0;

    const caloriesGoal = this.sum(todaysPlan.map((row) => row.calories));
    const caloriesConsumed = this.sum(todaysLog.map((row) => row.calories));
    const proteinConsumed = this.sum(todaysLog.map((row) => row.protein));
    const fiberConsumed = this.sum(todaysLog.map((row) => row.fiber));

    const meals = MEAL_TYPES.map((meal) => this.aggregateMeal(meal, todaysLog, todaysPlan));

    return {
      day,
      hasData,
      daily: {
        caloriesGoal,
        caloriesConsumed,
        proteinGoal: NutritionAggregationService.PROTEIN_GOAL,
        proteinConsumed,
        fiberGoal: NutritionAggregationService.FIBER_GOAL,
        fiberConsumed
      },
      meals
    };
  }

  private aggregateMeal(meal: MealType, logRows: MealLogRow[], planRows: MealPlanRow[]): MealMetrics {
    const perMealLog = logRows.filter((row) => row.meal === meal);
    const perMealPlan = planRows.filter((row) => row.meal === meal);

    const planCategory = perMealPlan.find((row) => !!row.carbsCategory)?.carbsCategory ?? null;
    const caloriesGoal = this.sum(perMealPlan.map((row) => row.calories));
    const caloriesConsumed = this.sum(perMealLog.map((row) => row.calories));
    const carbsConsumed = this.sum(perMealLog.map((row) => row.carbs));

    return {
      meal,
      carbsCategoryLabel: this.toCategoryLabel(planCategory),
      carbsCategoryTone: this.toCategoryTone(planCategory),
      caloriesGoal,
      caloriesConsumed,
      carbsConsumed,
      entriesCount: perMealLog.length,
      entries: perMealLog.map((row) => ({
        item: row.item,
        calories: row.calories,
        carbs: row.carbs,
        fat: row.fat,
        protein: row.protein,
        fiber: row.fiber
      })),
      suggestions: perMealPlan
        .map((row) => row.suggestions?.trim() ?? '')
        .filter((text) => !!text)
        .join('\n')
    };
  }

  private sum(values: number[]): number {
    return values.reduce((acc, current) => acc + current, 0);
  }

  private toCategoryLabel(category: MealPlanRow['carbsCategory']): MealMetrics['carbsCategoryLabel'] {
    if (category === 'Low') return 'LCARB';
    if (category === 'Medium') return 'MCARB';
    if (category === 'High') return 'HCARB';
    return 'NO PLAN';
  }

  private toCategoryTone(category: MealPlanRow['carbsCategory']): MealMetrics['carbsCategoryTone'] {
    if (category === 'Low') return 'green';
    if (category === 'Medium') return 'yellow';
    if (category === 'High') return 'red';
    return 'gray';
  }
}
