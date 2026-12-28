import { NgModule } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Upload } from './upload';
import { FileUploadModule } from 'primeng/fileupload';

@NgModule({
  declarations: [],
  imports: [CommonModule, Upload, FileUploadModule],
  exports: [Upload],
})
export class UploadModule {}
