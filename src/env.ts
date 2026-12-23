import { defineEnvVars } from "@sveltejs/kit/env";

// Kit 3 exposes ONLY the variables declared here, through `$app/env/private`
// and `$app/env/public`. `$env/dynamic/*` still resolves, but it is now a view
// of this same list: with no src/env.ts, `env.FORMS_INGEST_URL` is undefined
// even when Netlify sets it. The build says so in a warning ("will always be
// undefined"), and nothing fails, so a variable read anywhere in src/ and
// missing from this file is a form that silently stops delivering. Every one
// is optional: unset is a real state (dev, CI, a site with no form), and each
// reader already handles it. On this site the only reader is /health, which
// reports whether each is set; there is no contact form here yet.
const optional = (value: string | undefined) => value;

export const variables = defineEnvVars({
  FORMS_INGEST_URL: {
    schema: optional,
    description: "Central form-ingest endpoint the contact form posts to.",
  },
  FORMS_INGEST_TOKEN: {
    schema: optional,
    description: "Bearer token for the central form-ingest endpoint.",
  },
  PAYLOAD_URL: {
    schema: optional,
    description: "SPIKE: origin of the Payload admin the site reads content from.",
  },
  PAYLOAD_PREVIEW_API_KEY: {
    schema: optional,
    description: "SPIKE: API key of Payload's preview user, sent only on /preview requests.",
  },
  PREVIEW_SECRET: {
    schema: optional,
    description: "SPIKE: shared secret a preview link carries.",
  },
  PUBLIC_TURNSTILE_SITE_KEY: {
    public: true,
    schema: optional,
    description: "Cloudflare Turnstile sitekey; unset renders no widget.",
  },
});
