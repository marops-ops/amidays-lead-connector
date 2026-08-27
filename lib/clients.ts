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

export interface PageMapping {
  /** Facebook Page ID. */
  pageId: string;
  /** Human-readable name, used only in logs. */
  pageName: string;
  /**
   * If this Page unambiguously represents one location, set it here — the
   * connector will use it automatically. Leave undefined if the page runs
   * campaigns for multiple locations or brands (e.g. a general "RøhneSelmer AS"
   * page, or a brand-specific page like "Renault & Alpine").
   */
  defaultLocationName?: string;
}

export interface ClientConfig {
  /** Human-readable name, used only in logs. */
  name: string;
  /** Every Facebook Page this client runs Lead Ads from. One client can have several. */
  pages: PageMapping[];
  /**
   * Env var name holding ONE System User Page Access Token that covers ALL
   * pages above — the System User must be granted access to every page in
   * the `pages` array, not just one.
   */
  pageAccessTokenEnvVar: string;
  /** The client's own CRM ingest endpoint (already exists for RøhneSelmer). */
  ingestUrl: string;
  /** Env var name holding the x-api-key value for that client's ingest endpoint. */
  ingestApiKeyEnvVar: string;
  /**
   * Name of a custom question field on the Meta lead form that holds the
   * location, used as a fallback when the Page itself doesn't map to one
   * location (see defaultLocationName above). 🔴 MÅ AVKLARES — se README.
   */
  locationFieldName?: string;
}

// 🔴 MÅ FYLLES INN MANUELT: pageId for RøhneSelmer sin Facebook-side.
// Sett de faktiske hemmelighetene (token, API-nøkkel) som environment variables
// i Vercel — ikke her i koden.
export const CLIENTS: ClientConfig[] = [
  {
    name: "RøhneSelmer",
    pages: [
      // Kjører ofte kampanjer herfra på tvers av alle avdelinger — ingen
      // enkelt lokasjon kan utledes automatisk fra denne siden.
      { pageId: "138384229532560", pageName: "RøhneSelmer AS" },
      { pageId: "747579618675119", pageName: "RøhneSelmer Lillestrøm", defaultLocationName: "Lillestrøm" },
      // ⚠️ "Oslo"-siden dekker BÅDE Alnabru og Røa (2 av de 5 reelle
      // lokasjonene) — kan ikke settes automatisk uten videre info.
      { pageId: "1004797419556137", pageName: "RøhneSelmer Oslo" },
      { pageId: "106790575682531", pageName: "RøhneSelmer Drammen og Lier", defaultLocationName: "Drammen og Lier" },
      // Merkevare-side, ikke lokasjonsspesifikk.
      { pageId: "1172828039250601", pageName: "RøhneSelmer Renault & Alpine" },
    ],
    pageAccessTokenEnvVar: "ROHNESELMER_PAGE_ACCESS_TOKEN",
    ingestUrl: "https://rohneselmer-crm.vercel.app/api/leads/ingest", // ⚠️ oppdater når hosting flyttes
    ingestApiKeyEnvVar: "ROHNESELMER_INGEST_API_KEY",
    locationFieldName: undefined, // 🔴 fyll inn navnet på tilleggsspørsmålet i Meta-skjemaet, hvis brukt
  },
  // Neste kunde: legg til et nytt objekt her, samme struktur.
];

/**
 * Finds which client a Page belongs to, and that specific page's mapping
 * (so the caller can resolve location, name, etc. for exactly that page).
 */
export function getClientByPageId(
  pageId: string
): { client: ClientConfig; page: PageMapping } | undefined {
  for (const client of CLIENTS) {
    const page = client.pages.find((p) => p.pageId === pageId);
    if (page) return { client, page };
  }
  return undefined;
}
