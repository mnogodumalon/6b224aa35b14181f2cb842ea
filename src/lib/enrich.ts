import type { EnrichedBienenvoelker, EnrichedHonigernten, EnrichedRechnungen, EnrichedRechnungspositionen } from '@/types/enriched';
import type { Bienenvoelker, Honigernten, Honigprodukte, Kunden, Rechnungen, Rechnungspositionen, Standorte } from '@/types/app';
import { extractRecordId } from '@/services/livingAppsService';
import { displayPart } from '@/lib/journey/rules';

// eslint-disable-next-line @typescript-eslint/no-explicit-any
function resolveDisplay(url: unknown, map: Map<string, any>, ...fields: string[]): string {
  if (!url) return '';
  const id = extractRecordId(url);
  if (!id) return '';
  const r = map.get(id);
  if (!r) return '';
  return fields.map(f => displayPart(r.fields[f])).filter(Boolean).join(' ').trim();
}

interface BienenvoelkerMaps {
  standorteMap: Map<string, Standorte>;
}

export function enrichBienenvoelker(
  bienenvoelker: Bienenvoelker[],
  maps: BienenvoelkerMaps
): EnrichedBienenvoelker[] {
  return bienenvoelker.map(r => ({
    ...r,
    standortName: resolveDisplay(r.fields.standort, maps.standorteMap, 'bezeichnung'),
  }));
}

interface HonigerntenMaps {
  standorteMap: Map<string, Standorte>;
  bienenvoelkerMap: Map<string, Bienenvoelker>;
}

export function enrichHonigernten(
  honigernten: Honigernten[],
  maps: HonigerntenMaps
): EnrichedHonigernten[] {
  return honigernten.map(r => ({
    ...r,
    standortName: resolveDisplay(r.fields.standort, maps.standorteMap, 'bezeichnung'),
    voelkerName: resolveDisplay(r.fields.voelker, maps.bienenvoelkerMap, 'volksbezeichnung'),
  }));
}

interface RechnungenMaps {
  kundenMap: Map<string, Kunden>;
}

export function enrichRechnungen(
  rechnungen: Rechnungen[],
  maps: RechnungenMaps
): EnrichedRechnungen[] {
  return rechnungen.map(r => ({
    ...r,
    kundeName: resolveDisplay(r.fields.kunde, maps.kundenMap, 'firmenname'),
  }));
}

interface RechnungspositionenMaps {
  rechnungenMap: Map<string, Rechnungen>;
  honigprodukteMap: Map<string, Honigprodukte>;
  honigerntenMap: Map<string, Honigernten>;
}

export function enrichRechnungspositionen(
  rechnungspositionen: Rechnungspositionen[],
  maps: RechnungspositionenMaps
): EnrichedRechnungspositionen[] {
  return rechnungspositionen.map(r => ({
    ...r,
    rechnungName: resolveDisplay(r.fields.rechnung, maps.rechnungenMap, 'rechnungsnummer'),
    produktName: resolveDisplay(r.fields.produkt, maps.honigprodukteMap, 'bezeichnung'),
    ernteName: resolveDisplay(r.fields.ernte, maps.honigerntenMap, 'chargennummer'),
  }));
}
