import { CommonModule } from '@angular/common';
import { Component } from '@angular/core';
import { LucideAngularModule } from 'lucide-angular';
import { ConfirmService } from '../../core/services/confirm.service';

@Component({
  selector: 'app-confirm-dialog',
  standalone: true,
  imports: [CommonModule, LucideAngularModule],
  template: `
    <ng-container *ngIf="confirmService.state$ | async as state">
      <div class="fixed inset-0 z-[60] flex items-center justify-center p-4" role="alertdialog" aria-modal="true">
        <div class="fixed inset-0 bg-brand-navy/50 backdrop-blur-sm" (click)="confirmService.respond(false)"></div>
        <div class="relative z-10 w-full max-w-md rounded-3xl bg-white p-6 shadow-2xl border border-slate-200 animate-stamp-pop">
          <div class="flex items-start gap-4">
            <div
              class="h-11 w-11 rounded-2xl flex items-center justify-center shrink-0"
              [ngClass]="state.variant === 'danger' ? 'bg-rose-50 text-rose-600' : state.variant === 'success' ? 'bg-emerald-50 text-emerald-600' : 'bg-indigo-50 text-brand-indigo'"
            >
              <lucide-icon [name]="state.variant === 'danger' ? 'alert-triangle' : state.variant === 'success' ? 'check-circle-2' : 'info'" class="h-5 w-5"></lucide-icon>
            </div>
            <div class="flex-1">
              <h3 class="text-base font-bold text-brand-navy">{{ state.title }}</h3>
              <p class="mt-1.5 text-sm text-slate-600 leading-relaxed">{{ state.message }}</p>
            </div>
          </div>
          <div class="mt-6 flex items-center justify-end gap-2.5">
            <button type="button" class="ll-btn-secondary" (click)="confirmService.respond(false)">
              {{ state.cancelLabel }}
            </button>
            <button
              type="button"
              [ngClass]="state.variant === 'danger' ? 'll-btn-danger' : state.variant === 'success' ? 'll-btn-success' : 'll-btn-primary'"
              (click)="confirmService.respond(true)"
            >
              {{ state.confirmLabel }}
            </button>
          </div>
        </div>
      </div>
    </ng-container>
  `
})
export class ConfirmDialogComponent {
  constructor(readonly confirmService: ConfirmService) {}
}
