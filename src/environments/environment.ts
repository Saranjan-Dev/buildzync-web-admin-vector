import { AppEnvironment } from './environment.model';

export const environment: AppEnvironment = {
  production: true,
  appName: 'BuildZync Platform Admin',
  apiBaseUrl: '/api',
  useCookieAuth: true,
  mfaRequired: true,
};
