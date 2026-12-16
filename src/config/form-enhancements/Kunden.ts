// Auto-generated. Per-entity form-enhancements config for "Kunden".
// Written by the backend form polish (app/services/form_polish.py) from the
// generator's manifest; scripts/parse-formulas.mjs expands the formula strings.
// Schema: see ./types.ts.

import type { FormEnhancements } from './types';

export const formEnhancements: FormEnhancements = {
  fieldOrder: ["firmenname", {"row": ["ansprechpartner_vorname", "ansprechpartner_nachname"], "cols": "1fr 1fr"}, {"row": ["strasse", "hausnummer"], "cols": "3fr 1fr"}, {"row": ["plz", "ort"], "cols": "1fr 2fr"}, {"row": ["email", "telefon"], "cols": "1fr 1fr"}, {"row": ["ust_idnr", "zahlungsziel_tage"], "cols": "2fr 1fr"}, "notizen"],
  defaults: {
    'zahlungsziel_tage': { kind: 'literal', value: 14 },
  },
  computed: {},
};

export const computedDeps: Record<string, string[]> = {};
export const computedApplookupRefs: Record<string, {lookupKey: string}[]> = {};
