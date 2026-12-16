// Auto-generated. Per-entity form-enhancements config for "Rechnungspositionen".
// Written by the backend form polish (app/services/form_polish.py) from the
// generator's manifest; scripts/parse-formulas.mjs expands the formula strings.
// Schema: see ./types.ts.

import type { FormEnhancements } from './types';

export const formEnhancements: FormEnhancements = {
  fieldOrder: ["rechnung", "produkt", {"row": ["menge", "einzelpreis_netto"], "cols": "1fr 1fr"}, "umsatzsteuersatz", "ernte", "positionsbeschreibung"],
  defaults: {
    'menge': { kind: 'literal', value: 1 },
    'umsatzsteuersatz': { kind: 'lookup', key: 'ust_7', label: '7 %' },
  },
  computed: {
    'einzelpreis_netto': { kind: 'applookup', ownKey: 'produkt', lookupKey: 'preis_netto' },
    '_positionssumme_netto': { op: 'mul', left: { kind: 'field', key: 'menge' }, right: { kind: 'applookup', ownKey: 'produkt', lookupKey: 'preis_netto' } },
  },
};

export const computedDeps: Record<string, string[]> = {};
export const computedApplookupRefs: Record<string, {lookupKey: string}[]> = {};
