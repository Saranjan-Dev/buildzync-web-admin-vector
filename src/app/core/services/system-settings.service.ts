import { Observable } from 'rxjs';
import {
  AdminProfileUpdateRequest,
  NotificationTemplate,
  PlatformSettingItem,
  PolicyDocument,
  ServiceCategory,
  SystemSettingsBundle,
} from '../../data/models';

/**
 * Abstract Platform Configuration, Templates, Policies & Admin Profile contract.
 * Implemented by StubSystemSettingsService (development) or HttpSystemSettingsService (.NET API).
 */
export abstract class SystemSettingsService {
  abstract getSettingsBundle(): Observable<SystemSettingsBundle>;
  abstract updatePlatformSetting(
    settingKey: string,
    value: string,
    expectedVersion: number,
  ): Observable<PlatformSettingItem>;
  abstract saveNotificationTemplate(
    template: Partial<NotificationTemplate> & { id?: string },
  ): Observable<NotificationTemplate>;
  abstract publishNotificationTemplate(templateId: string): Observable<NotificationTemplate>;
  abstract savePolicyDocument(
    policy: Partial<PolicyDocument> & { id?: string },
  ): Observable<PolicyDocument>;
  abstract toggleServiceCategory(categoryId: string): Observable<ServiceCategory>;
  abstract updateAdminProfile(
    request: AdminProfileUpdateRequest,
  ): Observable<AdminProfileUpdateRequest>;
  abstract revokeOtherSessions(): Observable<{ revokedCount: number; newTokenVersion: number }>;
}
