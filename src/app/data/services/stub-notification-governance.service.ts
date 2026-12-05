import { Injectable, inject } from '@angular/core';
import { Observable, delay, of, throwError } from 'rxjs';
import { AdminAuthService } from '../../core/auth/admin-auth.service';
import { NotificationGovernanceService } from '../../core/services/notification-governance.service';
import {
  AdminNotificationItem,
  ApiErrorEnvelope,
  CreateAnnouncementRequest,
  NotificationDeliveryRecord,
  PlatformAnnouncement,
} from '../models';

const INITIAL_INBOX: AdminNotificationItem[] = [
  {
    id: 'ntf-101',
    title: 'Critical Variation Dispute Escalated (DSP-2026-0041)',
    message: 'Owner #OWN-4892 escalated VAR-04 v2 on Peradeniya Boutique Annex (LKR 1,480,000).',
    category: 'Governance',
    targetRoute: '/admin/disputes/dsp-901',
    isRead: false,
    timestamp: '2026-12-05T04:50:00Z',
  },
  {
    id: 'ntf-102',
    title: 'Contractor Appeal Ready for Review',
    message: 'Southern Coast Infra Works (Pvt) Ltd submitted CIDA renewal appeal statement.',
    category: 'Verification',
    targetRoute: '/admin/verifications',
    isRead: false,
    timestamp: '2026-12-04T16:12:00Z',
  },
  {
    id: 'ntf-103',
    title: 'pgvector Index Latency Advisory',
    message: 'regional_lkr_cost_index reported 2 pending purge jobs and 285ms query latency.',
    category: 'System',
    targetRoute: '/admin/ai-governance',
    isRead: true,
    timestamp: '2026-12-04T11:05:00Z',
  },
];

const INITIAL_ANNOUNCEMENTS: PlatformAnnouncement[] = [
  {
    id: 'ann-201',
    title: 'CIDA Annual Grade Renewal Window (2027 Cycle)',
    messageBody:
      'All C1–C3 and SP contracting firms must upload renewed 2027 CIDA certificates prior to 31 Jan 2027 to preserve tender eligibility.',
    targetAudience: 'Contractors',
    status: 'Published',
    scheduledAt: null,
    publishedAt: '2026-12-01T08:00:00Z',
    createdByAdmin: 'Nadeesha Perera',
    version: 1,
  },
  {
    id: 'ann-202',
    title: 'Scheduled Maintenance Window — Sunday 02:00 IST',
    messageBody:
      'Brief 15-minute read-only maintenance on PostgreSQL pgvector index compaction. Core tender & site logs remain unaffected.',
    targetAudience: 'All Users',
    status: 'Scheduled',
    scheduledAt: '2026-12-07T20:30:00Z',
    publishedAt: null,
    createdByAdmin: 'Nadeesha Perera',
    version: 1,
  },
];

const INITIAL_DELIVERY: NotificationDeliveryRecord[] = [
  {
    id: 'del-301',
    notificationId: 'ann-201',
    title: 'CIDA Annual Grade Renewal Window (2027 Cycle)',
    recipientName: 'Roshan Senanayake (Ceylon Apex)',
    recipientCategory: 'ContractorPM',
    channel: 'Email',
    deliveryState: 'Sent',
    attemptCount: 1,
    errorCode: null,
    lastAttemptAt: '2026-12-01T08:01:12Z',
  },
  {
    id: 'del-302',
    notificationId: 'ann-201',
    title: 'CIDA Annual Grade Renewal Window (2027 Cycle)',
    recipientName: 'Suresh Karunaratne (Southern Coast)',
    recipientCategory: 'ContractorPM',
    channel: 'Email',
    deliveryState: 'Failed',
    attemptCount: 3,
    errorCode: 'SMTP_421_TEMP_REJECT',
    lastAttemptAt: '2026-12-04T06:22:00Z',
  },
  {
    id: 'del-303',
    notificationId: 'ntf-101',
    title: 'Dispute Escalation Notice #DSP-2026-0041',
    recipientName: 'Tharindu Bandara (Kandy Heritage)',
    recipientCategory: 'ContractorPM',
    channel: 'InApp',
    deliveryState: 'Sent',
    attemptCount: 1,
    errorCode: null,
    lastAttemptAt: '2026-12-05T04:50:10Z',
  },
];

/**
 * Temporary swappable stub implementation of NotificationGovernanceService.
 */
@Injectable()
export class StubNotificationGovernanceService extends NotificationGovernanceService {
  private readonly authService = inject(AdminAuthService);
  private inbox: AdminNotificationItem[] = structuredClone(INITIAL_INBOX);
  private announcements: PlatformAnnouncement[] = structuredClone(INITIAL_ANNOUNCEMENTS);
  private deliveryLog: NotificationDeliveryRecord[] = structuredClone(INITIAL_DELIVERY);

  override getInbox(): Observable<AdminNotificationItem[]> {
    return of(structuredClone(this.inbox)).pipe(delay(130));
  }

  override markInboxRead(notificationId: string): Observable<AdminNotificationItem> {
    const index = this.inbox.findIndex((n) => n.id === notificationId);
    if (index === -1) {
      return this.failWith('Notification not found.');
    }
    const updated: AdminNotificationItem = { ...this.inbox[index], isRead: true };
    this.inbox[index] = updated;
    this.authService.setHasUnreadNotifications(this.inbox.some((n) => !n.isRead));
    return of(structuredClone(updated)).pipe(delay(100));
  }

  override getAnnouncements(): Observable<PlatformAnnouncement[]> {
    return of(structuredClone(this.announcements)).pipe(delay(130));
  }

  override createAnnouncement(
    request: CreateAnnouncementRequest,
    publishImmediately: boolean,
  ): Observable<PlatformAnnouncement> {
    const now = new Date().toISOString();
    const created: PlatformAnnouncement = {
      id: `ann-${Date.now()}`,
      title: request.title.trim(),
      messageBody: request.messageBody.trim(),
      targetAudience: request.targetAudience,
      status: publishImmediately ? 'Published' : request.scheduledAt ? 'Scheduled' : 'Draft',
      scheduledAt: request.scheduledAt,
      publishedAt: publishImmediately ? now : null,
      createdByAdmin: this.authService.currentAdmin()?.fullName ?? 'Platform Admin',
      version: 1,
    };
    this.announcements = [created, ...this.announcements];
    return of(structuredClone(created)).pipe(delay(170));
  }

  override publishAnnouncement(announcementId: string): Observable<PlatformAnnouncement> {
    const index = this.announcements.findIndex((a) => a.id === announcementId);
    if (index === -1) {
      return this.failWith('Announcement not found.');
    }
    const existing = this.announcements[index];
    const updated: PlatformAnnouncement = {
      ...existing,
      status: 'Published',
      publishedAt: new Date().toISOString(),
      version: existing.version + 1,
    };
    this.announcements[index] = updated;
    return of(structuredClone(updated)).pipe(delay(160));
  }

  override getDeliveryLog(): Observable<NotificationDeliveryRecord[]> {
    return of(structuredClone(this.deliveryLog)).pipe(delay(130));
  }

  override retryDelivery(recordId: string): Observable<NotificationDeliveryRecord> {
    const index = this.deliveryLog.findIndex((d) => d.id === recordId);
    if (index === -1) {
      return this.failWith('Delivery record not found.');
    }
    const existing = this.deliveryLog[index];
    const updated: NotificationDeliveryRecord = {
      ...existing,
      deliveryState: 'Sent',
      attemptCount: existing.attemptCount + 1,
      errorCode: null,
      lastAttemptAt: new Date().toISOString(),
    };
    this.deliveryLog[index] = updated;
    return of(structuredClone(updated)).pipe(delay(180));
  }

  private failWith(message: string): Observable<never> {
    const error: ApiErrorEnvelope = { status: 404, code: 'NOT_FOUND', message };
    return throwError(() => error);
  }
}
