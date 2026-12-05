import { provideHttpClient, withInterceptors } from '@angular/common/http';
import { ApplicationConfig, provideBrowserGlobalErrorListeners } from '@angular/core';
import { provideRouter, withComponentInputBinding } from '@angular/router';
import { routes } from './app.routes';
import { AdminAuthService } from './core/auth/admin-auth.service';
import { adminAuthInterceptor } from './core/http/auth.interceptor';
import { AdminDashboardService } from './core/services/admin-dashboard.service';
import { AiGovernanceService } from './core/services/ai-governance.service';
import { AuditLogService } from './core/services/audit-log.service';
import { ContractorVerificationService } from './core/services/contractor-verification.service';
import { DisputeService } from './core/services/dispute.service';
import { NotificationGovernanceService } from './core/services/notification-governance.service';
import { ProjectGovernanceService } from './core/services/project-governance.service';
import { SystemSettingsService } from './core/services/system-settings.service';
import { UserGovernanceService } from './core/services/user-governance.service';
import { StubAdminAuthService } from './data/services/stub-admin-auth.service';
import { StubAdminDashboardService } from './data/services/stub-admin-dashboard.service';
import { StubAiGovernanceService } from './data/services/stub-ai-governance.service';
import { StubAuditLogService } from './data/services/stub-audit-log.service';
import { StubContractorVerificationService } from './data/services/stub-contractor-verification.service';
import { StubDisputeService } from './data/services/stub-dispute.service';
import { StubNotificationGovernanceService } from './data/services/stub-notification-governance.service';
import { StubProjectGovernanceService } from './data/services/stub-project-governance.service';
import { StubSystemSettingsService } from './data/services/stub-system-settings.service';
import { StubUserGovernanceService } from './data/services/stub-user-governance.service';

export const appConfig: ApplicationConfig = {
  providers: [
    provideBrowserGlobalErrorListeners(),
    provideRouter(routes, withComponentInputBinding()),
    provideHttpClient(withInterceptors([adminAuthInterceptor])),
    // Swappable service bindings: replace Stub* with Http* classes for .NET JWT backend
    { provide: AdminAuthService, useClass: StubAdminAuthService },
    { provide: AdminDashboardService, useClass: StubAdminDashboardService },
    { provide: ContractorVerificationService, useClass: StubContractorVerificationService },
    { provide: UserGovernanceService, useClass: StubUserGovernanceService },
    { provide: ProjectGovernanceService, useClass: StubProjectGovernanceService },
    { provide: DisputeService, useClass: StubDisputeService },
    { provide: AiGovernanceService, useClass: StubAiGovernanceService },
    { provide: AuditLogService, useClass: StubAuditLogService },
    { provide: SystemSettingsService, useClass: StubSystemSettingsService },
    { provide: NotificationGovernanceService, useClass: StubNotificationGovernanceService },
  ],
};
