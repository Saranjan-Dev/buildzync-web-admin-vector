import {
  AdminNotificationCategory,
  AnnouncementAudience,
  AnnouncementStatus,
  NotificationChannel,
  NotificationDeliveryState,
} from './admin-enums.model';

export interface AdminNotificationItem {
  id: string;
  title: string;
  message: string;
  category: AdminNotificationCategory;
  targetRoute: string;
  isRead: boolean;
  timestamp: string;
}

export interface PlatformAnnouncement {
  id: string;
  title: string;
  messageBody: string;
  targetAudience: AnnouncementAudience;
  status: AnnouncementStatus;
  scheduledAt: string | null;
  publishedAt: string | null;
  createdByAdmin: string;
  version: number;
}

export interface CreateAnnouncementRequest {
  title: string;
  messageBody: string;
  targetAudience: AnnouncementAudience;
  scheduledAt: string | null;
}

export interface NotificationDeliveryRecord {
  id: string;
  notificationId: string;
  title: string;
  recipientName: string;
  recipientCategory: string;
  channel: NotificationChannel;
  deliveryState: NotificationDeliveryState;
  attemptCount: number;
  errorCode: string | null;
  lastAttemptAt: string;
}
