import * as Sentry from '@sentry/react-native';
import { config } from './config';

// Initialize crash reporting. No-op if no DSN is configured, so local dev and
// unconfigured environments boot cleanly.
export function initSentry() {
  if (!config.sentryDsn) return;
  Sentry.init({
    dsn: config.sentryDsn,
    // Keep tracing light for the MVP; tune later.
    tracesSampleRate: 0.2,
  });
}
