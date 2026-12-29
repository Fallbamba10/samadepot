import type { NextConfig } from "next";
import { withSentryConfig } from "@sentry/nextjs/config";

const nextConfig: NextConfig = {
  typedRoutes: true
};

export default withSentryConfig(nextConfig, {
  // Envoi des source maps (pour voir le vrai code dans les erreurs).
  // Facultatif : sans SENTRY_AUTH_TOKEN, le build marche et Sentry reçoit quand même les erreurs.
  org: process.env.SENTRY_ORG,
  project: process.env.SENTRY_PROJECT,
  authToken: process.env.SENTRY_AUTH_TOKEN,
  widenClientFileUpload: true,
  // Les source maps sont envoyées à Sentry puis retirées du site public
  sourcemaps: { deleteSourcemapsAfterUpload: true },
  // Poids du JavaScript envoyé aux navigateurs (étudiants en 3G/4G) :
  // pas de traçage de performance ni de Session Replay côté navigateur, les erreurs restent remontées.
  // Le traçage reste actif côté serveur.
  bundleSizeOptimizations: {
    excludeDebugStatements: true,
    excludeTracing: { client: true, server: false },
    excludeReplayIframe: true,
    excludeReplayShadowDom: true,
    excludeReplayWorker: true
  },
  silent: !process.env.CI,
  telemetry: false
});
