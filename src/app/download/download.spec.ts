import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { provideRouter } from '@angular/router';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { MessageService } from 'primeng/api';
import { Download } from './download';

describe('Download', () => {
  let component: Download;
  let fixture: ComponentFixture<Download>;
  let httpTesting: HttpTestingController;
  let createObjectUrl: ReturnType<typeof vi.spyOn>;
  let clickAnchor: ReturnType<typeof vi.spyOn>;

  beforeEach(async () => {
    createObjectUrl = vi.spyOn(URL, 'createObjectURL').mockReturnValue('blob:download');
    clickAnchor = vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(() => undefined);

    await TestBed.configureTestingModule({
      imports: [Download],
      providers: [provideHttpClient(), provideHttpClientTesting(), provideRouter([])],
    }).compileComponents();

    fixture = TestBed.createComponent(Download);
    component = fixture.componentInstance;
    httpTesting = TestBed.inject(HttpTestingController);
    fixture.detectChanges();
  });

  afterEach(() => {
    httpTesting.verify();
    createObjectUrl.mockRestore();
    clickAnchor.mockRestore();
  });

  it('sends the password in a request header, not the query string', () => {
    component.fileName = 'stored file.enc';
    component.userPassword = 'secret&value';

    component.downloadFile();

    const request = httpTesting.expectOne(
      (req) => req.urlWithParams === 'http://localhost:8888/download/stored%20file.enc',
    );
    expect(request.request.headers.get('X-User-Password')).toBe('secret&value');
    expect(request.request.params.has('userpassword')).toBe(false);
    expect(request.request.withCredentials).toBe(true);

    request.flush(new Blob(['decrypted']), {
      headers: { 'Content-Disposition': 'attachment; filename="original.txt"' },
    });

    expect(createObjectUrl).toHaveBeenCalledOnce();
    expect(clickAnchor).toHaveBeenCalledOnce();
    expect(component.downloading).toBe(false);
  });

  it('shows download failures in a sticky toast', () => {
    const messageService = fixture.debugElement.injector.get(MessageService);
    const addMessage = vi.spyOn(messageService, 'add');
    component.fileName = 'missing.enc';
    component.userPassword = 'wrong-password';

    component.downloadFile();

    httpTesting.expectOne('http://localhost:8888/download/missing.enc').flush(
      new Blob(['not found']),
      { status: 404, statusText: 'Not Found' },
    );

    expect(addMessage).toHaveBeenCalledWith(
      expect.objectContaining({
        severity: 'error',
        summary: 'Letöltési hiba',
        detail: expect.stringContaining('HTTP 404'),
        sticky: true,
      }),
    );
    expect(component.downloading).toBe(false);
  });
});
