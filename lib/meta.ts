/**
 * Talks to Meta's Graph API to turn a leadgen_id (all the webhook gives you)
 * into the actual lead data (name, email, phone, custom answers).
 *
 * Uses Graph API v25.0 — v20.0 and older stop working 24 September 2026.
 */

const GRAPH_API_VERSION = "v25.0";

/**
 * Meta's "new Pages experience" rejects System User / user access tokens
 * for several Page-level calls (confirmed the hard way: subscribed_apps
 * returned "Page access token is required for this call"). The fix is to
 * exchange the System User token for a page-specific token first, then use
 * THAT for the actual leads_retrieval call.
 */
export async function fetchPageAccessToken(
  pageId: string,
  systemUserToken: string
): Promise<string> {
  const url = `https://graph.facebook.com/${GRAPH_API_VERSION}/${pageId}?fields=access_token&access_token=${encodeURIComponent(
    systemUserToken
  )}`;

  const response = await fetch(url);

  if (!response.ok) {
    const errorBody = await response.text();
    throw new Error(
      `Failed to derive page access token for page ${pageId} (${response.status}): ${errorBody}`
    );
  }

  const data = (await response.json()) as { access_token?: string };

  if (!data.access_token) {
    throw new Error(
      `No access_token returned for page ${pageId} — check the System User has been granted access to this specific page.`
    );
  }

  return data.access_token;
}

export interface RawLeadFieldData {
  name: string;
  values: string[];
}

export interface RawLeadResponse {
  id: string;
  created_time: string;
  field_data: RawLeadFieldData[];
}

/**
 * Fetches full lead data from the Graph API using the given leadgen_id.
 * Requires a Page Access Token that has been granted the leads_retrieval
 * permission for the page the lead came from.
 */
export async function fetchLeadData(
  leadgenId: string,
  pageAccessToken: string
): Promise<RawLeadResponse> {
  const url = `https://graph.facebook.com/${GRAPH_API_VERSION}/${leadgenId}?access_token=${encodeURIComponent(
    pageAccessToken
  )}`;

  const response = await fetch(url);

  if (!response.ok) {
    const errorBody = await response.text();
    throw new Error(
      `Graph API request failed (${response.status}): ${errorBody}`
    );
  }

  return (await response.json()) as RawLeadResponse;
}

/**
 * Flattens Meta's field_data array (name/values pairs) into a simple
 * { fieldName: value } object. Lead ads fields are single-value in practice,
 * so we take the first value in each array.
 */
export function flattenLeadFields(
  fieldData: RawLeadFieldData[]
): Record<string, string> {
  const result: Record<string, string> = {};
  for (const field of fieldData) {
    result[field.name] = field.values?.[0] ?? "";
  }
  return result;
}
