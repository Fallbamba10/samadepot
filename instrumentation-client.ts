import * as Sentry from "@sentry/nextjs";
import { sentryBaseOptions } from "./sentry.shared";

Sentry.init(sentryBaseOptions);

// Suivi des changements de page (App Router)
export const onRouterTransitionStart = Sentry.captureRouterTransitionStart;
