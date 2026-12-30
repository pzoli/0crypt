import { ApplicationConfig, provideBrowserGlobalErrorListeners } from '@angular/core';
import { provideHttpClient, withXhr } from '@angular/common/http';
import { provideRouter } from '@angular/router';
import Aura from '@primeuix/themes/aura';
import { providePrimeNG } from 'primeng/config';
import { routes } from './app.routes';

const primeUiLicense = 'eyJpZCI6IjM2NGMwNzY4LTZhMzQtNDdjMy04ZTgyLTdlOTZhYmRjOThkYSIsInByb2R1Y3QiOiJwcmltZXVpIiwidGllciI6ImNvbW11bml0eSIsInR5cGUiOiJkZXYiLCJpYXQiOjE3OTgwMzAwMzcsImV4cCI6MTgyOTU2NjAzN30.a6N0sr5f550zSoC39Cq3p5qIVuPUkxRWoCBAU34c1STUpcFzlTGkk7n8ZsLzxXc15boka4DjWsJIixPDebcfCg';

export const appConfig: ApplicationConfig = {
  providers: [
    provideBrowserGlobalErrorListeners(),
    provideHttpClient(withXhr()),
    provideRouter(routes),
    providePrimeNG({
      license: primeUiLicense,
      theme: {
        preset: Aura,
      },
    }),
  ],
};
