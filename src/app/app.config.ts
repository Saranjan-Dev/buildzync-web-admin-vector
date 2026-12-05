import { provideHttpClient, withInterceptors } from '@angular/common/http';
import { ApplicationConfig, provideBrowserGlobalErrorListeners } from '@angular/core';
import { provideRouter, withComponentInputBinding } from '@angular/router';
import { routes } from './app.routes';
import { AdminAuthService } from './core/auth/admin-auth.service';
import { adminAuthInterceptor } from './core/http/auth.interceptor';
import { AdminDashboardService } from './core/services/admin-dashboard.service';
import { ContractorVerificationService } from './core/services/contractor-verification.service';
import { StubAdminAuthService } from './data/services/stub-admin-auth.service';
import { StubAdminDashboardService } from './data/services/stub-admin-dashboard.service';
import { StubContractorVerificationService } from './data/services/stub-contractor-verification.service';

export const appConfig: ApplicationConfig = {
  providers: [
    provideBrowserGlobalErrorListeners(),
    provideRouter(routes, withComponentInputBinding()),
    provideHttpClient(withInterceptors([adminAuthInterceptor])),
    // Swappable service bindings: replace Stub* with Http* classes for .NET JWT backend
    { provide: AdminAuthService, useClass: StubAdminAuthService },
    { provide: AdminDashboardService, useClass: StubAdminDashboardService },
    { provide: ContractorVerificationService, useClass: StubContractorVerificationService },
  ],
};
