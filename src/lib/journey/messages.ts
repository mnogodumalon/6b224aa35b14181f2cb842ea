/**
 * Required-field messages — WRITTEN BY THE BUILD AGENT, never by a heuristic.
 *
 * The layer knows two things about an empty required field: that it is
 * required and what its label is. Out of that it can only say „„Anreise" ist
 * ein Pflichtfeld". What the person should do instead („Bitte einen Gast
 * auswählen.") is meaning, and meaning is the agent's: the Phase-2 orchestrator
 * writes one short instruction per required field — what is needed, not why — to
 * `.intents-staging/messages.json`, the integration step validates it against
 * the app metadata and renders it into the block below. Scaffold updates keep
 * the block. Do not edit outside the markers.
 *
 * Every door reads this and nothing else: `useStepForm` (flows and public
 * pages), the generated {Entity}Dialog and the public form's server-error line.
 * A field without a sentence falls back to the label sentence — never to a
 * bare „Dieses Feld ist erforderlich".
 *
 * Required fields per entity (from the base view):
 *   - standorte: bezeichnung (Bezeichnung)
 *   - bienenvoelker: volksbezeichnung (Volksbezeichnung), status (Status)
 *   - honigernten: erntedatum (Erntedatum), honigsorte (Honigsorte), erntemenge_kg (Erntemenge (kg)), chargennummer (Chargennummer)
 *   - kunden: firmenname (Firmenname), strasse (Straße), hausnummer (Hausnummer), plz (Postleitzahl), ort (Ort)
 *   - honigprodukte: honigsorte (Honigsorte), gebinde (Gebinde), preis_netto (Preis netto pro Einheit (€)), umsatzsteuersatz (Umsatzsteuersatz), bezeichnung (Bezeichnung)
 *   - rechnungen: kunde (Kunde), rechnungsdatum (Rechnungsdatum), status (Status), rechnungsnummer (Rechnungsnummer)
 *   - rechnungspositionen: rechnung (Rechnung), produkt (Produkt), menge (Menge), einzelpreis_netto (Einzelpreis netto (€)), umsatzsteuersatz (Umsatzsteuersatz)
 */
import { t, tx } from '@/i18n';
import { labelOf, type EntityKey } from './rules';

/** The writable fields of each entity — the keys a message may address (generated). */
export interface MessageFields {
  "standorte": "bezeichnung" | "strasse" | "hausnummer" | "plz" | "ort" | "koordinaten" | "anzahl_stoecke" | "notizen";
  "bienenvoelker": "volksbezeichnung" | "standort" | "stocknummer" | "bienenrasse" | "koenigin_baujahr" | "status" | "bemerkungen";
  "honigernten": "erntedatum" | "standort" | "voelker" | "honigsorte" | "erntemenge_kg" | "wassergehalt" | "chargennummer" | "bemerkungen";
  "kunden": "firmenname" | "ansprechpartner_vorname" | "ansprechpartner_nachname" | "email" | "telefon" | "strasse" | "hausnummer" | "plz" | "ort" | "ust_idnr" | "zahlungsziel_tage" | "notizen";
  "honigprodukte": "artikelnummer" | "honigsorte" | "gebinde" | "preis_netto" | "umsatzsteuersatz" | "aktiv" | "bezeichnung";
  "rechnungen": "kunde" | "rechnungsdatum" | "lieferdatum" | "faelligkeitsdatum" | "status" | "zahlungsdatum" | "hinweistext" | "rechnungsnummer";
  "rechnungspositionen": "rechnung" | "produkt" | "ernte" | "positionsbeschreibung" | "menge" | "einzelpreis_netto" | "umsatzsteuersatz";
}
export type MessageFieldKey<E extends EntityKey> = E extends keyof MessageFields ? MessageFields[E] : never;

export const REQUIRED_MESSAGES: { [E in EntityKey]?: Partial<Record<MessageFieldKey<E>, string>> } = {
  // <custom:messages>
  standorte: { bezeichnung: "Bitte eine Bezeichnung eingeben." },
  bienenvoelker: { volksbezeichnung: "Bitte eine Volksbezeichnung eingeben.", status: "Bitte den Status wählen." },
  honigernten: { erntedatum: "Bitte das Erntedatum wählen.", honigsorte: "Bitte die Honigsorte wählen.", erntemenge_kg: "Bitte die Erntemenge in kg eingeben.", chargennummer: "Bitte die Chargennummer eingeben." },
  kunden: { firmenname: "Bitte den Firmennamen eingeben.", strasse: "Bitte die Straße eingeben.", hausnummer: "Bitte die Hausnummer eingeben.", plz: "Bitte die Postleitzahl eingeben.", ort: "Bitte den Ort eingeben." },
  honigprodukte: { honigsorte: "Bitte die Honigsorte wählen.", gebinde: "Bitte das Gebinde wählen.", preis_netto: "Bitte den Nettopreis eingeben.", umsatzsteuersatz: "Bitte den Umsatzsteuersatz wählen.", bezeichnung: "Bitte eine Bezeichnung eingeben." },
  rechnungen: { kunde: "Bitte einen Kunden auswählen.", rechnungsdatum: "Bitte das Rechnungsdatum wählen.", status: "Bitte den Status wählen.", rechnungsnummer: "Bitte die Rechnungsnummer eingeben." },
  rechnungspositionen: { rechnung: "Bitte eine Rechnung auswählen.", produkt: "Bitte ein Produkt auswählen.", menge: "Bitte die Menge eingeben.", einzelpreis_netto: "Bitte den Nettopreis eingeben.", umsatzsteuersatz: "Bitte den Umsatzsteuersatz wählen." },
  // </custom:messages>
};

/** The sentence shown when `key` of `entity` is required and empty — the
 *  agent's own text (translated at runtime like every page string), else the
 *  label sentence. Call it while rendering, not at module scope. */
export function requiredMessage(entity: EntityKey, key: string): string {
  const own = (REQUIRED_MESSAGES as Record<string, Record<string, string | undefined> | undefined>)[entity]?.[key];
  if (own && own.trim()) return tx(own);
  return t('v_required', { label: labelOf(entity, key) });
}

/** True when the agent wrote a sentence for the field. */
export function hasOwnMessage(entity: EntityKey, key: string): boolean {
  const own = (REQUIRED_MESSAGES as Record<string, Record<string, string | undefined> | undefined>)[entity]?.[key];
  return Boolean(own && own.trim());
}
