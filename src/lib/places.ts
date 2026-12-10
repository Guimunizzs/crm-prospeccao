import "server-only";
import type { PlaceResult } from "./types";
import { scorePrevio } from "./utils";

const ENDPOINT = "https://places.googleapis.com/v1/places:searchText";

const FIELD_MASK = [
  "places.id",
  "places.displayName",
  "places.formattedAddress",
  "places.nationalPhoneNumber",
  "places.internationalPhoneNumber",
  "places.websiteUri",
  "places.rating",
  "places.userRatingCount",
  "places.googleMapsUri",
  "places.primaryTypeDisplayName",
  "places.businessStatus",
  "nextPageToken",
].join(",");

type GooglePlace = {
  id: string;
  displayName?: { text: string };
  formattedAddress?: string;
  nationalPhoneNumber?: string;
  internationalPhoneNumber?: string;
  websiteUri?: string;
  rating?: number;
  userRatingCount?: number;
  googleMapsUri?: string;
  primaryTypeDisplayName?: { text: string };
  businessStatus?: string;
};

/**
 * Busca empresas no Google Maps (Places API New — Text Search).
 * Faz até `paginas` páginas de 20 resultados.
 */
export async function buscarEmpresas(
  nicho: string,
  cidade: string,
  paginas = 2,
): Promise<PlaceResult[]> {
  const key = process.env.GOOGLE_PLACES_API_KEY;
  if (!key) throw new Error("Configure a variável GOOGLE_PLACES_API_KEY (veja o README).");

  const resultados: PlaceResult[] = [];
  let pageToken: string | undefined;
  const cidadeNome = cidade.split(",")[0].trim().toLowerCase();

  for (let i = 0; i < paginas; i++) {
    const res = await fetch(ENDPOINT, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "X-Goog-Api-Key": key,
        "X-Goog-FieldMask": FIELD_MASK,
      },
      body: JSON.stringify({
        textQuery: `${nicho} em ${cidade}`,
        languageCode: "pt-BR",
        regionCode: "BR",
        pageSize: 20,
        ...(pageToken ? { pageToken } : {}),
      }),
      cache: "no-store",
    });

    if (!res.ok) {
      const txt = await res.text();
      throw new Error(`Google Places respondeu ${res.status}: ${txt.slice(0, 300)}`);
    }

    const data = (await res.json()) as { places?: GooglePlace[]; nextPageToken?: string };

    for (const p of data.places ?? []) {
      if (p.businessStatus && p.businessStatus !== "OPERATIONAL") continue;
      // O Google às vezes traz empresas de outras cidades: mantém só as da cidade pedida.
      const endereco = p.formattedAddress ?? "";
      if (cidadeNome && !endereco.toLowerCase().includes(cidadeNome)) continue;

      resultados.push({
        place_id: p.id,
        nome: p.displayName?.text ?? "Sem nome",
        endereco: p.formattedAddress ?? null,
        telefone: p.nationalPhoneNumber ?? null,
        telefoneInternacional: p.internationalPhoneNumber ?? null,
        site: p.websiteUri ?? null,
        nota: p.rating ?? null,
        avaliacoes: p.userRatingCount ?? null,
        maps_url: p.googleMapsUri ?? null,
        categoria: p.primaryTypeDisplayName?.text ?? null,
        cidade,
        nicho,
        scorePrevio: scorePrevio(p.websiteUri),
      });
    }

    pageToken = data.nextPageToken;
    if (!pageToken) break;
  }

  return resultados;
}
