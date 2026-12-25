import { CommonModule } from '@angular/common';
import { Component, EventEmitter, Input, Output } from '@angular/core';
import { LucideAngularModule } from 'lucide-angular';

@Component({
  selector: 'app-modal',
  standalone: true,
  imports: [CommonModule, LucideAngularModule],
  template: `
    <div
      *ngIf="open"
      class="fixed inset-0 z-50 flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
    >
      <div
        class="fixed inset-0 bg-brand-navy/50 backdrop-blur-sm transition-opacity"
        (click)="closeOnBackdrop && closed.emit()"
      ></div>

      <div
        class="relative z-10 w-full rounded-3xl bg-white shadow-2xl border border-slate-200/80 overflow-hidden max-h-[90vh] flex flex-col animate-stamp-pop"
        [ngClass]="sizeClass"
      >
        <div class="flex items-start justify-between gap-4 px-6 py-5 border-b border-slate-100">
          <div>
            <h3 class="text-lg font-bold text-brand-navy">{{ title }}</h3>
            <p *ngIf="subtitle" class="text-xs text-slate-500 mt-0.5">{{ subtitle }}</p>
          </div>
          <button
            type="button"
            (click)="closed.emit()"
            class="h-8 w-8 rounded-lg flex items-center justify-center text-slate-400 hover:text-brand-navy hover:bg-slate-100 transition-colors"
            aria-label="Close modal"
          >
            <lucide-icon name="x" class="h-4 w-4"></lucide-icon>
          </button>
        </div>

        <div class="px-6 py-5 overflow-y-auto flex-1">
          <ng-content></ng-content>
        </div>

        <div *ngIf="hasFooter" class="px-6 py-4 bg-slate-50 border-t border-slate-100 flex items-center justify-end gap-2.5">
          <ng-content select="[modal-footer]"></ng-content>
        </div>
      </div>
    </div>
  `
})
export class ModalComponent {
  @Input() open = false;
  @Input() title = '';
  @Input() subtitle?: string;
  @Input() size: 'sm' | 'md' | 'lg' = 'md';
  @Input() closeOnBackdrop = true;
  @Input() hasFooter = true;
  @Output() closed = new EventEmitter<void>();

  get sizeClass(): string {
    if (this.size === 'sm') return 'max-w-sm';
    if (this.size === 'lg') return 'max-w-2xl';
    return 'max-w-lg';
  }
}
