import { Routes } from '@angular/router';
import { Upload } from './upload/upload';

export const routes: Routes = [
  { path: '', redirectTo: 'upload', pathMatch: 'full' },
  { path: 'upload', component: Upload },
  //{ path: '**', redirectTo: 'upload' },
];