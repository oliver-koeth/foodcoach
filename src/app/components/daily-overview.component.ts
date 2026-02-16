import { Component, Input } from '@angular/core';
import { DailyMetrics } from '../models/nutrition.models';
import { HorizontalBarComparisonComponent } from './horizontal-bar-comparison.component';

@Component({
  selector: 'app-daily-overview',
  standalone: true,
  imports: [HorizontalBarComparisonComponent],
  template: `
    <section class="space-y-4 rounded-lg border border-slate-200 bg-white p-4 shadow-sm dark:border-slate-800 dark:bg-slate-900" data-testid="daily-overview">
      <h2 class="text-sm font-semibold uppercase tracking-wide text-slate-700 dark:text-slate-200">Daily Overview</h2>

      <app-horizontal-bar-comparison
        title="Calories"
        [consumed]="data.caloriesConsumed"
        [goal]="data.caloriesGoal"
        unit="kcal"
      />

      <app-horizontal-bar-comparison
        title="Protein"
        [consumed]="data.proteinConsumed"
        [goal]="data.proteinGoal"
        unit="g"
        colorMode="target-band"
      />

      <app-horizontal-bar-comparison
        title="Fiber"
        [consumed]="data.fiberConsumed"
        [goal]="data.fiberGoal"
        unit="g"
        colorMode="target-band"
      />
    </section>
  `
})
export class DailyOverviewComponent {
  @Input({ required: true }) data!: DailyMetrics;
}
