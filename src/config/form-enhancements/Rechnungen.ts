// Auto-generated. Per-entity form-enhancements config for "Rechnungen".
// Written by the backend form polish (app/services/form_polish.py) from the
// generator's manifest; scripts/parse-formulas.mjs expands the formula strings.
// Schema: see ./types.ts.

import type { FormEnhancements } from './types';

export const formEnhancements: FormEnhancements = {
  fieldOrder: ["rechnungsnummer", "kunde", "status", {"row": ["rechnungsdatum", "lieferdatum"], "cols": "1fr 1fr"}, {"row": ["faelligkeitsdatum", "zahlungsdatum"], "cols": "1fr 1fr"}, "hinweistext"],
  defaults: {
    'rechnungsdatum': { kind: 'today' },
    'status': { kind: 'lookup', key: 'entwurf', label: 'Entwurf' },
  },
  computed: {},
};

export const computedDeps: Record<string, string[]> = {};
export const computedApplookupRefs: Record<string, {lookupKey: string}[]> = {};
