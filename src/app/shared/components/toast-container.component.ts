import { CommonModule } from '@angular/common';
import { Component } from '@angular/core';
import { LucideAngularModule } from 'lucide-angular';
import { ToastService, ToastType } from '../../core/services/toast.service';

@Component({
  selector: 'app-toast-container',
  standalone: true,
  imports: [CommonModule, LucideAngularModule],
  template: `
    <div class="fixed bottom-4 right-4 z-[70] flex flex-col gap-2.5 w-full max-w-sm px-4 sm:px-0 pointer-events-none no-print">
      <div
        *ngFor="let toast of toastService.toasts$ | async"
        class="pointer-events-auto flex items-start gap-3 rounded-2xl border bg-white p-4 shadow-card animate-stamp-pop"
        [ngClass]="borderClass(toast.type)"
      >
        <div class="h-8 w-8 rounded-xl flex items-center justify-center shrink-0" [ngClass]="iconBgClass(toast.type)">
          <lucide-icon [name]="iconName(toast.type)" class="h-4 w-4"></lucide-icon>
        </div>
        <div class="flex-1 min-w-0">
          <p class="text-sm font-semibold text-brand-navy">{{ toast.title }}</p>
          <p *ngIf="toast.message" class="mt-0.5 text-xs text-slate-500 leading-relaxed">{{ toast.message }}</p>
        </div>
        <button
          type="button"
          (click)="toastService.dismiss(toast.id)"
          class="text-slate-400 hover:text-slate-600 p-0.5 rounded"
          aria-label="Dismiss notification"
        >
          <lucide-icon name="x" class="h-4 w-4"></lucide-icon>
        </button>
      </div>
    </div>
  `
})
export class ToastContainerComponent {
  constructor(readonly toastService: ToastService) {}

  borderClass(type: ToastType): string {
    const map: Record<ToastType, string> = {
      success: 'border-emerald-200',
      error: 'border-rose-200',
      warning: 'border-amber-200',
      info: 'border-indigo-200'
    };
    return map[type];
  }

  iconBgClass(type: ToastType): string {
    const map: Record<ToastType, string> = {
      success: 'bg-emerald-50 text-emerald-600',
      error: 'bg-rose-50 text-rose-600',
      warning: 'bg-amber-50 text-amber-600',
      info: 'bg-indigo-50 text-brand-indigo'
    };
    return map[type];
  }

  iconName(type: ToastType): string {
    const map: Record<ToastType, string> = {
      success: 'check-circle-2',
      error: 'alert-circle',
      warning: 'alert-triangle',
      info: 'info'
    };
    return map[type];
  }
}
