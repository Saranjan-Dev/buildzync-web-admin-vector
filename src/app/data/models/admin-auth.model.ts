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
  mfaVerified: boolean;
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
  mfaSetupRequired: boolean;
  mfaChallengeToken: string | null;
  mfaSetupToken: string | null;
  expiresAt: string;
  email?: string;
  fullName?: string;
}

/**
 * Step 2a mandatory TOTP / authenticator challenge verification (POST /api/v1/auth/mfa/verify).
 */
export interface AdminMfaVerifyRequest {
  mfaChallengeToken: string;
  challengeId?: string | null;
  code: string;
}

/**
 * Step 2b first-time TOTP MFA setup initiation response (POST /api/v1/me/mfa/enable).
 */
export interface AdminMfaSetupResponse {
  setupId: string;
  secret: string;
  otpauthUri: string;
  expiresAt: string;
  issuer: string;
  algorithm: string;
  digits: number;
  periodSeconds: number;
}

/**
 * Step 2b first-time TOTP MFA enrollment confirmation (POST /api/v1/me/mfa/confirm).
 */
export interface AdminMfaConfirmRequest {
  setupToken: string;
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
