import { CommonModule } from '@angular/common';
import { Component, EventEmitter, Input, Output } from '@angular/core';
import { LucideAngularModule } from 'lucide-angular';

@Component({
  selector: 'app-empty-state',
  standalone: true,
  imports: [CommonModule, LucideAngularModule],
  styles: [':host { display: block; }'],
  template: `
    <div class="flex flex-col items-center justify-center text-center py-12 px-6 rounded-2xl border border-dashed border-slate-200 bg-slate-50/60">
      <div class="h-14 w-14 rounded-2xl bg-gradient-to-br from-brand-indigo/10 to-brand-violet/15 text-brand-indigo flex items-center justify-center mb-4 ring-1 ring-brand-indigo/10">
        <lucide-icon [name]="icon" class="h-7 w-7"></lucide-icon>
      </div>
      <h3 class="text-base font-bold text-brand-navy">{{ title }}</h3>
      <p class="mt-1.5 text-sm text-slate-500 max-w-sm leading-relaxed">{{ description }}</p>
      <button
        *ngIf="actionLabel"
        type="button"
        (click)="action.emit()"
        class="mt-5 ll-btn-primary"
      >
        <lucide-icon *ngIf="actionIcon" [name]="actionIcon" class="h-4 w-4"></lucide-icon>
        <span>{{ actionLabel }}</span>
      </button>
    </div>
  `
})
export class EmptyStateComponent {
  @Input() icon = 'sparkles';
  @Input() title = 'Nothing here yet';
  @Input() description = 'Once activity begins, items will appear here automatically.';
  @Input() actionLabel?: string;
  @Input() actionIcon?: string;
  @Output() action = new EventEmitter<void>();
}
