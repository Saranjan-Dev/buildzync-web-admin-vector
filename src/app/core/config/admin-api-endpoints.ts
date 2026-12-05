/**
 * Live .NET 10 Web API (`BuildZync.Api`) endpoint paths relative to `environment.apiBaseUrl`
 * (`http://localhost:5204/api/v1`).
 */
export const ADMIN_API_ENDPOINTS = {
  auth: {
    login: '/auth/login',
    mfaVerify: '/auth/mfa/verify',
    mfaEnable: '/me/mfa/enable',
    mfaConfirm: '/me/mfa/confirm',
    refresh: '/auth/refresh',
    logout: '/auth/logout',
    me: '/auth/me',
  },
  dashboard: '/admin/dashboard',
  verifications: {
    list: '/admin/verifications',
    detail: (verificationId: string) =>
      `/admin/verifications/${encodeURIComponent(verificationId)}`,
    approve: (verificationId: string) =>
      `/admin/verifications/${encodeURIComponent(verificationId)}/approve`,
    reject: (verificationId: string) =>
      `/admin/verifications/${encodeURIComponent(verificationId)}/reject`,
    suspendCompany: (companyId: string) =>
      `/admin/companies/${encodeURIComponent(companyId)}/suspend`,
  },
  users: {
    list: '/admin/users',
    detail: (userId: string) => `/admin/users/${encodeURIComponent(userId)}`,
    suspend: (userId: string) => `/admin/users/${encodeURIComponent(userId)}/suspend`,
    reinstate: (userId: string) => `/admin/users/${encodeURIComponent(userId)}/reinstate`,
  },
  organisations: {
    list: '/admin/organisations',
    reinstate: (orgId: string) => `/admin/organisations/${encodeURIComponent(orgId)}/reinstate`,
  },
  projects: {
    list: '/admin/projects',
    detail: (projectId: string) => `/admin/projects/${encodeURIComponent(projectId)}`,
  },
  disputes: {
    list: '/admin/disputes',
    detail: (disputeId: string) => `/admin/disputes/${encodeURIComponent(disputeId)}`,
    resolve: (disputeId: string) => `/admin/disputes/${encodeURIComponent(disputeId)}/resolve`,
  },
  ai: {
    ragHealth: '/admin/ai/rag-health',
    vaults: '/admin/ai/vaults',
    usageMetrics: '/admin/ai/usage-metrics',
    usageLogs: '/admin/ai/usage-logs',
    featureToggles: '/admin/ai/feature-toggles',
    updateFeatureToggle: (featureKey: string) =>
      `/admin/ai/feature-toggles/${encodeURIComponent(featureKey)}`,
    killSwitch: '/admin/ai/kill-switch',
  },
  auditLogs: {
    list: '/admin/audit-logs',
    detail: (auditEventId: string) =>
      `/admin/audit-logs/${encodeURIComponent(auditEventId)}`,
  },
  settings: {
    list: '/admin/settings',
    update: (settingKey: string) => `/admin/settings/${encodeURIComponent(settingKey)}`,
  },
  notifications: {
    list: '/notifications',
    markRead: (notificationId: string) =>
      `/notifications/${encodeURIComponent(notificationId)}/read`,
    markAllRead: '/notifications/read-all',
  },
} as const;
