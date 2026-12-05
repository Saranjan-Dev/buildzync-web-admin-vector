import { AdminActiveSession } from './admin-auth.model';
import { LocaleCode, NotificationChannel } from './admin-enums.model';

export interface NotificationTemplate {
  id: string;
  templateKey: string;
  name: string;
  subject: string;
  body: string;
  locale: LocaleCode;
  version: number;
  status: 'Published' | 'Draft';
  channel: NotificationChannel;
  audience: string;
  updatedAt: string;
}

export interface PolicyDocument {
  id: string;
  title: string;
  docType: string;
  version: string;
  content: string;
  status: 'Draft' | 'Published';
  publishedAt: string | null;
  updatedAt: string;
}

export interface ServiceCategory {
  id: string;
  slug: string;
  nameEn: string;
  nameTa: string;
  nameSi: string;
  status: 'Active' | 'Inactive';
  version: number;
}

export interface PlatformSettingItem {
  settingKey: string;
  label: string;
  value: string;
  description: string;
  updatedAt: string;
  version: number;
}

export interface AdminProfileUpdateRequest {
  fullName: string;
  email: string;
  phone: string;
}

export interface PrivacyIsolationRule {
  id: string;
  domain: string;
  restrictedData: string;
  enforcementLayer: string;
  status: 'Enforced';
}

export interface SystemSettingsBundle {
  platformSettings: PlatformSettingItem[];
  templates: NotificationTemplate[];
  policies: PolicyDocument[];
  serviceCategories: ServiceCategory[];
  privacyRules: PrivacyIsolationRule[];
  activeSessions: AdminActiveSession[];
}
