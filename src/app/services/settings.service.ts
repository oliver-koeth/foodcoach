import { Injectable, computed, signal } from '@angular/core';
import { AppSettings, ThemeMode } from '../models/nutrition.models';
import { DEFAULT_SETTINGS } from '../models/defaults';

const SETTINGS_KEY = 'nutrition.dashboard.settings.v1';

@Injectable({ providedIn: 'root' })
export class SettingsService {
  private readonly settingsSignal = signal<AppSettings>(this.loadSettings());

  readonly settings = computed(() => this.settingsSignal());
  readonly theme = computed(() => this.settingsSignal().theme);

  constructor() {
    this.applyTheme(this.theme());
  }

  updateSettings(patch: Partial<AppSettings>): void {
    const next = { ...this.settingsSignal(), ...patch };
    this.settingsSignal.set(next);
    localStorage.setItem(SETTINGS_KEY, JSON.stringify(next));

    if (patch.theme) {
      this.applyTheme(patch.theme);
    }
  }

  setTheme(theme: ThemeMode): void {
    this.updateSettings({ theme });
  }

  toggleTheme(): void {
    this.setTheme(this.theme() === 'dark' ? 'light' : 'dark');
  }

  private loadSettings(): AppSettings {
    const raw = localStorage.getItem(SETTINGS_KEY);
    if (!raw) {
      return { ...DEFAULT_SETTINGS };
    }

    try {
      const parsed = JSON.parse(raw) as Partial<AppSettings>;
      return {
        ...DEFAULT_SETTINGS,
        ...parsed,
        carbsMaxScale: Number.isFinite(parsed.carbsMaxScale) ? Math.max(1, Number(parsed.carbsMaxScale)) : DEFAULT_SETTINGS.carbsMaxScale,
        theme: parsed.theme === 'dark' ? 'dark' : 'light',
        dataAccessMode:
          parsed.dataAccessMode === 'lambda' || parsed.dataAccessMode === 'local' ? parsed.dataAccessMode : 'direct',
        lambdaBaseUrl: typeof parsed.lambdaBaseUrl === 'string' ? parsed.lambdaBaseUrl : DEFAULT_SETTINGS.lambdaBaseUrl,
        localProxyBaseUrl:
          typeof parsed.localProxyBaseUrl === 'string' ? parsed.localProxyBaseUrl : DEFAULT_SETTINGS.localProxyBaseUrl
      };
    } catch {
      return { ...DEFAULT_SETTINGS };
    }
  }

  private applyTheme(theme: ThemeMode): void {
    const root = document.documentElement;
    root.classList.toggle('dark', theme === 'dark');
  }
}
