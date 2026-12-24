/**
 * Field rules — GENERATED from the app metadata. Do not edit.
 *
 * The mechanical truth about every field: what kind it is, whether the
 * platform's base view marks it required, which lookup keys exist, where an
 * applookup points, what the label is. `useStepForm` validates against these
 * rules and phrases its messages with the real labels; `toWirePayload` uses
 * them to shape the create payload; `SHAPES` tells a page which input FORM
 * fits the data (a date pair wants a calendar, not two fields) — it is a
 * signal, not a gate.
 */
import { appLabel, fieldLabel, lookupLabel } from '@/i18n';
import { formatDate, formatDateTime } from '@/lib/formatters';
import { policyLabel } from './policy';
import { LOOKUP_OPTIONS } from '@/types/app';

export type EntityKey = 'standorte' | 'bienenvoelker' | 'honigernten' | 'kunden' | 'honigprodukte' | 'rechnungen' | 'rechnungspositionen';

/** The text fields of each entity — what a search may run over (generated;
 *  `never` for an entity without text of its own, e.g. a link table). */
export interface StringFields {
  "standorte": "bezeichnung" | "strasse" | "hausnummer" | "plz" | "ort" | "notizen";
  "bienenvoelker": "volksbezeichnung" | "stocknummer" | "bemerkungen";
  "honigernten": "chargennummer" | "bemerkungen";
  "kunden": "firmenname" | "ansprechpartner_vorname" | "ansprechpartner_nachname" | "email" | "telefon" | "strasse" | "hausnummer" | "plz" | "ort" | "ust_idnr" | "notizen";
  "honigprodukte": "artikelnummer" | "bezeichnung";
  "rechnungen": "hinweistext" | "rechnungsnummer";
  "rechnungspositionen": "positionsbeschreibung";
}
export type StringFieldKey<E extends EntityKey> = E extends keyof StringFields ? StringFields[E] : never;

/** The applookup fields of each entity (generated). A pick stored through
 *  `form.set` on one of these must carry its display name — at compile time
 *  (`StepForm.set`), because the review would otherwise show the id. */
export interface RecordFields {
  "standorte": never;
  "bienenvoelker": "standort";
  "honigernten": "standort" | "voelker";
  "kunden": never;
  "honigprodukte": never;
  "rechnungen": "kunde";
  "rechnungspositionen": "rechnung" | "produkt" | "ernte";
}
export type RecordFieldKey<E extends EntityKey> = E extends keyof RecordFields ? RecordFields[E] : never;

export type FieldKind =
  | 'text'
  | 'textarea'
  | 'email'
  | 'tel'
  | 'url'
  | 'number'
  | 'bool'
  | 'date'
  | 'datetime'
  | 'lookup'
  | 'multilookup'
  | 'record'
  | 'multirecord'
  | 'file'
  | 'geo';

export interface FieldRule {
  key: string;
  fulltype: string;
  kind: FieldKind;
  /** From the app's base view. A public page may override this per field. */
  required: boolean;
  /** Build-time label — `labelOf()` prefers the runtime i18n bundle. */
  label: string;
  /** Whether a journey may write it as a value. `file` is false: a file is UPLOADED
   *  (`form.file(key)` → FileField; the chosen file travels in the create as a data URL). */
  writable: boolean;
  maxLength?: number;
  /** lookup / multilookup: the ONLY valid write values. */
  options?: string[];
  /** record / multirecord: the target app (always) and its entity key (when inside this appgroup). */
  targetAppId?: string;
  targetEntity?: EntityKey;
  format?: 'currency';
  /** HTML autocomplete token derived from the field name (given-name, email, tel, …). */
  autoComplete?: string;
}

export interface EntityInfo {
  key: EntityKey;
  appId: string;
  label: string;
  /** PascalCase plural — `get<pascal>()` on the service. */
  pascal: string;
  /** The single-record suffix — `create<single>()` on the service. */
  single: string;
}

/** Input-form signals per entity: which data shape each field (pair) has.
 *  `range`  — two date fields that form a stay/period → AvailabilityRangePicker
 *  `choice` — a lookup with few options → ChoiceGroup pills instead of a select
 *  `record` — an applookup → EntitySelectStep with search, never a raw id field
 *  `stock`  — a quantity that has a stock/capacity counterpart → show it, warn on overshoot */
export type Shape =
  | { kind: 'range'; from: string; to: string; /** the names differ only in their from/to word: every form refuses an end before its start */ paired?: boolean }
  | { kind: 'choice'; field: string; count: number }
  | { kind: 'record'; field: string; targetEntity?: EntityKey }
  | { kind: 'stock'; field: string };

export const ENTITIES: Record<EntityKey, EntityInfo> = {
  "standorte": {
    "key": "standorte",
    "appId": "6b224a82a86621b67f7a589f",
    "label": "Standorte",
    "pascal": "Standorte",
    "single": "StandorteEntry"
  },
  "bienenvoelker": {
    "key": "bienenvoelker",
    "appId": "6b224a86fe4371c4f57fb8b9",
    "label": "Bienenvölker",
    "pascal": "Bienenvoelker",
    "single": "BienenvoelkerEntry"
  },
  "honigernten": {
    "key": "honigernten",
    "appId": "6b224a8642289304b5d578cc",
    "label": "Honigernten",
    "pascal": "Honigernten",
    "single": "HonigerntenEntry"
  },
  "kunden": {
    "key": "kunden",
    "appId": "6b224a87e69c654ac52c1886",
    "label": "Kunden",
    "pascal": "Kunden",
    "single": "KundenEntry"
  },
  "honigprodukte": {
    "key": "honigprodukte",
    "appId": "6b224a87e25e1d15ae76c7a7",
    "label": "Honigprodukte",
    "pascal": "Honigprodukte",
    "single": "HonigprodukteEntry"
  },
  "rechnungen": {
    "key": "rechnungen",
    "appId": "6b224a882536d5e14cfb0824",
    "label": "Rechnungen",
    "pascal": "Rechnungen",
    "single": "RechnungenEntry"
  },
  "rechnungspositionen": {
    "key": "rechnungspositionen",
    "appId": "6b224a88377d8b09a93a2ead",
    "label": "Rechnungspositionen",
    "pascal": "Rechnungspositionen",
    "single": "RechnungspositionenEntry"
  }
};

export const FIELD_RULES: Record<EntityKey, Record<string, FieldRule>> = {
  "standorte": {
    "bezeichnung": {
      "key": "bezeichnung",
      "fulltype": "string/text",
      "kind": "text",
      "required": true,
      "label": "Bezeichnung",
      "writable": true,
      "maxLength": 4000
    },
    "strasse": {
      "key": "strasse",
      "fulltype": "string/text",
      "kind": "text",
      "required": false,
      "label": "Straße",
      "writable": true,
      "maxLength": 4000,
      "autoComplete": "address-line1"
    },
    "hausnummer": {
      "key": "hausnummer",
      "fulltype": "string/text",
      "kind": "text",
      "required": false,
      "label": "Hausnummer",
      "writable": true,
      "maxLength": 4000
    },
    "plz": {
      "key": "plz",
      "fulltype": "string/text",
      "kind": "text",
      "required": false,
      "label": "Postleitzahl",
      "writable": true,
      "maxLength": 4000,
      "autoComplete": "postal-code"
    },
    "ort": {
      "key": "ort",
      "fulltype": "string/text",
      "kind": "text",
      "required": false,
      "label": "Ort",
      "writable": true,
      "maxLength": 4000,
      "autoComplete": "address-level2"
    },
    "koordinaten": {
      "key": "koordinaten",
      "fulltype": "geo",
      "kind": "geo",
      "required": false,
      "label": "Standort auf der Karte",
      "writable": true
    },
    "anzahl_stoecke": {
      "key": "anzahl_stoecke",
      "fulltype": "number",
      "kind": "number",
      "required": false,
      "label": "Anzahl Stöcke",
      "writable": true
    },
    "notizen": {
      "key": "notizen",
      "fulltype": "string/textarea",
      "kind": "textarea",
      "required": false,
      "label": "Notizen",
      "writable": true
    }
  },
  "bienenvoelker": {
    "volksbezeichnung": {
      "key": "volksbezeichnung",
      "fulltype": "string/text",
      "kind": "text",
      "required": true,
      "label": "Volksbezeichnung",
      "writable": true,
      "maxLength": 4000
    },
    "standort": {
      "key": "standort",
      "fulltype": "applookup/select",
      "kind": "record",
      "required": false,
      "label": "Standort",
      "writable": true,
      "targetAppId": "6b224a82a86621b67f7a589f",
      "targetEntity": "standorte"
    },
    "stocknummer": {
      "key": "stocknummer",
      "fulltype": "string/text",
      "kind": "text",
      "required": false,
      "label": "Stocknummer",
      "writable": true,
      "maxLength": 4000
    },
    "bienenrasse": {
      "key": "bienenrasse",
      "fulltype": "lookup/select",
      "kind": "lookup",
      "required": false,
      "label": "Bienenrasse",
      "writable": true,
      "options": [
        "carnica",
        "buckfast",
        "ligustica",
        "mellifera",
        "sonstige"
      ]
    },
    "koenigin_baujahr": {
      "key": "koenigin_baujahr",
      "fulltype": "number",
      "kind": "number",
      "required": false,
      "label": "Baujahr der Königin",
      "writable": true
    },
    "status": {
      "key": "status",
      "fulltype": "lookup/radio",
      "kind": "lookup",
      "required": true,
      "label": "Status",
      "writable": true,
      "options": [
        "aktiv",
        "schwach",
        "aufgeloest"
      ]
    },
    "bemerkungen": {
      "key": "bemerkungen",
      "fulltype": "string/textarea",
      "kind": "textarea",
      "required": false,
      "label": "Bemerkungen",
      "writable": true
    }
  },
  "honigernten": {
    "erntedatum": {
      "key": "erntedatum",
      "fulltype": "date/date",
      "kind": "date",
      "required": true,
      "label": "Erntedatum",
      "writable": true
    },
    "standort": {
      "key": "standort",
      "fulltype": "applookup/select",
      "kind": "record",
      "required": false,
      "label": "Standort",
      "writable": true,
      "targetAppId": "6b224a82a86621b67f7a589f",
      "targetEntity": "standorte"
    },
    "voelker": {
      "key": "voelker",
      "fulltype": "multipleapplookup/select",
      "kind": "multirecord",
      "required": false,
      "label": "Beteiligte Völker",
      "writable": true,
      "targetAppId": "6b224a86fe4371c4f57fb8b9",
      "targetEntity": "bienenvoelker"
    },
    "honigsorte": {
      "key": "honigsorte",
      "fulltype": "lookup/select",
      "kind": "lookup",
      "required": true,
      "label": "Honigsorte",
      "writable": true,
      "options": [
        "bluetenhonig",
        "waldhonig",
        "akazienhonig",
        "rapshonig",
        "lindenhonig",
        "sonstige"
      ]
    },
    "erntemenge_kg": {
      "key": "erntemenge_kg",
      "fulltype": "number",
      "kind": "number",
      "required": true,
      "label": "Erntemenge (kg)",
      "writable": true
    },
    "wassergehalt": {
      "key": "wassergehalt",
      "fulltype": "number",
      "kind": "number",
      "required": false,
      "label": "Wassergehalt (%)",
      "writable": true
    },
    "chargennummer": {
      "key": "chargennummer",
      "fulltype": "string/text",
      "kind": "text",
      "required": true,
      "label": "Chargennummer",
      "writable": true,
      "maxLength": 4000
    },
    "bemerkungen": {
      "key": "bemerkungen",
      "fulltype": "string/textarea",
      "kind": "textarea",
      "required": false,
      "label": "Bemerkungen",
      "writable": true
    }
  },
  "kunden": {
    "firmenname": {
      "key": "firmenname",
      "fulltype": "string/text",
      "kind": "text",
      "required": true,
      "label": "Firmenname",
      "writable": true,
      "maxLength": 4000
    },
    "ansprechpartner_vorname": {
      "key": "ansprechpartner_vorname",
      "fulltype": "string/text",
      "kind": "text",
      "required": false,
      "label": "Vorname Ansprechpartner",
      "writable": true,
      "maxLength": 4000,
      "autoComplete": "given-name"
    },
    "ansprechpartner_nachname": {
      "key": "ansprechpartner_nachname",
      "fulltype": "string/text",
      "kind": "text",
      "required": false,
      "label": "Nachname Ansprechpartner",
      "writable": true,
      "maxLength": 4000,
      "autoComplete": "family-name"
    },
    "email": {
      "key": "email",
      "fulltype": "string/email",
      "kind": "email",
      "required": false,
      "label": "E-Mail",
      "writable": true,
      "autoComplete": "email"
    },
    "telefon": {
      "key": "telefon",
      "fulltype": "string/tel",
      "kind": "tel",
      "required": false,
      "label": "Telefon",
      "writable": true,
      "autoComplete": "tel"
    },
    "strasse": {
      "key": "strasse",
      "fulltype": "string/text",
      "kind": "text",
      "required": true,
      "label": "Straße",
      "writable": true,
      "maxLength": 4000,
      "autoComplete": "address-line1"
    },
    "hausnummer": {
      "key": "hausnummer",
      "fulltype": "string/text",
      "kind": "text",
      "required": true,
      "label": "Hausnummer",
      "writable": true,
      "maxLength": 4000
    },
    "plz": {
      "key": "plz",
      "fulltype": "string/text",
      "kind": "text",
      "required": true,
      "label": "Postleitzahl",
      "writable": true,
      "maxLength": 4000,
      "autoComplete": "postal-code"
    },
    "ort": {
      "key": "ort",
      "fulltype": "string/text",
      "kind": "text",
      "required": true,
      "label": "Ort",
      "writable": true,
      "maxLength": 4000,
      "autoComplete": "address-level2"
    },
    "ust_idnr": {
      "key": "ust_idnr",
      "fulltype": "string/text",
      "kind": "text",
      "required": false,
      "label": "USt-IdNr.",
      "writable": true,
      "maxLength": 4000
    },
    "zahlungsziel_tage": {
      "key": "zahlungsziel_tage",
      "fulltype": "number",
      "kind": "number",
      "required": false,
      "label": "Zahlungsziel (Tage)",
      "writable": true
    },
    "notizen": {
      "key": "notizen",
      "fulltype": "string/textarea",
      "kind": "textarea",
      "required": false,
      "label": "Notizen",
      "writable": true
    }
  },
  "honigprodukte": {
    "artikelnummer": {
      "key": "artikelnummer",
      "fulltype": "string/text",
      "kind": "text",
      "required": false,
      "label": "Artikelnummer",
      "writable": true,
      "maxLength": 4000
    },
    "honigsorte": {
      "key": "honigsorte",
      "fulltype": "lookup/select",
      "kind": "lookup",
      "required": true,
      "label": "Honigsorte",
      "writable": true,
      "options": [
        "bluetenhonig",
        "waldhonig",
        "akazienhonig",
        "rapshonig",
        "lindenhonig",
        "sonstige"
      ]
    },
    "gebinde": {
      "key": "gebinde",
      "fulltype": "lookup/select",
      "kind": "lookup",
      "required": true,
      "label": "Gebinde",
      "writable": true,
      "options": [
        "glas_250g",
        "glas_500g",
        "eimer_5kg",
        "eimer_12_5kg",
        "fass_25kg",
        "fass_300kg"
      ]
    },
    "preis_netto": {
      "key": "preis_netto",
      "fulltype": "number",
      "kind": "number",
      "required": true,
      "label": "Preis netto pro Einheit (€)",
      "writable": true,
      "format": "currency"
    },
    "umsatzsteuersatz": {
      "key": "umsatzsteuersatz",
      "fulltype": "lookup/radio",
      "kind": "lookup",
      "required": true,
      "label": "Umsatzsteuersatz",
      "writable": true,
      "options": [
        "ust_7",
        "ust_19",
        "ust_0"
      ]
    },
    "aktiv": {
      "key": "aktiv",
      "fulltype": "bool",
      "kind": "bool",
      "required": false,
      "label": "Aktiv im Sortiment",
      "writable": true
    },
    "bezeichnung": {
      "key": "bezeichnung",
      "fulltype": "string/text",
      "kind": "text",
      "required": true,
      "label": "Bezeichnung",
      "writable": true,
      "maxLength": 4000
    }
  },
  "rechnungen": {
    "kunde": {
      "key": "kunde",
      "fulltype": "applookup/select",
      "kind": "record",
      "required": true,
      "label": "Kunde",
      "writable": true,
      "targetAppId": "6b224a87e69c654ac52c1886",
      "targetEntity": "kunden"
    },
    "rechnungsdatum": {
      "key": "rechnungsdatum",
      "fulltype": "date/date",
      "kind": "date",
      "required": true,
      "label": "Rechnungsdatum",
      "writable": true
    },
    "lieferdatum": {
      "key": "lieferdatum",
      "fulltype": "date/date",
      "kind": "date",
      "required": false,
      "label": "Lieferdatum",
      "writable": true
    },
    "faelligkeitsdatum": {
      "key": "faelligkeitsdatum",
      "fulltype": "date/date",
      "kind": "date",
      "required": false,
      "label": "Fälligkeitsdatum",
      "writable": true
    },
    "status": {
      "key": "status",
      "fulltype": "lookup/select",
      "kind": "lookup",
      "required": true,
      "label": "Status",
      "writable": true,
      "options": [
        "entwurf",
        "versendet",
        "bezahlt",
        "ueberfaellig",
        "storniert"
      ]
    },
    "zahlungsdatum": {
      "key": "zahlungsdatum",
      "fulltype": "date/date",
      "kind": "date",
      "required": false,
      "label": "Zahlungsdatum",
      "writable": true
    },
    "hinweistext": {
      "key": "hinweistext",
      "fulltype": "string/textarea",
      "kind": "textarea",
      "required": false,
      "label": "Hinweistext auf der Rechnung",
      "writable": true
    },
    "rechnungsnummer": {
      "key": "rechnungsnummer",
      "fulltype": "string/text",
      "kind": "text",
      "required": true,
      "label": "Rechnungsnummer",
      "writable": true,
      "maxLength": 4000
    }
  },
  "rechnungspositionen": {
    "rechnung": {
      "key": "rechnung",
      "fulltype": "applookup/select",
      "kind": "record",
      "required": true,
      "label": "Rechnung",
      "writable": true,
      "targetAppId": "6b224a882536d5e14cfb0824",
      "targetEntity": "rechnungen"
    },
    "produkt": {
      "key": "produkt",
      "fulltype": "applookup/select",
      "kind": "record",
      "required": true,
      "label": "Produkt",
      "writable": true,
      "targetAppId": "6b224a87e25e1d15ae76c7a7",
      "targetEntity": "honigprodukte"
    },
    "ernte": {
      "key": "ernte",
      "fulltype": "applookup/select",
      "kind": "record",
      "required": false,
      "label": "Ernte (Charge)",
      "writable": true,
      "targetAppId": "6b224a8642289304b5d578cc",
      "targetEntity": "honigernten"
    },
    "positionsbeschreibung": {
      "key": "positionsbeschreibung",
      "fulltype": "string/text",
      "kind": "text",
      "required": false,
      "label": "Positionsbeschreibung",
      "writable": true,
      "maxLength": 4000
    },
    "menge": {
      "key": "menge",
      "fulltype": "number",
      "kind": "number",
      "required": true,
      "label": "Menge",
      "writable": true
    },
    "einzelpreis_netto": {
      "key": "einzelpreis_netto",
      "fulltype": "number",
      "kind": "number",
      "required": true,
      "label": "Einzelpreis netto (€)",
      "writable": true,
      "format": "currency"
    },
    "umsatzsteuersatz": {
      "key": "umsatzsteuersatz",
      "fulltype": "lookup/radio",
      "kind": "lookup",
      "required": true,
      "label": "Umsatzsteuersatz",
      "writable": true,
      "options": [
        "ust_7",
        "ust_19",
        "ust_0"
      ]
    }
  }
};

export const SHAPES: Record<EntityKey, Shape[]> = {
  "standorte": [],
  "bienenvoelker": [
    {
      "kind": "choice",
      "field": "bienenrasse",
      "count": 5
    },
    {
      "kind": "choice",
      "field": "status",
      "count": 3
    },
    {
      "kind": "record",
      "field": "standort",
      "targetEntity": "standorte"
    }
  ],
  "honigernten": [
    {
      "kind": "choice",
      "field": "honigsorte",
      "count": 6
    },
    {
      "kind": "record",
      "field": "standort",
      "targetEntity": "standorte"
    },
    {
      "kind": "record",
      "field": "voelker",
      "targetEntity": "bienenvoelker"
    }
  ],
  "kunden": [],
  "honigprodukte": [
    {
      "kind": "choice",
      "field": "honigsorte",
      "count": 6
    },
    {
      "kind": "choice",
      "field": "gebinde",
      "count": 6
    },
    {
      "kind": "choice",
      "field": "umsatzsteuersatz",
      "count": 3
    }
  ],
  "rechnungen": [
    {
      "kind": "choice",
      "field": "status",
      "count": 5
    },
    {
      "kind": "record",
      "field": "kunde",
      "targetEntity": "kunden"
    }
  ],
  "rechnungspositionen": [
    {
      "kind": "choice",
      "field": "umsatzsteuersatz",
      "count": 3
    },
    {
      "kind": "record",
      "field": "rechnung",
      "targetEntity": "rechnungen"
    },
    {
      "kind": "record",
      "field": "produkt",
      "targetEntity": "honigprodukte"
    },
    {
      "kind": "record",
      "field": "ernte",
      "targetEntity": "honigernten"
    }
  ]
};

/** The fields a record of this entity is recognised by (a person: first and
 *  last name; else its title-like text field) — the same choice the dashboard's
 *  enrichment makes for `<key>Name`. `useRecordSearch` resolves an applookup to
 *  this name (`ctx.ref('gast')` in `toItem`). */
export const DISPLAY_FIELDS: Record<EntityKey, string[]> = {
  "standorte": [
    "bezeichnung"
  ],
  "bienenvoelker": [
    "volksbezeichnung"
  ],
  "honigernten": [
    "chargennummer"
  ],
  "kunden": [
    "firmenname"
  ],
  "honigprodukte": [
    "bezeichnung"
  ],
  "rechnungen": [
    "rechnungsnummer"
  ],
  "rechnungspositionen": [
    "positionsbeschreibung"
  ]
};

/** The display name of a record: its display fields joined, else the first
 *  non-empty text value, else ''. */
/** A display-field value as text: strings as they are, a lookup `{ key, label }`
 *  (either door hydrates lookups to objects) by its label — an entity whose
 *  only title-like field is a lookup/select otherwise had no name at all. */
/** A date reads as a date (a target whose only readable fields are `beginn`/`ende` — Doodle KB 6),
 *  a number as a number; a record URL or a bare id is never a name (0.0.389). */
export function displayPart(v: unknown): string {
  if (typeof v === 'string') {
    const s = v.trim();
    if (/^\d{4}-\d{2}-\d{2}$/.test(s)) return formatDate(s);
    if (/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}/.test(s)) return formatDateTime(s);
    if (/^https?:\/\//.test(s) || /^[0-9a-f]{24}$/i.test(s)) return '';
    return s;
  }
  if (typeof v === 'number') return Number.isFinite(v) ? String(v) : '';
  if (v && typeof v === 'object' && 'label' in v) {
    const l = (v as { label?: unknown }).label;
    return l === null || l === undefined ? '' : String(l).trim();
  }
  return '';
}

export function displayNameOf(entity: EntityKey, fields: Record<string, unknown>): string {
  const parts = (DISPLAY_FIELDS[entity] ?? [])
    .map(k => displayPart(fields[k]))
    .filter(v => v !== '');
  if (parts.length > 0) return parts.join(' ');
  for (const [k, rule] of Object.entries(FIELD_RULES[entity] ?? {})) {
    if (rule.kind !== 'text' && rule.kind !== 'email') continue;
    const v = fields[k];
    if (typeof v === 'string' && v.trim() !== '') return v.trim();
  }
  return '';
}

export function ruleOf(entity: EntityKey, key: string): FieldRule | undefined {
  return FIELD_RULES[entity]?.[key];
}

/** The field label as the user sees it — the owner's policy label first (a
 *  public page's "Felder anpassen"), runtime bundle second, generated label last. */
export function labelOf(entity: EntityKey, key: string): string {
  const own = policyLabel(entity, key);
  if (own) return own;
  const fromBundle = fieldLabel(entity, key);
  if (fromBundle !== key) return fromBundle;
  return ruleOf(entity, key)?.label ?? key;
}

export function entityLabel(entity: EntityKey): string {
  const fromBundle = appLabel(entity);
  if (fromBundle !== entity) return fromBundle;
  return ENTITIES[entity]?.label ?? entity;
}

/** Lookup options with runtime labels — the only legitimate source of `{key,label}` pairs. */
export function optionsOf(entity: EntityKey, key: string): Array<{ key: string; label: string }> {
  const generated = (LOOKUP_OPTIONS as Record<string, Record<string, Array<{ key: string; label: string }>>>)[entity]?.[key];
  if (generated && generated.length) return generated.map(o => ({ key: o.key, label: o.label }));
  const keys = ruleOf(entity, key)?.options ?? [];
  return keys.map(k => ({ key: k, label: lookupLabel(entity, key, k) ?? k }));
}

/** „Nicht ausgefüllt“ for a required field, by its kind: a checkbox that is
 *  `false` is NOT filled — the person did not consent (live 03.11.2026: a
 *  consent page validated with the box unticked and the grant took it). Every
 *  other kind is isEmptyValue. */
export function isUnfilled(entity: EntityKey, key: string, v: unknown): boolean {
  if (ruleOf(entity, key)?.kind === 'bool') return v !== true;
  return isEmptyValue(v);
}

export function isEmptyValue(v: unknown): boolean {
  if (v === undefined || v === null) return true;
  if (typeof v === 'string') return v.trim() === '';
  if (Array.isArray(v)) return v.length === 0;
  if (typeof v === 'object' && 'from' in (v as object) && 'to' in (v as object)) {
    const r = v as { from: unknown; to: unknown };
    return isEmptyValue(r.from) && isEmptyValue(r.to);
  }
  return false;
}
