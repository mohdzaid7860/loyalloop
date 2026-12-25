import { CommonModule } from '@angular/common';
import { Component, Input, OnChanges } from '@angular/core';

@Component({
  selector: 'app-skeleton',
  standalone: true,
  imports: [CommonModule],
  styles: [':host { display: block; }'],
  template: `
    <div
      *ngIf="variant === 'card'"
      class="ll-card p-5 space-y-3"
    >
      <div class="ll-skeleton h-4 w-24"></div>
      <div class="ll-skeleton h-8 w-20"></div>
      <div class="ll-skeleton h-3 w-36"></div>
    </div>

    <div *ngIf="variant === 'table'" class="space-y-3">
      <div *ngFor="let i of rowsArray" class="flex items-center gap-4 px-4 py-3 border-b border-slate-100">
        <div class="ll-skeleton h-9 w-9 rounded-full shrink-0"></div>
        <div class="flex-1 space-y-2">
          <div class="ll-skeleton h-3.5 w-1/3"></div>
          <div class="ll-skeleton h-3 w-1/4"></div>
        </div>
        <div class="ll-skeleton h-6 w-20 rounded-full"></div>
      </div>
    </div>

    <div *ngIf="variant === 'line'" class="ll-skeleton" [style.height]="height" [style.width]="width"></div>
  `
})
export class SkeletonComponent implements OnChanges {
  @Input() variant: 'card' | 'table' | 'line' = 'line';
  @Input() rows = 4;
  @Input() height = '1rem';
  @Input() width = '100%';

  rowsArray: number[] = [0, 1, 2, 3];

  ngOnChanges(): void {
    this.rowsArray = Array.from({ length: Math.max(1, this.rows || 4) }, (_, i) => i);
  }
}
