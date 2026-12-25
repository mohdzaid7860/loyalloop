import { Component } from '@angular/core';
import { RouterModule } from '@angular/router';
import { ConfirmDialogComponent } from './shared/components/confirm-dialog.component';
import { SetupBannerComponent } from './shared/components/setup-banner.component';
import { ToastContainerComponent } from './shared/components/toast-container.component';

@Component({
  selector: 'app-root',
  standalone: true,
  imports: [RouterModule, SetupBannerComponent, ToastContainerComponent, ConfirmDialogComponent],
  template: `
    <app-setup-banner></app-setup-banner>
    <router-outlet></router-outlet>
    <app-toast-container></app-toast-container>
    <app-confirm-dialog></app-confirm-dialog>
  `
})
export class AppComponent {}
