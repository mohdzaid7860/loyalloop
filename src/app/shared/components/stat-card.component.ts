import { CommonModule } from '@angular/common';
import { Component, Input } from '@angular/core';
import { LucideAngularModule } from 'lucide-angular';

export type StatTone = 'indigo' | 'violet' | 'cyan' | 'emerald' | 'amber' | 'rose';

@Component({
  selector: 'app-stat-card',
  standalone: true,
  imports: [CommonModule, LucideAngularModule],
  styles: [':host { display: block; }'],
  template: `
    <div class="ll-card-hover p-5 relative overflow-hidden">
      <div class="flex items-start justify-between gap-3">
        <div>
          <p class="text-xs font-semibold uppercase tracking-wider text-slate-500">{{ label }}</p>
          <p class="mt-2 text-3xl font-extrabold font-display text-brand-navy tracking-tight">
            {{ value }}
          </p>
          <p *ngIf="subtitle" class="mt-1 text-xs text-slate-500 flex items-center gap-1">
            {{ subtitle }}
          </p>
        </div>
        <div
          class="h-11 w-11 rounded-xl flex items-center justify-center shrink-0"
          [ngClass]="iconBgClass"
        >
          <lucide-icon [name]="icon" class="h-5 w-5"></lucide-icon>
        </div>
      </div>
      <div class="absolute bottom-0 left-0 right-0 h-1 opacity-80" [ngClass]="accentBarClass"></div>
    </div>
  `
})
export class StatCardComponent {
  @Input() label = '';
  @Input() value: string | number = 0;
  @Input() subtitle?: string;
  @Input() icon = 'sparkles';
  @Input() tone: StatTone = 'indigo';

  get iconBgClass(): string {
    const map: Record<StatTone, string> = {
      indigo: 'bg-indigo-50 text-brand-indigo',
      violet: 'bg-violet-50 text-brand-violet',
      cyan: 'bg-cyan-50 text-cyan-600',
      emerald: 'bg-emerald-50 text-emerald-600',
      amber: 'bg-amber-50 text-amber-600',
      rose: 'bg-rose-50 text-rose-600'
    };
    return map[this.tone];
  }

  get accentBarClass(): string {
    const map: Record<StatTone, string> = {
      indigo: 'bg-gradient-to-r from-brand-indigo to-brand-violet',
      violet: 'bg-gradient-to-r from-brand-violet to-fuchsia-500',
      cyan: 'bg-gradient-to-r from-brand-cyan to-blue-500',
      emerald: 'bg-gradient-to-r from-emerald-500 to-teal-400',
      amber: 'bg-gradient-to-r from-amber-400 to-orange-500',
      rose: 'bg-gradient-to-r from-rose-500 to-pink-500'
    };
    return map[this.tone];
  }
}
