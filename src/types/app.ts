import { lookupLabel } from '@/i18n';

// AUTOMATICALLY GENERATED TYPES - DO NOT EDIT

export type LookupValue = { key: string; label: string };
/** A raw record URL (applookup reference). NEVER render this directly
 *  in JSX — it is a URL, not a display value. Show the enriched `*Name`
 *  field or resolve it via the entity map instead. Assignable to/from
 *  string everywhere; the `& {}` keeps the alias NAME visible in tsc
 *  error messages (a plain primitive alias gets normalized away). */
export type RecordUrl = string & {};
export type GeoLocation = { lat: number; long: number; info?: string };
/** A geo value as the REST API takes it on WRITE: `info` is required there
 *  (400 illegal_field_value "must contain the key 'info'" without it). A point
 *  nobody named — the device's position, a map click — is named by its
 *  coordinates. Every write path calls this (service, public client); anything
 *  that is not a point passes through untouched. */
export function geoForWire(v: unknown): unknown {
  if (!v || typeof v !== 'object' || Array.isArray(v)) return v;
  const g = v as { lat?: unknown; long?: unknown; info?: unknown };
  if (typeof g.lat !== 'number' || typeof g.long !== 'number') return v;
  if (typeof g.info === 'string' && g.info.trim()) return v;
  return { ...g, info: `${g.lat.toFixed(5)}, ${g.long.toFixed(5)}` };
}

export type AttachmentType = 'file' | 'note' | 'url' | 'json';
export interface Attachment {
  id: string;
  type: AttachmentType;
  label: string | null;
  value: string | null;
  active: boolean;
  createdat?: string | null;
  updatedat?: string | null;
}

export interface AttachmentInput {
  type: AttachmentType;
  label?: string;
  value: string;
  active?: boolean;
}

export interface Standorte {
  record_id: string;
  /** The API field. */
  created_at: string;
  updated_at: string | null;
  /** Alias of created_at, filled by the read helpers. The API sends
   *  snake_case only — reading `createdat` off a raw record yields
   *  undefined, which type-checks and then crashes at runtime. */
  createdat: string;
  updatedat: string | null;
  fields: {
    bezeichnung?: string;
    strasse?: string;
    hausnummer?: string;
    plz?: string;
    ort?: string;
    koordinaten?: GeoLocation; // { lat, long, info }
    anzahl_stoecke?: number;
    notizen?: string;
  };
}

export interface Bienenvoelker {
  record_id: string;
  /** The API field. */
  created_at: string;
  updated_at: string | null;
  /** Alias of created_at, filled by the read helpers. The API sends
   *  snake_case only — reading `createdat` off a raw record yields
   *  undefined, which type-checks and then crashes at runtime. */
  createdat: string;
  updatedat: string | null;
  fields: {
    volksbezeichnung?: string;
    standort?: RecordUrl; // applookup -> URL zu 'Standorte' Record
    stocknummer?: string;
    bienenrasse?: LookupValue;
    koenigin_baujahr?: number;
    status?: LookupValue;
    bemerkungen?: string;
  };
}

export interface Honigernten {
  record_id: string;
  /** The API field. */
  created_at: string;
  updated_at: string | null;
  /** Alias of created_at, filled by the read helpers. The API sends
   *  snake_case only — reading `createdat` off a raw record yields
   *  undefined, which type-checks and then crashes at runtime. */
  createdat: string;
  updatedat: string | null;
  fields: {
    erntedatum?: string; // Format: YYYY-MM-DD oder ISO String
    standort?: RecordUrl; // applookup -> URL zu 'Standorte' Record
    voelker?: RecordUrl[];
    honigsorte?: LookupValue;
    erntemenge_kg?: number;
    wassergehalt?: number;
    chargennummer?: string;
    bemerkungen?: string;
  };
}

export interface Kunden {
  record_id: string;
  /** The API field. */
  created_at: string;
  updated_at: string | null;
  /** Alias of created_at, filled by the read helpers. The API sends
   *  snake_case only — reading `createdat` off a raw record yields
   *  undefined, which type-checks and then crashes at runtime. */
  createdat: string;
  updatedat: string | null;
  fields: {
    firmenname?: string;
    ansprechpartner_vorname?: string;
    ansprechpartner_nachname?: string;
    email?: string;
    telefon?: string;
    strasse?: string;
    hausnummer?: string;
    plz?: string;
    ort?: string;
    ust_idnr?: string;
    zahlungsziel_tage?: number;
    notizen?: string;
  };
}

export interface Honigprodukte {
  record_id: string;
  /** The API field. */
  created_at: string;
  updated_at: string | null;
  /** Alias of created_at, filled by the read helpers. The API sends
   *  snake_case only — reading `createdat` off a raw record yields
   *  undefined, which type-checks and then crashes at runtime. */
  createdat: string;
  updatedat: string | null;
  fields: {
    artikelnummer?: string;
    honigsorte?: LookupValue;
    gebinde?: LookupValue;
    preis_netto?: number;
    umsatzsteuersatz?: LookupValue;
    aktiv?: boolean;
    bezeichnung?: string;
  };
}

export interface Rechnungen {
  record_id: string;
  /** The API field. */
  created_at: string;
  updated_at: string | null;
  /** Alias of created_at, filled by the read helpers. The API sends
   *  snake_case only — reading `createdat` off a raw record yields
   *  undefined, which type-checks and then crashes at runtime. */
  createdat: string;
  updatedat: string | null;
  fields: {
    kunde?: RecordUrl; // applookup -> URL zu 'Kunden' Record
    rechnungsdatum?: string; // Format: YYYY-MM-DD oder ISO String
    lieferdatum?: string; // Format: YYYY-MM-DD oder ISO String
    faelligkeitsdatum?: string; // Format: YYYY-MM-DD oder ISO String
    status?: LookupValue;
    zahlungsdatum?: string; // Format: YYYY-MM-DD oder ISO String
    hinweistext?: string;
    rechnungsnummer?: string;
  };
}

export interface Rechnungspositionen {
  record_id: string;
  /** The API field. */
  created_at: string;
  updated_at: string | null;
  /** Alias of created_at, filled by the read helpers. The API sends
   *  snake_case only — reading `createdat` off a raw record yields
   *  undefined, which type-checks and then crashes at runtime. */
  createdat: string;
  updatedat: string | null;
  fields: {
    rechnung?: RecordUrl; // applookup -> URL zu 'Rechnungen' Record
    produkt?: RecordUrl; // applookup -> URL zu 'Honigprodukte' Record
    ernte?: RecordUrl; // applookup -> URL zu 'Honigernten' Record
    positionsbeschreibung?: string;
    menge?: number;
    einzelpreis_netto?: number;
    umsatzsteuersatz?: LookupValue;
  };
}

export const APP_IDS = {
  STANDORTE: '6b224a82a86621b67f7a589f',
  BIENENVOELKER: '6b224a86fe4371c4f57fb8b9',
  HONIGERNTEN: '6b224a8642289304b5d578cc',
  KUNDEN: '6b224a87e69c654ac52c1886',
  HONIGPRODUKTE: '6b224a87e25e1d15ae76c7a7',
  RECHNUNGEN: '6b224a882536d5e14cfb0824',
  RECHNUNGSPOSITIONEN: '6b224a88377d8b09a93a2ead',
} as const;


export const LOOKUP_OPTIONS: Record<string, Record<string, {key: string, label: string}[]>> = {
  'bienenvoelker': {
    bienenrasse: [{ key: "carnica", get label() { return lookupLabel('bienenvoelker', 'bienenrasse', "carnica") ?? "Carnica"; } }, { key: "buckfast", get label() { return lookupLabel('bienenvoelker', 'bienenrasse', "buckfast") ?? "Buckfast"; } }, { key: "ligustica", get label() { return lookupLabel('bienenvoelker', 'bienenrasse', "ligustica") ?? "Ligustica"; } }, { key: "mellifera", get label() { return lookupLabel('bienenvoelker', 'bienenrasse', "mellifera") ?? "Mellifera"; } }, { key: "sonstige", get label() { return lookupLabel('bienenvoelker', 'bienenrasse', "sonstige") ?? "Sonstige"; } }],
    status: [{ key: "aktiv", get label() { return lookupLabel('bienenvoelker', 'status', "aktiv") ?? "Aktiv"; } }, { key: "schwach", get label() { return lookupLabel('bienenvoelker', 'status', "schwach") ?? "Schwach"; } }, { key: "aufgeloest", get label() { return lookupLabel('bienenvoelker', 'status', "aufgeloest") ?? "Aufgelöst"; } }],
  },
  'honigernten': {
    honigsorte: [{ key: "bluetenhonig", get label() { return lookupLabel('honigernten', 'honigsorte', "bluetenhonig") ?? "Blütenhonig"; } }, { key: "waldhonig", get label() { return lookupLabel('honigernten', 'honigsorte', "waldhonig") ?? "Waldhonig"; } }, { key: "akazienhonig", get label() { return lookupLabel('honigernten', 'honigsorte', "akazienhonig") ?? "Akazienhonig"; } }, { key: "rapshonig", get label() { return lookupLabel('honigernten', 'honigsorte', "rapshonig") ?? "Rapshonig"; } }, { key: "lindenhonig", get label() { return lookupLabel('honigernten', 'honigsorte', "lindenhonig") ?? "Lindenhonig"; } }, { key: "sonstige", get label() { return lookupLabel('honigernten', 'honigsorte', "sonstige") ?? "Sonstige"; } }],
  },
  'honigprodukte': {
    honigsorte: [{ key: "bluetenhonig", get label() { return lookupLabel('honigprodukte', 'honigsorte', "bluetenhonig") ?? "Blütenhonig"; } }, { key: "waldhonig", get label() { return lookupLabel('honigprodukte', 'honigsorte', "waldhonig") ?? "Waldhonig"; } }, { key: "akazienhonig", get label() { return lookupLabel('honigprodukte', 'honigsorte', "akazienhonig") ?? "Akazienhonig"; } }, { key: "rapshonig", get label() { return lookupLabel('honigprodukte', 'honigsorte', "rapshonig") ?? "Rapshonig"; } }, { key: "lindenhonig", get label() { return lookupLabel('honigprodukte', 'honigsorte', "lindenhonig") ?? "Lindenhonig"; } }, { key: "sonstige", get label() { return lookupLabel('honigprodukte', 'honigsorte', "sonstige") ?? "Sonstige"; } }],
    gebinde: [{ key: "glas_250g", get label() { return lookupLabel('honigprodukte', 'gebinde', "glas_250g") ?? "Glas 250 g"; } }, { key: "glas_500g", get label() { return lookupLabel('honigprodukte', 'gebinde', "glas_500g") ?? "Glas 500 g"; } }, { key: "eimer_5kg", get label() { return lookupLabel('honigprodukte', 'gebinde', "eimer_5kg") ?? "Eimer 5 kg"; } }, { key: "eimer_12_5kg", get label() { return lookupLabel('honigprodukte', 'gebinde', "eimer_12_5kg") ?? "Eimer 12,5 kg"; } }, { key: "fass_25kg", get label() { return lookupLabel('honigprodukte', 'gebinde', "fass_25kg") ?? "Fass 25 kg"; } }, { key: "fass_300kg", get label() { return lookupLabel('honigprodukte', 'gebinde', "fass_300kg") ?? "Fass 300 kg"; } }],
    umsatzsteuersatz: [{ key: "ust_7", get label() { return lookupLabel('honigprodukte', 'umsatzsteuersatz', "ust_7") ?? "7 %"; } }, { key: "ust_19", get label() { return lookupLabel('honigprodukte', 'umsatzsteuersatz', "ust_19") ?? "19 %"; } }, { key: "ust_0", get label() { return lookupLabel('honigprodukte', 'umsatzsteuersatz', "ust_0") ?? "0 %"; } }],
  },
  'rechnungen': {
    status: [{ key: "entwurf", get label() { return lookupLabel('rechnungen', 'status', "entwurf") ?? "Entwurf"; } }, { key: "versendet", get label() { return lookupLabel('rechnungen', 'status', "versendet") ?? "Versendet"; } }, { key: "bezahlt", get label() { return lookupLabel('rechnungen', 'status', "bezahlt") ?? "Bezahlt"; } }, { key: "ueberfaellig", get label() { return lookupLabel('rechnungen', 'status', "ueberfaellig") ?? "Überfällig"; } }, { key: "storniert", get label() { return lookupLabel('rechnungen', 'status', "storniert") ?? "Storniert"; } }],
  },
  'rechnungspositionen': {
    umsatzsteuersatz: [{ key: "ust_7", get label() { return lookupLabel('rechnungspositionen', 'umsatzsteuersatz', "ust_7") ?? "7 %"; } }, { key: "ust_19", get label() { return lookupLabel('rechnungspositionen', 'umsatzsteuersatz', "ust_19") ?? "19 %"; } }, { key: "ust_0", get label() { return lookupLabel('rechnungspositionen', 'umsatzsteuersatz', "ust_0") ?? "0 %"; } }],
  },
};

// Optimistic LookupValue writes: never re-type a label — resolve the schema
// option instead (its label is a locale-aware getter; falls back to the key).
// WRONG: status: { key: 'offen', label: 'Offen' }   (frozen in one language)
// RIGHT: status: lookupOption('<appKey>', 'status', 'offen')
export function lookupOption(app: string, field: string, key: string): LookupValue {
  return LOOKUP_OPTIONS[app]?.[field]?.find(o => o.key === key) ?? { key, label: key };
}

export const FIELD_TYPES: Record<string, Record<string, string>> = {
  'standorte': {
    'bezeichnung': 'string/text',
    'strasse': 'string/text',
    'hausnummer': 'string/text',
    'plz': 'string/text',
    'ort': 'string/text',
    'koordinaten': 'geo',
    'anzahl_stoecke': 'number',
    'notizen': 'string/textarea',
  },
  'bienenvoelker': {
    'volksbezeichnung': 'string/text',
    'standort': 'applookup/select',
    'stocknummer': 'string/text',
    'bienenrasse': 'lookup/select',
    'koenigin_baujahr': 'number',
    'status': 'lookup/radio',
    'bemerkungen': 'string/textarea',
  },
  'honigernten': {
    'erntedatum': 'date/date',
    'standort': 'applookup/select',
    'voelker': 'multipleapplookup/select',
    'honigsorte': 'lookup/select',
    'erntemenge_kg': 'number',
    'wassergehalt': 'number',
    'chargennummer': 'string/text',
    'bemerkungen': 'string/textarea',
  },
  'kunden': {
    'firmenname': 'string/text',
    'ansprechpartner_vorname': 'string/text',
    'ansprechpartner_nachname': 'string/text',
    'email': 'string/email',
    'telefon': 'string/tel',
    'strasse': 'string/text',
    'hausnummer': 'string/text',
    'plz': 'string/text',
    'ort': 'string/text',
    'ust_idnr': 'string/text',
    'zahlungsziel_tage': 'number',
    'notizen': 'string/textarea',
  },
  'honigprodukte': {
    'artikelnummer': 'string/text',
    'honigsorte': 'lookup/select',
    'gebinde': 'lookup/select',
    'preis_netto': 'number',
    'umsatzsteuersatz': 'lookup/radio',
    'aktiv': 'bool',
    'bezeichnung': 'string/text',
  },
  'rechnungen': {
    'kunde': 'applookup/select',
    'rechnungsdatum': 'date/date',
    'lieferdatum': 'date/date',
    'faelligkeitsdatum': 'date/date',
    'status': 'lookup/select',
    'zahlungsdatum': 'date/date',
    'hinweistext': 'string/textarea',
    'rechnungsnummer': 'string/text',
  },
  'rechnungspositionen': {
    'rechnung': 'applookup/select',
    'produkt': 'applookup/select',
    'ernte': 'applookup/select',
    'positionsbeschreibung': 'string/text',
    'menge': 'number',
    'einzelpreis_netto': 'number',
    'umsatzsteuersatz': 'lookup/radio',
  },
};

export const HUB_TOPOLOGY: Record<string, { field: string; entity: string }[]> = {
};

type StripLookup<T> = {
  [K in keyof T]: T[K] extends LookupValue | undefined ? string | LookupValue | undefined
    : T[K] extends LookupValue[] | undefined ? string[] | LookupValue[] | undefined
    : T[K];
};

// Helper Types for creating new records (lookup fields as plain strings for API)
export type CreateStandorte = StripLookup<Standorte['fields']>;
export type CreateBienenvoelker = StripLookup<Bienenvoelker['fields']>;
export type CreateHonigernten = StripLookup<Honigernten['fields']>;
export type CreateKunden = StripLookup<Kunden['fields']>;
export type CreateHonigprodukte = StripLookup<Honigprodukte['fields']>;
export type CreateRechnungen = StripLookup<Rechnungen['fields']>;
export type CreateRechnungspositionen = StripLookup<Rechnungspositionen['fields']>;