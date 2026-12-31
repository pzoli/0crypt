import { ComponentFixture, TestBed } from '@angular/core/testing';
import { HttpEventType, provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { provideRouter } from '@angular/router';
import { MessageService } from 'primeng/api';
import { FileUpload, FileUploadHandlerEvent } from 'primeng/fileupload';
import { Upload } from './upload';

describe('Upload', () => {
  let component: Upload;
  let fixture: ComponentFixture<Upload>;
  let httpTesting: HttpTestingController;

  beforeEach(async () => {
    window.grecaptcha = {
      ready: (callback) => callback(),
      render: () => 1,
      reset: () => undefined,
    };

    await TestBed.configureTestingModule({
      imports: [Upload],
      providers: [provideHttpClient(), provideHttpClientTesting(), provideRouter([])],
    }).compileComponents();

    fixture = TestBed.createComponent(Upload);
    component = fixture.componentInstance;
    httpTesting = TestBed.inject(HttpTestingController);
    fixture.detectChanges();
    await fixture.whenStable();
  });

  afterEach(() => {
    httpTesting.verify();
    delete window.grecaptcha;
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it('does not upload without a captcha response', () => {
    const fileUpload = { clear: vi.fn() } as unknown as FileUpload;
    const event = { files: [new File(['contents'], 'file.txt')] } as FileUploadHandlerEvent;

    component.onCustomUpload(event, fileUpload);

    httpTesting.expectNone('http://localhost:8888/upload');
  });

  it('rejects an invalid password before sending the upload', () => {
    const fileUpload = { clear: vi.fn() } as unknown as FileUpload;
    const event = { files: [new File(['contents'], 'file.txt')] } as FileUploadHandlerEvent;
    component.onCaptchaResolved('verified-token');
    component.userPassword = 'bad pass';

    expect(component.hasValidPassword).toBe(false);
    component.onCustomUpload(event, fileUpload);

    httpTesting.expectNone('http://localhost:8888/upload');
    fixture.detectChanges();
    expect((fixture.nativeElement as HTMLElement).querySelector('[role="alert"]')?.textContent).toContain(
      'legalább 8 karakteres',
    );
  });

  it('accepts exactly eight ASCII letters and digits', () => {
    component.userPassword = 'Abcd1234';

    expect(component.hasValidPassword).toBe(true);
  });

  it('shows upload failures in a sticky toast', () => {
    const fileUpload = { clear: vi.fn() } as unknown as FileUpload;
    const event = { files: [new File(['contents'], 'file.txt')] } as FileUploadHandlerEvent;
    const messageService = fixture.debugElement.injector.get(MessageService);
    const addMessage = vi.spyOn(messageService, 'add');
    component.userPassword = 'uploadsecret';
    component.onCaptchaResolved('verified-token');
    component.onCustomUpload(event, fileUpload);

    httpTesting.expectOne('http://localhost:8888/upload').flush(
      { message: 'A feltöltés elutasítva.' },
      { status: 500, statusText: 'Server Error' },
    );

    expect(addMessage).toHaveBeenCalledWith(
      expect.objectContaining({
        severity: 'error',
        summary: 'Feltöltési hiba',
        detail: 'A feltöltés elutasítva.',
        sticky: true,
      }),
    );
    expect(component.uploading()).toBe(false);
  });

  it('sends the captcha response and updates the visible upload progress', async () => {
    const fileUpload = { clear: vi.fn() } as unknown as FileUpload;
    const event = { files: [new File(['contents'], 'file.txt')] } as FileUploadHandlerEvent;
    component.emails = [' one@example.com ', '', 'two@example.com'];
    component.userPassword = 'uploadsecret';
    component.onCaptchaResolved('verified-token');

    component.onCustomUpload(event, fileUpload);

    const request = httpTesting.expectOne('http://localhost:8888/upload');
    expect((request.request.body as FormData).get('g-recaptcha-response')).toBe('verified-token');
    expect((request.request.body as FormData).getAll('targetemail')).toEqual([
      'one@example.com',
      'two@example.com',
    ]);
    expect((request.request.body as FormData).get('userpassword')).toBe('uploadsecret');
    expect(request.request.withCredentials).toBe(true);
    expect(component.captchaToken).toBeNull();
    request.event({ type: HttpEventType.UploadProgress, loaded: 400, total: 1000 });
    await fixture.whenStable();
    expect(component.progress()).toBe(40);
    expect((fixture.nativeElement as HTMLElement).querySelector('progress')?.value).toBe(40);
    request.flush({ uploaded: true });
    expect(fileUpload.clear).toHaveBeenCalledOnce();
    expect(component.uploading()).toBe(false);
  });

  it('keeps at least one email field available', () => {
    component.removeEmail(0);

    expect(component.emails).toEqual(['']);

    component.addEmail(0);
    expect(component.emails).toEqual(['', '']);
  });
});
