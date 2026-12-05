/**
 * Registered BuildZync API v2.4 endpoint paths for Platform Admin governance.
 * Paths marked with GAP-ADM-* indicate contract/DTO items awaiting backend freeze
 * in `Admin_API_Gap_Register.csv`.
 */
export const ADMIN_API_ENDPOINTS = {
  auth: {
    signIn: '/v1/auth/sign-in', // GAP-ADM-12: Admin credential staged-session DTO
    mfaVerify: '/v1/auth/mfa/verify',
    signOut: '/v1/auth/sign-out',
  },
  dashboard: '/v1/admin/dashboard', // GAP-ADM-01: 30d/90d/all period query enum
  users: {
    list: '/v1/admin/users', // GAP-ADM-02: auditable export endpoint TBD
    detail: (userId: string) => `/v1/admin/users/${encodeURIComponent(userId)}`,
    restrict: (userId: string) => `/v1/admin/users/${encodeURIComponent(userId)}/restrict`,
    reactivate: (userId: string) => `/v1/admin/users/${encodeURIComponent(userId)}/reactivate`,
  },
  organisations: {
    list: '/v1/admin/organisations',
    detail: (organisationId: string) =>
      `/v1/admin/organisations/${encodeURIComponent(organisationId)}`,
  },
  projects: {
    list: '/v1/admin/projects', // GAP-ADM-03: district + privacy-safe search contract
    detail: (projectId: string) => `/v1/admin/projects/${encodeURIComponent(projectId)}`, // GAP-ADM-13: metadata-only projection
  },
  verification: {
    list: '/v1/admin/verification-submissions',
    detail: (submissionId: string) =>
      `/v1/admin/verification-submissions/${encodeURIComponent(submissionId)}`, // GAP-ADM-04/06
    decision: (submissionId: string) =>
      `/v1/admin/verification-submissions/${encodeURIComponent(submissionId)}/decision`, // GAP-ADM-05/06
  },
  announcements: {
    list: '/v1/admin/announcements',
    create: '/v1/admin/announcements',
    update: (announcementId: string) =>
      `/v1/admin/announcements/${encodeURIComponent(announcementId)}`,
    publish: (announcementId: string) =>
      `/v1/admin/announcements/${encodeURIComponent(announcementId)}/publish`,
    delivery: (announcementId: string) =>
      `/v1/admin/announcements/${encodeURIComponent(announcementId)}/delivery`, // GAP-ADM-07: retry command TBD
  },
  auditLogs: {
    list: '/v1/admin/audit-logs', // GAP-ADM-08: auditable export endpoint TBD
    detail: (auditEventId: string) =>
      `/v1/admin/audit-logs/${encodeURIComponent(auditEventId)}`,
  },
  notificationTemplates: {
    list: '/v1/admin/notification-templates', // GAP-ADM-09: create endpoint TBD
    update: (templateId: string) =>
      `/v1/admin/notification-templates/${encodeURIComponent(templateId)}`,
    publish: (templateId: string) =>
      `/v1/admin/notification-templates/${encodeURIComponent(templateId)}/publish`,
  },
  policies: {
    list: '/v1/admin/policies', // GAP-ADM-11: draft vs publish semantics
    createOrPublish: '/v1/admin/policies',
  },
  settings: {
    list: '/v1/admin/settings', // GAP-ADM-10: service categories CRUD/toggle TBD
    update: (settingKey: string) => `/v1/admin/settings/${encodeURIComponent(settingKey)}`,
  },
} as const;
