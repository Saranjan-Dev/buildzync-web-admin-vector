import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { ADMIN_API_ENDPOINTS } from '../../core/config/admin-api-endpoints';
import { ApiService } from '../../core/http/api.service';
import { SystemSettingsService } from '../../core/services/system-settings.service';
import {
  AdminProfileUpdateRequest,
  NotificationTemplate,
  PlatformSettingItem,
  PolicyDocument,
  ServiceCategory,
  SystemSettingsBundle,
} from '../models';

/**
 * Production HTTP implementation of SystemSettingsService wired to .NET Admin endpoints.
 */
@Injectable()
export class HttpSystemSettingsService extends SystemSettingsService {
  private readonly api = inject(ApiService);

  override getSettingsBundle(): Observable<SystemSettingsBundle> {
    return this.api.get<SystemSettingsBundle>(ADMIN_API_ENDPOINTS.settings.list);
  }

  override updatePlatformSetting(
    settingKey: string,
    value: string,
    expectedVersion: number,
  ): Observable<PlatformSettingItem> {
    return this.api.patch<PlatformSettingItem, { value: string; expectedVersion: number }>(
      ADMIN_API_ENDPOINTS.settings.update(settingKey),
      { value, expectedVersion },
    );
  }

  override saveNotificationTemplate(
    template: Partial<NotificationTemplate> & { id?: string },
  ): Observable<NotificationTemplate> {
    if (template.id) {
      return this.api.patch<NotificationTemplate, Partial<NotificationTemplate>>(
        ADMIN_API_ENDPOINTS.notificationTemplates.update(template.id),
        template,
      );
    }
    return this.api.post<NotificationTemplate, Partial<NotificationTemplate>>(
      ADMIN_API_ENDPOINTS.notificationTemplates.list,
      template,
    );
  }

  override publishNotificationTemplate(templateId: string): Observable<NotificationTemplate> {
    return this.api.post<NotificationTemplate, Record<string, never>>(
      ADMIN_API_ENDPOINTS.notificationTemplates.publish(templateId),
      {},
    );
  }

  override savePolicyDocument(
    policy: Partial<PolicyDocument> & { id?: string },
  ): Observable<PolicyDocument> {
    return this.api.post<PolicyDocument, Partial<PolicyDocument>>(
      ADMIN_API_ENDPOINTS.policies.createOrPublish,
      policy,
    );
  }

  override toggleServiceCategory(categoryId: string): Observable<ServiceCategory> {
    return this.api.post<ServiceCategory, Record<string, never>>(
      ADMIN_API_ENDPOINTS.settings.serviceCategoryToggle(categoryId),
      {},
    );
  }

  override updateAdminProfile(
    request: AdminProfileUpdateRequest,
  ): Observable<AdminProfileUpdateRequest> {
    return this.api.patch<AdminProfileUpdateRequest, AdminProfileUpdateRequest>(
      ADMIN_API_ENDPOINTS.profile.update,
      request,
    );
  }

  override revokeOtherSessions(): Observable<{ revokedCount: number; newTokenVersion: number }> {
    return this.api.post<{ revokedCount: number; newTokenVersion: number }, Record<string, never>>(
      ADMIN_API_ENDPOINTS.profile.revokeOtherSessions,
      {},
    );
  }
}
