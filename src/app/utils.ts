import { MEAL_TYPES, MealType } from './models/nutrition.models';

const canonicalMealMap = new Map(MEAL_TYPES.map((meal) => [meal.toLowerCase(), meal]));

export function parseSheetId(sheetUrl: string): string | null {
  const match = sheetUrl.match(/\/spreadsheets\/d\/([a-zA-Z0-9-_]+)/);
  return match?.[1] ?? null;
}

export function formatBerlinToday(): string {
  return formatDateBerlin(new Date());
}

export function formatDateBerlin(date: Date): string {
  const formatter = new Intl.DateTimeFormat('en-GB', {
    timeZone: 'Europe/Berlin',
    day: '2-digit',
    month: '2-digit',
    year: 'numeric'
  });
  return formatter.format(date).replace(/\//g, '.');
}

export function normalizeSheetDate(value: unknown): string {
  if (typeof value === 'number') {
    return '';
  }

  const raw = String(value ?? '').trim();
  if (!raw) {
    return '';
  }

  const parts = raw.split(/[.\-/]/).map((part) => part.trim()).filter(Boolean);
  if (parts.length !== 3) {
    return raw;
  }

  const [day, month, year] = parts;
  if (!/^\d+$/.test(day) || !/^\d+$/.test(month) || !/^\d+$/.test(year)) {
    return raw;
  }

  return `${day.padStart(2, '0')}.${month.padStart(2, '0')}.${year.padStart(4, '0')}`;
}

export function parseNumber(value: unknown): number {
  if (typeof value === 'number' && Number.isFinite(value)) {
    return value;
  }

  const raw = String(value ?? '').trim();
  if (!raw) {
    return 0;
  }

  const cleaned = raw.replace(/\s/g, '').replace(',', '.');
  const parsed = Number.parseFloat(cleaned);
  return Number.isFinite(parsed) ? parsed : 0;
}

export function normalizeMealType(value: unknown): MealType | null {
  const raw = String(value ?? '').trim().toLowerCase();
  return canonicalMealMap.get(raw) ?? null;
}

export function normalizeCarbsCategory(value: unknown): 'Low' | 'Medium' | 'High' | null {
  const normalized = String(value ?? '').trim().toLowerCase();
  if (normalized === 'low') return 'Low';
  if (normalized === 'medium') return 'Medium';
  if (normalized === 'high') return 'High';
  return null;
}

export function formatTimestamp(date: Date): string {
  return new Intl.DateTimeFormat('en-GB', {
    timeZone: 'Europe/Berlin',
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit'
  }).format(date).replace(',', '');
}

export function shiftDay(day: string, deltaDays: number): string {
  const normalized = normalizeSheetDate(day);
  const [d, m, y] = normalized.split('.').map((v) => Number.parseInt(v, 10));
  if (!Number.isFinite(d) || !Number.isFinite(m) || !Number.isFinite(y)) {
    return normalized;
  }

  const date = new Date(Date.UTC(y, m - 1, d, 12, 0, 0));
  date.setUTCDate(date.getUTCDate() + deltaDays);
  return formatDateBerlin(date);
}
