import { NgModule } from '@angular/core';
import { RouterModule } from '@angular/router';
import { Download } from './download';

@NgModule({
  imports: [
    Download,
    RouterModule.forChild([{ path: '', component: Download }]),
  ],
})
export class DownloadModule {}
