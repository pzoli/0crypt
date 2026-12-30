import { ComponentFixture, TestBed } from '@angular/core/testing';
import { HttpEventType, provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { provideRouter } from '@angular/router';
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

  it('sends the captcha response and updates the visible upload progress', async () => {
    const fileUpload = { clear: vi.fn() } as unknown as FileUpload;
    const event = { files: [new File(['contents'], 'file.txt')] } as FileUploadHandlerEvent;
    component.emails = [' one@example.com ', '', 'two@example.com'];
    component.userPassword = 'upload-secret';
    component.onCaptchaResolved('verified-token');

    component.onCustomUpload(event, fileUpload);

    const request = httpTesting.expectOne('http://localhost:8888/upload');
    expect((request.request.body as FormData).get('g-recaptcha-response')).toBe('verified-token');
    expect((request.request.body as FormData).getAll('targetemail')).toEqual([
      'one@example.com',
      'two@example.com',
    ]);
    expect((request.request.body as FormData).get('userpassword')).toBe('upload-secret');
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
