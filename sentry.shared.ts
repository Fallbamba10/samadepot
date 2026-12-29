import type { BrowserOptions, NodeOptions, EdgeOptions } from "@sentry/nextjs";

// Configuration commune client / serveur / edge.
// Le DSN n'est pas secret (il est visible dans le navigateur) : une seule variable suffit.
const dsn = process.env.NEXT_PUBLIC_SENTRY_DSN;

export const sentryBaseOptions: BrowserOptions & NodeOptions & EdgeOptions = {
  dsn,
  // Sans DSN (en local, ou tant que Sentry n'est pas configuré) : rien n'est envoyé
  enabled: Boolean(dsn),
  // Données d'étudiants : on n'envoie à Sentry ni identité, ni cookies, ni corps de requête
  // (fichiers, mots de passe), ni paramètres d'URL (jetons d'invitation, identifiants de récépissé).
  dataCollection: {
    userInfo: false,
    cookies: false,
    httpHeaders: { request: { allow: ["user-agent", "content-type", "referer"] }, response: false },
    httpBodies: [],
    urlQueryParams: false,
    databaseQueryData: false,
  },
  // Performances : 10 % des requêtes en production (quota gratuit de Sentry)
  tracesSampleRate: process.env.NODE_ENV === "production" ? 0.1 : 1.0,
};
