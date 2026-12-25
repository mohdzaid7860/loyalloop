import { CommonModule } from '@angular/common';
import { Component, Input } from '@angular/core';

@Component({
  selector: 'app-brand-logo',
  standalone: true,
  imports: [CommonModule],
  template: `
    <span class="inline-flex items-center gap-2.5 select-none">
      <span
        class="relative flex items-center justify-center rounded-xl bg-gradient-to-br from-brand-indigo via-brand-violet to-brand-cyan text-white shadow-glow"
        [ngClass]="size === 'sm' ? 'h-8 w-8' : size === 'lg' ? 'h-11 w-11' : 'h-9 w-9'"
      >
        <svg viewBox="0 0 24 24" class="h-[58%] w-[58%]" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
          <path d="M12 3a9 9 0 1 0 9 9" />
          <path d="M12 7a5 5 0 1 0 5 5" />
          <circle cx="17" cy="7" r="2.2" fill="currentColor" stroke="none" />
        </svg>
      </span>
      <span
        *ngIf="showWordmark"
        class="font-display font-extrabold tracking-tight"
        [ngClass]="[
          size === 'sm' ? 'text-lg' : size === 'lg' ? 'text-2xl' : 'text-xl',
          inverted ? 'text-white' : 'text-brand-navy'
        ]"
      >
        Loyal<span [ngClass]="inverted ? 'text-cyan-300' : 'text-brand-indigo'">Loop</span>
      </span>
    </span>
  `
})
export class BrandLogoComponent {
  @Input() size: 'sm' | 'md' | 'lg' = 'md';
  @Input() showWordmark = true;
  @Input() inverted = false;
}
