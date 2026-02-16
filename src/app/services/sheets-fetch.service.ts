import { Injectable } from '@angular/core';
import { environment } from '../../environments/environment';
import { buildFixtureRows } from '../data/fixture-data';
import {
  AppSettings,
  ConnectionTestResult,
  MealLogRow,
  MealPlanRow
} from '../models/nutrition.models';
import {
  normalizeCarbsCategory,
  normalizeMealType,
  normalizeSheetDate,
  parseNumber,
  parseSheetId
} from '../utils';

interface FetchOutput {
  mealLog: MealLogRow[];
  mealPlan: MealPlanRow[];
  mode: 'public' | 'api-key' | 'fixture';
}

interface ProxyReadResponse {
  mode: 'public' | 'api-key';
  mealLogRows: string[][];
  mealPlanRows: string[][];
}

@Injectable({ providedIn: 'root' })
export class SheetsFetchService {
  async fetchNutritionData(settings: AppSettings): Promise<FetchOutput> {
    if (environment.fixtureMode) {
      const fixtures = buildFixtureRows();
      return { ...fixtures, mode: 'fixture' };
    }

    if (settings.dataAccessMode === 'direct') {
      return this.fetchNutritionDataDirect(settings);
    }

    return this.fetchNutritionDataViaProxy(settings);
  }

  async testConnection(settings: AppSettings): Promise<ConnectionTestResult> {
    if (environment.fixtureMode) {
      const fixtures = buildFixtureRows();
      return {
        success: true,
        mode: 'fixture',
        access: 'fixture',
        mealLogRows: fixtures.mealLog.length,
        mealPlanRows: fixtures.mealPlan.length,
        mealLogPreview: fixtures.mealLog[0],
        mealPlanPreview: fixtures.mealPlan[0]
      };
    }

    if (settings.dataAccessMode === 'direct') {
      return this.testConnectionDirect(settings);
    }

    return this.testConnectionViaProxy(settings);
  }

  private async fetchNutritionDataDirect(settings: AppSettings): Promise<FetchOutput> {
    const sheetId = parseSheetId(settings.sheetUrl);
    if (!sheetId) {
      throw new Error('Invalid Google Sheet URL. Please update it in Settings.');
    }

    try {
      const [mealLogRows, mealPlanRows] = await Promise.all([
        this.fetchTabPublic(sheetId, settings.mealLogTab),
        this.fetchTabPublic(sheetId, settings.mealPlanTab)
      ]);

      return {
        mealLog: this.parseMealLogRows(mealLogRows),
        mealPlan: this.parseMealPlanRows(mealPlanRows),
        mode: 'public',
      };
    } catch (publicError) {
      if (!settings.googleApiKey.trim()) {
        throw new Error(
          `Public mode failed. Add a Google API key in Settings and test again. ${this.errorText(publicError)}`
        );
      }

      try {
        const [mealLogRows, mealPlanRows] = await Promise.all([
          this.fetchTabApi(sheetId, settings.mealLogTab, settings.googleApiKey),
          this.fetchTabApi(sheetId, settings.mealPlanTab, settings.googleApiKey)
        ]);

        return {
          mealLog: this.parseMealLogRows(mealLogRows),
          mealPlan: this.parseMealPlanRows(mealPlanRows),
          mode: 'api-key',
        };
      } catch (apiError) {
        throw new Error(
          `Both public and API-key mode failed. Public error: ${this.errorText(publicError)} API error: ${this.errorText(apiError)}`
        );
      }
    }
  }

  private async fetchNutritionDataViaProxy(settings: AppSettings): Promise<FetchOutput> {
    const response = await this.fetchProxyRead(settings, false);
    return {
      mealLog: this.parseMealLogRows(response.mealLogRows),
      mealPlan: this.parseMealPlanRows(response.mealPlanRows),
      mode: response.mode
    };
  }

  private async testConnectionDirect(settings: AppSettings): Promise<ConnectionTestResult> {
    const sheetId = parseSheetId(settings.sheetUrl);
    if (!sheetId) {
      return {
        success: false,
        mode: settings.googleApiKey.trim() ? 'api-key' : 'public',
        access: 'direct',
        mealLogRows: 0,
        mealPlanRows: 0,
        error: 'Invalid Google Sheet URL. Please update it in Settings.'
      };
    }

    try {
      const [mealLogRows, mealPlanRows] = await Promise.all([
        this.fetchTabPublic(sheetId, settings.mealLogTab, 3),
        this.fetchTabPublic(sheetId, settings.mealPlanTab, 3)
      ]);

      const parsedMealLog = this.parseMealLogRows(mealLogRows);
      const parsedMealPlan = this.parseMealPlanRows(mealPlanRows);

      return {
        success: true,
        mode: 'public',
        access: 'direct',
        mealLogRows: parsedMealLog.length,
        mealPlanRows: parsedMealPlan.length,
        mealLogPreview: parsedMealLog[0],
        mealPlanPreview: parsedMealPlan[0]
      };
    } catch (publicError) {
      if (!settings.googleApiKey.trim()) {
        return {
          success: false,
          mode: 'public',
          access: 'direct',
          mealLogRows: 0,
          mealPlanRows: 0,
          error: `Public mode failed. Add a Google API key in Settings. ${this.errorText(publicError)}`
        };
      }

      try {
        const [mealLogRows, mealPlanRows] = await Promise.all([
          this.fetchTabApi(sheetId, settings.mealLogTab, settings.googleApiKey, 'A1:H3'),
          this.fetchTabApi(sheetId, settings.mealPlanTab, settings.googleApiKey, 'A1:E3')
        ]);

        const parsedMealLog = this.parseMealLogRows(mealLogRows);
        const parsedMealPlan = this.parseMealPlanRows(mealPlanRows);

        return {
          success: true,
          mode: 'api-key',
          access: 'direct',
          mealLogRows: parsedMealLog.length,
          mealPlanRows: parsedMealPlan.length,
          mealLogPreview: parsedMealLog[0],
          mealPlanPreview: parsedMealPlan[0]
        };
      } catch (apiError) {
        return {
          success: false,
          mode: 'api-key',
          access: 'direct',
          mealLogRows: 0,
          mealPlanRows: 0,
          error: `Public error: ${this.errorText(publicError)} API error: ${this.errorText(apiError)}`
        };
      }
    }
  }

  private async testConnectionViaProxy(settings: AppSettings): Promise<ConnectionTestResult> {
    try {
      const response = await this.fetchProxyRead(settings, true);
      const parsedMealLog = this.parseMealLogRows(response.mealLogRows);
      const parsedMealPlan = this.parseMealPlanRows(response.mealPlanRows);
      return {
        success: true,
        mode: response.mode,
        access: settings.dataAccessMode,
        mealLogRows: parsedMealLog.length,
        mealPlanRows: parsedMealPlan.length,
        mealLogPreview: parsedMealLog[0],
        mealPlanPreview: parsedMealPlan[0]
      };
    } catch (error) {
      return {
        success: false,
        mode: settings.googleApiKey.trim() ? 'api-key' : 'public',
        access: settings.dataAccessMode,
        mealLogRows: 0,
        mealPlanRows: 0,
        error: this.errorText(error)
      };
    }
  }

  private async fetchProxyRead(settings: AppSettings, testMode: boolean): Promise<ProxyReadResponse> {
    const baseUrl = this.resolveProxyBaseUrl(settings);
    const endpoint = new URL('/v1/sheets/read', baseUrl);
    const response = await fetch(endpoint.toString(), {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        sheetUrl: settings.sheetUrl,
        mealLogTab: settings.mealLogTab,
        mealPlanTab: settings.mealPlanTab,
        googleApiKey: settings.googleApiKey,
        testMode
      })
    });

    const payload = (await response.json()) as
      | ProxyReadResponse
      | { error?: string; details?: string };

    if (!response.ok) {
      const errorPayload = payload as { error?: string; details?: string };
      throw new Error(errorPayload.error || errorPayload.details || `Proxy request failed with status ${response.status}`);
    }

    return payload as ProxyReadResponse;
  }

  private resolveProxyBaseUrl(settings: AppSettings): string {
    const candidate = settings.dataAccessMode === 'lambda' ? settings.lambdaBaseUrl : settings.localProxyBaseUrl;
    const normalized = candidate.trim().replace(/\/+$/, '');
    if (!normalized) {
      throw new Error(
        settings.dataAccessMode === 'lambda'
          ? 'Lambda endpoint URL is empty in Settings.'
          : 'Local proxy URL is empty in Settings.'
      );
    }
    return `${normalized}/`;
  }

  private async fetchTabPublic(sheetId: string, tabName: string, limitRows?: number): Promise<string[][]> {
    const url = new URL(`https://docs.google.com/spreadsheets/d/${sheetId}/gviz/tq`);
    url.searchParams.set('tqx', 'out:csv');
    url.searchParams.set('sheet', tabName);
    if (limitRows && limitRows > 0) {
      url.searchParams.set('tq', `select A,B,C,D,E,F,G,H limit ${limitRows}`);
    }

    const response = await fetch(url.toString());
    if (!response.ok) {
      throw new Error(`Public tab fetch failed (${tabName}) with status ${response.status}`);
    }

    const csv = await response.text();
    return this.parseCsv(csv);
  }

  private async fetchTabApi(sheetId: string, tabName: string, apiKey: string, rangeSuffix = 'A:H'): Promise<string[][]> {
    const range = `${tabName}!${rangeSuffix}`;
    const url = new URL(`https://sheets.googleapis.com/v4/spreadsheets/${sheetId}/values/${encodeURIComponent(range)}`);
    url.searchParams.set('key', apiKey.trim());

    const response = await fetch(url.toString());
    if (!response.ok) {
      throw new Error(`Sheets API fetch failed (${tabName}) with status ${response.status}`);
    }

    const payload = (await response.json()) as { values?: string[][] };
    return payload.values ?? [];
  }

  private parseMealPlanRows(rows: string[][]): MealPlanRow[] {
    const mapped: Array<MealPlanRow | null> = rows
      .slice(1)
      .map((row): MealPlanRow | null => {
        const meal = normalizeMealType(row[1]);
        if (!meal) {
          return null;
        }

        const suggestions = (row[4] ?? '').trim();
        return {
          day: normalizeSheetDate(row[0]),
          meal,
          calories: parseNumber(row[2]),
          carbsCategory: normalizeCarbsCategory(row[3]),
          suggestions: suggestions || undefined
        };
      });

    return mapped.filter((row): row is MealPlanRow => !!row && !!row.day);
  }

  private parseMealLogRows(rows: string[][]): MealLogRow[] {
    const mapped: Array<MealLogRow | null> = rows
      .slice(1)
      .map((row): MealLogRow | null => {
        const meal = normalizeMealType(row[1]);
        if (!meal) {
          return null;
        }

        return {
          day: normalizeSheetDate(row[0]),
          meal,
          item: (row[2] ?? '').trim(),
          calories: parseNumber(row[3]),
          carbs: parseNumber(row[4]),
          fat: parseNumber(row[5]),
          protein: parseNumber(row[6]),
          fiber: parseNumber(row[7])
        };
      });

    return mapped.filter((row): row is MealLogRow => !!row && !!row.day);
  }

  private parseCsv(csvText: string): string[][] {
    const rows: string[][] = [];
    let row: string[] = [];
    let field = '';
    let inQuotes = false;

    for (let i = 0; i < csvText.length; i += 1) {
      const char = csvText[i];
      const next = csvText[i + 1];

      if (char === '"') {
        if (inQuotes && next === '"') {
          field += '"';
          i += 1;
        } else {
          inQuotes = !inQuotes;
        }
      } else if (char === ',' && !inQuotes) {
        row.push(field);
        field = '';
      } else if ((char === '\n' || char === '\r') && !inQuotes) {
        if (char === '\r' && next === '\n') {
          i += 1;
        }
        row.push(field);
        if (row.some((value) => value.trim() !== '')) {
          rows.push(row);
        }
        row = [];
        field = '';
      } else {
        field += char;
      }
    }

    if (field.length > 0 || row.length > 0) {
      row.push(field);
      if (row.some((value) => value.trim() !== '')) {
        rows.push(row);
      }
    }

    return rows;
  }

  private errorText(error: unknown): string {
    if (error instanceof Error) {
      return error.message;
    }
    return String(error);
  }
}
