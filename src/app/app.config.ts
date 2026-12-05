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
import { HttpAdminAuthService } from './data/services/http-admin-auth.service';
import { HttpAdminDashboardService } from './data/services/http-admin-dashboard.service';
import { HttpAiGovernanceService } from './data/services/http-ai-governance.service';
import { HttpAuditLogService } from './data/services/http-audit-log.service';
import { HttpContractorVerificationService } from './data/services/http-contractor-verification.service';
import { HttpDisputeService } from './data/services/http-dispute.service';
import { HttpNotificationGovernanceService } from './data/services/http-notification-governance.service';
import { HttpProjectGovernanceService } from './data/services/http-project-governance.service';
import { HttpSystemSettingsService } from './data/services/http-system-settings.service';
import { HttpUserGovernanceService } from './data/services/http-user-governance.service';

export const appConfig: ApplicationConfig = {
  providers: [
    provideBrowserGlobalErrorListeners(),
    provideRouter(routes, withComponentInputBinding()),
    provideHttpClient(withInterceptors([adminAuthInterceptor])),
    // Live .NET 10 Web API service bindings
    { provide: AdminAuthService, useClass: HttpAdminAuthService },
    { provide: AdminDashboardService, useClass: HttpAdminDashboardService },
    { provide: ContractorVerificationService, useClass: HttpContractorVerificationService },
    { provide: UserGovernanceService, useClass: HttpUserGovernanceService },
    { provide: ProjectGovernanceService, useClass: HttpProjectGovernanceService },
    { provide: DisputeService, useClass: HttpDisputeService },
    { provide: AiGovernanceService, useClass: HttpAiGovernanceService },
    { provide: AuditLogService, useClass: HttpAuditLogService },
    { provide: SystemSettingsService, useClass: HttpSystemSettingsService },
    { provide: NotificationGovernanceService, useClass: HttpNotificationGovernanceService },
  ],
};
