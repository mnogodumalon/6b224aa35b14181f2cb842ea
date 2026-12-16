import type { Rechnungspositionen, Rechnungen, Honigprodukte, Honigernten } from '@/types/app';
import { APP_IDS } from '@/types/app';
import { extractRecordId } from '@/services/livingAppsService';
import {
  RecordSection, RecordField, RecordRelation, RecordAttachments,
} from '@/components/widgets/RecordView';
import { t, appLabel, fieldLabel } from '@/i18n';
import { usePermissions } from '@/lib/permissions';
import { displayNameOf } from '@/lib/journey/rules';

export interface RechnungspositionenDetailsProps {
  /** Der Record — enriched oder roh; alle Felder werden hier gerendert. */
  record: Rechnungspositionen;
  /** N:1-Ziel „Rechnungen": volle Liste (Hook-Array) — der Block löst Name + Schlüsselfelder selbst auf. */
  rechnungenList: Rechnungen[];
  /** Klick auf die Rechnungen-Relation → overlay.push auf dessen Detail. */
  onOpenRechnungen?: (record: Rechnungen) => void;
  /** N:1-Ziel „Honigprodukte": volle Liste (Hook-Array) — der Block löst Name + Schlüsselfelder selbst auf. */
  honigprodukteList: Honigprodukte[];
  /** Klick auf die Honigprodukte-Relation → overlay.push auf dessen Detail. */
  onOpenHonigprodukte?: (record: Honigprodukte) => void;
  /** N:1-Ziel „Honigernten": volle Liste (Hook-Array) — der Block löst Name + Schlüsselfelder selbst auf. */
  honigerntenList: Honigernten[];
  /** Klick auf die Honigernten-Relation → overlay.push auf dessen Detail. */
  onOpenHonigernten?: (record: Honigernten) => void;
}

export function RechnungspositionenDetails({
  record,
  rechnungenList,
  onOpenRechnungen,
  honigprodukteList,
  onOpenHonigprodukte,
  honigerntenList,
  onOpenHonigernten,
}: RechnungspositionenDetailsProps) {
  // attachments are a write to this record — read-only without the platform right
  const perms = usePermissions();
  const rechnungTarget = rechnungenList.find(r => r.record_id === extractRecordId(record.fields.rechnung));
  const produktTarget = honigprodukteList.find(r => r.record_id === extractRecordId(record.fields.produkt));
  const ernteTarget = honigerntenList.find(r => r.record_id === extractRecordId(record.fields.ernte));
  return (
    <>
      <RecordSection title={t('details')} cols={2}>
        <RecordField label={fieldLabel('rechnungspositionen', 'positionsbeschreibung')} value={record.fields.positionsbeschreibung} format="text" />
        <RecordField label={fieldLabel('rechnungspositionen', 'menge')} value={record.fields.menge} format="text" />
        <RecordField label={fieldLabel('rechnungspositionen', 'einzelpreis_netto')} value={record.fields.einzelpreis_netto} format="text" />
        <RecordField label={fieldLabel('rechnungspositionen', 'umsatzsteuersatz')} value={record.fields.umsatzsteuersatz} format="pill" />
      </RecordSection>

      {/* N:1 — verknüpfte Records: IMMER klickbar, nie eine Text-Sackgasse. */}
      <RecordSection title={t('relations')} cols={2}>
        <RecordRelation
          label={fieldLabel('rechnungspositionen', 'rechnung')}
          name={rechnungTarget ? (displayNameOf('rechnungen', rechnungTarget.fields as Record<string, unknown>) || '—') : '—'}
          meta={undefined}
          onClick={rechnungTarget && onOpenRechnungen ? () => onOpenRechnungen!(rechnungTarget!) : undefined}
        />
        <RecordRelation
          label={fieldLabel('rechnungspositionen', 'produkt')}
          name={produktTarget ? (displayNameOf('honigprodukte', produktTarget.fields as Record<string, unknown>) || '—') : '—'}
          meta={[produktTarget?.fields.artikelnummer].filter(Boolean).join(' · ') || undefined}
          onClick={produktTarget && onOpenHonigprodukte ? () => onOpenHonigprodukte!(produktTarget!) : undefined}
        />
        <RecordRelation
          label={fieldLabel('rechnungspositionen', 'ernte')}
          name={ernteTarget ? (displayNameOf('honigernten', ernteTarget.fields as Record<string, unknown>) || '—') : '—'}
          meta={undefined}
          onClick={ernteTarget && onOpenHonigernten ? () => onOpenHonigernten!(ernteTarget!) : undefined}
        />
      </RecordSection>

      <RecordAttachments appId={APP_IDS.RECHNUNGSPOSITIONEN} recordId={record.record_id} readOnly={!perms.canWrite('rechnungspositionen')} />
    </>
  );
}
