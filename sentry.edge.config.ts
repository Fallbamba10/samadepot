import * as Sentry from "@sentry/nextjs";
import { sentryBaseOptions } from "./sentry.shared";

// Runtime edge : middleware.ts
Sentry.init({
  ...sentryBaseOptions,
  integrations: [Sentry.consoleLoggingIntegration({ levels: ["warn", "error"] })],
});
