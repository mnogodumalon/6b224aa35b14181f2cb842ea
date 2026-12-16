/**
 * EntityCrud — pre-generated CRUD + overlay plumbing for the dashboard.
 * Compose it; NEVER re-roll dialog state, submit handlers, an overlay stack
 * or a RecordOverlayHost in the page — this file owns all of it.
 *
 * API at a glance:
 *   const data = useDashboardData();
 *   const crud = useEntityCrud(data, {
 *     // optional — the ONE semantic slot on the overlay: the record's next
 *     // workflow step. Return undefined for types without one.
 *     footer: (top) => top.type === 'standorte'
 *       ? { label: …, onClick: () => … }
 *       : undefined,
 *   });
 *
 *   `top.type` is the SAME camelCase key as `crud.<entity>` — one spelling
 *   per entity, everywhere in this API.
 *   …
 *   crud.standorte.openCreate({ …defaults })   // create dialog, prefilled — defaults are
 *                                       // shape-tolerant: bare lookup keys / record ids are fine
 *   crud.standorte.openEdit(record)            // edit dialog (recordId + defaults wired)
 *   crud.standorte.openDetail(record)          // record overlay — pass the RAW record,
 *                                       // enrichment is resolved inside
 *   crud.overlay                         // RecordOverlayStack<OverlayItem> for drills:
 *                                       // push / pop / replace / close
 *   crud.enriched.standorte              // the display-ready array for EVERY entity —
 *                                       // Enriched* where relations exist, the raw array
 *                                       // otherwise. Reuse these; never call enrich*()
 *                                       // in the page, and never guess which entity has
 *                                       // one: they all do.
 *   {crud.surfaces}                      // render ONCE at the end of the page JSX:
 *                                       // all entity dialogs + the overlay host
 *
 * Built in (do NOT re-implement): optimistic update + Rückgängig counter-write
 * on edit, fetchAll-on-error, edit-from-overlay, and per-entity overlay bodies
 * (RecordHeader + <{Entity}Details> with every relation reachable and the
 * contextual "+" prefilled; list-field back-references additionally get a
 * "choose existing" picker that links an EXISTING record — built in, do not
 * re-roll). Drag writes (onEventDrop/onCardMove) stay YOURS:
 * optimistic setter first, PATCH in background, undoToast with counter-write.
 *
 * Overlay content per entity (the host renders these — you never compose
 * Details blocks yourself):
 *   standorte: bezeichnung, strasse, hausnummer, plz, ort, koordinaten, anzahl_stoecke, notizen  ·  ← bienenvoelker (list + contextual +) · ← honigernten (list + contextual +)
 *   bienenvoelker: volksbezeichnung, standort, stocknummer, bienenrasse, koenigin_baujahr, status, bemerkungen  ·  → standorte · ← honigernten (list + contextual + + choose existing)
 *   honigernten: erntedatum, standort, voelker, honigsorte, erntemenge_kg, wassergehalt, chargennummer, bemerkungen  ·  → standorte · → bienenvoelker · ← rechnungspositionen (list + contextual +)
 *   kunden: firmenname, ansprechpartner_vorname, ansprechpartner_nachname, email, telefon, strasse, hausnummer, plz, …  ·  ← rechnungen (list + contextual +)
 *   honigprodukte: artikelnummer, honigsorte, gebinde, preis_netto, umsatzsteuersatz, aktiv, bezeichnung  ·  ← rechnungspositionen (list + contextual +)
 *   rechnungen: kunde, rechnungsdatum, lieferdatum, faelligkeitsdatum, status, zahlungsdatum, hinweistext, rechnungsnummer  ·  → kunden · ← rechnungspositionen (list + contextual +)
 *   rechnungspositionen: rechnung, produkt, ernte, positionsbeschreibung, menge, einzelpreis_netto, umsatzsteuersatz  ·  → rechnungen · → honigprodukte · → honigernten
 */
import { useState, useMemo, type ReactNode } from 'react';
import type { Standorte, Bienenvoelker, Honigernten, Kunden, Honigprodukte, Rechnungen, Rechnungspositionen } from '@/types/app';
import { APP_IDS } from '@/types/app';
import { LivingAppsService, createRecordUrl, extractRecordIds } from '@/services/livingAppsService';
import { enrichBienenvoelker, enrichHonigernten, enrichRechnungen, enrichRechnungspositionen } from '@/lib/enrich';
import type { EnrichedBienenvoelker, EnrichedHonigernten, EnrichedRechnungen, EnrichedRechnungspositionen } from '@/types/enriched';
import { useDashboardData } from '@/hooks/useDashboardData';
import {
  useRecordOverlayStack, RecordOverlayHost, RecordHeader,
  type RecordOverlayStack,
} from '@/components/widgets/RecordView';
import { StandorteDialog, type StandorteDialogDefaults } from '@/components/dialogs/StandorteDialog';
import { StandorteDetails } from '@/components/details/StandorteDetails';
import { BienenvoelkerDialog, type BienenvoelkerDialogDefaults } from '@/components/dialogs/BienenvoelkerDialog';
import { BienenvoelkerDetails } from '@/components/details/BienenvoelkerDetails';
import { HonigerntenDialog, type HonigerntenDialogDefaults } from '@/components/dialogs/HonigerntenDialog';
import { HonigerntenDetails } from '@/components/details/HonigerntenDetails';
import { KundenDialog, type KundenDialogDefaults } from '@/components/dialogs/KundenDialog';
import { KundenDetails } from '@/components/details/KundenDetails';
import { HonigprodukteDialog, type HonigprodukteDialogDefaults } from '@/components/dialogs/HonigprodukteDialog';
import { HonigprodukteDetails } from '@/components/details/HonigprodukteDetails';
import { RechnungenDialog, type RechnungenDialogDefaults } from '@/components/dialogs/RechnungenDialog';
import { RechnungenDetails } from '@/components/details/RechnungenDetails';
import { RechnungspositionenDialog, type RechnungspositionenDialogDefaults } from '@/components/dialogs/RechnungspositionenDialog';
import { RechnungspositionenDetails } from '@/components/details/RechnungspositionenDetails';
import { PickExistingDialog } from '@/components/PickExistingDialog';
import { AI_PHOTO_SCAN, AI_PHOTO_LOCATION } from '@/config/ai-features';
import { t, appLabel } from '@/i18n';
import { undoToast } from '@/lib/polish';
import { usePermissions } from '@/lib/permissions';
import { toast } from 'sonner';
import { syncDoorsAfterWrite } from '@/lib/publicDoors';
import { displayNameOf, displayPart } from '@/lib/journey/rules';
import { formatDate } from '@/lib/formatters';

// The overlay union — one branch per entity, `record` typed the way the data
// flows: Enriched* where enrichment exists, the raw record type otherwise.
// The host resolves enrichment itself; pages pass raw records everywhere.
export type OverlayItem =
  | { type: 'standorte'; record: Standorte }
  | { type: 'bienenvoelker'; record: EnrichedBienenvoelker }
  | { type: 'honigernten'; record: EnrichedHonigernten }
  | { type: 'kunden'; record: Kunden }
  | { type: 'honigprodukte'; record: Honigprodukte }
  | { type: 'rechnungen'; record: EnrichedRechnungen }
  | { type: 'rechnungspositionen'; record: EnrichedRechnungspositionen };

/** The useDashboardData() return — pass it in, never re-fetch inside. */
export type EntityCrudData = ReturnType<typeof useDashboardData>;

export interface EntityCrudOptions {
  /** Per-type overlay footer — the record's next workflow step. */
  /** The action may return a sentence — the reason the step was NOT taken; the overlay shows it under the button. */
  footer?: (top: OverlayItem) => ReactNode | { label: ReactNode; onClick: () => void | string | Promise<void | string> } | undefined;
  placement?: 'side' | 'center';
  size?: 'sm' | 'md' | 'lg' | 'xl';
}

export interface EntityCrudApi<TRecord, TDefaults> {
  /** Open the create dialog, optionally prefilled (shape-tolerant defaults). */
  openCreate: (defaults?: TDefaults) => void;
  /** Open the edit dialog for a record (recordId + defaults are wired). */
  openEdit: (record: TRecord) => void;
  /** Open the record overlay (raw record is fine — enrichment resolved inside). */
  openDetail: (record: TRecord) => void;
  /** May the signed-in user create/change records of this list? (the
   *  platform's rights — show a „+ Neu“ only when true; openCreate/openEdit
   *  refuse with a notice otherwise). */
  canWrite: boolean;
}

export interface EntityCrud {
  /** The overlay stack for drills: push / pop / replace / close. */
  overlay: RecordOverlayStack<OverlayItem>;
  /** Render ONCE at the end of the page JSX — all dialogs + the overlay host. */
  surfaces: ReactNode;
  standorte: EntityCrudApi<Standorte, StandorteDialogDefaults>;
  bienenvoelker: EntityCrudApi<Bienenvoelker, BienenvoelkerDialogDefaults>;
  honigernten: EntityCrudApi<Honigernten, HonigerntenDialogDefaults>;
  kunden: EntityCrudApi<Kunden, KundenDialogDefaults>;
  honigprodukte: EntityCrudApi<Honigprodukte, HonigprodukteDialogDefaults>;
  rechnungen: EntityCrudApi<Rechnungen, RechnungenDialogDefaults>;
  rechnungspositionen: EntityCrudApi<Rechnungspositionen, RechnungspositionenDialogDefaults>;
  /** The display-ready array per entity: Enriched* where an enrich function
   *  exists, the raw array otherwise. One key per entity so no page has to
   *  know which is which. Reuse these; never re-enrich in the page. */
  enriched: { standorte: Standorte[]; bienenvoelker: EnrichedBienenvoelker[]; honigernten: EnrichedHonigernten[]; kunden: Kunden[]; honigprodukte: Honigprodukte[]; rechnungen: EnrichedRechnungen[]; rechnungspositionen: EnrichedRechnungspositionen[] };
}

export function useEntityCrud(data: EntityCrudData, options?: EntityCrudOptions): EntityCrud {
  const overlay = useRecordOverlayStack<OverlayItem>();
  // the platform's rights of the signed-in user (lib/permissions.ts) — unknown = allowed
  const perms = usePermissions();
  const refuse = () => { toast.error(t('perm_denied_title'), { description: t('perm_denied_desc') }); };
  const [standorteDialog, setStandorteDialog] = useState<{ defaults?: StandorteDialogDefaults; editing?: Standorte } | null>(null);
  const [bienenvoelkerDialog, setBienenvoelkerDialog] = useState<{ defaults?: BienenvoelkerDialogDefaults; editing?: Bienenvoelker } | null>(null);
  const [honigerntenDialog, setHonigerntenDialog] = useState<{ defaults?: HonigerntenDialogDefaults; editing?: Honigernten } | null>(null);
  const [kundenDialog, setKundenDialog] = useState<{ defaults?: KundenDialogDefaults; editing?: Kunden } | null>(null);
  const [honigprodukteDialog, setHonigprodukteDialog] = useState<{ defaults?: HonigprodukteDialogDefaults; editing?: Honigprodukte } | null>(null);
  const [rechnungenDialog, setRechnungenDialog] = useState<{ defaults?: RechnungenDialogDefaults; editing?: Rechnungen } | null>(null);
  const [rechnungspositionenDialog, setRechnungspositionenDialog] = useState<{ defaults?: RechnungspositionenDialogDefaults; editing?: Rechnungspositionen } | null>(null);
  // „Vorhandene wählen" für den Listenfeld-Rückbezug honigernten.voelker → bienenvoelker: hält die Hub-record_id.
  const [pickBienenvoelkerHonigernten, setPickBienenvoelkerHonigernten] = useState<string | null>(null);
  const enrichedBienenvoelker = useMemo(() => enrichBienenvoelker(data.bienenvoelker, { standorteMap: data.standorteMap }), [data.bienenvoelker, data.standorteMap]);
  const enrichedHonigernten = useMemo(() => enrichHonigernten(data.honigernten, { standorteMap: data.standorteMap, bienenvoelkerMap: data.bienenvoelkerMap }), [data.honigernten, data.standorteMap, data.bienenvoelkerMap]);
  const enrichedRechnungen = useMemo(() => enrichRechnungen(data.rechnungen, { kundenMap: data.kundenMap }), [data.rechnungen, data.kundenMap]);
  const enrichedRechnungspositionen = useMemo(() => enrichRechnungspositionen(data.rechnungspositionen, { rechnungenMap: data.rechnungenMap, honigprodukteMap: data.honigprodukteMap, honigerntenMap: data.honigerntenMap }), [data.rechnungspositionen, data.rechnungenMap, data.honigprodukteMap, data.honigerntenMap]);

  function detailStandorte(record: Standorte, push = false) {
    const item: OverlayItem = { type: 'standorte', record };
    if (push) overlay.push(item); else overlay.replace(item);
  }

  async function submitStandorte(fields: Standorte['fields']) {
    const editing = standorteDialog?.editing;
    if (editing) {
      const prev = editing;
      data.setStandorte(list => list.map(r => (r.record_id === editing.record_id ? { ...r, fields } : r)));
      try {
        await LivingAppsService.updateStandorteEntry(editing.record_id, fields);
      } catch (err) {
        data.fetchAll();
        throw err;
      }
      undoToast(`${appLabel('standorte')} — ${t('crud_updated')}`, async () => {
        data.setStandorte(list => list.map(r => (r.record_id === prev.record_id ? prev : r)));
        try { await LivingAppsService.updateStandorteEntry(prev.record_id, prev.fields); } catch { data.fetchAll(); }
      });
      void syncDoorsAfterWrite('standorte', editing.record_id, fields as Record<string, unknown>);
    } else {
      const made = await LivingAppsService.createStandorteEntry(fields);
      undoToast(`${appLabel('standorte')} — ${t('crud_created')}`);
      // EF-51: a new parent record gets its pair of doors right away (the record's own link)
      const madeId = (made as { id?: string; record_id?: string } | undefined)?.id ?? (made as { record_id?: string } | undefined)?.record_id;
      if (madeId) void syncDoorsAfterWrite('standorte', madeId, fields as Record<string, unknown>).then(r => { if (!r.ok) toast.error(r.message ? `${t('door_failed')}: ${r.message}` : t('door_failed_later')); });
      data.fetchAll();
    }
  }

  function detailBienenvoelker(record: Bienenvoelker, push = false) {
    const rec = enrichedBienenvoelker.find(r => r.record_id === record.record_id);
    if (!rec) return;
    const item: OverlayItem = { type: 'bienenvoelker', record: rec };
    if (push) overlay.push(item); else overlay.replace(item);
  }

  async function submitBienenvoelker(fields: Bienenvoelker['fields']) {
    const editing = bienenvoelkerDialog?.editing;
    if (editing) {
      const prev = editing;
      data.setBienenvoelker(list => list.map(r => (r.record_id === editing.record_id ? { ...r, fields } : r)));
      try {
        await LivingAppsService.updateBienenvoelkerEntry(editing.record_id, fields);
      } catch (err) {
        data.fetchAll();
        throw err;
      }
      undoToast(`${appLabel('bienenvoelker')} — ${t('crud_updated')}`, async () => {
        data.setBienenvoelker(list => list.map(r => (r.record_id === prev.record_id ? prev : r)));
        try { await LivingAppsService.updateBienenvoelkerEntry(prev.record_id, prev.fields); } catch { data.fetchAll(); }
      });
      void syncDoorsAfterWrite('bienenvoelker', editing.record_id, fields as Record<string, unknown>);
    } else {
      const made = await LivingAppsService.createBienenvoelkerEntry(fields);
      undoToast(`${appLabel('bienenvoelker')} — ${t('crud_created')}`);
      // EF-51: a new parent record gets its pair of doors right away (the record's own link)
      const madeId = (made as { id?: string; record_id?: string } | undefined)?.id ?? (made as { record_id?: string } | undefined)?.record_id;
      if (madeId) void syncDoorsAfterWrite('bienenvoelker', madeId, fields as Record<string, unknown>).then(r => { if (!r.ok) toast.error(r.message ? `${t('door_failed')}: ${r.message}` : t('door_failed_later')); });
      data.fetchAll();
    }
  }

  // Link an EXISTING Honigernten to the Bienenvoelker hub: append the hub URL to the
  // source's list field. Optimistic setter first, PATCH, undoToast counter-write.
  async function linkBienenvoelkerHonigernten(sourceId: string) {
    const hub = pickBienenvoelkerHonigernten;
    const src = data.honigernten.find(r => r.record_id === sourceId);
    if (!hub || !src) return;
    const ids = extractRecordIds(src.fields.voelker);
    if (ids.includes(hub)) return;
    const next = [...ids, hub].map(id => createRecordUrl(APP_IDS.BIENENVOELKER, id));
    data.setHonigernten(list => list.map(r => (r.record_id === sourceId ? { ...r, fields: { ...r.fields, voelker: next } } : r)));
    try {
      await LivingAppsService.updateHonigerntenEntry(sourceId, { voelker: next });
    } catch (err) {
      data.fetchAll();
      throw err;
    }
    undoToast(`${appLabel('honigernten')} — ${t('pick_linked')}`, async () => {
      data.setHonigernten(list => list.map(r => (r.record_id === sourceId ? src : r)));
      try { await LivingAppsService.updateHonigerntenEntry(sourceId, { voelker: src.fields.voelker }); } catch { data.fetchAll(); }
    });
  }

  function detailHonigernten(record: Honigernten, push = false) {
    const rec = enrichedHonigernten.find(r => r.record_id === record.record_id);
    if (!rec) return;
    const item: OverlayItem = { type: 'honigernten', record: rec };
    if (push) overlay.push(item); else overlay.replace(item);
  }

  async function submitHonigernten(fields: Honigernten['fields']) {
    const editing = honigerntenDialog?.editing;
    if (editing) {
      const prev = editing;
      data.setHonigernten(list => list.map(r => (r.record_id === editing.record_id ? { ...r, fields } : r)));
      try {
        await LivingAppsService.updateHonigerntenEntry(editing.record_id, fields);
      } catch (err) {
        data.fetchAll();
        throw err;
      }
      undoToast(`${appLabel('honigernten')} — ${t('crud_updated')}`, async () => {
        data.setHonigernten(list => list.map(r => (r.record_id === prev.record_id ? prev : r)));
        try { await LivingAppsService.updateHonigerntenEntry(prev.record_id, prev.fields); } catch { data.fetchAll(); }
      });
      void syncDoorsAfterWrite('honigernten', editing.record_id, fields as Record<string, unknown>);
    } else {
      const made = await LivingAppsService.createHonigerntenEntry(fields);
      undoToast(`${appLabel('honigernten')} — ${t('crud_created')}`);
      // EF-51: a new parent record gets its pair of doors right away (the record's own link)
      const madeId = (made as { id?: string; record_id?: string } | undefined)?.id ?? (made as { record_id?: string } | undefined)?.record_id;
      if (madeId) void syncDoorsAfterWrite('honigernten', madeId, fields as Record<string, unknown>).then(r => { if (!r.ok) toast.error(r.message ? `${t('door_failed')}: ${r.message}` : t('door_failed_later')); });
      data.fetchAll();
    }
  }

  function detailKunden(record: Kunden, push = false) {
    const item: OverlayItem = { type: 'kunden', record };
    if (push) overlay.push(item); else overlay.replace(item);
  }

  async function submitKunden(fields: Kunden['fields']) {
    const editing = kundenDialog?.editing;
    if (editing) {
      const prev = editing;
      data.setKunden(list => list.map(r => (r.record_id === editing.record_id ? { ...r, fields } : r)));
      try {
        await LivingAppsService.updateKundenEntry(editing.record_id, fields);
      } catch (err) {
        data.fetchAll();
        throw err;
      }
      undoToast(`${appLabel('kunden')} — ${t('crud_updated')}`, async () => {
        data.setKunden(list => list.map(r => (r.record_id === prev.record_id ? prev : r)));
        try { await LivingAppsService.updateKundenEntry(prev.record_id, prev.fields); } catch { data.fetchAll(); }
      });
      void syncDoorsAfterWrite('kunden', editing.record_id, fields as Record<string, unknown>);
    } else {
      const made = await LivingAppsService.createKundenEntry(fields);
      undoToast(`${appLabel('kunden')} — ${t('crud_created')}`);
      // EF-51: a new parent record gets its pair of doors right away (the record's own link)
      const madeId = (made as { id?: string; record_id?: string } | undefined)?.id ?? (made as { record_id?: string } | undefined)?.record_id;
      if (madeId) void syncDoorsAfterWrite('kunden', madeId, fields as Record<string, unknown>).then(r => { if (!r.ok) toast.error(r.message ? `${t('door_failed')}: ${r.message}` : t('door_failed_later')); });
      data.fetchAll();
    }
  }

  function detailHonigprodukte(record: Honigprodukte, push = false) {
    const item: OverlayItem = { type: 'honigprodukte', record };
    if (push) overlay.push(item); else overlay.replace(item);
  }

  async function submitHonigprodukte(fields: Honigprodukte['fields']) {
    const editing = honigprodukteDialog?.editing;
    if (editing) {
      const prev = editing;
      data.setHonigprodukte(list => list.map(r => (r.record_id === editing.record_id ? { ...r, fields } : r)));
      try {
        await LivingAppsService.updateHonigprodukteEntry(editing.record_id, fields);
      } catch (err) {
        data.fetchAll();
        throw err;
      }
      undoToast(`${appLabel('honigprodukte')} — ${t('crud_updated')}`, async () => {
        data.setHonigprodukte(list => list.map(r => (r.record_id === prev.record_id ? prev : r)));
        try { await LivingAppsService.updateHonigprodukteEntry(prev.record_id, prev.fields); } catch { data.fetchAll(); }
      });
      void syncDoorsAfterWrite('honigprodukte', editing.record_id, fields as Record<string, unknown>);
    } else {
      const made = await LivingAppsService.createHonigprodukteEntry(fields);
      undoToast(`${appLabel('honigprodukte')} — ${t('crud_created')}`);
      // EF-51: a new parent record gets its pair of doors right away (the record's own link)
      const madeId = (made as { id?: string; record_id?: string } | undefined)?.id ?? (made as { record_id?: string } | undefined)?.record_id;
      if (madeId) void syncDoorsAfterWrite('honigprodukte', madeId, fields as Record<string, unknown>).then(r => { if (!r.ok) toast.error(r.message ? `${t('door_failed')}: ${r.message}` : t('door_failed_later')); });
      data.fetchAll();
    }
  }

  function detailRechnungen(record: Rechnungen, push = false) {
    const rec = enrichedRechnungen.find(r => r.record_id === record.record_id);
    if (!rec) return;
    const item: OverlayItem = { type: 'rechnungen', record: rec };
    if (push) overlay.push(item); else overlay.replace(item);
  }

  async function submitRechnungen(fields: Rechnungen['fields']) {
    const editing = rechnungenDialog?.editing;
    if (editing) {
      const prev = editing;
      data.setRechnungen(list => list.map(r => (r.record_id === editing.record_id ? { ...r, fields } : r)));
      try {
        await LivingAppsService.updateRechnungenEntry(editing.record_id, fields);
      } catch (err) {
        data.fetchAll();
        throw err;
      }
      undoToast(`${appLabel('rechnungen')} — ${t('crud_updated')}`, async () => {
        data.setRechnungen(list => list.map(r => (r.record_id === prev.record_id ? prev : r)));
        try { await LivingAppsService.updateRechnungenEntry(prev.record_id, prev.fields); } catch { data.fetchAll(); }
      });
      void syncDoorsAfterWrite('rechnungen', editing.record_id, fields as Record<string, unknown>);
    } else {
      const made = await LivingAppsService.createRechnungenEntry(fields);
      undoToast(`${appLabel('rechnungen')} — ${t('crud_created')}`);
      // EF-51: a new parent record gets its pair of doors right away (the record's own link)
      const madeId = (made as { id?: string; record_id?: string } | undefined)?.id ?? (made as { record_id?: string } | undefined)?.record_id;
      if (madeId) void syncDoorsAfterWrite('rechnungen', madeId, fields as Record<string, unknown>).then(r => { if (!r.ok) toast.error(r.message ? `${t('door_failed')}: ${r.message}` : t('door_failed_later')); });
      data.fetchAll();
    }
  }

  function detailRechnungspositionen(record: Rechnungspositionen, push = false) {
    const rec = enrichedRechnungspositionen.find(r => r.record_id === record.record_id);
    if (!rec) return;
    const item: OverlayItem = { type: 'rechnungspositionen', record: rec };
    if (push) overlay.push(item); else overlay.replace(item);
  }

  async function submitRechnungspositionen(fields: Rechnungspositionen['fields']) {
    const editing = rechnungspositionenDialog?.editing;
    if (editing) {
      const prev = editing;
      data.setRechnungspositionen(list => list.map(r => (r.record_id === editing.record_id ? { ...r, fields } : r)));
      try {
        await LivingAppsService.updateRechnungspositionenEntry(editing.record_id, fields);
      } catch (err) {
        data.fetchAll();
        throw err;
      }
      undoToast(`${appLabel('rechnungspositionen')} — ${t('crud_updated')}`, async () => {
        data.setRechnungspositionen(list => list.map(r => (r.record_id === prev.record_id ? prev : r)));
        try { await LivingAppsService.updateRechnungspositionenEntry(prev.record_id, prev.fields); } catch { data.fetchAll(); }
      });
      void syncDoorsAfterWrite('rechnungspositionen', editing.record_id, fields as Record<string, unknown>);
    } else {
      const made = await LivingAppsService.createRechnungspositionenEntry(fields);
      undoToast(`${appLabel('rechnungspositionen')} — ${t('crud_created')}`);
      // EF-51: a new parent record gets its pair of doors right away (the record's own link)
      const madeId = (made as { id?: string; record_id?: string } | undefined)?.id ?? (made as { record_id?: string } | undefined)?.record_id;
      if (madeId) void syncDoorsAfterWrite('rechnungspositionen', madeId, fields as Record<string, unknown>).then(r => { if (!r.ok) toast.error(r.message ? `${t('door_failed')}: ${r.message}` : t('door_failed_later')); });
      data.fetchAll();
    }
  }

  const surfaces = (
    <>
      <StandorteDialog
        open={standorteDialog !== null}
        onClose={() => setStandorteDialog(null)}
        onSubmit={submitStandorte}
        defaultValues={standorteDialog?.defaults}
        recordId={standorteDialog?.editing?.record_id}
        enablePhotoScan={AI_PHOTO_SCAN['Standorte']}
        enablePhotoLocation={AI_PHOTO_LOCATION['Standorte']}
      />
      <BienenvoelkerDialog
        open={bienenvoelkerDialog !== null}
        onClose={() => setBienenvoelkerDialog(null)}
        onSubmit={submitBienenvoelker}
        defaultValues={bienenvoelkerDialog?.defaults}
        recordId={bienenvoelkerDialog?.editing?.record_id}
        standorteList={data.standorte}
        enablePhotoScan={AI_PHOTO_SCAN['Bienenvoelker']}
        enablePhotoLocation={AI_PHOTO_LOCATION['Bienenvoelker']}
      />
      <HonigerntenDialog
        open={honigerntenDialog !== null}
        onClose={() => setHonigerntenDialog(null)}
        onSubmit={submitHonigernten}
        defaultValues={honigerntenDialog?.defaults}
        recordId={honigerntenDialog?.editing?.record_id}
        standorteList={data.standorte}
        bienenvoelkerList={data.bienenvoelker}
        enablePhotoScan={AI_PHOTO_SCAN['Honigernten']}
        enablePhotoLocation={AI_PHOTO_LOCATION['Honigernten']}
      />
      <KundenDialog
        open={kundenDialog !== null}
        onClose={() => setKundenDialog(null)}
        onSubmit={submitKunden}
        defaultValues={kundenDialog?.defaults}
        recordId={kundenDialog?.editing?.record_id}
        enablePhotoScan={AI_PHOTO_SCAN['Kunden']}
        enablePhotoLocation={AI_PHOTO_LOCATION['Kunden']}
      />
      <HonigprodukteDialog
        open={honigprodukteDialog !== null}
        onClose={() => setHonigprodukteDialog(null)}
        onSubmit={submitHonigprodukte}
        defaultValues={honigprodukteDialog?.defaults}
        recordId={honigprodukteDialog?.editing?.record_id}
        enablePhotoScan={AI_PHOTO_SCAN['Honigprodukte']}
        enablePhotoLocation={AI_PHOTO_LOCATION['Honigprodukte']}
      />
      <RechnungenDialog
        open={rechnungenDialog !== null}
        onClose={() => setRechnungenDialog(null)}
        onSubmit={submitRechnungen}
        defaultValues={rechnungenDialog?.defaults}
        recordId={rechnungenDialog?.editing?.record_id}
        kundenList={data.kunden}
        enablePhotoScan={AI_PHOTO_SCAN['Rechnungen']}
        enablePhotoLocation={AI_PHOTO_LOCATION['Rechnungen']}
      />
      <RechnungspositionenDialog
        open={rechnungspositionenDialog !== null}
        onClose={() => setRechnungspositionenDialog(null)}
        onSubmit={submitRechnungspositionen}
        defaultValues={rechnungspositionenDialog?.defaults}
        recordId={rechnungspositionenDialog?.editing?.record_id}
        rechnungenList={data.rechnungen}
        honigprodukteList={data.honigprodukte}
        honigerntenList={data.honigernten}
        enablePhotoScan={AI_PHOTO_SCAN['Rechnungspositionen']}
        enablePhotoLocation={AI_PHOTO_LOCATION['Rechnungspositionen']}
      />
      <PickExistingDialog
        open={pickBienenvoelkerHonigernten !== null}
        onClose={() => setPickBienenvoelkerHonigernten(null)}
        title={t('pick_title', { title: appLabel('honigernten') })}
        items={data.honigernten
          .filter(r => !extractRecordIds(r.fields.voelker).includes(pickBienenvoelkerHonigernten ?? ''))
          .map(r => ({ id: r.record_id, label: String(displayNameOf('honigernten', r.fields as Record<string, unknown>) || appLabel('honigernten')), hint: displayPart(r.fields.erntedatum) ? String(displayPart(r.fields.erntedatum)) : undefined }))}
        onPick={linkBienenvoelkerHonigernten}
      />
      <RecordOverlayHost
        overlay={overlay}
        placement={options?.placement}
        size={options?.size}
        footer={options?.footer}
        render={(top) => {
          if (top.type === 'standorte') {
            return (
              <>
                <RecordHeader title={displayNameOf('standorte', top.record.fields as Record<string, unknown>) || appLabel('standorte')} subtitle={undefined} />
                <StandorteDetails
                  record={top.record}
                  bienenvoelkerList={data.bienenvoelker}
                  onOpenBienenvoelker={(r) => detailBienenvoelker(r, true)}
                  onAddBienenvoelker={perms.canWrite('bienenvoelker') ? () => setBienenvoelkerDialog({ defaults: { standort: createRecordUrl(APP_IDS.STANDORTE, top.record.record_id) } }) : undefined}
                  honigerntenList={data.honigernten}
                  onOpenHonigernten={(r) => detailHonigernten(r, true)}
                  onAddHonigernten={perms.canWrite('honigernten') ? () => setHonigerntenDialog({ defaults: { standort: createRecordUrl(APP_IDS.STANDORTE, top.record.record_id) } }) : undefined}
                />
              </>
            );
          }
          if (top.type === 'bienenvoelker') {
            return (
              <>
                <RecordHeader title={displayNameOf('bienenvoelker', top.record.fields as Record<string, unknown>) || appLabel('bienenvoelker')} subtitle={undefined} />
                <BienenvoelkerDetails
                  record={top.record}
                  standorteList={data.standorte}
                  onOpenStandorte={(r) => detailStandorte(r, true)}
                  honigerntenList={data.honigernten}
                  onOpenHonigernten={(r) => detailHonigernten(r, true)}
                  onAddHonigernten={perms.canWrite('honigernten') ? () => setHonigerntenDialog({ defaults: { voelker: [createRecordUrl(APP_IDS.BIENENVOELKER, top.record.record_id)] } }) : undefined}
                  onPickHonigernten={perms.canWrite('honigernten') ? () => setPickBienenvoelkerHonigernten(top.record.record_id) : undefined}
                />
              </>
            );
          }
          if (top.type === 'honigernten') {
            return (
              <>
                <RecordHeader title={displayNameOf('honigernten', top.record.fields as Record<string, unknown>) || appLabel('honigernten')} subtitle={top.record.fields.erntedatum ? formatDate(top.record.fields.erntedatum) : undefined} />
                <HonigerntenDetails
                  record={top.record}
                  standorteList={data.standorte}
                  onOpenStandorte={(r) => detailStandorte(r, true)}
                  bienenvoelkerList={data.bienenvoelker}
                  rechnungspositionenList={data.rechnungspositionen}
                  onOpenRechnungspositionen={(r) => detailRechnungspositionen(r, true)}
                  onAddRechnungspositionen={perms.canWrite('rechnungspositionen') ? () => setRechnungspositionenDialog({ defaults: { ernte: createRecordUrl(APP_IDS.HONIGERNTEN, top.record.record_id) } }) : undefined}
                />
              </>
            );
          }
          if (top.type === 'kunden') {
            return (
              <>
                <RecordHeader title={displayNameOf('kunden', top.record.fields as Record<string, unknown>) || appLabel('kunden')} subtitle={undefined} />
                <KundenDetails
                  record={top.record}
                  rechnungenList={data.rechnungen}
                  onOpenRechnungen={(r) => detailRechnungen(r, true)}
                  onAddRechnungen={perms.canWrite('rechnungen') ? () => setRechnungenDialog({ defaults: { kunde: createRecordUrl(APP_IDS.KUNDEN, top.record.record_id) } }) : undefined}
                />
              </>
            );
          }
          if (top.type === 'honigprodukte') {
            return (
              <>
                <RecordHeader title={displayNameOf('honigprodukte', top.record.fields as Record<string, unknown>) || appLabel('honigprodukte')} subtitle={undefined} />
                <HonigprodukteDetails
                  record={top.record}
                  rechnungspositionenList={data.rechnungspositionen}
                  onOpenRechnungspositionen={(r) => detailRechnungspositionen(r, true)}
                  onAddRechnungspositionen={perms.canWrite('rechnungspositionen') ? () => setRechnungspositionenDialog({ defaults: { produkt: createRecordUrl(APP_IDS.HONIGPRODUKTE, top.record.record_id) } }) : undefined}
                />
              </>
            );
          }
          if (top.type === 'rechnungen') {
            return (
              <>
                <RecordHeader title={displayNameOf('rechnungen', top.record.fields as Record<string, unknown>) || appLabel('rechnungen')} subtitle={top.record.fields.rechnungsdatum ? formatDate(top.record.fields.rechnungsdatum) : undefined} />
                <RechnungenDetails
                  record={top.record}
                  kundenList={data.kunden}
                  onOpenKunden={(r) => detailKunden(r, true)}
                  rechnungspositionenList={data.rechnungspositionen}
                  onOpenRechnungspositionen={(r) => detailRechnungspositionen(r, true)}
                  onAddRechnungspositionen={perms.canWrite('rechnungspositionen') ? () => setRechnungspositionenDialog({ defaults: { rechnung: createRecordUrl(APP_IDS.RECHNUNGEN, top.record.record_id) } }) : undefined}
                />
              </>
            );
          }
          if (top.type === 'rechnungspositionen') {
            return (
              <>
                <RecordHeader title={displayNameOf('rechnungspositionen', top.record.fields as Record<string, unknown>) || appLabel('rechnungspositionen')} subtitle={undefined} />
                <RechnungspositionenDetails
                  record={top.record}
                  rechnungenList={data.rechnungen}
                  onOpenRechnungen={(r) => detailRechnungen(r, true)}
                  honigprodukteList={data.honigprodukte}
                  onOpenHonigprodukte={(r) => detailHonigprodukte(r, true)}
                  honigerntenList={data.honigernten}
                  onOpenHonigernten={(r) => detailHonigernten(r, true)}
                />
              </>
            );
          }
          return null;
        }}
        canEdit={(top) => {
          if (top.type === 'standorte') return perms.canWrite('standorte');
          if (top.type === 'bienenvoelker') return perms.canWrite('bienenvoelker');
          if (top.type === 'honigernten') return perms.canWrite('honigernten');
          if (top.type === 'kunden') return perms.canWrite('kunden');
          if (top.type === 'honigprodukte') return perms.canWrite('honigprodukte');
          if (top.type === 'rechnungen') return perms.canWrite('rechnungen');
          if (top.type === 'rechnungspositionen') return perms.canWrite('rechnungspositionen');
          return true;
        }}
        onEdit={(top) => {
          overlay.close();
          if (top.type === 'standorte') setStandorteDialog({ editing: top.record, defaults: top.record.fields });
          if (top.type === 'bienenvoelker') setBienenvoelkerDialog({ editing: top.record, defaults: top.record.fields });
          if (top.type === 'honigernten') setHonigerntenDialog({ editing: top.record, defaults: top.record.fields });
          if (top.type === 'kunden') setKundenDialog({ editing: top.record, defaults: top.record.fields });
          if (top.type === 'honigprodukte') setHonigprodukteDialog({ editing: top.record, defaults: top.record.fields });
          if (top.type === 'rechnungen') setRechnungenDialog({ editing: top.record, defaults: top.record.fields });
          if (top.type === 'rechnungspositionen') setRechnungspositionenDialog({ editing: top.record, defaults: top.record.fields });
        }}
      />
    </>
  );

  return {
    overlay,
    surfaces,
    standorte: {
      openCreate: (defaults?: StandorteDialogDefaults) => (perms.canWrite('standorte') ? setStandorteDialog({ defaults }) : refuse()),
      openEdit: (record: Standorte) => (perms.canWrite('standorte') ? setStandorteDialog({ editing: record, defaults: record.fields }) : refuse()),
      openDetail: (record: Standorte) => detailStandorte(record, false),
      canWrite: perms.canWrite('standorte'),
    },
    bienenvoelker: {
      openCreate: (defaults?: BienenvoelkerDialogDefaults) => (perms.canWrite('bienenvoelker') ? setBienenvoelkerDialog({ defaults }) : refuse()),
      openEdit: (record: Bienenvoelker) => (perms.canWrite('bienenvoelker') ? setBienenvoelkerDialog({ editing: record, defaults: record.fields }) : refuse()),
      openDetail: (record: Bienenvoelker) => detailBienenvoelker(record, false),
      canWrite: perms.canWrite('bienenvoelker'),
    },
    honigernten: {
      openCreate: (defaults?: HonigerntenDialogDefaults) => (perms.canWrite('honigernten') ? setHonigerntenDialog({ defaults }) : refuse()),
      openEdit: (record: Honigernten) => (perms.canWrite('honigernten') ? setHonigerntenDialog({ editing: record, defaults: record.fields }) : refuse()),
      openDetail: (record: Honigernten) => detailHonigernten(record, false),
      canWrite: perms.canWrite('honigernten'),
    },
    kunden: {
      openCreate: (defaults?: KundenDialogDefaults) => (perms.canWrite('kunden') ? setKundenDialog({ defaults }) : refuse()),
      openEdit: (record: Kunden) => (perms.canWrite('kunden') ? setKundenDialog({ editing: record, defaults: record.fields }) : refuse()),
      openDetail: (record: Kunden) => detailKunden(record, false),
      canWrite: perms.canWrite('kunden'),
    },
    honigprodukte: {
      openCreate: (defaults?: HonigprodukteDialogDefaults) => (perms.canWrite('honigprodukte') ? setHonigprodukteDialog({ defaults }) : refuse()),
      openEdit: (record: Honigprodukte) => (perms.canWrite('honigprodukte') ? setHonigprodukteDialog({ editing: record, defaults: record.fields }) : refuse()),
      openDetail: (record: Honigprodukte) => detailHonigprodukte(record, false),
      canWrite: perms.canWrite('honigprodukte'),
    },
    rechnungen: {
      openCreate: (defaults?: RechnungenDialogDefaults) => (perms.canWrite('rechnungen') ? setRechnungenDialog({ defaults }) : refuse()),
      openEdit: (record: Rechnungen) => (perms.canWrite('rechnungen') ? setRechnungenDialog({ editing: record, defaults: record.fields }) : refuse()),
      openDetail: (record: Rechnungen) => detailRechnungen(record, false),
      canWrite: perms.canWrite('rechnungen'),
    },
    rechnungspositionen: {
      openCreate: (defaults?: RechnungspositionenDialogDefaults) => (perms.canWrite('rechnungspositionen') ? setRechnungspositionenDialog({ defaults }) : refuse()),
      openEdit: (record: Rechnungspositionen) => (perms.canWrite('rechnungspositionen') ? setRechnungspositionenDialog({ editing: record, defaults: record.fields }) : refuse()),
      openDetail: (record: Rechnungspositionen) => detailRechnungspositionen(record, false),
      canWrite: perms.canWrite('rechnungspositionen'),
    },
    enriched: { standorte: data.standorte, bienenvoelker: enrichedBienenvoelker, honigernten: enrichedHonigernten, kunden: data.kunden, honigprodukte: data.honigprodukte, rechnungen: enrichedRechnungen, rechnungspositionen: enrichedRechnungspositionen },
  };
}
