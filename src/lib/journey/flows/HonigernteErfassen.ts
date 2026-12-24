/**
 * useHonigernteErfassenFlow — the plumbing of the flow « Honigernte erfassen », generated from the plan.
 *
 * Writes `honigernten`: asks `voelker`, `standort`, `erntedatum`, `honigsorte`, `bemerkungen`, `wassergehalt`, `chargennummer`, `erntemenge_kg`.
 * The hook OWNS: the form(s) with exactly these fields and the plan's required
 * ingredients, one record search per picked field (columns and filter from
 * the plan), and the submit plan with its fixed and derived values. A page
 * that only calls `flow.submit.run()` cannot write a field the plan does not
 * know — there is no way to spell it.
 *
 * YOU decide what a person notices, through the options:
 *   steps     which wizard step asks which field (default: one step per pick,
 *             then one for the typed fields, then "Prüfen" = step 4)
 *   items     how a search hit is displayed per pick (title, subtitle, status …)
 *   initial   prefills for typed fields
 *   messages  the sentence for an empty required field, per field
 *
 *   const flow = useHonigernteErfassenFlow({
 *     steps: { voelker: 1, standort: 2, erntedatum: 3, honigsorte: 3, bemerkungen: 3, wassergehalt: 3, chargennummer: 3, erntemenge_kg: 3 },
 *     items: { voelker: r => ({ id: r.id, title: fieldText(r, 'volksbezeichnung') }) },
 *   });
 *   <IntentWizardShell forms={flow.forms} draftKey={flow.draftKey} …>
 *     <EntitySelectStep {...flow.picks.voelker.select} {...flow.pickMany('voelker')} />
 *     <EntitySelectStep {...flow.picks.standort.select} {...flow.pick('standort')} />
 *     <Bound form={flow.forms.honigernten} name="erntedatum" />
 *     <Bound form={flow.forms.honigernten} name="honigsorte" />
 *     <Bound form={flow.forms.honigernten} name="bemerkungen" />
 *     <Bound form={flow.forms.honigernten} name="wassergehalt" />
 *     <Bound form={flow.forms.honigernten} name="chargennummer" />
 *     <Bound form={flow.forms.honigernten} name="erntemenge_kg" />
 *     <StepNav onNext={() => flow.validateStep(n)} />
 *     {!flow.submit.done && <SummaryStep forms={flow.formList} submit={flow.submit} />}
 *     {flow.submit.result && <SuccessStep result={flow.submit.result} forms={flow.formList} submit={flow.submit} />}
 *   </IntentWizardShell>
 */
import { replaceRoute, routeHash } from '@/lib/host';
import { useEffect, useRef, useState } from 'react';
import { JOURNEY_RESET_EVENT, readJourneyExtra, writeJourneyExtra } from '@/lib/journey/draft';
import { DOOR_PARENTS, nounOne } from '@/config/plan';
import { syncDoorsAfterWrite } from '@/lib/publicDoors';
import {
  useStepForm, useJourneySubmit, useRecordSearch,
  fieldText, fieldLookup, fieldLookups, fieldNumber, fieldDate, fieldRef,
  todayIso, nowIso, isEmptyValue, policyFixedValue, withPickPolicy, usePolicyVersion,  type StepForm, type JourneyRecord, type RefContext, type SelectItemLike, type FormValues, type PlanStep, type PlanContext,} from '@/lib/journey';
import { servicePort } from '@/services/journeyPort';
import { readOnly } from '@/lib/journey/port';
import { pickHint, whereSentence, type PickWhere } from '@/lib/journey/policy';
import { labelOf, optionsOf, type EntityKey } from '@/lib/journey/rules';
import { entityLabel } from '@/lib/journey/rules';

export type HonigernteErfassenFieldKey = 'bemerkungen' | 'chargennummer' | 'erntedatum' | 'erntemenge_kg' | 'honigsorte' | 'standort' | 'voelker' | 'wassergehalt';

export interface HonigernteErfassenForms {
  honigernten: StepForm<'honigernten'>;
}

// Alias so the option generics stay readable.
type Key = HonigernteErfassenFieldKey;

export interface HonigernteErfassenFlowOptions {
  /** field → wizard step that asks it; drives „Ändern“ links and answer chips. */
  steps?: Partial<Record<Key, number>>;
  initial?: Partial<Record<Key, unknown>>;
  messages?: Partial<Record<Key, string>>;
  /** How a search hit reads — the card's title/subtitle/status per pick. */
  items?: {
    voelker?: (record: JourneyRecord, ctx: RefContext) => SelectItemLike;
    standort?: (record: JourneyRecord, ctx: RefContext) => SelectItemLike;
  };
  /** A page-side narrowing per pick, on top of the plan's filter (J-3): the
   *  questions of the picked event, the open ones — `r => fieldRef(r, 'veranstaltung') === eventId`.
   *  It may read the page's state: the loaded records are narrowed again on every render. */
  where?: {
    voelker?: (record: JourneyRecord) => boolean;
    standort?: (record: JourneyRecord) => boolean;
  };
  /** The plan's checks BEFORE the write (custom-block spec, step 2: they had no way into the send — the page may
   *  not call useJourneySubmit next to its hook): fresh reads, the sentence that refuses, or null. */
  check?: (ctx: PlanContext) => Promise<string | null | undefined> | string | null | undefined;
}

const DEFAULT_STEPS: Record<string, number> = {"bemerkungen": 3, "chargennummer": 3, "erntedatum": 3, "erntemenge_kg": 3, "honigsorte": 3, "standort": 2, "voelker": 1, "wassergehalt": 3};
/** The door a page of this flow reads through — one stable object, no write on it. */
const flowReadPort = readOnly(servicePort);

export const HONIGERNTEERFASSEN_REVIEW_STEP = 4;

function fromPick<T>(pick: { recordOf(id: string): JourneyRecord | undefined }, form: StepForm, field: string, read: (r: JourneyRecord) => T): T | undefined {
  const id = form.get(field);
  const rec = typeof id === 'string' && id ? pick.recordOf(id) : undefined;
  return rec ? read(rec) : undefined;
}
// local calendar day — the ISO-string of a Date is UTC and flips the date in the evening (J-7)
function isoDaysFromToday(days: number): string {
  const d = new Date();
  d.setDate(d.getDate() + days);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

// Returns T, not Partial<T>: a Record's index signature is already "maybe
// absent", and Partial<Record<string, string>> does not assign to the
// Record<string, string> useStepForm wants (tsc, live 23.09.2026 — eight
// errors, one per hook, caught only in the sandbox build).
function only<T extends Record<string, unknown>>(obj: T | undefined, keys: string[]): T | undefined {
  if (!obj) return undefined;
  const out: Record<string, unknown> = {};
  for (const k of keys) if (k in obj) out[k] = obj[k];
  return out as T;
}

function hasValues(form: StepForm, keys: readonly string[] = form.keys): boolean {
  return keys.some(k => !isEmptyValue(form.values[k]));
}

export function useHonigernteErfassenFlow(options: HonigernteErfassenFlowOptions = {}) {
  const steps = { ...DEFAULT_STEPS, ...(options.steps ?? {}) } as Record<string, number>;
  const honigernten = useStepForm('honigernten', {
    fields: ["voelker", "standort", "erntedatum", "honigsorte", "bemerkungen", "wassergehalt", "chargennummer", "erntemenge_kg"],
    steps: only(steps, ["voelker", "standort", "erntedatum", "honigsorte", "bemerkungen", "wassergehalt", "chargennummer", "erntemenge_kg"]) as Record<string, number>,
    initial: only(options.initial as FormValues | undefined, ["voelker", "standort", "erntedatum", "honigsorte", "bemerkungen", "wassergehalt", "chargennummer", "erntemenge_kg"]),
    messages: only(options.messages as Record<string, string> | undefined, ["voelker", "standort", "erntedatum", "honigsorte", "bemerkungen", "wassergehalt", "chargennummer", "erntemenge_kg"]),
  });
  const forms: HonigernteErfassenForms = { honigernten };
  // the editor of a list is not a record of its own: the review and the success
  // page read the entries (PlanStep.review), never the half-filled editor
  const formList: StepForm[] = [honigernten];
  // The owner's rules after the build (intent-policies.json): a fixed value
  // for a field this flow sets itself, a narrower or wider pick — read at
  // render time, so a change works on the running application.
  usePolicyVersion();
  const searches = {
    voelker: useRecordSearch(servicePort, 'bienenvoelker', withPickPolicy('voelker', {
      searchFields: ["volksbezeichnung", "stocknummer"] as never,
      filter: "r.v_status != 'aufgeloest'",
      where: (r: JourneyRecord) => ((fieldLookup(r, "status")?.key ?? null) !== "aufgeloest") && (options.where?.voelker?.(r) ?? true),
      toItem: options.items?.voelker as never,
      claim: 'honigernten.voelker',
    })),
    standort: useRecordSearch(servicePort, 'standorte', withPickPolicy('standort', {
      searchFields: ["bezeichnung", "ort"] as never,
      where: options.where?.standort,
      toItem: options.items?.standort as never,
      claim: 'honigernten.standort',
    })),
  };
  // Whether a pick offers „Neu anlegen“ is the plan's call: off for the record
  // this flow changes, for multi picks, for a catalogue entity and for an
  // entity with its own flow. The page spreads `.select` and writes no `create=`.
  // what the person sees under the search field: the rule that narrows the
  // pick (the owner's, else the plan's) — and the link that changes it
  const hintFor = (key: string, entity: EntityKey, planned: PickWhere | null) => pickHint(key, planned,
    w => whereSentence(w, f => labelOf(entity, f), (f, v) => optionsOf(entity, f).find(o => o.key === String(v))?.label ?? String(v)),
    `#/verwaltung/anwendung?line=intent:honigernte-erfassen:read:${entity}`);
  const picks = {
    voelker: { ...searches.voelker, select: { ...searches.voelker.select, create: false as boolean, hint: hintFor('voelker', 'bienenvoelker', {"conditions": [{"field": "status", "op": "ne", "value": "aufgeloest"}], "mode": "all"} as PickWhere | null) } },
    standort: { ...searches.standort, select: { ...searches.standort.select, create: false as boolean, hint: hintFor('standort', 'standorte', null as PickWhere | null) } },
  };

  const plan: PlanStep[] = [
    {
      key: 'honigernten', entity: 'honigernten', form: honigernten, label: nounOne('honigernten', entityLabel('honigernten')), primary: true,    },
  ];

  const submit = useJourneySubmit(servicePort, plan, { draftKey: 'honigernte-erfassen', ...(options.check ? { check: options.check } : {}), onSuccess: (r) => {
    // EF-51: a created or changed parent record keeps its pair of doors in step (made, closed, reopened)
    for (const [k, rec] of Object.entries(r.records)) {
      const ent = plan.find(s => s.key === k)?.entity;
      if (ent && Object.values(DOOR_PARENTS).some(d => d.entity === ent)) void syncDoorsAfterWrite(ent, rec.id, rec.fields);
    }
  } });

  // A typed field the plan prefills from the picked record (`user:from_pick`),
  // still the person's to change: filled once, only while empty (PV-12)
  const prefillFrom = (pickKey: string, rec: JourneyRecord) => {
    void pickKey; void rec;
  };

  // Opened with `?<field>=<value>` for a field this flow asks — a dashboard
  // link that pre-picks the event, a form that hands the question on (J-2):
  // a typed field takes the value while it is empty (a draft wins), a pick
  // loads the record, takes it into the pick and selects it WITH its name.
  // `initial` with a bare record id gets its name the same way.
  const [linkedParams] = useState(() => new URLSearchParams(routeHash().split('?')[1] ?? ''));
  useEffect(() => {
    let on = true;
    const coerce = (form: StepForm, key: string, raw: string): unknown => {
      const kind = form.rules[key]?.kind;
      if (kind === 'number') { const n = Number(raw); return Number.isFinite(n) ? n : raw; }
      if (kind === 'bool') return raw === 'true' || raw === '1' || raw === 'ja';
      return raw;
    };
    { const v = linkedParams.get('erntedatum'); if (v !== null && isEmptyValue(honigernten.get('erntedatum'))) (honigernten.set as (k: string, v: unknown) => void)('erntedatum', coerce(honigernten, 'erntedatum', v)); }
    { const v = linkedParams.get('honigsorte'); if (v !== null && isEmptyValue(honigernten.get('honigsorte'))) (honigernten.set as (k: string, v: unknown) => void)('honigsorte', coerce(honigernten, 'honigsorte', v)); }
    { const v = linkedParams.get('bemerkungen'); if (v !== null && isEmptyValue(honigernten.get('bemerkungen'))) (honigernten.set as (k: string, v: unknown) => void)('bemerkungen', coerce(honigernten, 'bemerkungen', v)); }
    { const v = linkedParams.get('wassergehalt'); if (v !== null && isEmptyValue(honigernten.get('wassergehalt'))) (honigernten.set as (k: string, v: unknown) => void)('wassergehalt', coerce(honigernten, 'wassergehalt', v)); }
    { const v = linkedParams.get('chargennummer'); if (v !== null && isEmptyValue(honigernten.get('chargennummer'))) (honigernten.set as (k: string, v: unknown) => void)('chargennummer', coerce(honigernten, 'chargennummer', v)); }
    { const v = linkedParams.get('erntemenge_kg'); if (v !== null && isEmptyValue(honigernten.get('erntemenge_kg'))) (honigernten.set as (k: string, v: unknown) => void)('erntemenge_kg', coerce(honigernten, 'erntemenge_kg', v)); }
    {
      const cur = forms.honigernten.get('voelker');
      const fromLink = linkedParams.get('voelker');
      const unnamed = typeof cur === 'string' && cur !== '' && !forms.honigernten.labels[cur] ? cur : null;
      const id = fromLink && isEmptyValue(cur) ? fromLink : unnamed;
      if (id) void servicePort.get('bienenvoelker', id).then(rec => {
        if (!on || !rec) return;
        picks.voelker.adopt(rec);
        const name = picks.voelker.labelOf(rec.id) ?? rec.id;
        forms.honigernten.remember(rec.id, name);
        (forms.honigernten.set as (k: string, v: unknown, l?: string) => void)('voelker', [rec.id], name);
      }).catch(() => undefined);
    }
    {
      const cur = forms.honigernten.get('standort');
      const fromLink = linkedParams.get('standort');
      const unnamed = typeof cur === 'string' && cur !== '' && !forms.honigernten.labels[cur] ? cur : null;
      const id = fromLink && isEmptyValue(cur) ? fromLink : unnamed;
      if (id) void servicePort.get('standorte', id).then(rec => {
        if (!on || !rec) return;
        picks.standort.adopt(rec);
        const name = picks.standort.labelOf(rec.id) ?? rec.id;
        (forms.honigernten.set as (k: string, v: unknown, l?: string) => void)('standort', rec.id, name);
        prefillFrom('standort', rec);
      }).catch(() => undefined);
    }
    return () => { on = false; };
    // eslint-disable-next-line react-hooks/exhaustive-deps -- once per link
  }, []);

  /** Props for a single-record pick step: {...flow.picks.x.select} {...flow.pick('x')} */
  const pick = (field: HonigernteErfassenFieldKey) => {
    const owner = formList.find(f => f.keys.includes(field)) ?? formList[0];
    const search = (picks as Record<string, { labelOf(id: string): string | undefined; recordOf?(id: string): JourneyRecord | undefined }>)[field];
    return {
      selectedId: (typeof owner.get(field) === 'string' ? (owner.get(field) as string) : null) || null,
      // `field as never` collapsed the conditional SetArgs<E, never> to never and
      // no argument was assignable any more (tsc, live 23.09.2026); widen `set`
      // itself instead — the label stays a required third argument.
      onSelect: (id: string) => {
        (owner.set as (k: string, v: unknown, l?: string) => void)(field, id, search?.labelOf(id));
        const rec = search?.recordOf?.(id);
        if (rec) prefillFrom(field, rec);
      },
    };
  };
  /** Props for a multi-record pick step: {...flow.picks.x.select} {...flow.pickMany('x')} */
  const pickMany = (field: HonigernteErfassenFieldKey) => {
    const owner = formList.find(f => f.keys.includes(field)) ?? formList[0];
    const search = (picks as Record<string, { labelOf(id: string): string | undefined }>)[field];
    return owner.records(field, id => search?.labelOf(id));
  };
  /** Validate every field the wizard asks in step `n` — for StepNav.onNext. */
  const validateStep = (n: number): boolean =>
    formList.every(f => f.validate(f.keys.filter(k => steps[k] === n)));
  // What this hook keeps of ONE journey besides the forms: the records it changes, the list entries.
  // It ends with the journey — on `reset()`, on „Verwerfen“ in the shell, on „Weitere anlegen“ on the
  // success card (the runner tells: JOURNEY_RESET_EVENT). Left behind, the next run changed the record
  // of the last one (24.12.2026).
  const forgetOwn = () => { };
  const forgetOwnRef = useRef(forgetOwn);
  forgetOwnRef.current = forgetOwn;
  useEffect(() => {
    const heard = (e: Event) => { if ((e as CustomEvent<string | null>).detail === 'honigernte-erfassen') forgetOwnRef.current(); };
    window.addEventListener(JOURNEY_RESET_EVENT, heard);
    return () => window.removeEventListener(JOURNEY_RESET_EVENT, heard);
  }, []);
  const reset = () => { formList.forEach(f => f.reset()); submit.reset(); };

  return {
    slug: 'honigernte-erfassen' as const,
    draftKey: 'honigernte-erfassen' as const,    entity: 'honigernten' as const,
    form: honigernten,
    forms, formList, picks, submit, steps,    reviewStep: HONIGERNTEERFASSEN_REVIEW_STEP,
    pick, pickMany, validateStep, reset,    // the door the hook reads through — for what it does not own: availability
    // (useOccupancy(flow.port, …)), a count (useRecordCount(flow.port, …)). A page
    // importing servicePort next to the hook fails gate 3 (fewo 05.10.2026: the
    // gate taught useOccupancy(servicePort, …) and forbade servicePort at once)
    // READ ONLY (list, count, get): the hook's submit plan is the one way this flow
    // writes — `flow.port.create` / `.update` do not exist, in the type or at runtime.
    port: flowReadPort,
  };
}

export type HonigernteErfassenFlow = ReturnType<typeof useHonigernteErfassenFlow>;
