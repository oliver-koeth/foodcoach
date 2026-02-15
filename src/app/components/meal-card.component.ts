import { CommonModule } from '@angular/common';
import { Component, Input } from '@angular/core';
import { MealMetrics } from '../models/nutrition.models';
import { HorizontalBarComparisonComponent } from './horizontal-bar-comparison.component';
import { HorizontalSingleBarComponent } from './horizontal-single-bar.component';

@Component({
  selector: 'app-meal-card',
  standalone: true,
  imports: [CommonModule, HorizontalBarComparisonComponent, HorizontalSingleBarComponent],
  template: `
    <article class="space-y-3 rounded-lg border border-slate-200 bg-white p-4 shadow-sm dark:border-slate-800 dark:bg-slate-900" [attr.data-testid]="'meal-card-' + meal.meal.toLowerCase().replace(' ', '-')">
      <header class="flex items-center justify-between gap-2">
        <h3 class="text-sm font-semibold text-slate-800 dark:text-slate-100">{{ meal.meal }}</h3>
        <span class="rounded-full px-2 py-0.5 text-[11px] font-semibold" [ngClass]="pillClass">
          {{ meal.carbsCategoryLabel }}
        </span>
      </header>

      <app-horizontal-bar-comparison
        title="Calories"
        [consumed]="meal.caloriesConsumed"
        [goal]="meal.caloriesGoal"
        unit="kcal"
        [colorByOverrun]="true"
      />

      <app-horizontal-single-bar
        title="Carbs"
        [value]="meal.carbsConsumed"
        [maxScale]="carbsMaxScale"
        unit="g"
      />

      <button
        type="button"
        class="text-left text-xs text-slate-500 underline underline-offset-2 transition hover:text-slate-700 dark:text-slate-400 dark:hover:text-slate-200"
        (click)="expanded = !expanded"
      >
        Entries: {{ meal.entriesCount }} {{ expanded ? '(hide)' : '(show)' }}
      </button>

      <section *ngIf="expanded" class="w-full overflow-hidden rounded border border-slate-200 dark:border-slate-800">
        <div *ngIf="meal.entriesCount > 0; else suggestionsBlock" class="w-full overflow-x-auto">
          <table class="w-full table-fixed text-[11px]">
            <thead class="bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-200">
              <tr>
                <th class="w-[34%] px-1.5 py-1 text-left font-semibold">Item</th>
                <th class="px-1.5 py-1 text-right font-semibold">kcal</th>
                <th class="px-1.5 py-1 text-right font-semibold">Carbs</th>
                <th class="px-1.5 py-1 text-right font-semibold">Fat</th>
                <th class="px-1.5 py-1 text-right font-semibold">Protein</th>
                <th class="px-1.5 py-1 text-right font-semibold">Fiber</th>
              </tr>
            </thead>
            <tbody>
              <tr
                *ngFor="let entry of meal.entries"
                class="border-t border-slate-200 text-slate-700 dark:border-slate-800 dark:text-slate-200"
              >
                <td class="truncate px-1.5 py-1">{{ shortItem(entry.item) }}</td>
                <td class="px-1.5 py-1 text-right">{{ entry.calories | number:'1.0-1' }}</td>
                <td class="px-1.5 py-1 text-right">{{ entry.carbs | number:'1.0-1' }}</td>
                <td class="px-1.5 py-1 text-right">{{ entry.fat | number:'1.0-1' }}</td>
                <td class="px-1.5 py-1 text-right">{{ entry.protein | number:'1.0-1' }}</td>
                <td class="px-1.5 py-1 text-right">{{ entry.fiber | number:'1.0-1' }}</td>
              </tr>
            </tbody>
          </table>
        </div>

        <ng-template #suggestionsBlock>
          <div class="whitespace-pre-wrap px-2 py-2 text-[11px] text-slate-700 dark:text-slate-200">
            {{ meal.suggestions || 'No entries for this meal and no meal plan suggestion available.' }}
          </div>
        </ng-template>
      </section>
    </article>
  `
})
export class MealCardComponent {
  @Input({ required: true }) meal!: MealMetrics;
  @Input({ required: true }) carbsMaxScale = 150;
  expanded = false;

  get pillClass(): string {
    switch (this.meal.carbsCategoryTone) {
      case 'green':
        return 'bg-emerald-100 text-emerald-700 dark:bg-emerald-900/40 dark:text-emerald-300';
      case 'yellow':
        return 'bg-amber-100 text-amber-700 dark:bg-amber-900/40 dark:text-amber-300';
      case 'red':
        return 'bg-red-100 text-red-700 dark:bg-red-900/40 dark:text-red-300';
      default:
        return 'bg-slate-200 text-slate-700 dark:bg-slate-700 dark:text-slate-200';
    }
  }

  shortItem(value: string): string {
    const text = value.trim();
    if (text.length <= 15) {
      return text;
    }
    return `${text.slice(0, 15)}...`;
  }
}
