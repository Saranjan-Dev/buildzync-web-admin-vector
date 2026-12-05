import { DatePipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, DestroyRef, computed, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { finalize, forkJoin } from 'rxjs';
import { AdminAuthService } from '../../core/auth/admin-auth.service';
import { NotificationGovernanceService } from '../../core/services/notification-governance.service';
import { ToastService } from '../../core/services/toast.service';
import {
  AdminNotificationItem,
  AnnouncementAudience,
  ApiErrorEnvelope,
  NotificationDeliveryRecord,
  PlatformAnnouncement,
} from '../../data/models';
import {
  BzIconComponent,
  DataTableComponent,
  EmptyStateComponent,
  StatusBadgeComponent,
} from '../../shared/components';

type NotificationTab = 'inbox' | 'broadcasts' | 'delivery';

/**
 * ADM-SCR-007: Platform Notifications & Announcements (/admin/notifications).
 */
@Component({
  selector: 'app-admin-notifications',
  standalone: true,
  imports: [
    FormsModule,
    RouterLink,
    DatePipe,
    BzIconComponent,
    StatusBadgeComponent,
    DataTableComponent,
    EmptyStateComponent,
  ],
  templateUrl: './admin-notifications.component.html',
  styleUrl: './admin-notifications.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class AdminNotificationsComponent {
  private readonly notifService = inject(NotificationGovernanceService);
  private readonly authService = inject(AdminAuthService);
  private readonly toast = inject(ToastService);
  private readonly destroyRef = inject(DestroyRef);

  protected readonly activeTab = signal<NotificationTab>('inbox');
  protected readonly loading = signal<boolean>(true);
  protected readonly errorMessage = signal<string | null>(null);

  protected readonly inbox = signal<AdminNotificationItem[]>([]);
  protected readonly announcements = signal<PlatformAnnouncement[]>([]);
  protected readonly deliveryLog = signal<NotificationDeliveryRecord[]>([]);

  protected readonly annTitle = signal<string>('');
  protected readonly annAudience = signal<AnnouncementAudience>('All Users');
  protected readonly annBody = signal<string>('');
  protected readonly annCreating = signal<boolean>(false);
  protected readonly retryingId = signal<string | null>(null);

  protected readonly unreadCount = computed<number>(
    () => this.inbox().filter((n) => !n.isRead).length,
  );
  protected readonly failedDeliveriesCount = computed<number>(
    () => this.deliveryLog().filter((d) => d.deliveryState === 'Failed').length,
  );

  constructor() {
    this.loadAll();
  }

  protected loadAll(): void {
    this.loading.set(true);
    this.errorMessage.set(null);

    forkJoin({
      inbox: this.notifService.getInbox(),
      announcements: this.notifService.getAnnouncements(),
      deliveryLog: this.notifService.getDeliveryLog(),
    })
      .pipe(
        takeUntilDestroyed(this.destroyRef),
        finalize(() => this.loading.set(false)),
      )
      .subscribe({
        next: ({ inbox, announcements, deliveryLog }) => {
          this.inbox.set(inbox);
          this.announcements.set(announcements);
          this.deliveryLog.set(deliveryLog);
          this.authService.setHasUnreadNotifications(inbox.some((n) => !n.isRead));
        },
        error: (err: unknown) => {
          this.errorMessage.set(this.extractError(err));
        },
      });
  }

  protected markRead(item: AdminNotificationItem): void {
    if (item.isRead) {
      return;
    }
    this.notifService
      .markInboxRead(item.id)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (updated) => {
          this.inbox.update((list) => list.map((n) => (n.id === updated.id ? updated : n)));
        },
        error: (err: unknown) => this.toast.error('Update Failed', this.extractError(err)),
      });
  }

  protected sendBroadcast(publishImmediately: boolean): void {
    if (this.annTitle().trim().length < 4 || this.annBody().trim().length < 10) {
      this.toast.warning('Validation Required', 'Enter announcement title and message body.');
      return;
    }

    this.annCreating.set(true);
    this.notifService
      .createAnnouncement(
        {
          title: this.annTitle().trim(),
          targetAudience: this.annAudience(),
          messageBody: this.annBody().trim(),
          scheduledAt: null,
        },
        publishImmediately,
      )
      .pipe(
        takeUntilDestroyed(this.destroyRef),
        finalize(() => this.annCreating.set(false)),
      )
      .subscribe({
        next: (created) => {
          this.announcements.update((list) => [created, ...list]);
          this.annTitle.set('');
          this.annBody.set('');
          this.toast.success(
            publishImmediately ? 'Broadcast Published' : 'Draft Saved',
            `${created.title} (${created.targetAudience})`,
          );
        },
        error: (err: unknown) => this.toast.error('Broadcast Failed', this.extractError(err)),
      });
  }

  protected publishDraft(ann: PlatformAnnouncement): void {
    this.notifService
      .publishAnnouncement(ann.id)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (updated) => {
          this.announcements.update((list) =>
            list.map((a) => (a.id === updated.id ? updated : a)),
          );
          this.toast.success('Announcement Published', `${updated.title} dispatched to outbox.`);
        },
        error: (err: unknown) => this.toast.error('Publish Failed', this.extractError(err)),
      });
  }

  protected retryDelivery(rec: NotificationDeliveryRecord): void {
    this.retryingId.set(rec.id);
    this.notifService
      .retryDelivery(rec.id)
      .pipe(
        takeUntilDestroyed(this.destroyRef),
        finalize(() => this.retryingId.set(null)),
      )
      .subscribe({
        next: (updated) => {
          this.deliveryLog.update((list) =>
            list.map((d) => (d.id === updated.id ? updated : d)),
          );
          this.toast.success('Delivery Retried', `Alert for ${updated.recipientName} marked Sent.`);
        },
        error: (err: unknown) => this.toast.error('Retry Failed', this.extractError(err)),
      });
  }

  private extractError(err: unknown): string {
    if (typeof err === 'object' && err !== null && 'message' in err) {
      const msg = String((err as Partial<ApiErrorEnvelope>).message ?? '');
      if (msg) {
        return msg;
      }
    }
    return 'Unable to load platform communications.';
  }
}
