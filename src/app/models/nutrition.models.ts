export const MEAL_TYPES = [
  'Breakfast',
  'Morning Snack',
  'Lunch',
  'Afternoon Snack',
  'Dinner',
  'Evening Snack',
  'Training'
] as const;

export type MealType = (typeof MEAL_TYPES)[number];

export type ThemeMode = 'light' | 'dark';
export type DataAccessMode = 'direct' | 'lambda' | 'local';

export interface AppSettings {
  sheetUrl: string;
  googleApiKey: string;
  dataAccessMode: DataAccessMode;
  lambdaBaseUrl: string;
  localProxyBaseUrl: string;
  mealLogTab: string;
  mealPlanTab: string;
  theme: ThemeMode;
  carbsMaxScale: number;
}

export interface MealPlanRow {
  day: string;
  meal: MealType;
  calories: number;
  carbsCategory: 'Low' | 'Medium' | 'High' | null;
  suggestions?: string;
}

export interface MealLogRow {
  day: string;
  meal: MealType;
  item: string;
  calories: number;
  carbs: number;
  fat: number;
  protein: number;
  fiber: number;
}

export interface MealEntryDetail {
  item: string;
  calories: number;
  carbs: number;
  fat: number;
  protein: number;
  fiber: number;
}

export interface DailyMetrics {
  caloriesGoal: number;
  caloriesConsumed: number;
  proteinGoal: number;
  proteinConsumed: number;
  fiberGoal: number;
  fiberConsumed: number;
}

export interface MealMetrics {
  meal: MealType;
  carbsCategoryLabel: 'LCARB' | 'MCARB' | 'HCARB' | 'NO PLAN';
  carbsCategoryTone: 'green' | 'yellow' | 'red' | 'gray';
  caloriesGoal: number;
  caloriesConsumed: number;
  carbsConsumed: number;
  entriesCount: number;
  entries: MealEntryDetail[];
  suggestions: string;
}

export interface DashboardData {
  day: string;
  hasData: boolean;
  daily: DailyMetrics;
  meals: MealMetrics[];
}

export interface ConnectionTestResult {
  success: boolean;
  mode: 'public' | 'api-key' | 'fixture';
  access: DataAccessMode | 'fixture';
  mealLogRows: number;
  mealPlanRows: number;
  mealLogPreview?: Partial<MealLogRow>;
  mealPlanPreview?: Partial<MealPlanRow>;
  error?: string;
}
