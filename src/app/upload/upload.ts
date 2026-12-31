import { Component, inject, signal, ViewChild } from '@angular/core';
import { HttpClient, HttpEventType } from '@angular/common/http';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { FileUpload, FileUploadHandlerEvent, FileUploadModule } from 'primeng/fileupload';
import { GoogleRecaptcha } from './google-recaptcha';

const uploadPasswordPattern = /^[A-Za-z0-9]{8,}$/;

@Component({
  imports: [FileUploadModule, FormsModule, GoogleRecaptcha, RouterLink],
  selector: 'app-upload',
  styleUrl: './upload.css',
  templateUrl: './upload.html',
})
export class Upload {
  private readonly http = inject(HttpClient);
  private readonly uploadUrl =
    window.location.hostname === 'localhost'
      ? 'http://localhost:8888/upload'
      : 'https://integrity.exprog.hu:8888/api/upload';
  @ViewChild(GoogleRecaptcha) private captcha?: GoogleRecaptcha;
  readonly recaptchaSiteKey = '6Ldc-1IuAAAAACJ4nYOkr_dq6m-WPHYZJ2cNQOLg';
  captchaToken: string | null = null;
  readonly uploading = signal(false);
  readonly progress = signal<number | null>(null);
  userPassword = '';
  emails = [''];

  get hasValidPassword(): boolean {
    return uploadPasswordPattern.test(this.userPassword);
  }

  addEmail(index: number): void {
    this.emails.splice(index + 1, 0, '');
  }

  removeEmail(index: number): void {
    if (this.emails.length > 1) {
      this.emails.splice(index, 1);
    }
  }

  onCaptchaResolved(token: string | null): void {
    this.captchaToken = token;
  }

  onCustomUpload(event: FileUploadHandlerEvent, fileUpload: FileUpload): void {
    const captchaToken = this.captchaToken;
    if (!captchaToken || !this.hasValidPassword || this.uploading() || event.files.length === 0) {
      return;
    }

    const formData = new FormData();

    // 1. Opcionális form mezők -> a WebFluxban FormPartEvent-ként érkeznek
    formData.append('userpassword', this.userPassword);
    formData.append('g-recaptcha-response', captchaToken);
    for (const email of this.emails) {
      const trimmedEmail = email.trim();
      if (trimmedEmail) {
        formData.append('targetemail', trimmedEmail);
      }
    }

    // 2. Fájlok hozzáadása -> a WebFluxban FilePartEvent-ként érkeznek
    for (const file of event.files) {
      formData.append('file', file, file.name);
    }

    this.captchaToken = null;
    this.captcha?.reset();
    this.uploading.set(true);
    this.progress.set(0);

    // FONTOS: ne állíts be manuálisan 'Content-Type: multipart/form-data' headert!
    this.http
      .post(this.uploadUrl, formData, {
        withCredentials: true,
        reportProgress: true,
        observe: 'events',
      })
      .subscribe({
        next: (httpEvent) => {
          if (httpEvent.type === HttpEventType.UploadProgress) {
            this.progress.set(
              httpEvent.total
                ? Math.round((100 * httpEvent.loaded) / httpEvent.total)
                : null,
            );
          } else if (httpEvent.type === HttpEventType.Response) {
            console.log('Szerver válasza:', httpEvent.body);
            this.progress.set(null);
            this.uploading.set(false);
            fileUpload.clear(); // sikeres feltöltés után üríti a kiválasztott fájlokat
          }
        },
        error: (err) => {
          console.error('Feltöltési hiba:', err);
          this.progress.set(null);
          this.uploading.set(false);
        },
      });
  }
}
