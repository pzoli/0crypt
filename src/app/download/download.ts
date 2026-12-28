import { HttpClient } from '@angular/common/http';
import { Component, inject } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';

@Component({
  imports: [FormsModule, RouterLink],
  selector: 'app-download',
  styleUrl: './download.css',
  templateUrl: './download.html',
})
export class Download {
  private readonly http = inject(HttpClient);
  private readonly apiBaseUrl =
    window.location.hostname === 'localhost'
      ? 'http://localhost:8888'
      : 'https://integrity.exprog.hu:8888';

  fileName = '';
  userPassword = '';
  downloading = false;
  errorMessage = '';

  downloadFile(): void {
    const fileName = this.fileName.trim();
    if (!fileName || this.downloading) {
      return;
    }

    const url = new URL(
      `/download/${encodeURIComponent(fileName)}`,
      this.apiBaseUrl,
    );
    this.downloading = true;
    this.errorMessage = '';

    this.http
      .get(url.toString(), {
        observe: 'response',
        responseType: 'blob',
        headers: { 'X-User-Password': this.userPassword },
        withCredentials: true,
      })
      .subscribe({
        next: (response) => {
          if (!response.body) {
            this.errorMessage = 'A letöltött fájl üres.';
            this.downloading = false;
            return;
          }

          const objectUrl = URL.createObjectURL(response.body);
          const anchor = document.createElement('a');
          anchor.href = objectUrl;
          anchor.download = this.getDownloadName(response.headers.get('Content-Disposition'), fileName);
          anchor.click();
          setTimeout(() => URL.revokeObjectURL(objectUrl), 0);
          this.downloading = false;
        },
        error: (error: unknown) => {
          console.error('Letöltési hiba:', error);
          this.errorMessage = 'A fájl letöltése nem sikerült. Ellenőrizd a fájlnevet és a jelszót.';
          this.downloading = false;
        },
      });
  }

  private getDownloadName(contentDisposition: string | null, fileName: string): string {
    const utf8FileName = contentDisposition?.match(/filename\*=UTF-8''([^;]+)/i)?.[1];
    if (utf8FileName) {
      return decodeURIComponent(utf8FileName);
    }

    const fallbackFileName = contentDisposition?.match(/filename="?([^";]+)"?/i)?.[1];
    return fallbackFileName ?? fileName.replace(/\.enc$/i, '');
  }
}
