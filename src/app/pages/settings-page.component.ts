import { CommonModule } from '@angular/common';
import { Component, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { ConnectionTestResult } from '../models/nutrition.models';
import { SettingsService } from '../services/settings.service';
import { SheetsFetchService } from '../services/sheets-fetch.service';

@Component({
  selector: 'app-settings-page',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule],
  template: `
    <section class="mx-auto max-w-2xl space-y-4" data-testid="settings-page">
      <h2 class="text-sm font-semibold uppercase tracking-wide text-slate-700 dark:text-slate-200">Settings</h2>

      <form [formGroup]="form" (ngSubmit)="save()" class="space-y-3 rounded-lg border border-slate-200 bg-white p-4 shadow-sm dark:border-slate-800 dark:bg-slate-900">
        <label class="block text-sm">
          <span class="mb-1 block text-xs text-slate-600 dark:text-slate-300">Sheet URL</span>
          <input formControlName="sheetUrl" class="w-full rounded border border-slate-300 bg-white px-2 py-1.5 text-sm dark:border-slate-700 dark:bg-slate-950" />
        </label>

        <label class="block text-sm">
          <span class="mb-1 block text-xs text-slate-600 dark:text-slate-300">Google API key (optional)</span>
          <input formControlName="googleApiKey" class="w-full rounded border border-slate-300 bg-white px-2 py-1.5 text-sm dark:border-slate-700 dark:bg-slate-950" />
        </label>

        <label class="block text-sm">
          <span class="mb-1 block text-xs text-slate-600 dark:text-slate-300">Data access mode</span>
          <select formControlName="dataAccessMode" class="w-full rounded border border-slate-300 bg-white px-2 py-1.5 text-sm dark:border-slate-700 dark:bg-slate-950">
            <option value="direct">Direct Google Sheets (browser)</option>
            <option value="lambda">AWS Lambda proxy (meals.tcfix.me)</option>
            <option value="local">Local Python proxy</option>
          </select>
        </label>

        <label *ngIf="form.controls.dataAccessMode.value === 'lambda'" class="block text-sm">
          <span class="mb-1 block text-xs text-slate-600 dark:text-slate-300">Lambda base URL</span>
          <input formControlName="lambdaBaseUrl" class="w-full rounded border border-slate-300 bg-white px-2 py-1.5 text-sm dark:border-slate-700 dark:bg-slate-950" />
        </label>

        <label *ngIf="form.controls.dataAccessMode.value === 'local'" class="block text-sm">
          <span class="mb-1 block text-xs text-slate-600 dark:text-slate-300">Local proxy base URL</span>
          <input formControlName="localProxyBaseUrl" class="w-full rounded border border-slate-300 bg-white px-2 py-1.5 text-sm dark:border-slate-700 dark:bg-slate-950" />
        </label>

        <div class="grid gap-3 md:grid-cols-2">
          <label class="block text-sm">
            <span class="mb-1 block text-xs text-slate-600 dark:text-slate-300">Meal Log tab</span>
            <input formControlName="mealLogTab" class="w-full rounded border border-slate-300 bg-white px-2 py-1.5 text-sm dark:border-slate-700 dark:bg-slate-950" />
          </label>

          <label class="block text-sm">
            <span class="mb-1 block text-xs text-slate-600 dark:text-slate-300">Meal Plan tab</span>
            <input formControlName="mealPlanTab" class="w-full rounded border border-slate-300 bg-white px-2 py-1.5 text-sm dark:border-slate-700 dark:bg-slate-950" />
          </label>
        </div>

        <div class="grid gap-3 md:grid-cols-2">
          <label class="block text-sm">
            <span class="mb-1 block text-xs text-slate-600 dark:text-slate-300">Carbs max scale (g)</span>
            <input type="number" formControlName="carbsMaxScale" class="w-full rounded border border-slate-300 bg-white px-2 py-1.5 text-sm dark:border-slate-700 dark:bg-slate-950" />
          </label>

          <label class="block text-sm">
            <span class="mb-1 block text-xs text-slate-600 dark:text-slate-300">Theme</span>
            <select formControlName="theme" class="w-full rounded border border-slate-300 bg-white px-2 py-1.5 text-sm dark:border-slate-700 dark:bg-slate-950">
              <option value="light">Light</option>
              <option value="dark">Dark</option>
            </select>
          </label>
        </div>

        <div class="flex flex-wrap gap-2 pt-1">
          <button type="submit" class="rounded bg-slate-900 px-3 py-1.5 text-sm font-semibold text-white hover:bg-slate-700 dark:bg-slate-200 dark:text-slate-900 dark:hover:bg-slate-50">
            Save settings
          </button>
          <button type="button" (click)="testConnection()" class="rounded border border-slate-300 px-3 py-1.5 text-sm font-semibold hover:bg-slate-100 dark:border-slate-700 dark:hover:bg-slate-800">
            Test connection
          </button>
        </div>
      </form>

      <section *ngIf="connectionResult() as result" class="space-y-2 rounded-lg border border-slate-200 bg-white p-4 text-sm shadow-sm dark:border-slate-800 dark:bg-slate-900">
        <h3 class="font-semibold">Connection test</h3>
        <p [class]="result.success ? 'text-emerald-600 dark:text-emerald-300' : 'text-red-600 dark:text-red-300'">
          {{ result.success ? 'Success' : 'Error' }}
        </p>
        <p>Access: {{ result.access }}</p>
        <p>Mode: {{ result.mode }}</p>
        <p>Meal Log rows parsed: {{ result.mealLogRows }}</p>
        <p>Meal Plan rows parsed: {{ result.mealPlanRows }}</p>
        <p *ngIf="result.error" class="text-red-600 dark:text-red-300">{{ result.error }}</p>

        <div class="grid gap-2 md:grid-cols-2">
          <pre class="overflow-auto rounded bg-slate-100 p-2 text-xs dark:bg-slate-950">Meal Log preview: {{ result.mealLogPreview | json }}</pre>
          <pre class="overflow-auto rounded bg-slate-100 p-2 text-xs dark:bg-slate-950">Meal Plan preview: {{ result.mealPlanPreview | json }}</pre>
        </div>
      </section>
    </section>
  `
})
export class SettingsPageComponent {
  private readonly fb = inject(FormBuilder);
  private readonly settingsService = inject(SettingsService);
  private readonly sheetsFetchService = inject(SheetsFetchService);

  readonly connectionResult = signal<ConnectionTestResult | null>(null);

  readonly form = this.fb.nonNullable.group({
    sheetUrl: ['', Validators.required],
    googleApiKey: [''],
    dataAccessMode: this.fb.nonNullable.control<'direct' | 'lambda' | 'local'>('direct'),
    lambdaBaseUrl: ['https://meals.tcfix.me', Validators.required],
    localProxyBaseUrl: ['http://127.0.0.1:8000', Validators.required],
    mealLogTab: ['Meal Log', Validators.required],
    mealPlanTab: ['Meal Plan', Validators.required],
    theme: this.fb.nonNullable.control<'light' | 'dark'>('light'),
    carbsMaxScale: this.fb.nonNullable.control(150)
  });

  constructor() {
    this.form.patchValue(this.settingsService.settings());
  }

  save(): void {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }

    const value = this.form.getRawValue();
    this.settingsService.updateSettings({
      ...value,
      lambdaBaseUrl: value.lambdaBaseUrl.trim(),
      localProxyBaseUrl: value.localProxyBaseUrl.trim(),
      carbsMaxScale: Math.max(1, Number(value.carbsMaxScale) || 150)
    });
  }

  async testConnection(): Promise<void> {
    const result = await this.sheetsFetchService.testConnection({
      ...this.settingsService.settings(),
      ...this.form.getRawValue(),
      carbsMaxScale: Math.max(1, Number(this.form.getRawValue().carbsMaxScale) || 150)
    });

    this.connectionResult.set(result);
  }
}
