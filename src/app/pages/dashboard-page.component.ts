import { CommonModule } from '@angular/common';
import { Component, effect, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { DailyOverviewComponent } from '../components/daily-overview.component';
import { MealCardComponent } from '../components/meal-card.component';
import { DashboardData } from '../models/nutrition.models';
import { DashboardStateService } from '../services/dashboard-state.service';
import { NutritionAggregationService } from '../services/nutrition-aggregation.service';
import { SettingsService } from '../services/settings.service';
import { SheetsFetchService } from '../services/sheets-fetch.service';
@Component({
  selector: 'app-dashboard-page',
  standalone: true,
  imports: [CommonModule, RouterLink, DailyOverviewComponent, MealCardComponent],
  template: `
    <section class="space-y-4" data-testid="dashboard-page">
      <div
        *ngIf="error()"
        class="rounded-lg border border-red-300 bg-red-50 px-3 py-2 text-sm text-red-700 dark:border-red-900 dark:bg-red-950/50 dark:text-red-200"
        role="alert"
      >
        <p>{{ error() }}</p>
        <a routerLink="/settings" class="mt-1 inline-block underline">Open Settings</a>
      </div>

      <div *ngIf="loading()" class="rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-600 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-300">
        Loading dashboard data...
      </div>

      <ng-container *ngIf="dashboard() as data">
        <div
          *ngIf="!loading() && !error() && !data.hasData"
          class="rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-600 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-300"
          data-testid="no-data"
        >
          no data available
        </div>

        <ng-container *ngIf="data.hasData">
        <app-daily-overview [data]="data.daily" />

        <section class="space-y-3" data-testid="meals-overview">
          <h2 class="text-sm font-semibold uppercase tracking-wide text-slate-700 dark:text-slate-200">Meals Overview</h2>
          <div class="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
            <app-meal-card
              *ngFor="let meal of data.meals"
              [meal]="meal"
              [carbsMaxScale]="carbsMaxScale()"
            />
          </div>
        </section>
        </ng-container>
      </ng-container>
    </section>
  `
})
export class DashboardPageComponent {
  private readonly settingsService = inject(SettingsService);
  private readonly sheetsFetchService = inject(SheetsFetchService);
  private readonly aggregationService = inject(NutritionAggregationService);
  private readonly dashboardState = inject(DashboardStateService);

  readonly loading = signal(false);
  readonly error = signal<string | null>(null);
  readonly dashboard = signal<DashboardData | null>(null);
  readonly carbsMaxScale = signal(this.settingsService.settings().carbsMaxScale);

  constructor() {
    effect(() => {
      this.dashboardState.refreshTick();
      this.dashboardState.selectedDay();
      this.loadDashboard();
    });

    effect(() => {
      this.carbsMaxScale.set(this.settingsService.settings().carbsMaxScale);
    });
  }

  private async loadDashboard(): Promise<void> {
    this.loading.set(true);
    this.error.set(null);

    try {
      const settings = this.settingsService.settings();
      const data = await this.sheetsFetchService.fetchNutritionData(settings);
      const day = this.dashboardState.selectedDay();
      this.dashboard.set(this.aggregationService.aggregateToday(day, data.mealLog, data.mealPlan));
      this.dashboardState.markRefreshed();
    } catch (error) {
      this.dashboard.set(null);
      this.error.set(error instanceof Error ? error.message : String(error));
    } finally {
      this.loading.set(false);
    }
  }
}
