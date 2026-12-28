# 0crypt
This is an Angular client for WebEncArtA on-the-fly AES256 encriptor SpringBoot server.

This project was generated using [Angular CLI](https://github.com/angular/angular-cli) version 22.1.8.

## Development server

To start a local development server, run:

```bash
ng serve
```

Once the server is running, open your browser and navigate to `http://localhost:4200/`. The application will automatically reload whenever you modify any of the source files.
File uploads connect directly to Spring Boot without an Angular proxy. Local development uses `http://localhost:8888`; hosted clients use `https://integrity.exprog.hu:8888/api/upload`.

## Code scaffolding

Angular CLI includes powerful code scaffolding tools. To generate a new component, run:

```bash
ng generate component component-name
```

For a complete list of available schematics (such as `components`, `directives`, or `pipes`), run:

```bash
ng generate --help
```

## Building

To build the project run:

```bash
ng build
```

This will compile your project and store the build artifacts in the `dist/` directory. By default, the production build optimizes your application for performance and speed.

## Running unit tests

To execute unit tests with the [Vitest](https://vitest.dev/) test runner, use the following command:

```bash
ng test
```

## Upload reCAPTCHA

The upload page uses Google reCAPTCHA v2. The response token is sent to `/api/upload` as the `g-recaptcha-response` multipart field; the backend must validate it with Google's verification API and a secret key before accepting the upload. Keep that secret on the server, never in the Angular app.

The Spring Boot upload session is retained across page reloads and expires after 30 minutes of inactivity.

## Running end-to-end tests

For end-to-end (e2e) testing, run:

```bash
ng e2e
```

Angular CLI does not come with an end-to-end testing framework by default. You can choose one that suits your needs.

## Additional Resources

For more information on using the Angular CLI, including detailed command references, visit the [Angular CLI Overview and Command Reference](https://angular.dev/tools/cli) page.
