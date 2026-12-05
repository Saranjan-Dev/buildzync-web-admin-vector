import { AppEnvironment } from './environment.model';

export const environment: AppEnvironment = {
  production: false,
  appName: 'BuildZync Platform Admin (Dev)',
  apiBaseUrl: 'http://localhost:5000',
  useCookieAuth: false,
  mfaRequired: true,
};
