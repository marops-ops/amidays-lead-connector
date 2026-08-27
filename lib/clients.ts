/**
 * Client routing table.
 *
 * Every client that should receive leads from this connector needs one entry
 * here. Adding a new client later = add one object to this array. No new
 * Meta app, no new App Review, no new webhook URL required.
 *
 * All secrets (tokens, API keys) are read from environment variables, never
 * hardcoded here — set them in Vercel project settings.
 */

export interface ClientConfig {
  /** Human-readable name, used only in logs. */
  name: string;
  /** The Facebook Page ID this client's leads come from. Find it in Meta Business Suite > Page settings, or via the Graph API Explorer (GET /me/accounts while logged in as an admin of the page). */
  pageId: string;
  /** Env var name holding the long-lived System User Page Access Token for this page. */
  pageAccessTokenEnvVar: string;
  /** The client's own CRM ingest endpoint (already exists for RøhneSelmer). */
  ingestUrl: string;
  /** Env var name holding the x-api-key value for that client's ingest endpoint. */
  ingestApiKeyEnvVar: string;
  /**
   * RøhneSelmer's ingest endpoint requires a location matching one of their
   * 5 real location names. Meta lead forms don't send that automatically —
   * either add a custom question to the Meta lead form asking which
   * location/avdeling the person prefers, or set a default here if this
   * Page only ever represents one location. 🔴 MÅ AVKLARES.
   */
  defaultLocationName?: string;
  /** Name of the custom question field on the Meta form that holds the location, if any. */
  locationFieldName?: string;
}

// 🔴 MÅ FYLLES INN MANUELT: pageId for RøhneSelmer sin Facebook-side.
// Sett de faktiske hemmelighetene (token, API-nøkkel) som environment variables
// i Vercel — ikke her i koden.
export const CLIENTS: ClientConfig[] = [
  {
    name: "RøhneSelmer",
    pageId: process.env.ROHNESELMER_PAGE_ID ?? "", // 🔴 fyll inn i Vercel env vars
    pageAccessTokenEnvVar: "ROHNESELMER_PAGE_ACCESS_TOKEN",
    ingestUrl: "https://rohneselmer-crm.vercel.app/api/leads/ingest", // ⚠️ oppdater når hosting flyttes
    ingestApiKeyEnvVar: "ROHNESELMER_INGEST_API_KEY",
    defaultLocationName: undefined, // 🔴 fyll inn f.eks. "Alnabru" hvis denne siden kun representerer én avdeling
    locationFieldName: undefined, // 🔴 fyll inn navnet på tilleggsspørsmålet i Meta-skjemaet, hvis brukt
  },
  // Neste kunde: legg til et nytt objekt her, samme struktur.
];

export function getClientByPageId(pageId: string): ClientConfig | undefined {
  return CLIENTS.find((client) => client.pageId === pageId);
}
