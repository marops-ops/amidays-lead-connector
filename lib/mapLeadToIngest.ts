import { ClientConfig } from "./clients";

/**
 * ⚠️ VIKTIG: De eksakte feltnavnene RøhneSelmer sitt ingest-endepunkt
 * forventer er IKKE bekreftet mot faktisk kildekode (se API-dokumentasjonen
 * fra tidligere). Denne mappingen er et rimelig utgangspunkt basert på
 * datamodellen, men MÅ testes mot det ekte endepunktet og justeres om
 * feltnavnene ikke stemmer.
 *
 * Meta's standard feltnavn på lead-skjemaer (varierer noe per skjema):
 * full_name, first_name, last_name, email, phone_number, samt egendefinerte
 * spørsmål under det navnet skjema-eieren selv har gitt dem.
 */

export interface IngestPayload {
  firstName: string;
  lastName: string;
  email: string;
  phone: string;
  location: string;
  source: string;
  raw: Record<string, string>; // alle rå Meta-felter, i tilfelle noe mangler i mappingen over
}

export function mapLeadToIngestPayload(
  fields: Record<string, string>,
  client: ClientConfig
): IngestPayload {
  const fullName = fields["full_name"];
  const firstName =
    fields["first_name"] ?? (fullName ? fullName.split(" ")[0] : "");
  const lastName =
    fields["last_name"] ??
    (fullName ? fullName.split(" ").slice(1).join(" ") : "");

  const location =
    (client.locationFieldName && fields[client.locationFieldName]) ||
    client.defaultLocationName ||
    ""; // 🔴 tom streng her vil sannsynligvis feile mot ingest-endepunktet — se advarsel i clients.ts

  return {
    firstName,
    lastName,
    email: fields["email"] ?? "",
    phone: fields["phone_number"] ?? fields["phone"] ?? "",
    location,
    source: "Meta",
    raw: fields,
  };
}
