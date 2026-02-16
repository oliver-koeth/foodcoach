import { CommonModule } from '@angular/common';
import { Component, Input } from '@angular/core';

@Component({
  selector: 'app-horizontal-bar-comparison',
  standalone: true,
  imports: [CommonModule],
  template: `
    <div class="space-y-2" [attr.aria-label]="ariaLabel">
      <div class="flex items-center justify-between text-xs text-slate-600 dark:text-slate-300">
        <span>{{ title }}</span>
        <span *ngIf="showOverflow" class="font-semibold text-amber-600 dark:text-amber-400">+{{ overflowPercent }}%</span>
      </div>
      <div class="h-3 w-full overflow-hidden rounded bg-slate-200 dark:bg-slate-800">
        <div
          class="h-full rounded transition-all"
          [ngClass]="barClass"
          [style.width.%]="cappedPercent"
          role="img"
          [attr.aria-label]="ariaLabel"
        ></div>
      </div>
      <div class="flex items-center justify-between text-xs text-slate-700 dark:text-slate-200">
        <span>Consumed: {{ consumed | number:'1.0-1' }} {{ unit }}</span>
        <span>Goal: {{ goal | number:'1.0-1' }} {{ unit }}</span>
      </div>
    </div>
  `
})
export class HorizontalBarComparisonComponent {
  @Input({ required: true }) title = '';
  @Input({ required: true }) consumed = 0;
  @Input({ required: true }) goal = 0;
  @Input({ required: true }) unit: 'kcal' | 'g' = 'g';
  @Input() colorMode: 'default' | 'overrun' | 'target-band' = 'default';
  @Input() lowThresholdPercent = 75;
  @Input() mediumThresholdPercent = 95;

  get ratio(): number {
    if (this.goal <= 0) {
      return this.consumed > 0 ? 1 : 0;
    }
    return this.consumed / this.goal;
  }

  get cappedPercent(): number {
    return Math.min(this.ratio, 1) * 100;
  }

  get overflowPercent(): number {
    if (this.goal <= 0 || this.consumed <= this.goal) {
      return 0;
    }
    return Math.round(((this.consumed - this.goal) / this.goal) * 100);
  }

  get barClass(): string {
    if (this.goal <= 0) {
      return 'bg-emerald-500';
    }

    if (this.colorMode === 'overrun') {
      const overrunPercent = ((this.consumed - this.goal) / this.goal) * 100;
      if (overrunPercent > 20) {
        return 'bg-red-500';
      }
      if (overrunPercent >= 5) {
        return 'bg-amber-500';
      }
      return 'bg-emerald-500';
    }

    if (this.colorMode === 'target-band') {
      const progressPercent = (this.consumed / this.goal) * 100;
      if (progressPercent < this.lowThresholdPercent) {
        return 'bg-red-500';
      }
      if (progressPercent < this.mediumThresholdPercent) {
        return 'bg-amber-500';
      }
      return 'bg-emerald-500';
    }

    return 'bg-emerald-500';
  }

  get showOverflow(): boolean {
    if (this.colorMode !== 'overrun') {
      return false;
    }
    if (this.goal <= 0 || this.consumed <= this.goal) {
      return false;
    }
    return true;
  }

  get ariaLabel(): string {
    return `${this.title}: consumed ${this.consumed.toFixed(1)} ${this.unit}, goal ${this.goal.toFixed(1)} ${this.unit}`;
  }
}
