import { mergeApplicationConfig, ApplicationConfig } from '@angular/core';
import { provideServerRendering, withRoutes } from '@angular/ssr';
import { serverRoutes } from './app.routes.server';
import { provideHttpClient } from '@angular/common/http';
import 'zone.js';

const serverConfig: ApplicationConfig = {
  providers: [
     provideHttpClient(),
    provideServerRendering(withRoutes(serverRoutes))
  ]
};

export const config = mergeApplicationConfig( serverConfig);
