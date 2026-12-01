import { ApplicationConfig, provideBrowserGlobalErrorListeners } from '@angular/core';

// kein Router: eine einzige Seite; der #-Teil der URL gehört dem Teilen-Link
export const appConfig: ApplicationConfig = {
  providers: [provideBrowserGlobalErrorListeners()],
};
