import * as Sentry from "@sentry/nextjs";
import { sentryBaseOptions } from "./sentry.shared";

Sentry.init({
  ...sentryBaseOptions,
  // Les console.warn / console.error du serveur (crons, PayTech, WhatsApp…) partent dans Sentry
  integrations: [Sentry.consoleLoggingIntegration({ levels: ["warn", "error"] })],
  _experiments: { agentSetupComplete: true },
});
