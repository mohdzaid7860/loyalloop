import { CommonModule } from '@angular/common';
import { Component, Input } from '@angular/core';

export type BadgeVariant = 'indigo' | 'violet' | 'cyan' | 'emerald' | 'amber' | 'rose' | 'slate';

@Component({
  selector: 'app-badge',
  standalone: true,
  imports: [CommonModule],
  template: `
    <span
      class="inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-xs font-semibold whitespace-nowrap"
      [ngClass]="classes"
    >
      <span *ngIf="dot" class="h-1.5 w-1.5 rounded-full" [ngClass]="dotClass"></span>
      <ng-content></ng-content>
    </span>
  `
})
export class BadgeComponent {
  @Input() variant: BadgeVariant = 'indigo';
  @Input() dot = false;

  get classes(): string {
    const map: Record<BadgeVariant, string> = {
      indigo: 'bg-indigo-50 text-indigo-700 ring-1 ring-inset ring-indigo-600/15',
      violet: 'bg-violet-50 text-violet-700 ring-1 ring-inset ring-violet-600/15',
      cyan: 'bg-cyan-50 text-cyan-700 ring-1 ring-inset ring-cyan-600/15',
      emerald: 'bg-emerald-50 text-emerald-700 ring-1 ring-inset ring-emerald-600/20',
      amber: 'bg-amber-50 text-amber-700 ring-1 ring-inset ring-amber-600/20',
      rose: 'bg-rose-50 text-rose-700 ring-1 ring-inset ring-rose-600/20',
      slate: 'bg-slate-100 text-slate-600 ring-1 ring-inset ring-slate-500/15'
    };
    return map[this.variant];
  }

  get dotClass(): string {
    const map: Record<BadgeVariant, string> = {
      indigo: 'bg-indigo-600',
      violet: 'bg-violet-600',
      cyan: 'bg-cyan-600',
      emerald: 'bg-emerald-500',
      amber: 'bg-amber-500',
      rose: 'bg-rose-500',
      slate: 'bg-slate-400'
    };
    return map[this.variant];
  }
}
