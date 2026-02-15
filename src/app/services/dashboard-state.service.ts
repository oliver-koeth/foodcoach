import { Injectable, computed, signal } from '@angular/core';
import { formatBerlinToday, formatTimestamp, shiftDay } from '../utils';

@Injectable({ providedIn: 'root' })
export class DashboardStateService {
  private readonly refreshCounter = signal(0);
  private readonly lastRefreshAtSignal = signal<Date | null>(null);
  private readonly selectedDaySignal = signal(formatBerlinToday());

  readonly refreshTick = computed(() => this.refreshCounter());
  readonly selectedDay = computed(() => this.selectedDaySignal());
  readonly lastRefreshAtLabel = computed(() => {
    const value = this.lastRefreshAtSignal();
    return value ? formatTimestamp(value) : 'Never';
  });

  requestRefresh(): void {
    this.refreshCounter.update((v) => v + 1);
  }

  moveDay(deltaDays: number): void {
    this.selectedDaySignal.update((day) => shiftDay(day, deltaDays));
  }

  previousDay(): void {
    this.moveDay(-1);
  }

  nextDay(): void {
    this.moveDay(1);
  }

  markRefreshed(): void {
    this.lastRefreshAtSignal.set(new Date());
  }
}
