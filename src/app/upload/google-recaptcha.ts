import {
  AfterViewInit,
  Component,
  ElementRef,
  OnDestroy,
  ViewChild,
  input,
  output,
  signal,
} from '@angular/core';

interface GoogleRecaptchaApi {
  ready(callback: () => void): void;
  render(
    container: HTMLElement,
    options: {
      sitekey: string;
      callback: (token: string) => void;
      'expired-callback': () => void;
      'error-callback': () => void;
    },
  ): number;
  reset(widgetId?: number): void;
}

declare global {
  interface Window {
    grecaptcha?: GoogleRecaptchaApi;
  }
}

let recaptchaApiPromise: Promise<GoogleRecaptchaApi> | undefined;

function loadRecaptchaApi(): Promise<GoogleRecaptchaApi> {
  if (!recaptchaApiPromise) {
    recaptchaApiPromise = new Promise<void>((resolve, reject) => {
      if (window.grecaptcha) {
        resolve();
        return;
      }

      const script = document.createElement('script');
      script.src = 'https://www.google.com/recaptcha/api.js?render=explicit';
      script.async = true;
      script.defer = true;
      script.onload = () => resolve();
      script.onerror = () => reject(new Error('Google reCAPTCHA script could not be loaded.'));
      document.head.appendChild(script);
    }).then(
      () =>
        new Promise<GoogleRecaptchaApi>((resolve, reject) => {
          const api = window.grecaptcha;
          if (!api) {
            reject(new Error('Google reCAPTCHA API was not initialized.'));
            return;
          }
          api.ready(() => resolve(api));
        }),
    );
  }

  return recaptchaApiPromise;
}

@Component({
  selector: 'app-google-recaptcha',
  template: `
    <div #container></div>
    @if (errorMessage()) {
      <p role="alert">{{ errorMessage() }}</p>
    }
  `,
})
export class GoogleRecaptcha implements AfterViewInit, OnDestroy {
  readonly siteKey = input.required<string>();
  readonly verified = output<string | null>();
  readonly errorMessage = signal('');

  @ViewChild('container', { static: true }) private container!: ElementRef<HTMLElement>;
  private widgetId: number | undefined;
  private destroyed = false;

  ngAfterViewInit(): void {
    void this.renderWidget();
  }

  ngOnDestroy(): void {
    this.destroyed = true;
  }

  reset(): void {
    this.verified.emit(null);
    if (this.widgetId !== undefined) {
      window.grecaptcha?.reset(this.widgetId);
    }
  }

  private async renderWidget(): Promise<void> {
    try {
      const api = await loadRecaptchaApi();
      if (this.destroyed) {
        return;
      }

      this.widgetId = api.render(this.container.nativeElement, {
        sitekey: this.siteKey(),
        callback: (token) => {
          this.errorMessage.set('');
          this.verified.emit(token);
        },
        'expired-callback': () => this.verified.emit(null),
        'error-callback': () => {
          this.errorMessage.set('A reCAPTCHA nem érhető el. Ellenőrizd a kapcsolatot, majd próbáld újra.');
          this.verified.emit(null);
        },
      });
    } catch (error) {
      console.error('Google reCAPTCHA betöltése nem sikerült:', error);
      this.errorMessage.set('A reCAPTCHA betöltése nem sikerült. Frissítsd az oldalt az újrapróbáláshoz.');
    }
  }
}
