import { CommonModule } from '@angular/common';
import { Component } from '@angular/core';
import { LucideAngularModule } from 'lucide-angular';
import { SupabaseService } from '../../core/services/supabase.service';

@Component({
  selector: 'app-setup-banner',
  standalone: true,
  imports: [CommonModule, LucideAngularModule],
  template: `
    <div
      *ngIf="!supabase.isConfigured"
      class="no-print bg-amber-50 border-b border-amber-200/80 text-amber-900 px-4 py-2.5 text-xs sm:text-sm"
    >
      <div class="max-w-7xl mx-auto flex flex-wrap items-center justify-center gap-2 text-center">
        <lucide-icon name="alert-triangle" class="h-4 w-4 text-amber-600 shrink-0"></lucide-icon>
        <span>
          <strong>Supabase not connected yet:</strong>
          Add your Project URL &amp; anon key in
          <code class="px-1.5 py-0.5 rounded bg-amber-100 font-mono text-[11px]">src/environments/environment.ts</code>
          and run the migrations in <code class="px-1.5 py-0.5 rounded bg-amber-100 font-mono text-[11px]">supabase/migrations/</code>
          to enable live Auth, Database, QR registration &amp; Stamp issuance.
        </span>
      </div>
    </div>
  `
})
export class SetupBannerComponent {
  constructor(readonly supabase: SupabaseService) {}
}
