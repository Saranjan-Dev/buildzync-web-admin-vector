import { AppEnvironment } from './environment.model';

export const environment: AppEnvironment = {
  production: true,
  appName: 'BuildZync Platform Admin',
  apiBaseUrl: 'http://localhost:5204/api/v1',
  useCookieAuth: false,
  mfaRequired: false,
};
