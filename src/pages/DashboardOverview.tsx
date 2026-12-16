import { useMemo, useState } from 'react';
import { addDays, format } from 'date-fns';
import { IconAlertTriangle, IconPlus, IconSend, IconHexagon, IconCash } from '@tabler/icons-react';
import type { DashboardData } from '@/hooks/useDashboardData';
import { useEntityCrud } from '@/components/EntityCrud';
import { flowActionFor, countOf } from '@/config/plan';
import type { EnrichedRechnungen } from '@/types/enriched';
import { LOOKUP_OPTIONS } from '@/types/app';
import { extractRecordId } from '@/services/livingAppsService';
import { formatDate, formatCurrency, lookupKey } from '@/lib/formatters';
import { tx, appLabel } from '@/i18n';
import { useClock, gruss, namen, undoToast } from '@/lib/polish';
import { DashboardGrid } from '@/components/DashboardGrid';
import { HeroBanner } from '@/components/HeroBanner';
import { WorkList } from '@/components/WorkList';
import { StatStrip, StatStripItem } from '@/components/StatCard';
import { KanbanWidget, type KanbanCard } from '@/components/widgets/KanbanWidget';
import { ChartWidget, type ChartRow } from '@/components/widgets/ChartWidget';

type Filter = 'all' | 'offen' | 'woche' | 'entwurf' | 'bezahlt';

interface UmsatzRow { kunde: string; sorte: unknown; net: number }

const ustSatz = (v: unknown): number => {
  const n = parseInt((lookupKey(v) ?? '').replace('ust_', ''), 10);
  return Number.isFinite(n) ? n : 0;
};

export default function DashboardOverview({ data }: { data: DashboardData }) {
  const { honigernten, honigprodukteMap, rechnungspositionen } = data;
  const clock = useClock();
  const today = format(clock, 'yyyy-MM-dd');
  const weekEnd = format(addDays(clock, 7), 'yyyy-MM-dd');
  const [filter, setFilter] = useState<Filter>('all');

  // Footer helper needs the overlay record → the shared advance helper is defined below,
  // the crud footer reads it lazily through this ref-like closure.
  const advanceRef: { current: (r: EnrichedRechnungen) => { label: string; onClick: () => void } | undefined } = useMemo(
    () => ({ current: () => undefined }),
    [],
  );
  const crud = useEntityCrud(data, {
    footer: (top) => (top.type === 'rechnungen' ? advanceRef.current(top.record as EnrichedRechnungen) : undefined),
  });
  const enrichedBienenvoelker = crud.enriched.bienenvoelker;
  const enrichedHonigernten = crud.enriched.honigernten;
  const enrichedRechnungen = crud.enriched.rechnungen;

  // effective status: a sent invoice past its due date counts as overdue
  const effStatus = (r: EnrichedRechnungen): string => {
    const s = lookupKey(r.fields.status) ?? 'entwurf';
    if (s === 'versendet' && r.fields.faelligkeitsdatum && r.fields.faelligkeitsdatum.slice(0, 10) < today) return 'ueberfaellig';
    return s;
  };

  // gross total per invoice from its positions
  const grossById = useMemo(() => {
    const m = new Map<string, number>();
    for (const p of rechnungspositionen) {
      const id = extractRecordId(p.fields.rechnung);
      if (!id) continue;
      const net = (p.fields.menge ?? 0) * (p.fields.einzelpreis_netto ?? 0);
      m.set(id, (m.get(id) ?? 0) + net * (1 + ustSatz(p.fields.umsatzsteuersatz) / 100));
    }
    return m;
  }, [rechnungspositionen]);
  const gross = (r: EnrichedRechnungen) => grossById.get(r.record_id) ?? 0;

  // ONE advance helper: hero, work list and overlay footer share it (writes belong to the flows)
  const advance = (r: EnrichedRechnungen): { label: string; onClick: () => void } | undefined => {
    const s = effStatus(r);
    const target = s === 'entwurf' ? 'versendet' : s === 'versendet' || s === 'ueberfaellig' ? 'bezahlt' : null;
    if (!target) return undefined;
    const go = flowActionFor('rechnungen', 'status', r.record_id, target);
    if (!go) return undefined;
    return { label: target === 'versendet' ? tx('Versenden') : tx('Zahlung erfassen'), onClick: go };
  };
  advanceRef.current = advance;

  const ueberfaellig = enrichedRechnungen
    .filter(r => effStatus(r) === 'ueberfaellig')
    .sort((a, b) => (a.fields.faelligkeitsdatum ?? '').localeCompare(b.fields.faelligkeitsdatum ?? ''));
  const offen = enrichedRechnungen.filter(r => ['versendet', 'ueberfaellig'].includes(effStatus(r)));
  const baldFaellig = enrichedRechnungen
    .filter(r => effStatus(r) === 'versendet' && (r.fields.faelligkeitsdatum ?? '9999').slice(0, 10) <= format(addDays(clock, 14), 'yyyy-MM-dd'))
    .sort((a, b) => (a.fields.faelligkeitsdatum ?? '').localeCompare(b.fields.faelligkeitsdatum ?? ''));
  const woche = offen.filter(r => (r.fields.faelligkeitsdatum ?? '9999').slice(0, 10) <= weekEnd);
  const entwuerfe = enrichedRechnungen.filter(r => effStatus(r) === 'entwurf');
  const jahr = format(clock, 'yyyy');
  const bezahltJahr = enrichedRechnungen.filter(
    r => effStatus(r) === 'bezahlt' && (r.fields.zahlungsdatum ?? r.fields.rechnungsdatum ?? '').startsWith(jahr),
  );
  const sum = (xs: EnrichedRechnungen[]) => xs.reduce((a, r) => a + gross(r), 0);

  const matches = (r: EnrichedRechnungen) => {
    if (filter === 'offen') return offen.includes(r);
    if (filter === 'woche') return woche.includes(r);
    if (filter === 'entwurf') return effStatus(r) === 'entwurf';
    if (filter === 'bezahlt') return effStatus(r) === 'bezahlt';
    return true;
  };

  const statusOptions = LOOKUP_OPTIONS['rechnungen']?.status ?? [];
  const columns = statusOptions.map(o => ({
    key: o.key,
    label: o.label,
    tone: o.key === 'ueberfaellig' ? ('destructive' as const) : o.key === 'bezahlt' ? ('success' as const) : o.key === 'versendet' ? ('primary' as const) : ('default' as const),
  }));
  const cards: KanbanCard[] = enrichedRechnungen
    .filter(matches)
    .sort((a, b) => (a.fields.faelligkeitsdatum ?? '9999').localeCompare(b.fields.faelligkeitsdatum ?? '9999'))
    .map(r => ({
      id: r.record_id,
      column: effStatus(r),
      title: `${r.fields.rechnungsnummer ?? '—'} · ${r.kundeName || '—'}`,
      subtitle: `${formatCurrency(gross(r))} · ${tx('fällig')} ${formatDate(r.fields.faelligkeitsdatum)}`,
      tone: effStatus(r) === 'ueberfaellig' ? 'destructive' : effStatus(r) === 'bezahlt' ? 'success' : 'default',
    }));

  const openRechnung = (id: string) => {
    const r = enrichedRechnungen.find(x => x.record_id === id);
    if (r) crud.rechnungen.openDetail(r);
  };

  // charts
  const umsatzRows = useMemo<ChartRow<UmsatzRow>[]>(() => {
    const byId = new Map(enrichedRechnungen.map(r => [r.record_id, r]));
    const out: ChartRow<UmsatzRow>[] = [];
    for (const p of rechnungspositionen) {
      const rid = extractRecordId(p.fields.rechnung);
      const r = rid ? byId.get(rid) : undefined;
      if (!r) continue;
      const s = lookupKey(r.fields.status);
      if (s === 'entwurf' || s === 'storniert') continue;
      const pid = extractRecordId(p.fields.produkt);
      const prod = pid ? honigprodukteMap.get(pid) : undefined;
      out.push({
        id: `position:${p.record_id}`,
        data: { kunde: r.kundeName || '—', sorte: prod?.fields.honigsorte, net: (p.fields.menge ?? 0) * (p.fields.einzelpreis_netto ?? 0) },
      });
    }
    return out;
  }, [enrichedRechnungen, rechnungspositionen, honigprodukteMap]);
  const ernteRows = useMemo<ChartRow<(typeof enrichedHonigernten)[number]>[]>(
    () => enrichedHonigernten.map(h => ({ id: `honigernte:${h.record_id}`, data: h })),
    [enrichedHonigernten],
  );
  const volkRows = useMemo<ChartRow<(typeof enrichedBienenvoelker)[number]>[]>(
    () => enrichedBienenvoelker.filter(v => lookupKey(v.fields.status) === 'aktiv').map(v => ({ id: `volk:${v.record_id}`, data: v })),
    [enrichedBienenvoelker],
  );

  const letzteErnten = [...enrichedHonigernten]
    .sort((a, b) => (b.fields.erntedatum ?? '').localeCompare(a.fields.erntedatum ?? ''))
    .slice(0, 5);

  // header context line — names in every branch
  const letzte = letzteErnten[0];
  const kontext = ueberfaellig.length > 0
    ? tx`${namen(ueberfaellig.map(r => r.kundeName))} — Zahlung überfällig.`
    : offen.length > 0
      ? tx`${namen(offen.map(r => r.kundeName))} — Rechnungen noch offen.`
      : letzte
        ? tx`Zuletzt geerntet: ${letzte.fields.honigsorte?.label ?? '—'} (${letzte.fields.chargennummer ?? '—'}).`
        : tx`Leg los: erfasse deine erste Honigernte oder schreibe eine Rechnung.`;

  const heroAction = ueberfaellig[0] ? advance(ueberfaellig[0]) : undefined;

  const linkBtn = 'inline-flex items-center gap-1.5 min-h-9 rounded-lg border border-border bg-card px-3 py-1.5 text-sm font-medium hover:bg-muted transition-colors';

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0">
          <h1 className="text-2xl font-semibold tracking-tight truncate">{gruss(clock)}</h1>
          <p className="text-sm text-muted-foreground">{kontext}</p>
        </div>
        <div className="flex flex-wrap gap-2">
          {crud.rechnungen.canWrite && (
            <button
              type="button"
              className="inline-flex items-center gap-1.5 min-h-9 rounded-lg bg-primary px-3 py-1.5 text-sm font-medium text-primary-foreground hover:opacity-90 transition-opacity"
              onClick={() => crud.rechnungen.openCreate({ status: 'entwurf', rechnungsdatum: today })}
            >
              <IconPlus size={16} className="shrink-0" />
              {tx('Neue Rechnung')}
            </button>
          )}
          <a href="#/intents/honigernte-erfassen" className={linkBtn}>
            <IconHexagon size={16} className="shrink-0" />
            {tx('Honigernte erfassen')}
          </a>
          <a href="#/intents/rechnung-versenden" className={linkBtn}>
            <IconSend size={16} className="shrink-0" />
            {tx('Rechnung versenden')}
          </a>
          <a href="#/intents/zahlung-erfassen" className={linkBtn}>
            <IconCash size={16} className="shrink-0" />
            {tx('Zahlung erfassen')}
          </a>
        </div>
      </div>

      <DashboardGrid
        variant="wide"
        hero={
          ueberfaellig.length > 0 ? (
            <HeroBanner
              icon={<IconAlertTriangle size={18} />}
              action={heroAction
                ? { label: heroAction.label, onClick: heroAction.onClick }
                : { label: tx('Überfällige zeigen'), onClick: () => setFilter('offen') }}
            >
              <b>{namen(ueberfaellig.map(r => r.kundeName))}</b>{' '}
              {tx`— ${countOf('rechnungen', ueberfaellig.length, appLabel('rechnungen'))} überfällig, zusammen ${formatCurrency(sum(ueberfaellig))}. Älteste Fälligkeit: ${formatDate(ueberfaellig[0].fields.faelligkeitsdatum)}.`}
            </HeroBanner>
          ) : undefined
        }
        kpis={
          <StatStrip>
            <StatStripItem
              title={tx('Offene Forderungen')}
              value={formatCurrency(sum(offen))}
              onClick={() => setFilter(f => (f === 'offen' ? 'all' : 'offen'))}
              active={filter === 'offen'}
            />
            <StatStripItem
              title={tx('Fällig in 7 Tagen')}
              value={formatCurrency(sum(woche))}
              tone={woche.length > 0 ? 'warning' : 'default'}
              onClick={() => setFilter(f => (f === 'woche' ? 'all' : 'woche'))}
              active={filter === 'woche'}
            />
            <StatStripItem
              title={tx('Noch zu versenden')}
              value={entwuerfe.length}
              onClick={() => setFilter(f => (f === 'entwurf' ? 'all' : 'entwurf'))}
              active={filter === 'entwurf'}
            />
            <StatStripItem
              title={tx`Bezahlt ${jahr}`}
              value={formatCurrency(sum(bezahltJahr))}
              tone="success"
              onClick={() => setFilter(f => (f === 'bezahlt' ? 'all' : 'bezahlt'))}
              active={filter === 'bezahlt'}
            />
          </StatStrip>
        }
        primary={
          <KanbanWidget
            cards={cards}
            columns={columns}
            defaultCollapsed={['storniert']}
            onCardClick={c => openRechnung(c.id)}
            onCardMove={(id, col) => {
              // status changes belong to the flows (they record who and when)
              const r = enrichedRechnungen.find(x => x.record_id === id);
              if (!r) return undefined;
              const target = col === 'versendet' || col === 'bezahlt' ? col : null;
              const go = target ? flowActionFor('rechnungen', 'status', id, target) : null;
              if (go) {
                go();
                undoToast(tx`${r.fields.rechnungsnummer ?? ''} — Ablauf gestartet`);
                return undefined;
              }
              return tx('Den Status änderst du über den passenden Ablauf — er öffnet sich jetzt.');
            }}
            onAddCard={crud.rechnungen.canWrite ? col => crud.rechnungen.openCreate({ status: col, rechnungsdatum: today }) : undefined}
          />
        }
        aside={
          <>
            <WorkList
              title={tx('Bald fällig')}
              items={baldFaellig.map(r => {
                const a = advance(r);
                return {
                  id: r.record_id,
                  title: `${r.kundeName || '—'} · ${formatCurrency(gross(r))}`,
                  secondLine: (
                    <>
                      <span className="font-medium text-amber-600">{tx('Versendet')}</span>
                      <span className="text-muted-foreground"> · {tx('fällig')} {formatDate(r.fields.faelligkeitsdatum)}</span>
                    </>
                  ),
                  action: a,
                };
              })}
              onItemClick={openRechnung}
              empty={{ text: tx('Keine Zahlung in den nächsten 14 Tagen fällig.') }}
            />
            <WorkList
              title={tx('Zuletzt geerntet')}
              items={letzteErnten.map(h => ({
                id: h.record_id,
                title: `${h.fields.honigsorte?.label ?? '—'} · ${h.fields.chargennummer ?? '—'}`,
                secondLine: (
                  <span className="text-muted-foreground">
                    {formatDate(h.fields.erntedatum)} · {h.fields.erntemenge_kg ?? 0} {tx('kg')}{h.standortName ? ` · ${h.standortName}` : ''}
                  </span>
                ),
              }))}
              onItemClick={id => {
                const h = enrichedHonigernten.find(x => x.record_id === id);
                if (h) crud.honigernten.openDetail(h);
              }}
              empty={{ text: tx('Noch keine Ernte erfasst.'), action: { label: tx('Honigernte erfassen'), onClick: () => { window.location.hash = '#/intents/honigernte-erfassen'; } } }}
            />
          </>
        }
      />

      <div className="grid gap-6 md:grid-cols-2 xl:grid-cols-4">
        <ChartWidget<UmsatzRow>
          title={tx('Umsatz je Kunde')}
          rows={umsatzRows}
          dimension={{ kind: 'category', accessor: r => r.data.kunde, label: tx('Kunde') }}
          measure={{ aggregate: 'sum', label: tx('Umsatz netto'), value: r => r.data.net, format: 'currency' }}
        />
        <ChartWidget<UmsatzRow>
          title={tx('Umsatz je Honigsorte')}
          rows={umsatzRows}
          dimension={{ kind: 'category', accessor: r => r.data.sorte, label: tx('Honigsorte') }}
          measure={{ aggregate: 'sum', label: tx('Umsatz netto'), value: r => r.data.net, format: 'currency' }}
        />
        <ChartWidget<(typeof enrichedHonigernten)[number]>
          title={tx('Erntemenge je Honigsorte')}
          rows={ernteRows}
          dimension={{ kind: 'category', accessor: r => r.data.fields.honigsorte, label: tx('Honigsorte') }}
          measure={{ aggregate: 'sum', label: tx('Erntemenge (kg)'), value: r => r.data.fields.erntemenge_kg ?? null, format: 'number' }}
        />
        <ChartWidget<(typeof enrichedBienenvoelker)[number]>
          title={tx('Aktive Völker je Standort')}
          rows={volkRows}
          dimension={{ kind: 'category', accessor: r => r.data.standortName || null, label: tx('Standort') }}
        />
      </div>
      {crud.surfaces}
    </div>
  );
}
