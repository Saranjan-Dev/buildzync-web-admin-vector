import { Observable } from 'rxjs';
import {
  AdminNotificationItem,
  CreateAnnouncementRequest,
  NotificationDeliveryRecord,
  PlatformAnnouncement,
} from '../../data/models';

/**
 * Abstract Platform Communications, Broadcasts & Delivery Health contract.
 * Implemented by StubNotificationGovernanceService (development) or HttpNotificationGovernanceService (.NET API).
 */
export abstract class NotificationGovernanceService {
  abstract getInbox(): Observable<AdminNotificationItem[]>;
  abstract markInboxRead(notificationId: string): Observable<AdminNotificationItem>;
  abstract getAnnouncements(): Observable<PlatformAnnouncement[]>;
  abstract createAnnouncement(
    request: CreateAnnouncementRequest,
    publishImmediately: boolean,
  ): Observable<PlatformAnnouncement>;
  abstract publishAnnouncement(announcementId: string): Observable<PlatformAnnouncement>;
  abstract getDeliveryLog(): Observable<NotificationDeliveryRecord[]>;
  abstract retryDelivery(recordId: string): Observable<NotificationDeliveryRecord>;
}
