import * as Sentry from '@sentry/nextjs';

Sentry.init({
  dsn: process.env.SENTRY_DSN || undefined,
  tracesSampleRate: 1.0,
  replaysSessionSampleRate: 0,
  replaysOnErrorSampleRate: 0,
  environment: process.env.NODE_ENV,
  beforeSend(event) {
    if (process.env.NODE_ENV !== 'production') {
      // In dev just log instead of sending
      // eslint-disable-next-line no-console
      console.warn('[Sentry dev] Event suppressed', event);
      return null;
    }
    return event;
  }
});
