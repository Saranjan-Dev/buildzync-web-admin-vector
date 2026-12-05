import { AppEnvironment } from './environment.model';

export const environment: AppEnvironment = {
  production: false,
  appName: 'BuildZync Platform Admin (Dev)',
  apiBaseUrl: 'http://localhost:5204/api/v1',
  useCookieAuth: false,
  mfaRequired: false,
};
