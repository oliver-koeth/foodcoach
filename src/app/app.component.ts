import { CommonModule } from '@angular/common';
import { Component, computed, inject } from '@angular/core';
import { RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { DashboardStateService } from './services/dashboard-state.service';
import { SettingsService } from './services/settings.service';

@Component({
  selector: 'app-root',
  standalone: true,
  imports: [CommonModule, RouterOutlet, RouterLink, RouterLinkActive],
  template: `
    <div class="min-h-screen">
      <header class="sticky top-0 z-10 border-b border-slate-200 bg-white/95 backdrop-blur dark:border-slate-800 dark:bg-slate-950/95" data-testid="top-bar">
        <div class="mx-auto flex max-w-7xl flex-wrap items-center gap-3 px-4 py-2 text-sm">
          <h1 class="mr-auto text-base font-semibold">Nutrition Dashboard</h1>
          <button
            type="button"
            (click)="previousDay()"
            class="rounded border border-slate-300 px-2 py-1 hover:bg-slate-100 dark:border-slate-700 dark:hover:bg-slate-800"
            aria-label="Previous day"
            data-testid="prev-day-btn"
          >
            &lt;
          </button>
          <span data-testid="selected-day">{{ currentDay() }}</span>
          <button
            type="button"
            (click)="nextDay()"
            class="rounded border border-slate-300 px-2 py-1 hover:bg-slate-100 dark:border-slate-700 dark:hover:bg-slate-800"
            aria-label="Next day"
            data-testid="next-day-btn"
          >
            &gt;
          </button>
          <span>Last refresh: {{ lastRefresh() }}</span>
          <button (click)="refresh()" class="rounded border border-slate-300 px-2 py-1 hover:bg-slate-100 dark:border-slate-700 dark:hover:bg-slate-800" data-testid="refresh-btn">Refresh</button>
          <button (click)="toggleTheme()" class="rounded border border-slate-300 px-2 py-1 hover:bg-slate-100 dark:border-slate-700 dark:hover:bg-slate-800" data-testid="theme-toggle">
            {{ themeLabel() }}
          </button>
          <a routerLink="/dashboard" routerLinkActive="font-semibold underline" class="rounded px-1">Dashboard</a>
          <a routerLink="/settings" routerLinkActive="font-semibold underline" class="rounded px-1">Settings</a>
        </div>
      </header>

      <main class="mx-auto max-w-7xl p-4">
        <router-outlet></router-outlet>
      </main>
    </div>
  `
})
export class AppComponent {
  private readonly settingsService = inject(SettingsService);
  private readonly state = inject(DashboardStateService);

  readonly currentDay = this.state.selectedDay;
  readonly lastRefresh = this.state.lastRefreshAtLabel;
  readonly themeLabel = computed(() => (this.settingsService.theme() === 'dark' ? 'Light mode' : 'Dark mode'));

  refresh(): void {
    this.state.requestRefresh();
  }

  previousDay(): void {
    this.state.previousDay();
  }

  nextDay(): void {
    this.state.nextDay();
  }

  toggleTheme(): void {
    this.settingsService.toggleTheme();
  }
}
