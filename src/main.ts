import { enableProdMode, importProvidersFrom } from '@angular/core';
import { bootstrapApplication } from '@angular/platform-browser';
import { BrowserAnimationsModule } from '@angular/platform-browser/animations';
import { RouterModule } from '@angular/router';
import { LucideAngularModule } from 'lucide-angular';
import { AppComponent } from './app/app.component';
import { APP_ROUTES } from './app/app.routes';
import { LOYALLOOP_ICONS } from './app/shared/icons/icons';
import { environment } from './environments/environment';

if (environment.production) {
  enableProdMode();
}

bootstrapApplication(AppComponent, {
  providers: [
    importProvidersFrom(
      BrowserAnimationsModule,
      RouterModule.forRoot(APP_ROUTES, { scrollPositionRestoration: 'top' }),
      LucideAngularModule.pick(LOYALLOOP_ICONS)
    )
  ]
}).catch(err => console.error(err));
