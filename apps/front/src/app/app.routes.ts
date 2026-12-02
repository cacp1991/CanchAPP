import { Route } from '@angular/router';
import { ComponentsPreview } from './core/layout/pages/components-preview/components-preview.component';

export const appRoutes: Route[] = [
  { path: 'preview', component: ComponentsPreview },

  { path: '', redirectTo: '/preview', pathMatch: 'full' },

];
