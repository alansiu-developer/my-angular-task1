import { bootstrapApplication } from '@angular/platform-browser';
import { App } from './app/app';
import { provideHttpClient, withInterceptorsFromDi } from '@angular/common/http';
import 'zone.js';

bootstrapApplication(App, {
  providers: [
    provideHttpClient(withInterceptorsFromDi())
  ]
}).catch((err) => console.error(err));