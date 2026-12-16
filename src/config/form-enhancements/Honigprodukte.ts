// Auto-generated. Per-entity form-enhancements config for "Honigprodukte".
// Written by the backend form polish (app/services/form_polish.py) from the
// generator's manifest; scripts/parse-formulas.mjs expands the formula strings.
// Schema: see ./types.ts.

import type { FormEnhancements } from './types';

export const formEnhancements: FormEnhancements = {
  fieldOrder: ["bezeichnung", "artikelnummer", {"row": ["honigsorte", "gebinde"], "cols": "1fr 1fr"}, {"row": ["preis_netto", "umsatzsteuersatz"], "cols": "1fr 1fr"}, "aktiv"],
  defaults: {
    'aktiv': { kind: 'literal', value: true },
    'umsatzsteuersatz': { kind: 'lookup', key: 'ust_7', label: '7 %' },
  },
  computed: {},
};

export const computedDeps: Record<string, string[]> = {};
export const computedApplookupRefs: Record<string, {lookupKey: string}[]> = {};
