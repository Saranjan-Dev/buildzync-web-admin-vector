import { DatePipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, DestroyRef, computed, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormsModule } from '@angular/forms';
import { finalize } from 'rxjs';
import { AdminAuthService } from '../../core/auth/admin-auth.service';
import { SystemSettingsService } from '../../core/services/system-settings.service';
import { ToastService } from '../../core/services/toast.service';
import {
  ApiErrorEnvelope,
  LocaleCode,
  NotificationChannel,
  NotificationTemplate,
  PlatformSettingItem,
  PolicyDocument,
  ServiceCategory,
  SystemSettingsBundle,
} from '../../data/models';
import {
  BzIconComponent,
  ConfirmModalComponent,
  DataTableComponent,
  StatusBadgeComponent,
} from '../../shared/components';

type SettingsSectionTab =
  | 'rules'
  | 'templates'
  | 'policies'
  | 'categories'
  | 'privacy'
  | 'profile';

interface SettingsTabItem {
  value: SettingsSectionTab;
  label: string;
}

const SETTINGS_TABS: readonly SettingsTabItem[] = [
  { value: 'rules', label: 'Platform & Fee Rules' },
  { value: 'templates', label: 'Notification Templates' },
  { value: 'policies', label: 'Policies & Legal Docs' },
  { value: 'categories', label: 'Service Categories' },
  { value: 'privacy', label: 'Privacy Isolation Rules' },
  { value: 'profile', label: 'Admin Profile & Security' },
];

/**
 * ADM-SCR-009: Platform Configuration & Settings Hub (/admin/settings).
 */
@Component({
  selector: 'app-system-settings',
  standalone: true,
  imports: [
    FormsModule,
    DatePipe,
    BzIconComponent,
    StatusBadgeComponent,
    DataTableComponent,
    ConfirmModalComponent,
  ],
  templateUrl: './system-settings.component.html',
  styleUrl: './system-settings.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class SystemSettingsComponent {
  private readonly settingsService = inject(SystemSettingsService);
  private readonly authService = inject(AdminAuthService);
  private readonly toast = inject(ToastService);
  private readonly destroyRef = inject(DestroyRef);

  protected readonly tabs = SETTINGS_TABS;
  protected readonly activeTab = signal<SettingsSectionTab>('rules');
  protected readonly loading = signal<boolean>(true);
  protected readonly errorMessage = signal<string | null>(null);
  protected readonly bundle = signal<SystemSettingsBundle | null>(null);

  protected readonly settingDrafts = signal<Record<string, string>>({});
  protected readonly savingSettingKey = signal<string | null>(null);

  protected readonly editingTemplateId = signal<string | null>(null);
  protected readonly tplKey = signal<string>('');
  protected readonly tplName = signal<string>('');
  protected readonly tplSubject = signal<string>('');
  protected readonly tplBody = signal<string>('');
  protected readonly tplChannel = signal<NotificationChannel>('Email');
  protected readonly tplLocale = signal<LocaleCode>('en');
  protected readonly tplAudience = signal<string>('All Users');
  protected readonly savingTemplate = signal<boolean>(false);

  protected readonly editingPolicyId = signal<string | null>(null);
  protected readonly polTitle = signal<string>('');
  protected readonly polDocType = signal<string>('Governance Policy');
  protected readonly polContent = signal<string>('');
  protected readonly polStatus = signal<'Draft' | 'Published'>('Published');
  protected readonly savingPolicy = signal<boolean>(false);

  protected readonly profName = signal<string>('');
  protected readonly profEmail = signal<string>('');
  protected readonly profPhone = signal<string>('');
  protected readonly savingProfile = signal<boolean>(false);

  protected readonly revokeModalOpen = signal<boolean>(false);
  protected readonly revokingSessions = signal<boolean>(false);

  protected readonly currentAdmin = this.authService.currentAdmin;
  protected readonly otherSessionsCount = computed<number>(
    () => (this.bundle()?.activeSessions ?? []).filter((s) => !s.isCurrent).length,
  );
  protected readonly profileInvalid = computed<boolean>(
    () => !this.profName().trim() || !this.profEmail().includes('@'),
  );

  constructor() {
    this.syncProfileFromAuth();
    this.loadBundle();
  }

  protected loadBundle(): void {
    this.loading.set(true);
    this.errorMessage.set(null);

    this.settingsService
      .getSettingsBundle()
      .pipe(
        takeUntilDestroyed(this.destroyRef),
        finalize(() => this.loading.set(false)),
      )
      .subscribe({
        next: (data) => {
          this.bundle.set(data);
          const drafts: Record<string, string> = {};
          for (const item of data.platformSettings) {
            drafts[item.settingKey] = item.value;
          }
          this.settingDrafts.set(drafts);
        },
        error: (err: unknown) => {
          this.errorMessage.set(this.extractError(err));
        },
      });
  }

  protected draftValueFor(item: PlatformSettingItem): string {
    return this.settingDrafts()[item.settingKey] ?? item.value;
  }

  protected updateSettingDraft(key: string, value: string): void {
    this.settingDrafts.update((curr) => ({ ...curr, [key]: value }));
  }

  protected savePlatformSetting(item: PlatformSettingItem): void {
    const nextValue = (this.settingDrafts()[item.settingKey] ?? item.value).trim();
    if (!nextValue) {
      this.toast.warning('Validation Required', 'Setting value cannot be empty.');
      return;
    }

    this.savingSettingKey.set(item.settingKey);
    this.settingsService
      .updatePlatformSetting(item.settingKey, nextValue, item.version)
      .pipe(
        takeUntilDestroyed(this.destroyRef),
        finalize(() => this.savingSettingKey.set(null)),
      )
      .subscribe({
        next: (updated) => {
          this.bundle.update((curr) =>
            curr
              ? {
                  ...curr,
                  platformSettings: curr.platformSettings.map((s) =>
                    s.settingKey === updated.settingKey ? updated : s,
                  ),
                }
              : curr,
          );
          this.toast.success(
            'Platform Rule Updated',
            `${updated.label} updated to ${updated.value} (v${updated.version}).`,
          );
        },
        error: (err: unknown) => this.toast.error('Save Failed', this.extractError(err)),
      });
  }

  protected selectTemplate(tpl: NotificationTemplate): void {
    this.editingTemplateId.set(tpl.id);
    this.tplKey.set(tpl.templateKey);
    this.tplName.set(tpl.name);
    this.tplSubject.set(tpl.subject);
    this.tplBody.set(tpl.body);
    this.tplChannel.set(tpl.channel);
    this.tplLocale.set(tpl.locale);
    this.tplAudience.set(tpl.audience);
  }

  protected resetTemplateForm(): void {
    this.editingTemplateId.set(null);
    this.tplKey.set('');
    this.tplName.set('');
    this.tplSubject.set('');
    this.tplBody.set('');
    this.tplChannel.set('Email');
    this.tplLocale.set('en');
    this.tplAudience.set('All Users');
  }

  protected saveTemplate(): void {
    if (!this.tplName().trim() || !this.tplSubject().trim()) {
      this.toast.warning('Validation Required', 'Template name and subject are required.');
      return;
    }

    this.savingTemplate.set(true);
    this.settingsService
      .saveNotificationTemplate({
        id: this.editingTemplateId() ?? undefined,
        templateKey: this.tplKey().trim() || undefined,
        name: this.tplName().trim(),
        subject: this.tplSubject().trim(),
        body: this.tplBody(),
        channel: this.tplChannel(),
        locale: this.tplLocale(),
        audience: this.tplAudience().trim() || 'All Users',
      })
      .pipe(
        takeUntilDestroyed(this.destroyRef),
        finalize(() => this.savingTemplate.set(false)),
      )
      .subscribe({
        next: (saved) => {
          this.bundle.update((curr) => {
            if (!curr) {
              return curr;
            }
            const exists = curr.templates.some((t) => t.id === saved.id);
            return {
              ...curr,
              templates: exists
                ? curr.templates.map((t) => (t.id === saved.id ? saved : t))
                : [saved, ...curr.templates],
            };
          });
          this.selectTemplate(saved);
          this.toast.success('Template Saved', `${saved.name} saved (v${saved.version}).`);
        },
        error: (err: unknown) => this.toast.error('Template Save Failed', this.extractError(err)),
      });
  }

  protected publishTemplate(tpl: NotificationTemplate): void {
    this.settingsService
      .publishNotificationTemplate(tpl.id)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (published) => {
          this.bundle.update((curr) =>
            curr
              ? {
                  ...curr,
                  templates: curr.templates.map((t) => (t.id === published.id ? published : t)),
                }
              : curr,
          );
          this.toast.success('Template Published', `${published.name} is now Published.`);
        },
        error: (err: unknown) => this.toast.error('Publish Failed', this.extractError(err)),
      });
  }

  protected selectPolicy(doc: PolicyDocument): void {
    this.editingPolicyId.set(doc.id);
    this.polTitle.set(doc.title);
    this.polDocType.set(doc.docType);
    this.polContent.set(doc.content);
    this.polStatus.set(doc.status);
  }

  protected resetPolicyForm(): void {
    this.editingPolicyId.set(null);
    this.polTitle.set('');
    this.polDocType.set('Governance Policy');
    this.polContent.set('');
    this.polStatus.set('Published');
  }

  protected savePolicy(): void {
    if (!this.polTitle().trim() || !this.polContent().trim()) {
      this.toast.warning('Validation Required', 'Policy title and markdown content are required.');
      return;
    }

    this.savingPolicy.set(true);
    this.settingsService
      .savePolicyDocument({
        id: this.editingPolicyId() ?? undefined,
        title: this.polTitle().trim(),
        docType: this.polDocType().trim(),
        content: this.polContent(),
        status: this.polStatus(),
      })
      .pipe(
        takeUntilDestroyed(this.destroyRef),
        finalize(() => this.savingPolicy.set(false)),
      )
      .subscribe({
        next: (saved) => {
          this.bundle.update((curr) => {
            if (!curr) {
              return curr;
            }
            const exists = curr.policies.some((p) => p.id === saved.id);
            return {
              ...curr,
              policies: exists
                ? curr.policies.map((p) => (p.id === saved.id ? saved : p))
                : [saved, ...curr.policies],
            };
          });
          this.selectPolicy(saved);
          this.toast.success('Policy Document Updated', `${saved.title} v${saved.version} saved.`);
        },
        error: (err: unknown) => this.toast.error('Policy Save Failed', this.extractError(err)),
      });
  }

  protected toggleCategory(cat: ServiceCategory): void {
    this.settingsService
      .toggleServiceCategory(cat.id)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (updated) => {
          this.bundle.update((curr) =>
            curr
              ? {
                  ...curr,
                  serviceCategories: curr.serviceCategories.map((c) =>
                    c.id === updated.id ? updated : c,
                  ),
                }
              : curr,
          );
          this.toast.success(
            'Trade Category Updated',
            `${updated.nameEn} is now ${updated.status} (v${updated.version}).`,
          );
        },
        error: (err: unknown) => this.toast.error('Category Toggle Failed', this.extractError(err)),
      });
  }

  protected saveAdminProfile(): void {
    if (this.profileInvalid()) {
      return;
    }

    this.savingProfile.set(true);
    this.settingsService
      .updateAdminProfile({
        fullName: this.profName().trim(),
        email: this.profEmail().trim(),
        phone: this.profPhone().trim(),
      })
      .pipe(
        takeUntilDestroyed(this.destroyRef),
        finalize(() => this.savingProfile.set(false)),
      )
      .subscribe({
        next: () => {
          this.toast.success('Profile Saved', 'Administrator profile details updated.');
        },
        error: (err: unknown) => this.toast.error('Profile Save Failed', this.extractError(err)),
      });
  }

  protected openRevokeModal(): void {
    this.revokeModalOpen.set(true);
  }

  protected closeRevokeModal(): void {
    if (!this.revokingSessions()) {
      this.revokeModalOpen.set(false);
    }
  }

  protected confirmRevokeOtherSessions(): void {
    this.revokingSessions.set(true);
    this.settingsService
      .revokeOtherSessions()
      .pipe(
        takeUntilDestroyed(this.destroyRef),
        finalize(() => this.revokingSessions.set(false)),
      )
      .subscribe({
        next: ({ revokedCount, newTokenVersion }) => {
          this.bundle.update((curr) =>
            curr
              ? {
                  ...curr,
                  activeSessions: curr.activeSessions.filter((s) => s.isCurrent),
                }
              : curr,
          );
          this.revokeModalOpen.set(false);
          this.toast.success(
            'Secondary Sessions Revoked',
            `Invalidated ${revokedCount} other session(s); tokenVersion incremented to v${newTokenVersion}.`,
          );
        },
        error: (err: unknown) => this.toast.error('Session Revoke Failed', this.extractError(err)),
      });
  }

  private syncProfileFromAuth(): void {
    const admin = this.authService.currentAdmin();
    if (admin) {
      this.profName.set(admin.fullName);
      this.profEmail.set(admin.email);
      this.profPhone.set(admin.phone);
    }
  }

  private extractError(err: unknown): string {
    if (typeof err === 'object' && err !== null && 'message' in err) {
      const msg = String((err as Partial<ApiErrorEnvelope>).message ?? '');
      if (msg) {
        return msg;
      }
    }
    return 'Unable to update platform configuration.';
  }
}
