import { createHmac, timingSafeEqual } from "crypto";

/**
 * Meta signs every webhook POST body with your app secret and sends the
 * signature in the X-Hub-Signature-256 header. Verifying it stops anyone
 * else from POSTing fake leads to this endpoint.
 *
 * rawBody MUST be the exact, unparsed request body string — signature
 * verification fails if you compute it from a re-serialized JSON object.
 */
export function verifyMetaSignature(
  rawBody: string,
  signatureHeader: string | undefined,
  appSecret: string
): boolean {
  if (!signatureHeader) return false;

  const expected =
    "sha256=" + createHmac("sha256", appSecret).update(rawBody).digest("hex");

  const expectedBuffer = Buffer.from(expected);
  const actualBuffer = Buffer.from(signatureHeader);

  if (expectedBuffer.length !== actualBuffer.length) return false;

  return timingSafeEqual(expectedBuffer, actualBuffer);
}
