import { LocaleCode, SystemRole } from './admin-enums.model';

/**
 * Authenticated Platform Admin identity.
 * Admin uses privileged credentials + mandatory server-verified MFA (no Google OIDC).
 */
export interface AdminPrincipal {
  id: string;
  fullName: string;
  email: string;
  phone: string;
  role: Extract<SystemRole, 'PlatformAdmin'>;
  mfaEnabled: boolean;
  tokenVersion: number;
  preferredLocale: LocaleCode;
  avatarUrl: string | null;
  lastLoginAt: string;
  failedLoginAttempts: number;
}

export interface AdminSessionState {
  isAuthenticated: boolean;
  mfaVerified: boolean;
  accessToken: string | null;
  expiresAt: string | null;
  principal: AdminPrincipal | null;
}

/**
 * Step 1 credential sign-in request (GAP-ADM-12 pending final DTO freeze).
 */
export interface AdminSignInRequest {
  email: string;
  password: string;
}

export interface AdminSignInChallengeResponse {
  challengeId: string;
  mfaRequired: boolean;
  expiresAt: string;
}

/**
 * Step 2 mandatory TOTP / authenticator challenge verification (POST /v1/auth/mfa/verify).
 */
export interface AdminMfaVerifyRequest {
  challengeId: string;
  code: string;
}

export interface AdminAuthSessionResponse {
  accessToken: string | null;
  expiresAt: string;
  mfaVerified: boolean;
  principal: AdminPrincipal;
}

export interface AdminActiveSession {
  sessionId: string;
  ipAddressMasked: string;
  userAgentSummary: string;
  issuedAt: string;
  lastActivityAt: string;
  isCurrent: boolean;
}
