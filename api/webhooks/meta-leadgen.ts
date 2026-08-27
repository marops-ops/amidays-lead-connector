import type { VercelRequest, VercelResponse } from "@vercel/node";
import getRawBody from "raw-body";
import { getClientByPageId } from "../../lib/clients";
import { fetchLeadData, flattenLeadFields, fetchPageAccessToken } from "../../lib/meta";
import { verifyMetaSignature } from "../../lib/verifySignature";
import { mapLeadToIngestPayload } from "../../lib/mapLeadToIngest";

/**
 * This is the ONE webhook URL registered in the Meta App Dashboard
 * (Webhooks tab, leadgen field). It serves every current and future client
 * — routing is done internally via lib/clients.ts based on which Page a
 * lead came from.
 *
 * GET  -> Meta's one-time verification handshake when you save this URL
 *         in the dashboard.
 * POST -> Actual lead notifications, sent every time someone submits a
 *         Lead Ad form on a subscribed Page.
 */
export default async function handler(
  req: VercelRequest,
  res: VercelResponse
) {
  if (req.method === "GET") {
    return handleVerification(req, res);
  }

  if (req.method === "POST") {
    return handleIncomingLead(req, res);
  }

  res.status(405).send("Method not allowed");
}

function handleVerification(req: VercelRequest, res: VercelResponse) {
  const mode = req.query["hub.mode"];
  const token = req.query["hub.verify_token"];
  const challenge = req.query["hub.challenge"];

  // 🔴 MÅ FYLLES INN: sett META_VERIFY_TOKEN i Vercel env vars til en
  // selvvalgt hemmelig streng, og skriv NØYAKTIG samme streng inn i Meta
  // Dashboard sitt Webhooks-oppsett når du registrerer URL-en.
  const expectedToken = process.env.META_VERIFY_TOKEN;

  if (mode === "subscribe" && token && token === expectedToken) {
    console.log("Meta webhook verification succeeded.");
    return res.status(200).send(challenge);
  }

  console.warn("Meta webhook verification failed — token mismatch.");
  return res.status(403).send("Verification failed");
}

async function handleIncomingLead(req: VercelRequest, res: VercelResponse) {
  const rawBody = await getRawBody(req);
  const rawBodyString = rawBody.toString("utf-8");

  const appSecret = process.env.META_APP_SECRET;
  const signatureHeader = req.headers["x-hub-signature-256"] as
    | string
    | undefined;

  if (
    !appSecret ||
    !verifyMetaSignature(rawBodyString, signatureHeader, appSecret)
  ) {
    console.warn("Rejected webhook POST — invalid or missing signature.");
    return res.status(401).send("Invalid signature");
  }

  // Acknowledge Meta immediately — Meta expects a fast response and may
  // retry aggressively if this handler is slow. For low lead volumes,
  // processing synchronously before responding (as done below) is fine;
  // if volume grows, move the processing below into a queue and respond
  // 200 right after signature verification instead.
  const body = JSON.parse(rawBodyString);

  try {
    await processEntries(body);
  } catch (error) {
    // Log and still return 200 — Meta doesn't need to know about our
    // internal failures, and returning an error here just triggers Meta
    // to retry the same webhook, which won't fix a downstream bug.
    console.error("Failed to process lead webhook payload:", error);
  }

  return res.status(200).send("OK");
}

async function processEntries(body: any) {
  const entries = body?.entry ?? [];

  for (const entry of entries) {
    const pageId = entry.id;
    const changes = entry.changes ?? [];

    for (const change of changes) {
      if (change.field !== "leadgen") continue;

      const leadgenId = change.value?.leadgen_id;
      if (!leadgenId) continue;

      await routeLead(pageId, leadgenId);
    }
  }
}

async function routeLead(pageId: string, leadgenId: string) {
  const match = getClientByPageId(pageId);

  if (!match) {
    console.warn(
      `Received lead from unknown Page ID ${pageId} — no client configured in lib/clients.ts.`
    );
    return;
  }

  const { client, page } = match;

  const systemUserToken = process.env[client.pageAccessTokenEnvVar];
  if (!systemUserToken) {
    console.error(
      `Missing env var ${client.pageAccessTokenEnvVar} for client ${client.name}.`
    );
    return;
  }

  let pageAccessToken: string;
  try {
    pageAccessToken = await fetchPageAccessToken(pageId, systemUserToken);
  } catch (error) {
    console.error(
      `Failed to derive page access token for "${page.pageName}":`,
      error
    );
    return;
  }

  const rawLead = await fetchLeadData(leadgenId, pageAccessToken);
  const fields = flattenLeadFields(rawLead.field_data);
  const payload = mapLeadToIngestPayload(fields, client, page);

  if (!payload.location) {
    console.warn(
      `Lead from "${page.pageName}" has no resolvable location — sending anyway, but this will likely be rejected by the CRM ingest endpoint. Needs a form question or manual handling.`
    );
  }

  const ingestApiKey = process.env[client.ingestApiKeyEnvVar];
  if (!ingestApiKey) {
    console.error(
      `Missing env var ${client.ingestApiKeyEnvVar} for client ${client.name}.`
    );
    return;
  }

  const response = await fetch(client.ingestUrl, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "x-api-key": ingestApiKey,
    },
    body: JSON.stringify(payload),
  });

  if (!response.ok) {
    const errorText = await response.text();
    console.error(
      `Failed to forward lead to ${client.name}'s CRM (${response.status}): ${errorText}`
    );
  } else {
    console.log(`Lead forwarded successfully to ${client.name}.`);
  }
}
