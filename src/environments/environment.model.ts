export interface AppEnvironment {
  production: boolean;
  appName: string;
  apiBaseUrl: string;
  useCookieAuth: boolean;
  mfaRequired: boolean;
}
