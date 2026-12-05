import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { ADMIN_API_ENDPOINTS } from '../../core/config/admin-api-endpoints';
import { ApiService } from '../../core/http/api.service';
import { NotificationGovernanceService } from '../../core/services/notification-governance.service';
import {
  AdminNotificationItem,
  CreateAnnouncementRequest,
  NotificationDeliveryRecord,
  PlatformAnnouncement,
} from '../models';

/**
 * Production HTTP implementation of NotificationGovernanceService wired to .NET Admin endpoints.
 */
@Injectable()
export class HttpNotificationGovernanceService extends NotificationGovernanceService {
  private readonly api = inject(ApiService);

  override getInbox(): Observable<AdminNotificationItem[]> {
    return this.api.get<AdminNotificationItem[]>(ADMIN_API_ENDPOINTS.notifications.inbox);
  }

  override markInboxRead(notificationId: string): Observable<AdminNotificationItem> {
    return this.api.post<AdminNotificationItem, Record<string, never>>(
      ADMIN_API_ENDPOINTS.notifications.markRead(notificationId),
      {},
    );
  }

  override getAnnouncements(): Observable<PlatformAnnouncement[]> {
    return this.api.get<PlatformAnnouncement[]>(ADMIN_API_ENDPOINTS.announcements.list);
  }

  override createAnnouncement(
    request: CreateAnnouncementRequest,
    publishImmediately: boolean,
  ): Observable<PlatformAnnouncement> {
    return this.api.post<
      PlatformAnnouncement,
      CreateAnnouncementRequest & { publishImmediately: boolean }
    >(ADMIN_API_ENDPOINTS.announcements.create, { ...request, publishImmediately });
  }

  override publishAnnouncement(announcementId: string): Observable<PlatformAnnouncement> {
    return this.api.post<PlatformAnnouncement, Record<string, never>>(
      ADMIN_API_ENDPOINTS.announcements.publish(announcementId),
      {},
    );
  }

  override getDeliveryLog(): Observable<NotificationDeliveryRecord[]> {
    return this.api.get<NotificationDeliveryRecord[]>(
      ADMIN_API_ENDPOINTS.announcements.delivery('all'),
    );
  }

  override retryDelivery(recordId: string): Observable<NotificationDeliveryRecord> {
    return this.api.post<NotificationDeliveryRecord, Record<string, never>>(
      ADMIN_API_ENDPOINTS.notifications.retryDelivery(recordId),
      {},
    );
  }
}
