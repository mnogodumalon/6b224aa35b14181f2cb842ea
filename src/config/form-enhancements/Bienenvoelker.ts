// Auto-generated. Per-entity form-enhancements config for "Bienenvölker".
// Written by the backend form polish (app/services/form_polish.py) from the
// generator's manifest; scripts/parse-formulas.mjs expands the formula strings.
// Schema: see ./types.ts.

import type { FormEnhancements } from './types';

export const formEnhancements: FormEnhancements = {
  fieldOrder: [{"row": ["volksbezeichnung", "stocknummer"], "cols": "2fr 1fr"}, "standort", "status", {"row": ["bienenrasse", "koenigin_baujahr"], "cols": "2fr 1fr"}, "bemerkungen"],
  defaults: {
    'status': { kind: 'lookup', key: 'aktiv', label: 'Aktiv' },
    'koenigin_baujahr': { kind: 'currentYear' },
  },
  computed: {},
};

export const computedDeps: Record<string, string[]> = {};
export const computedApplookupRefs: Record<string, {lookupKey: string}[]> = {};
