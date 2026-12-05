import { Injectable, inject } from '@angular/core';
import { Observable, map, switchMap, throwError } from 'rxjs';
import { AdminAuthService } from '../../core/auth/admin-auth.service';
import { ADMIN_API_ENDPOINTS } from '../../core/config/admin-api-endpoints';
import { ApiService } from '../../core/http/api.service';
import { SystemSettingsService } from '../../core/services/system-settings.service';
import {
  BackendCurrentUserResponse,
  BackendSystemSettingResponse,
  mapSystemSettingItem,
  mapSystemSettingsBundle,
  toValidValueJson,
} from '../mappers/backend-dto.mappers';
import {
  AdminProfileUpdateRequest,
  ApiErrorEnvelope,
  NotificationTemplate,
  PlatformSettingItem,
  PolicyDocument,
  ServiceCategory,
  SystemSettingsBundle,
} from '../models';

/**
 * Live HTTP implementation of SystemSettingsService wired to .NET 10 Admin endpoints:
 * - GET /api/v1/admin/settings
 * - PATCH /api/v1/admin/settings/{settingKey}
 * - PATCH /api/v1/auth/me (admin profile update)
 */
@Injectable()
export class HttpSystemSettingsService extends SystemSettingsService {
  private readonly api = inject(ApiService);
  private readonly authService = inject(AdminAuthService);

  override getSettingsBundle(): Observable<SystemSettingsBundle> {
    return this.api
      .get<BackendSystemSettingResponse[]>(ADMIN_API_ENDPOINTS.settings.list)
      .pipe(map((settings) => mapSystemSettingsBundle(settings, this.authService.currentAdmin())));
  }

  override updatePlatformSetting(
    settingKey: string,
    value: string,
    expectedVersion: number,
  ): Observable<PlatformSettingItem> {
    return this.api
      .patch<
        BackendSystemSettingResponse,
        { valueJson: string; expectedRowVersion?: number }
      >(ADMIN_API_ENDPOINTS.settings.update(settingKey), {
        valueJson: toValidValueJson(value),
        expectedRowVersion: expectedVersion > 0 ? expectedVersion : undefined,
      })
      .pipe(map(mapSystemSettingItem));
  }

  override saveNotificationTemplate(
    _template: Partial<NotificationTemplate> & { id?: string },
  ): Observable<NotificationTemplate> {
    return this.unsupportedFeature('Notification template CRUD');
  }

  override publishNotificationTemplate(_templateId: string): Observable<NotificationTemplate> {
    return this.unsupportedFeature('Notification template publishing');
  }

  override savePolicyDocument(
    _policy: Partial<PolicyDocument> & { id?: string },
  ): Observable<PolicyDocument> {
    return this.unsupportedFeature('Policy document management');
  }

  override toggleServiceCategory(_categoryId: string): Observable<ServiceCategory> {
    return this.unsupportedFeature('Service category toggling');
  }

  override updateAdminProfile(
    request: AdminProfileUpdateRequest,
  ): Observable<AdminProfileUpdateRequest> {
    return this.api
      .patch<BackendCurrentUserResponse, { fullName?: string; phone?: string }>(
        ADMIN_API_ENDPOINTS.auth.me,
        {
          fullName: request.fullName,
          phone: request.phone || undefined,
        },
      )
      .pipe(
        switchMap(() => this.authService.loadCurrentAdmin()),
        map((principal) => ({
          fullName: principal.fullName,
          email: principal.email,
          phone: principal.phone,
        })),
      );
  }

  override revokeOtherSessions(): Observable<{ revokedCount: number; newTokenVersion: number }> {
    return this.unsupportedFeature('Secondary session revocation');
  }

  private unsupportedFeature<T>(featureName: string): Observable<T> {
    const err: ApiErrorEnvelope = {
      status: 501,
      code: 'ENDPOINT_NOT_EXPOSED',
      message: `${featureName} is not exposed on the current BuildZync.Api governance surface.`,
    };
    return throwError(() => err);
  }
}
