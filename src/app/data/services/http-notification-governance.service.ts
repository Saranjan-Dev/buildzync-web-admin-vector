import { Injectable, inject } from '@angular/core';
import { Observable, map, of, switchMap, throwError } from 'rxjs';
import { ADMIN_API_ENDPOINTS } from '../../core/config/admin-api-endpoints';
import { ApiService } from '../../core/http/api.service';
import { NotificationGovernanceService } from '../../core/services/notification-governance.service';
import {
  BackendCommandReceipt,
  BackendNotificationListResponse,
  mapNotificationItem,
} from '../mappers/backend-dto.mappers';
import {
  AdminNotificationItem,
  ApiErrorEnvelope,
  CreateAnnouncementRequest,
  NotificationDeliveryRecord,
  PlatformAnnouncement,
} from '../models';

/**
 * Live HTTP implementation of NotificationGovernanceService wired to BuildZync.Api `/api/v1/notifications/*`.
 */
@Injectable()
export class HttpNotificationGovernanceService extends NotificationGovernanceService {
  private readonly api = inject(ApiService);

  override getInbox(): Observable<AdminNotificationItem[]> {
    return this.api
      .get<BackendNotificationListResponse>(ADMIN_API_ENDPOINTS.notifications.list, {
        params: { page: 1, pageSize: 50 },
      })
      .pipe(map((res) => res.items.map(mapNotificationItem)));
  }

  override markInboxRead(notificationId: string): Observable<AdminNotificationItem> {
    return this.api
      .post<BackendCommandReceipt, Record<string, never>>(
        ADMIN_API_ENDPOINTS.notifications.markRead(notificationId),
        {},
      )
      .pipe(
        switchMap(() => this.getInbox()),
        map((items) => {
          const updated = items.find((item) => item.id === notificationId);
          return (
            updated ?? {
              id: notificationId,
              title: 'Notification',
              message: '',
              category: 'System',
              targetRoute: '/admin/notifications',
              isRead: true,
              timestamp: new Date().toISOString(),
            }
          );
        }),
      );
  }

  override getAnnouncements(): Observable<PlatformAnnouncement[]> {
    return of([]);
  }

  override createAnnouncement(
    _request: CreateAnnouncementRequest,
    _publishImmediately: boolean,
  ): Observable<PlatformAnnouncement> {
    return this.unsupportedFeature('Platform announcements');
  }

  override publishAnnouncement(_announcementId: string): Observable<PlatformAnnouncement> {
    return this.unsupportedFeature('Platform announcements');
  }

  override getDeliveryLog(): Observable<NotificationDeliveryRecord[]> {
    return of([]);
  }

  override retryDelivery(_recordId: string): Observable<NotificationDeliveryRecord> {
    return this.unsupportedFeature('Outbox delivery retry');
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
