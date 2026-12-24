/**
 * RechnungspositionenDialog — pre-generated create/edit dialog for Rechnungspositionen.
 *
 * Props: open, onClose, onSubmit(fields) => Promise<void>, defaultValues?,
 * recordId? (pass when EDITING — enables the attachments section),
 * rechnungenList (full hook array — resolves the Rechnungen applookup),
 * honigprodukteList (full hook array — resolves the Honigprodukte applookup),
 * honigerntenList (full hook array — resolves the Honigernten applookup),
 * enablePhotoScan?, enablePhotoLocation?.
 *
 * defaultValues is SHAPE-TOLERANT and its prop type is the EXPORTED
 * RechnungspositionenDialogDefaults — NOT the entity field type: lookup fields accept
 * the bare KEY string (or LookupValue), applookup fields the bare record id
 * (or record URL); the dialog normalizes. Type prefill STATE with the export:
 *  ❌ useState<Partial<Rechnungspositionen['fields']>>({ … })   // LookupValue fields reject string prefills (TS2322)
 *  ✓ useState<RechnungspositionenDialogDefaults | undefined>(undefined)
 */
import { useState, useEffect, useMemo, useRef, useCallback } from 'react';
import type { Rechnungspositionen, Rechnungen, Honigprodukte, Honigernten, Kunden, Standorte, Bienenvoelker, LookupValue, CreateRechnungspositionen } from '@/types/app';
import { APP_IDS, LOOKUP_OPTIONS } from '@/types/app';
import { extractRecordId, createRecordUrl, cleanFieldsForApi, getUserProfile, LivingAppsService } from '@/services/livingAppsService';
import {
  Dialog, DialogContent, DialogHeader,
  DialogTitle, DialogFooter,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import type { ComputedContext } from '@/config/form-enhancements/types';
import { applyFieldOrder, flattenFieldOrder, applyDefaults, evalComputed, numberInputProps, clampNumberValue, classifyComputed, extractApplookupRefs, mergeApplookupRefs, resolveApplookupRef, dialogLabel, dropHidden } from '@/config/form-enhancements/types';
import { formEnhancements, computedDeps, computedApplookupRefs } from '@/config/form-enhancements/Rechnungspositionen';
import { AttachmentsSection } from '@/components/AttachmentsSection';
import { requiredMessage } from '@/lib/journey/messages';
import { displayNameOf } from '@/lib/journey/rules';
import { t, appLabel, fieldLabel, lookupLabel, localeTag, CURRENCY } from '@/i18n';
import { Textarea } from '@/components/ui/textarea';
import { Combobox } from '@/components/Combobox';
import { RechnungenDialog } from '@/components/dialogs/RechnungenDialog';
import { HonigprodukteDialog } from '@/components/dialogs/HonigprodukteDialog';
import { HonigerntenDialog } from '@/components/dialogs/HonigerntenDialog';
import { Checkbox } from '@/components/ui/checkbox';
import { IconAlertCircle, IconCamera, IconChevronDown, IconCircleCheck, IconClipboard, IconFileText, IconLoader2, IconPhotoPlus, IconSparkles, IconUpload, IconX } from '@tabler/icons-react';
import { fileToDataUri, extractFromInput, extractPhotoMeta, reverseGeocode } from '@/lib/ai';
import { lookupKey } from '@/lib/formatters';

/** Widened prefill type for RechnungspositionenDialog.defaultValues — see file header. */
export type RechnungspositionenDialogDefaults = Omit<Rechnungspositionen['fields'], 'umsatzsteuersatz'> & {
    umsatzsteuersatz?: LookupValue | string;
  };

interface RechnungspositionenDialogProps {
  open: boolean;
  onClose: () => void;
  onSubmit: (fields: Rechnungspositionen['fields']) => Promise<void>;
  /** SHAPE-TOLERANT: lookup fields accept the bare key (string) or the
   *  LookupValue object; applookup fields the bare record id or the full
   *  record URL — the dialog normalizes both. */
  defaultValues?: RechnungspositionenDialogDefaults;
  /** Record id when editing — enables the attachments section. Omit on create. */
  recordId?: string;
  rechnungenList: Rechnungen[];
  honigprodukteList: Honigprodukte[];
  honigerntenList: Honigernten[];
  enablePhotoScan?: boolean;
  enablePhotoLocation?: boolean;
}

// defaultValues are SHAPE-TOLERANT: the dialog resolves bare lookup keys via
// its own options and bare record ids via the field's target app — consumers
// never carry the LookupValue/record-URL shape in their head.
const NORMALIZE_LOOKUPS: Record<string, readonly { key: string; label: string }[]> = {
  umsatzsteuersatz: LOOKUP_OPTIONS['rechnungspositionen']?.['umsatzsteuersatz'] ?? [],
};
const NORMALIZE_APPLOOKUPS: Record<string, string> = {
  rechnung: APP_IDS.RECHNUNGEN,
  produkt: APP_IDS.HONIGPRODUKTE,
  ernte: APP_IDS.HONIGERNTEN,
};
function normalizeDefaults(values: Record<string, unknown>): Record<string, unknown> {
  const out: Record<string, unknown> = { ...values };
  for (const [k, opts] of Object.entries(NORMALIZE_LOOKUPS)) {
    const v = out[k];
    if (typeof v === 'string') out[k] = opts.find(o => o.key === v) ?? { key: v, label: v };
    else if (Array.isArray(v)) out[k] = v.map(x => (typeof x === 'string' ? opts.find(o => o.key === x) ?? { key: x, label: x } : x));
  }
  for (const [k, appId] of Object.entries(NORMALIZE_APPLOOKUPS)) {
    const v = out[k];
    if (typeof v === 'string' && v !== '' && !v.startsWith('http')) out[k] = createRecordUrl(appId, v);
    else if (Array.isArray(v)) out[k] = v.map(x => (typeof x === 'string' && x !== '' && !x.startsWith('http') ? createRecordUrl(appId, x) : x));
  }
  return out;
}

export function RechnungspositionenDialog({ open, onClose, onSubmit, defaultValues, recordId, rechnungenList, honigprodukteList, honigerntenList, enablePhotoScan = true, enablePhotoLocation = true }: RechnungspositionenDialogProps) {
  const [fields, setFields] = useState<Partial<Rechnungspositionen['fields']>>({});
  const [saving, setSaving] = useState(false);
  const normalizedDefaults = useMemo<Record<string, unknown> | undefined>(
    () => (defaultValues ? normalizeDefaults(defaultValues as Record<string, unknown>) : undefined),
    [defaultValues],
  );
  // Dirty-tracking: in edit-mode the Speichern button is disabled until the
  // user actually changes something. JSON.stringify is good enough for our
  // fields (plain values + LookupValue objects + string arrays).
  const isDirty = useMemo(() => {
    if (!normalizedDefaults) return true;  // create-mode: always allow submit
    try {
      return JSON.stringify(fields) !== JSON.stringify(normalizedDefaults);
    } catch {
      return true;
    }
  }, [fields, normalizedDefaults]);
  // Inline-Create state for "Rechnungen" target. The dropdown's
  // "+ Neuer …" option opens a sub-dialog; on submit we POST, add the new
  // record to the local `extraRechnungen` list, and select it in
  // the originating Combobox via the captured `createRechnungenField`.
  const [createRechnungenOpen, setCreateRechnungenOpen] = useState(false);
  const [createRechnungenInitial, setCreateRechnungenInitial] = useState('');
  const [createRechnungenField, setCreateRechnungenField] = useState<string>('');
  const [extraRechnungen, setExtraRechnungen] = useState< Rechnungen[]>([]);
  const rechnungenListAll = useMemo(
    () => [...rechnungenList, ...extraRechnungen],
    [rechnungenList, extraRechnungen],
  );
  function openCreateRechnungen(fieldKey: string, q: string) {
    setCreateRechnungenField(fieldKey);
    setCreateRechnungenInitial(q);
    setCreateRechnungenOpen(true);
  }
  // Inline-Create state for "Honigprodukte" target. The dropdown's
  // "+ Neuer …" option opens a sub-dialog; on submit we POST, add the new
  // record to the local `extraHonigprodukte` list, and select it in
  // the originating Combobox via the captured `createHonigprodukteField`.
  const [createHonigprodukteOpen, setCreateHonigprodukteOpen] = useState(false);
  const [createHonigprodukteInitial, setCreateHonigprodukteInitial] = useState('');
  const [createHonigprodukteField, setCreateHonigprodukteField] = useState<string>('');
  const [extraHonigprodukte, setExtraHonigprodukte] = useState< Honigprodukte[]>([]);
  const honigprodukteListAll = useMemo(
    () => [...honigprodukteList, ...extraHonigprodukte],
    [honigprodukteList, extraHonigprodukte],
  );
  function openCreateHonigprodukte(fieldKey: string, q: string) {
    setCreateHonigprodukteField(fieldKey);
    setCreateHonigprodukteInitial(q);
    setCreateHonigprodukteOpen(true);
  }
  // Inline-Create state for "Honigernten" target. The dropdown's
  // "+ Neuer …" option opens a sub-dialog; on submit we POST, add the new
  // record to the local `extraHonigernten` list, and select it in
  // the originating Combobox via the captured `createHonigerntenField`.
  const [createHonigerntenOpen, setCreateHonigerntenOpen] = useState(false);
  const [createHonigerntenInitial, setCreateHonigerntenInitial] = useState('');
  const [createHonigerntenField, setCreateHonigerntenField] = useState<string>('');
  const [extraHonigernten, setExtraHonigernten] = useState< Honigernten[]>([]);
  const honigerntenListAll = useMemo(
    () => [...honigerntenList, ...extraHonigernten],
    [honigerntenList, extraHonigernten],
  );
  function openCreateHonigernten(fieldKey: string, q: string) {
    setCreateHonigerntenField(fieldKey);
    setCreateHonigerntenInitial(q);
    setCreateHonigerntenOpen(true);
  }
  // The nested create dialog picks from Kunden, a list THIS dialog has no field for — nobody hands it
  // in. Read once, when that dialog first opens; a failed read leaves it empty, as it was before.
  const [nestedKundenList, setNestedKundenList] = useState<Kunden[] | null>(null);
  useEffect(() => {
    if (!(createRechnungenOpen) || nestedKundenList !== null) return;
    let alive = true;
    LivingAppsService.getKunden()
      .then(list => { if (alive) setNestedKundenList(list); })
      .catch(() => { if (alive) setNestedKundenList([]); });
    return () => { alive = false; };
  }, [createRechnungenOpen, nestedKundenList]);
  // The nested create dialog picks from Standorte, a list THIS dialog has no field for — nobody hands it
  // in. Read once, when that dialog first opens; a failed read leaves it empty, as it was before.
  const [nestedStandorteList, setNestedStandorteList] = useState<Standorte[] | null>(null);
  useEffect(() => {
    if (!(createHonigerntenOpen) || nestedStandorteList !== null) return;
    let alive = true;
    LivingAppsService.getStandorte()
      .then(list => { if (alive) setNestedStandorteList(list); })
      .catch(() => { if (alive) setNestedStandorteList([]); });
    return () => { alive = false; };
  }, [createHonigerntenOpen, nestedStandorteList]);
  // The nested create dialog picks from Bienenvoelker, a list THIS dialog has no field for — nobody hands it
  // in. Read once, when that dialog first opens; a failed read leaves it empty, as it was before.
  const [nestedBienenvoelkerList, setNestedBienenvoelkerList] = useState<Bienenvoelker[] | null>(null);
  useEffect(() => {
    if (!(createHonigerntenOpen) || nestedBienenvoelkerList !== null) return;
    let alive = true;
    LivingAppsService.getBienenvoelker()
      .then(list => { if (alive) setNestedBienenvoelkerList(list); })
      .catch(() => { if (alive) setNestedBienenvoelkerList([]); });
    return () => { alive = false; };
  }, [createHonigerntenOpen, nestedBienenvoelkerList]);
  // Fields the plan assigns to a tool (empty without a plan).
  const SYSTEM_ASSIGNED: string[] = [];
  const PLAN_CREATE_PRESETS: Partial<CreateRechnungspositionen> = {};
  const [showErrors, setShowErrors] = useState(false);
  const REQUIRED_FIELDS = ['rechnung', 'produkt', 'menge', 'einzelpreis_netto', 'umsatzsteuersatz'] as const;
  const missingRequired = REQUIRED_FIELDS.filter(k => {
    const v = (fields as Record<string, unknown>)[k];
    return v == null || v === '' || (Array.isArray(v) && v.length === 0);
  });
  const [aiOpen, setAiOpen] = useState(false);
  const [scanning, setScanning] = useState(false);
  const [scanSuccess, setScanSuccess] = useState(false);
  const [dragOver, setDragOver] = useState(false);
  const [preview, setPreview] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const cameraInputRef = useRef<HTMLInputElement>(null);
  const [usePersonalInfo, setUsePersonalInfo] = useState(() => {
    try { return localStorage.getItem('ai-use-personal-info') === 'true'; } catch { return false; }
  });
  const [showProfileInfo, setShowProfileInfo] = useState(false);
  const [profileData, setProfileData] = useState<Record<string, unknown> | null>(null);
  const [profileLoading, setProfileLoading] = useState(false);
  const [aiText, setAiText] = useState('');

  // Computed-field plumbing. Pure no-op when formEnhancements.computed is {}.
  // The number renderer uses computedValues only as a fallback when the user
  // hasn't typed anything — clearing the input always restores the computation.
  // computedContext exposes applookup list props so { kind: 'applookup', ... }
  // operands can resolve to numeric fields on the target record.
  const computedContext = useMemo<ComputedContext>(() => ({
    lookupLists: {
      'rechnung': rechnungenList,
      'produkt': honigprodukteList,
      'ernte': honigerntenList,
    },
  }), [rechnungenList, honigprodukteList, honigerntenList, ]);
  const computedValues = useMemo<Record<string, number | null>>(() => {
    let out: Record<string, number | null> = {};
    const entries = Object.entries(formEnhancements.computed);
    for (let i = 0; i < 5; i++) {
      const merged: Record<string, unknown> = { ...(fields as Record<string, unknown>) };
      for (const [k, v] of Object.entries(out)) {
        if (v === null) continue;
        const cur = merged[k];
        if (cur === undefined || cur === null || cur === '') merged[k] = v;
      }
      const next: Record<string, number | null> = {};
      let changed = false;
      for (const [key, spec] of entries) {
        const v = evalComputed(spec, merged, computedContext);
        next[key] = v;
        if (v !== out[key]) changed = true;
      }
      out = next;
      if (!changed) break;
    }
    return out;
  }, [fields, computedContext]);

  useEffect(() => {
    if (open) {
      // EDIT shows the record as it is stored: a default is a suggestion for a NEW record. Filled into an
      // empty field of an existing one it was written back on save (an order without an end date got today + 14).
      setFields((recordId
        ? { ...(normalizedDefaults ?? {}) }
        : applyDefaults({ ...normalizeDefaults(PLAN_CREATE_PRESETS), ...(normalizedDefaults ?? {}) }, formEnhancements.defaults)) as Partial<Rechnungspositionen['fields']>);
      setPreview(null);
      setScanSuccess(false);
      setAiText('');
      setSubmitError(null);
    }
  }, [open, normalizedDefaults]);
  useEffect(() => {
    try { localStorage.setItem('ai-use-personal-info', String(usePersonalInfo)); } catch {}
  }, [usePersonalInfo]);
  async function handleShowProfileInfo() {
    if (showProfileInfo) { setShowProfileInfo(false); return; }
    setProfileLoading(true);
    try {
      const p = await getUserProfile();
      setProfileData(p);
    } catch {
      setProfileData(null);
    } finally {
      setProfileLoading(false);
      setShowProfileInfo(true);
    }
  }

  // Submit errors surface IN the dialog (it is modal — a banner in the page
  // body would be hidden behind it). A consumer onSubmit that THROWS (the
  // documented "throw to prevent closing" validation pattern) lands here:
  // the dialog stays open, nothing is saved, the message is visible.
  const [submitError, setSubmitError] = useState<string | null>(null);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (missingRequired.length > 0) {
      setShowErrors(true);
      return;
    }
    setSaving(true);
    setSubmitError(null);
    try {
      // Fill empty number slots from computed values; user-typed values always win.
      // CRITICAL: only backend-mapped keys may be backfilled. Virtual computeds
      // (sub-agent invents `_netto`, `_bestellung_gesamtbetrag` etc. for the
      // "Berechnungen" display) have no backend counterpart — writing them
      // triggers a 422 from the Living-Apps API ("field does not exist").
      const merged = { ...fields };
      for (const [key, val] of Object.entries(computedValues)) {
        if (val === null) continue;
        if (!backendFieldSet.has(key)) continue;
        const cur = (merged as Record<string, unknown>)[key];
        if (cur === undefined || cur === null || cur === '') {
          (merged as Record<string, unknown>)[key] = val;
        }
      }
      const clean = cleanFieldsForApi(merged, 'rechnungspositionen');
      await onSubmit(clean as Rechnungspositionen['fields']);
      onClose();
    } catch (err) {
      setSubmitError(err instanceof Error && err.message ? err.message : t('submit_error'));
    } finally {
      setSaving(false);
    }
  }

  async function handleAiExtract(file?: File) {
    if (!file && !aiText.trim()) return;
    setScanning(true);
    setScanSuccess(false);
    try {
      let uri: string | undefined;
      let gps: { latitude: number; longitude: number } | null = null;
      let geoAddr = '';
      const parts: string[] = [];
      if (file) {
        const [dataUri, meta] = await Promise.all([fileToDataUri(file), extractPhotoMeta(file)]);
        uri = dataUri;
        if (file.type.startsWith('image/')) setPreview(uri);
        gps = enablePhotoLocation ? meta?.gps ?? null : null;
        if (gps) {
          geoAddr = await reverseGeocode(gps.latitude, gps.longitude);
          parts.push(`Location coordinates: ${gps.latitude}, ${gps.longitude}`);
          if (geoAddr) parts.push(`Reverse-geocoded address: ${geoAddr}`);
        }
        if (meta?.dateTime) {
          parts.push(`Date taken: ${meta.dateTime.replace(/^(\d{4}):(\d{2}):(\d{2})/, '$1-$2-$3')}`);
        }
      }
      const contextParts: string[] = [];
      if (parts.length) {
        contextParts.push(`<photo-metadata>\nThe following metadata was extracted from the photo\'s EXIF data:\n${parts.join('\n')}\n</photo-metadata>`);
      }
      contextParts.push(`<available-records field="rechnung" entity="Rechnungen">\n${JSON.stringify(rechnungenList.map(r => ({ record_id: r.record_id, ...r.fields })), null, 2)}\n</available-records>`);
      contextParts.push(`<available-records field="produkt" entity="Honigprodukte">\n${JSON.stringify(honigprodukteList.map(r => ({ record_id: r.record_id, ...r.fields })), null, 2)}\n</available-records>`);
      contextParts.push(`<available-records field="ernte" entity="Honigernten">\n${JSON.stringify(honigerntenList.map(r => ({ record_id: r.record_id, ...r.fields })), null, 2)}\n</available-records>`);
      if (usePersonalInfo) {
        try {
          const profile = await getUserProfile();
          contextParts.push(`<user-profile>\nThe following is the logged-in user\'s personal information. Use this to pre-fill relevant fields like name, email, address, company etc. when appropriate:\n${JSON.stringify(profile, null, 2)}\n</user-profile>`);
        } catch (err) {
          console.warn('Failed to fetch user profile:', err);
        }
      }
      const photoContext = contextParts.length ? contextParts.join('\n') : undefined;
      const schema = `{\n  "rechnung": string | null, // Display name from Rechnungen (see <available-records>)\n  "produkt": string | null, // Display name from Honigprodukte (see <available-records>)\n  "ernte": string | null, // Display name from Honigernten (see <available-records>)\n  "positionsbeschreibung": string | null, // Positionsbeschreibung\n  "menge": number | null, // Menge\n  "einzelpreis_netto": number | null, // Einzelpreis netto (€)\n  "umsatzsteuersatz": LookupValue | null, // Umsatzsteuersatz (select one key: "ust_7" | "ust_19" | "ust_0") mapping: ust_7=7 %, ust_19=19 %, ust_0=0 %\n}`;
      const raw = await extractFromInput<Record<string, unknown>>(schema, {
        dataUri: uri,
        userText: aiText.trim() || undefined,
        photoContext,
        intent: DIALOG_INTENT,
      });
      setFields(prev => {
        const merged = { ...prev } as Record<string, unknown>;
        function matchName(name: string, candidates: string[]): boolean {
          const n = name.toLowerCase().trim();
          return candidates.some(c => c.toLowerCase().includes(n) || n.includes(c.toLowerCase()));
        }
        const applookupKeys = new Set<string>(["rechnung", "produkt", "ernte"]);
        for (const [k, v] of Object.entries(raw)) {
          if (applookupKeys.has(k)) continue;
          if (v != null) merged[k] = v;
        }
        const rechnungName = raw['rechnung'] as string | null;
        if (rechnungName) {
          const rechnungMatch = rechnungenList.find(r => matchName(rechnungName!, [String(r.fields.rechnungsnummer ?? '')]));
          if (rechnungMatch) merged['rechnung'] = createRecordUrl(APP_IDS.RECHNUNGEN, rechnungMatch.record_id);
        }
        const produktName = raw['produkt'] as string | null;
        if (produktName) {
          const produktMatch = honigprodukteList.find(r => matchName(produktName!, [String(r.fields.bezeichnung ?? '')]));
          if (produktMatch) merged['produkt'] = createRecordUrl(APP_IDS.HONIGPRODUKTE, produktMatch.record_id);
        }
        const ernteName = raw['ernte'] as string | null;
        if (ernteName) {
          const ernteMatch = honigerntenList.find(r => matchName(ernteName!, [String(r.fields.chargennummer ?? '')]));
          if (ernteMatch) merged['ernte'] = createRecordUrl(APP_IDS.HONIGERNTEN, ernteMatch.record_id);
        }
        return merged as Partial<Rechnungspositionen['fields']>;
      });
      setAiText('');
      setScanSuccess(true);
      setTimeout(() => setScanSuccess(false), 3000);
    } catch (err) {
      console.error(`${t('scan_error')}:`, err);
      alert(err instanceof Error ? err.message : String(err));
    } finally {
      setScanning(false);
    }
  }

  function handleFileSelect(e: React.ChangeEvent<HTMLInputElement>) {
    const f = e.target.files?.[0];
    if (f) handleAiExtract(f);
    e.target.value = '';
  }

  const handleDragOver = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setDragOver(true);
  }, []);

  const handleDragLeave = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setDragOver(false);
  }, []);

  const handleDrop = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setDragOver(false);
    const file = e.dataTransfer.files?.[0];
    if (file && (file.type.startsWith('image/') || file.type === 'application/pdf')) {
      handleAiExtract(file);
    }
  }, []);

  // EDIT is a record, not a prefill: openCreate(defaults) used to read „bearbeiten“
  // (acceptance 4, L-42) because the title keyed on defaultValues
  const DIALOG_INTENT = recordId
    ? (formEnhancements.title?.edit ?? t('edit_entity', { entity: appLabel('rechnungspositionen') }))
    : (formEnhancements.title?.create ?? t('new_entity', { entity: appLabel('rechnungspositionen') }));
  // the dialog's word for a field — the config may rename it (S-3)
  const labelFor = (k: string) => dialogLabel(formEnhancements, k, fieldLabel('rechnungspositionen', k));

  const fieldBlocks: Record<string, React.ReactNode> = {
    'rechnung': (
      <div key="rechnung" className="space-y-1.5">
        <Label htmlFor="rechnung">{labelFor('rechnung')} <span className="text-destructive" aria-hidden="true">*</span></Label>
        <Combobox
          id="rechnung"
          placeholder=""
          items={rechnungenListAll.map(r => ({
            id: r.record_id,
            label: displayNameOf('rechnungen', r.fields as Record<string, unknown>) || r.record_id,
          }))}
          value={extractRecordId(fields.rechnung)}
          onChange={id => setFields(f => ({ ...f, rechnung: id ? createRecordUrl(APP_IDS.RECHNUNGEN, id) : undefined }))}
          onCreateNew={(q) => openCreateRechnungen("rechnung", q)}
          createLabel={t('create_in', { entity: appLabel('rechnungen') })}
        />
        {showErrors && !fields.rechnung && (
          <p className="text-xs text-destructive mt-1" role="alert">{requiredMessage('rechnungspositionen', 'rechnung')}</p>
        )}
      </div>
    ),
    'produkt': (
      <div key="produkt" className="space-y-1.5">
        <Label htmlFor="produkt">{labelFor('produkt')} <span className="text-destructive" aria-hidden="true">*</span></Label>
        <Combobox
          id="produkt"
          placeholder=""
          items={honigprodukteListAll.map(r => ({
            id: r.record_id,
            label: displayNameOf('honigprodukte', r.fields as Record<string, unknown>) || r.record_id,
          }))}
          value={extractRecordId(fields.produkt)}
          onChange={id => setFields(f => ({ ...f, produkt: id ? createRecordUrl(APP_IDS.HONIGPRODUKTE, id) : undefined }))}
          onCreateNew={(q) => openCreateHonigprodukte("produkt", q)}
          createLabel={t('create_in', { entity: appLabel('honigprodukte') })}
        />
        {showErrors && !fields.produkt && (
          <p className="text-xs text-destructive mt-1" role="alert">{requiredMessage('rechnungspositionen', 'produkt')}</p>
        )}
      </div>
    ),
    'ernte': (
      <div key="ernte" className="space-y-1.5">
        <Label htmlFor="ernte">{labelFor('ernte')}</Label>
        <Combobox
          id="ernte"
          placeholder=""
          items={honigerntenListAll.map(r => ({
            id: r.record_id,
            label: displayNameOf('honigernten', r.fields as Record<string, unknown>) || r.record_id,
          }))}
          value={extractRecordId(fields.ernte)}
          onChange={id => setFields(f => ({ ...f, ernte: id ? createRecordUrl(APP_IDS.HONIGERNTEN, id) : undefined }))}
          onCreateNew={(q) => openCreateHonigernten("ernte", q)}
          createLabel={t('create_in', { entity: appLabel('honigernten') })}
        />
      </div>
    ),
    'positionsbeschreibung': (
      <div key="positionsbeschreibung" className="space-y-1.5">
        <Label htmlFor="positionsbeschreibung">{labelFor('positionsbeschreibung')}</Label>
        <Input
          id="positionsbeschreibung"
          placeholder=""
          value={fields.positionsbeschreibung ?? ''}
          onChange={e => setFields(f => ({ ...f, positionsbeschreibung: e.target.value }))}
        />
      </div>
    ),
    'menge': (
      <div key="menge" className="space-y-1.5">
        <Label htmlFor="menge">{labelFor('menge')} <span className="text-destructive" aria-hidden="true">*</span></Label>
        <Input
          id="menge"
          type="number"
          inputMode="decimal"
          step="any"
          {...numberInputProps(formEnhancements, 'menge')}
          placeholder=""
          value={fields.menge !== undefined ? fields.menge : (computedValues['menge'] ?? '')}
          onChange={e => setFields(f => ({ ...f, menge: clampNumberValue(formEnhancements, 'menge', e.target.value) }))}
        />
        {showErrors && !fields.menge && (
          <p className="text-xs text-destructive mt-1" role="alert">{requiredMessage('rechnungspositionen', 'menge')}</p>
        )}
      </div>
    ),
    'einzelpreis_netto': (
      <div key="einzelpreis_netto" className="space-y-1.5">
        <Label htmlFor="einzelpreis_netto">{labelFor('einzelpreis_netto')} <span className="text-destructive" aria-hidden="true">*</span></Label>
        <Input
          id="einzelpreis_netto"
          type="number"
          inputMode="decimal"
          step="any"
          {...numberInputProps(formEnhancements, 'einzelpreis_netto')}
          placeholder=""
          value={fields.einzelpreis_netto !== undefined ? fields.einzelpreis_netto : (computedValues['einzelpreis_netto'] ?? '')}
          onChange={e => setFields(f => ({ ...f, einzelpreis_netto: clampNumberValue(formEnhancements, 'einzelpreis_netto', e.target.value) }))}
        />
        {showErrors && !fields.einzelpreis_netto && (
          <p className="text-xs text-destructive mt-1" role="alert">{requiredMessage('rechnungspositionen', 'einzelpreis_netto')}</p>
        )}
      </div>
    ),
    'umsatzsteuersatz': (
      <div key="umsatzsteuersatz" className="space-y-1.5">
        <Label htmlFor="umsatzsteuersatz">{labelFor('umsatzsteuersatz')} <span className="text-destructive" aria-hidden="true">*</span></Label>
        <div role="radiogroup" className="flex flex-wrap gap-1.5">
          <button
            type="button"
            role="radio"
            aria-checked={lookupKey(fields.umsatzsteuersatz) === 'ust_7'}
            onClick={() => setFields(f => ({ ...f, umsatzsteuersatz: (lookupKey(f.umsatzsteuersatz) === 'ust_7' ? undefined : 'ust_7') as any }))}
            className={`inline-flex items-center justify-center min-h-9 max-sm:min-h-11 max-sm:px-4 rounded-full border px-3 py-1.5 text-sm font-medium transition-colors ${
              lookupKey(fields.umsatzsteuersatz) === 'ust_7'
                ? 'bg-foreground text-background border-foreground'
                : 'bg-background text-foreground border-input hover:bg-accent'
            }`}
          >
            {lookupLabel('rechnungspositionen', 'umsatzsteuersatz', 'ust_7') ?? '7 %'}
          </button>
          <button
            type="button"
            role="radio"
            aria-checked={lookupKey(fields.umsatzsteuersatz) === 'ust_19'}
            onClick={() => setFields(f => ({ ...f, umsatzsteuersatz: (lookupKey(f.umsatzsteuersatz) === 'ust_19' ? undefined : 'ust_19') as any }))}
            className={`inline-flex items-center justify-center min-h-9 max-sm:min-h-11 max-sm:px-4 rounded-full border px-3 py-1.5 text-sm font-medium transition-colors ${
              lookupKey(fields.umsatzsteuersatz) === 'ust_19'
                ? 'bg-foreground text-background border-foreground'
                : 'bg-background text-foreground border-input hover:bg-accent'
            }`}
          >
            {lookupLabel('rechnungspositionen', 'umsatzsteuersatz', 'ust_19') ?? '19 %'}
          </button>
          <button
            type="button"
            role="radio"
            aria-checked={lookupKey(fields.umsatzsteuersatz) === 'ust_0'}
            onClick={() => setFields(f => ({ ...f, umsatzsteuersatz: (lookupKey(f.umsatzsteuersatz) === 'ust_0' ? undefined : 'ust_0') as any }))}
            className={`inline-flex items-center justify-center min-h-9 max-sm:min-h-11 max-sm:px-4 rounded-full border px-3 py-1.5 text-sm font-medium transition-colors ${
              lookupKey(fields.umsatzsteuersatz) === 'ust_0'
                ? 'bg-foreground text-background border-foreground'
                : 'bg-background text-foreground border-input hover:bg-accent'
            }`}
          >
            {lookupLabel('rechnungspositionen', 'umsatzsteuersatz', 'ust_0') ?? '0 %'}
          </button>
        </div>
        {showErrors && !fields.umsatzsteuersatz && (
          <p className="text-xs text-destructive mt-1" role="alert">{requiredMessage('rechnungspositionen', 'umsatzsteuersatz')}</p>
        )}
      </div>
    ),
  };
  // Fields this dialog never shows: the config's `hidden` and the fields the
  // OVERVIEW changes with its own button (plan.dashboard.writes, how: button —
  // a control, not a form value; S-3). A required field stays visible.
  const DASHBOARD_BUTTON_FIELDS: string[] = [];
  const ALWAYS_SHOWN: string[] = ['rechnung', 'produkt', 'menge', 'einzelpreis_netto', 'umsatzsteuersatz'];
  // the values the plan's create flow sets itself (fixed:…): preset on create and
  // not asked — the dialog is the record's door, the flow's rule still holds (S-12)
  const HIDDEN = new Set<string>([...(formEnhancements.hidden ?? []), ...DASHBOARD_BUTTON_FIELDS, ...(recordId ? [] : Object.keys(PLAN_CREATE_PRESETS))].filter(k => !ALWAYS_SHOWN.includes(k)));
  const orderedFields = dropHidden(applyFieldOrder(Object.keys(fieldBlocks), formEnhancements.fieldOrder), HIDDEN);
  const orderedFieldsKey = orderedFields.map((it) => typeof it === 'string' ? it : it.row.join('+')).join(',');

  // Render-Modell für Computed-Felder:
  //
  //   • BACKEND-FELDER mit computed-Eintrag (z.B. gesamtpreis bei einer
  //     Katzenpension) bleiben als normales Eingabe-Feld stehen. Der Number-
  //     Input nutzt den computed-Wert als Vorschlag, der User kann jederzeit
  //     überschreiben (clearing → restore computed).
  //   • VIRTUELLE computed-Keys (Eintrag in formEnhancements.computed, ABER
  //     kein passendes Backend-Feld in orderedFields) erscheinen NICHT als
  //     Input, sondern unten als kompakte 'Berechnungen'-Übersicht oder als
  //     Inline-Hint unter dem letzten beitragenden Input.
  const FIELD_LABELS: Record<string, string> = {"rechnung": "Rechnung", "produkt": "Produkt", "ernte": "Ernte (Charge)", "positionsbeschreibung": "Positionsbeschreibung", "menge": "Menge", "einzelpreis_netto": "Einzelpreis netto (€)", "umsatzsteuersatz": "Umsatzsteuersatz"};
  const CURRENCY_KEYS = new Set<string>(["einzelpreis_netto"]);
  // Applookup-Referenz-Labels: pro applookup-Feld in dieser Form (ownKey)
  // eine Map { lookupKey: label } für ALLE Felder des Target-Schemas. Wird
  // beim Render-Walk gefiltert auf die in der computed-Formel tatsächlich
  // referenzierten lookupKeys (siehe applookupRefs unten).
  const APPLOOKUP_LABELS: Record<string, Record<string, string>> = {"rechnung": {"kunde": "Kunde", "rechnungsdatum": "Rechnungsdatum", "lieferdatum": "Lieferdatum", "faelligkeitsdatum": "Fälligkeitsdatum", "status": "Status", "zahlungsdatum": "Zahlungsdatum", "hinweistext": "Hinweistext auf der Rechnung", "rechnungsnummer": "Rechnungsnummer"}, "produkt": {"artikelnummer": "Artikelnummer", "honigsorte": "Honigsorte", "gebinde": "Gebinde", "preis_netto": "Preis netto pro Einheit (€)", "umsatzsteuersatz": "Umsatzsteuersatz", "aktiv": "Aktiv im Sortiment", "bezeichnung": "Bezeichnung"}, "ernte": {"erntedatum": "Erntedatum", "standort": "Standort", "voelker": "Beteiligte Völker", "honigsorte": "Honigsorte", "erntemenge_kg": "Erntemenge (kg)", "wassergehalt": "Wassergehalt (%)", "chargennummer": "Chargennummer", "bemerkungen": "Bemerkungen"}};
  const inputFields = useMemo(() => flattenFieldOrder(orderedFields), [orderedFieldsKey]);
  const backendFieldSet = useMemo(() => new Set(inputFields), [inputFields.join(',')]);
  const virtualComputed = useMemo(
    () => Object.fromEntries(
      Object.entries(formEnhancements.computed).filter(([k]) => !backendFieldSet.has(k)),
    ),
    [backendFieldSet],
  );
  const virtualFormEnhancements = useMemo(
    () => ({ ...formEnhancements, computed: virtualComputed }),
    [virtualComputed],
  );
  const computedLayout = useMemo(
    () => classifyComputed(virtualFormEnhancements, inputFields, computedDeps),
    [virtualFormEnhancements, inputFields.join(',')],
  );
  // Applookup-Referenzen: pro ownKey (Lookup-Feld im Form) die Liste der
  // lookupKeys, die in irgendeiner computed-Formel referenziert werden.
  // MODUS-1: aus dem Spec-Tree extrahiert. MODUS-2: aus dem Build-Time-
  // Export computedApplookupRefs (parse-formulas hat Regex-Pairs gesammelt).
  // Pro (ownKey, lookupKey)-Paar nur einmal; pro ownKey können aber mehrere
  // lookupKeys gleichzeitig auftauchen (z.B. einzelpreis UND karten10_preis
  // beim Yoga-Kurs), und alle werden separat als Inline-Hint gerendert.
  const applookupRefs = useMemo(
    () => mergeApplookupRefs(
      extractApplookupRefs(formEnhancements.computed),
      computedApplookupRefs,
    ),
    [],
  );
  function summaryLabel(k: string): string {
    if (FIELD_LABELS[k]) return FIELD_LABELS[k];
    // Leading underscore(s) als Virtual-Marker abstreifen; Unterstriche zu
    // Leerzeichen, jedes Wort kapitalisieren. Umlaute kommen vom Sub-Agent
    // direkt im Key (z. B. `_buchung_dauer_nächte`) — JS/TS/Vite unterstützen
    // Unicode-Identifier nativ, daher keine ASCII-Transliteration nötig.
    return k.replace(/^_+/, '')
      .split('_')
      .map(w => w.charAt(0).toUpperCase() + w.slice(1))
      .join(' ');
  }
  function formatSummaryValue(k: string, v: unknown): string {
    if (v === undefined || v === null || v === '' || (typeof v === 'number' && !Number.isFinite(v))) return '—';
    const n = typeof v === 'number' ? v : Number(v);
    if (!Number.isFinite(n)) return String(v);
    // Backend-Feld mit €-Label ODER virtueller Computed-Key, dessen Name nach Geld aussieht.
    const looksLikeCurrency = CURRENCY_KEYS.has(k) || /(?:kosten|preis|betrag|gesamt|netto|brutto|summe|mwst|rabatt|anzahlung|umsatz|saldo)/i.test(k);
    if (looksLikeCurrency) {
      return n.toLocaleString(localeTag(), { style: 'currency', currency: CURRENCY, minimumFractionDigits: 2, maximumFractionDigits: 2 });
    }
    return n.toLocaleString(localeTag(), { maximumFractionDigits: 2 });
  }

  return (
    <>
    <Dialog open={open} onOpenChange={v => !v && onClose()}>
      <DialogContent aria-modal="true" className="max-w-lg max-h-[92vh] flex flex-col overflow-hidden p-0 gap-0">
        <DialogHeader className="px-4 pt-4 pb-3 border-b border-border-subtle flex flex-row items-center gap-3 space-y-0">
          <DialogTitle className="flex-1 truncate text-left">{DIALOG_INTENT}</DialogTitle>
          {enablePhotoScan && (
            <button
              type="button"
              onClick={() => setAiOpen(o => !o)}
              aria-expanded={aiOpen}
              aria-controls="ai-fill-panel"
              className={`shrink-0 inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 max-sm:py-2.5 max-sm:px-4 text-xs font-semibold transition-all mr-7 max-sm:mr-12 shadow-sm ${
                aiOpen
                  ? 'bg-primary text-primary-foreground ring-2 ring-primary/30'
                  : 'bg-accent text-accent-foreground border border-accent-border hover:bg-accent-hover'
              }`}
            >
              <IconSparkles className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">{t('smart_fill')}</span>
              <IconChevronDown className={`h-3 w-3 transition-transform ${aiOpen ? 'rotate-180' : ''}`} />
            </button>
          )}
        </DialogHeader>
        {enablePhotoScan && aiOpen && (
          <div id="ai-fill-panel" className="border-b border-border-subtle bg-background px-4 py-4 space-y-3">
            <p className="text-xs text-muted-foreground">{t('scan_header_sub')}</p>
            <div className="flex items-start gap-2 pl-0.5">
              <Checkbox
                id="ai-use-personal-info"
                checked={usePersonalInfo}
                onCheckedChange={(v) => setUsePersonalInfo(!!v)}
                className="mt-0.5"
              />
              <span className="text-xs text-muted-foreground leading-snug">
                <Label htmlFor="ai-use-personal-info" className="text-xs font-normal text-muted-foreground cursor-pointer inline">
                  {t('useinfo_label')}
                </Label>
                {' '}
                <button type="button" onClick={handleShowProfileInfo} className="text-xs text-primary hover:underline whitespace-nowrap">
                  {profileLoading ? t('useinfo_loading') : `(${t('useinfo_more')})`}
                </button>
              </span>
            </div>
            {showProfileInfo && (
              <div className="rounded-md border bg-muted/50 p-2 text-xs max-h-40 overflow-y-auto">
                <p className="font-medium mb-1">{t('profile_preamble')}</p>
                {profileData ? Object.values(profileData).map((v, i) => (
                  <span key={i}>{i > 0 && ", "}{typeof v === "object" ? JSON.stringify(v) : String(v)}</span>
                )) : (
                  <span className="text-muted-foreground">{t('useinfo_error')}</span>
                )}
              </div>
            )}

            <input ref={fileInputRef} type="file" accept="image/*,application/pdf" className="hidden" onChange={handleFileSelect} />
            <input ref={cameraInputRef} type="file" accept="image/*" capture="environment" className="hidden" onChange={handleFileSelect} />

            <div
              onDragOver={handleDragOver}
              onDragLeave={handleDragLeave}
              onDrop={handleDrop}
              onClick={() => !scanning && fileInputRef.current?.click()}
              className={`
                relative rounded-xl border-2 border-dashed transition-all duration-200 cursor-pointer
                ${scanning
                  ? 'border-primary/40 bg-primary/5'
                  : scanSuccess
                    ? 'border-success/40 bg-success/5'
                    : dragOver
                      ? 'border-primary bg-primary/10 scale-[1.01]'
                      : 'border-muted-foreground/25 hover:border-primary/50 hover:bg-muted/50'
                }
              `}
            >
              {scanning ? (
                <div className="flex flex-col items-center justify-center py-8 gap-3">
                  <div className="h-14 w-14 rounded-full bg-primary/10 flex items-center justify-center">
                    <IconLoader2 className="h-7 w-7 text-primary animate-spin" />
                  </div>
                  <div className="text-center">
                    <p className="text-sm font-medium">{t('scan_analyzing')}</p>
                    <p className="text-xs text-muted-foreground mt-0.5">{t('scan_analyzing_sub')}</p>
                  </div>
                </div>
              ) : scanSuccess ? (
                <div className="flex flex-col items-center justify-center py-8 gap-3">
                  <div className="h-14 w-14 rounded-full bg-success/10 flex items-center justify-center">
                    <IconCircleCheck className="h-7 w-7 text-success" />
                  </div>
                  <div className="text-center">
                    <p className="text-sm font-medium text-success">{t('scan_success')}</p>
                    <p className="text-xs text-muted-foreground mt-0.5">{t('scan_success_sub')}</p>
                  </div>
                </div>
              ) : (
                <div className="flex flex-col items-center justify-center py-8 gap-3">
                  <div className="h-14 w-14 rounded-full bg-primary/8 flex items-center justify-center">
                    <IconPhotoPlus className="h-7 w-7 text-primary/70" />
                  </div>
                  <div className="text-center">
                    <p className="text-sm font-medium">{t('scan_upload')}</p>
                  </div>
                </div>
              )}

              {preview && !scanning && (
                <div className="absolute top-2 right-2">
                  <div className="relative group">
                    <img src={preview} alt="" className="h-10 w-10 rounded-md object-cover border shadow-sm" />
                    <button
                      type="button"
                      onClick={e => { e.stopPropagation(); setPreview(null); }}
                      className="absolute -top-1.5 -right-1.5 h-4 w-4 rounded-full bg-muted-foreground/80 text-white flex items-center justify-center"
                    >
                      <IconX className="h-2.5 w-2.5" />
                    </button>
                  </div>
                </div>
              )}
            </div>

            <div className="grid grid-cols-3 gap-2">
              <Button type="button" variant="outline" size="sm" className="h-10 text-xs" disabled={scanning}
                onClick={e => { e.stopPropagation(); cameraInputRef.current?.click(); }}>
                <IconCamera className="h-3.5 w-3.5 mr-1" />{t('scan_camera_btn')}
              </Button>
              <Button type="button" variant="outline" size="sm" className="h-10 text-xs" disabled={scanning}
                onClick={e => { e.stopPropagation(); fileInputRef.current?.click(); }}>
                <IconUpload className="h-3.5 w-3.5 mr-1" />{t('scan_file_btn')}
              </Button>
              <Button type="button" variant="outline" size="sm" className="h-10 text-xs" disabled={scanning}
                onClick={e => {
                  e.stopPropagation();
                  if (fileInputRef.current) {
                    fileInputRef.current.accept = 'application/pdf,.pdf';
                    fileInputRef.current.click();
                    setTimeout(() => { if (fileInputRef.current) fileInputRef.current.accept = 'image/*,application/pdf'; }, 100);
                  }
                }}>
                <IconFileText className="h-3.5 w-3.5 mr-1" />{t('scan_doc_btn')}
              </Button>
            </div>

            <div className="relative">
              <Textarea
                placeholder={t('scan_text_placeholder')}
                value={aiText}
                onChange={e => {
                  setAiText(e.target.value);
                  const el = e.target;
                  el.style.height = 'auto';
                  el.style.height = Math.min(Math.max(el.scrollHeight, 56), 96) + 'px';
                }}
                onKeyDown={e => {
                  if (e.key === 'Enter' && (e.ctrlKey || e.metaKey) && aiText.trim() && !scanning) {
                    e.preventDefault();
                    handleAiExtract();
                  }
                }}
                disabled={scanning}
                rows={2}
                className="pr-12 resize-none text-sm overflow-y-auto"
              />
              <button
                type="button"
                className="absolute right-2 top-2 h-8 w-8 inline-flex items-center justify-center rounded-md text-muted-foreground hover:text-foreground hover:bg-muted transition-colors"
                disabled={scanning}
                onClick={async () => {
                  try {
                    const text = await navigator.clipboard.readText();
                    if (text) setAiText(prev => prev ? prev + '\n' + text : text);
                  } catch {}
                }}
                title={t('paste')}
              >
                <IconClipboard className="h-4 w-4" />
              </button>
            </div>
            {aiText.trim() && (
              <Button
                type="button"
                variant="outline"
                size="sm"
                className="w-full h-9 text-xs"
                disabled={scanning}
                onClick={() => handleAiExtract()}
              >
                <IconSparkles className="h-3.5 w-3.5 mr-1.5" />{t('scan_text_analyze')}
              </Button>
            )}
          </div>
        )}

        <form onSubmit={handleSubmit} className="flex flex-1 flex-col min-h-0 min-w-0 max-sm:[&_input]:h-11">
          <div className="flex-1 overflow-y-auto overflow-x-hidden px-4 py-4 space-y-4 min-w-0">
            {(() => {
              const renderField = (k: string) => {
                const inlineHints = computedLayout.anchors[k] ?? [];
                const refs = applookupRefs[k] ?? [];
                // A field the plan gives to a TOOL. On CREATE it is not shown
                // at all — the value does not exist yet and typing one only
                // gets overwritten. On EDIT it stays a normal input with a
                // note: when a tool could not compose its value (a missing
                // ingredient), this is the only place to repair the record.
                if (SYSTEM_ASSIGNED.includes(k) && !recordId) {
                  return (
                    <div key={k} className="space-y-1.5 min-w-0">
                      <Label>{labelFor(k)}</Label>
                      <p className="text-sm text-muted-foreground">{t('assigned_by_system')}</p>
                    </div>
                  );
                }
                return (
                  <div key={k} className="space-y-1.5 min-w-0">
                    {fieldBlocks[k]}
                    {SYSTEM_ASSIGNED.includes(k) && (
                      <p className="text-xs text-muted-foreground">{t('assigned_by_system')}</p>
                    )}
                    {refs.map(({ lookupKey }) => {
                      // Show the live numeric value the formula will pull from
                      // the selected lookup target (e.g. "Monatspreis: 34,90 €"
                      // under the Tarif combobox). Hidden while no lookup is
                      // selected or the target field is non-numeric.
                      const v = resolveApplookupRef(k, lookupKey, fields as Record<string, unknown>, computedContext);
                      if (v === null) return null;
                      const lbl = APPLOOKUP_LABELS[k]?.[lookupKey] ?? lookupKey;
                      const text = formatSummaryValue(lookupKey, v);
                      return (
                        <div key={`alh-${k}-${lookupKey}`} className="flex items-center gap-1.5 pl-3 text-xs text-muted-foreground">
                          <span className="text-primary/70">→</span>
                          <span>{lbl}</span>
                          <span className="ml-auto font-medium tabular-nums text-foreground">{text}</span>
                        </div>
                      );
                    })}
                    {inlineHints.map((cKey) => {
                      const v = computedValues[cKey];
                      const text = formatSummaryValue(cKey, v);
                      if (text === '—') return null;
                      return (
                        <div key={cKey} className="flex items-center gap-1.5 pl-3 text-xs text-muted-foreground">
                          <span className="text-primary/70">→</span>
                          <span>{summaryLabel(cKey)}</span>
                          <span className="ml-auto font-medium tabular-nums text-foreground">{text}</span>
                        </div>
                      );
                    })}
                  </div>
                );
              };
              return orderedFields.map((item, idx) => {
                if (typeof item === 'string') return renderField(item);
                const cols = item.cols ?? `repeat(${item.row.length}, minmax(0, 1fr))`;
                return (
                  <div key={`row-${idx}`} className="grid gap-3" style={{ gridTemplateColumns: cols }}>
                    {item.row.map(renderField)}
                  </div>
                );
              });
            })()}
            {(computedLayout.aggregates.length > 0 || computedLayout.finalTotal) && (
              <div className="mt-6 pt-4 border-t border-border space-y-1.5">
                {computedLayout.aggregates.length > 0 && (
                  <dl className="space-y-1.5 pb-2">
                    {computedLayout.aggregates.map((k) => {
                      const userVal = (fields as Record<string, unknown>)[k];
                      const computed = computedValues[k];
                      const v = userVal !== undefined && userVal !== null && userVal !== '' ? userVal : computed;
                      return (
                        <div key={k} className="flex justify-between items-baseline gap-3">
                          <dt className="text-sm text-muted-foreground truncate">{summaryLabel(k)}</dt>
                          <dd className="text-sm font-medium tabular-nums whitespace-nowrap">{formatSummaryValue(k, v)}</dd>
                        </div>
                      );
                    })}
                  </dl>
                )}
                {computedLayout.finalTotal && (() => {
                  const k = computedLayout.finalTotal;
                  const userVal = (fields as Record<string, unknown>)[k];
                  const computed = computedValues[k];
                  const v = userVal !== undefined && userVal !== null && userVal !== '' ? userVal : computed;
                  // Innere Border nur wenn aggregates existieren — sonst hätten wir
                  // zwei direkt aufeinanderfolgende Striche (Outer + Inner) mit nur
                  // einer Aggregat-Zeile dazwischen → zu viel visuelles Rauschen.
                  const sep = computedLayout.aggregates.length > 0 ? 'pt-3 border-t border-border' : 'pt-1';
                  return (
                    <div className={`flex justify-between items-baseline gap-3 ${sep}`}>
                      <span className="text-base font-semibold text-foreground">{summaryLabel(k)}</span>
                      <span className="text-lg font-semibold tabular-nums whitespace-nowrap text-foreground">{formatSummaryValue(k, v)}</span>
                    </div>
                  );
                })()}
              </div>
            )}
            {showErrors && missingRequired.length > 0 && (
              <p className="text-xs text-destructive flex items-center gap-1.5" role="alert">
                <IconAlertCircle className="h-3.5 w-3.5 shrink-0" />
                {t('missing_required')}
              </p>
            )}
            {recordId && (
              <div className="pt-2 border-t border-border">
                <AttachmentsSection appId={APP_IDS.RECHNUNGSPOSITIONEN} recordId={recordId} />
              </div>
            )}
          </div>
          {submitError && (
            <div className="flex items-start gap-2 border-t border-destructive/20 bg-destructive/10 px-4 py-2.5 text-sm text-destructive" role="alert">
              <IconAlertCircle className="h-4 w-4 mt-0.5 shrink-0" />
              <span className="min-w-0 break-words">{submitError}</span>
            </div>
          )}
          <DialogFooter className="sticky bottom-0 border-t border-border-subtle bg-card px-4 py-3 gap-2 max-sm:flex-row">
            <Button type="button" variant="outline" onClick={onClose} className="max-sm:h-12 max-sm:flex-1 max-sm:text-base">{t('cancel')}</Button>
            <Button
              type="submit"
              className="max-sm:h-12 max-sm:flex-1 max-sm:text-base"
              disabled={saving || !isDirty || (showErrors && missingRequired.length > 0)}
            >
              {saving ? t('saving') : defaultValues ? t('save') : t('create')}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
    {createRechnungenOpen && (
      <RechnungenDialog
        open={createRechnungenOpen}
        onClose={() => setCreateRechnungenOpen(false)}
        onSubmit={async (newFields) => {
          const result = await LivingAppsService.createRechnungenEntry(newFields as any) as { id?: string };
          if (result?.id) {
            const newRec = { record_id: result.id, fields: newFields } as unknown as Rechnungen;
            setExtraRechnungen(prev => [...prev, newRec]);
            const url = createRecordUrl(APP_IDS.RECHNUNGEN, result.id);
            setFields(prev => ({ ...prev, [createRechnungenField]: url } as any));
          }
          setCreateRechnungenOpen(false);
        }}
        defaultValues={createRechnungenInitial
          ? ({ rechnungsnummer: createRechnungenInitial } as any)
          : undefined}
        kundenList={nestedKundenList ?? []}
      />
    )}
    {createHonigprodukteOpen && (
      <HonigprodukteDialog
        open={createHonigprodukteOpen}
        onClose={() => setCreateHonigprodukteOpen(false)}
        onSubmit={async (newFields) => {
          const result = await LivingAppsService.createHonigprodukteEntry(newFields as any) as { id?: string };
          if (result?.id) {
            const newRec = { record_id: result.id, fields: newFields } as unknown as Honigprodukte;
            setExtraHonigprodukte(prev => [...prev, newRec]);
            const url = createRecordUrl(APP_IDS.HONIGPRODUKTE, result.id);
            setFields(prev => ({ ...prev, [createHonigprodukteField]: url } as any));
          }
          setCreateHonigprodukteOpen(false);
        }}
        defaultValues={createHonigprodukteInitial
          ? ({ bezeichnung: createHonigprodukteInitial } as any)
          : undefined}
      />
    )}
    {createHonigerntenOpen && (
      <HonigerntenDialog
        open={createHonigerntenOpen}
        onClose={() => setCreateHonigerntenOpen(false)}
        onSubmit={async (newFields) => {
          const result = await LivingAppsService.createHonigerntenEntry(newFields as any) as { id?: string };
          if (result?.id) {
            const newRec = { record_id: result.id, fields: newFields } as unknown as Honigernten;
            setExtraHonigernten(prev => [...prev, newRec]);
            const url = createRecordUrl(APP_IDS.HONIGERNTEN, result.id);
            setFields(prev => ({ ...prev, [createHonigerntenField]: url } as any));
          }
          setCreateHonigerntenOpen(false);
        }}
        defaultValues={createHonigerntenInitial
          ? ({ chargennummer: createHonigerntenInitial } as any)
          : undefined}
        standorteList={nestedStandorteList ?? []}
        bienenvoelkerList={nestedBienenvoelkerList ?? []}
      />
    )}
    </>
  );
}