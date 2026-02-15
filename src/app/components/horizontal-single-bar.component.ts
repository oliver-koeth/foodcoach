import { CommonModule } from '@angular/common';
import { Component, Input } from '@angular/core';

@Component({
  selector: 'app-horizontal-single-bar',
  standalone: true,
  imports: [CommonModule],
  template: `
    <div class="space-y-2" [attr.aria-label]="ariaLabel">
      <div class="flex items-center justify-between text-xs text-slate-600 dark:text-slate-300">
        <span>{{ title }}</span>
        <span>{{ value | number:'1.0-1' }} {{ unit }}</span>
      </div>
      <div class="h-2.5 w-full overflow-hidden rounded bg-slate-200 dark:bg-slate-800">
        <div
          class="h-full rounded bg-cyan-500 transition-all"
          [style.width.%]="cappedPercent"
          role="img"
          [attr.aria-label]="ariaLabel"
        ></div>
      </div>
    </div>
  `
})
export class HorizontalSingleBarComponent {
  @Input({ required: true }) title = '';
  @Input({ required: true }) value = 0;
  @Input({ required: true }) maxScale = 150;
  @Input({ required: true }) unit: 'g' | 'kcal' = 'g';

  get cappedPercent(): number {
    if (this.maxScale <= 0) {
      return 0;
    }
    return Math.min(this.value / this.maxScale, 1) * 100;
  }

  get ariaLabel(): string {
    return `${this.title}: ${this.value.toFixed(1)} ${this.unit} out of ${this.maxScale.toFixed(1)} ${this.unit} max scale`;
  }
}
