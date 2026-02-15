import { AppSettings } from './nutrition.models';

export const DEFAULT_SHEET_URL =
  'https://docs.google.com/spreadsheets/d/1mSEcjkZmZCshk2kx6EztOuNB6YyU9PCZZ4vJCyeIodA/edit?usp=sharing';

export const DEFAULT_SETTINGS: AppSettings = {
  sheetUrl: DEFAULT_SHEET_URL,
  googleApiKey: '',
  mealLogTab: 'Meal Log',
  mealPlanTab: 'Meal Plan',
  theme: 'light',
  carbsMaxScale: 150
};
