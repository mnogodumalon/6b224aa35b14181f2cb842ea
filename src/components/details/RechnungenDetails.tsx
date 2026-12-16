import type { Rechnungen, Kunden, Rechnungspositionen } from '@/types/app';
import { APP_IDS } from '@/types/app';
import { extractRecordId } from '@/services/livingAppsService';
import {
  RecordSection, RecordField, RecordRelation, RecordAttachments,
} from '@/components/widgets/RecordView';
import { t, appLabel, fieldLabel } from '@/i18n';
import { SatelliteSection } from '@/components/SatelliteSection';
import { usePermissions } from '@/lib/permissions';
import { displayNameOf } from '@/lib/journey/rules';

export interface RechnungenDetailsProps {
  /** Der Record — enriched oder roh; alle Felder werden hier gerendert. */
  record: Rechnungen;
  /** N:1-Ziel „Kunden": volle Liste (Hook-Array) — der Block löst Name + Schlüsselfelder selbst auf. */
  kundenList: Kunden[];
  /** Klick auf die Kunden-Relation → overlay.push auf dessen Detail. */
  onOpenKunden?: (record: Kunden) => void;
  /** 1:N „Rechnungspositionen" (rechnung): VOLLE Liste — der Block filtert auf diesen Record. */
  rechnungspositionenList: Rechnungspositionen[];
  /** Zeilen-Klick → overlay.push auf das Rechnungspositionen-Detail (nie der Edit-Dialog). */
  onOpenRechnungspositionen: (record: Rechnungspositionen) => void;
  /** Kontextuelles „+": öffnet den Rechnungspositionen-Dialog mit diesem Record vorgesetzt. */
  onAddRechnungspositionen?: () => void;
}

export function RechnungenDetails({
  record,
  kundenList,
  onOpenKunden,
  rechnungspositionenList,
  onOpenRechnungspositionen,
  onAddRechnungspositionen,
}: RechnungenDetailsProps) {
  // attachments are a write to this record — read-only without the platform right
  const perms = usePermissions();
  const kundeTarget = kundenList.find(r => r.record_id === extractRecordId(record.fields.kunde));
  return (
    <>
      <RecordSection title={t('details')} cols={2}>
        <RecordField label={fieldLabel('rechnungen', 'rechnungsdatum')} value={record.fields.rechnungsdatum} format="date" />
        <RecordField label={fieldLabel('rechnungen', 'lieferdatum')} value={record.fields.lieferdatum} format="date" />
        <RecordField label={fieldLabel('rechnungen', 'faelligkeitsdatum')} value={record.fields.faelligkeitsdatum} format="date" />
        <RecordField label={fieldLabel('rechnungen', 'status')} value={record.fields.status} format="pill" />
        <RecordField label={fieldLabel('rechnungen', 'zahlungsdatum')} value={record.fields.zahlungsdatum} format="date" />
        <RecordField label={fieldLabel('rechnungen', 'hinweistext')} value={record.fields.hinweistext} format="longtext" className="md:col-span-2" />
        <RecordField label={fieldLabel('rechnungen', 'rechnungsnummer')} value={record.fields.rechnungsnummer} format="text" />
      </RecordSection>

      {/* N:1 — verknüpfte Records: IMMER klickbar, nie eine Text-Sackgasse. */}
      <RecordSection title={t('relations')} cols={1}>
        <RecordRelation
          label={fieldLabel('rechnungen', 'kunde')}
          name={kundeTarget ? (displayNameOf('kunden', kundeTarget.fields as Record<string, unknown>) || '—') : '—'}
          meta={[kundeTarget?.fields.email, kundeTarget?.fields.telefon].filter(Boolean).join(' · ') || undefined}
          onClick={kundeTarget && onOpenKunden ? () => onOpenKunden!(kundeTarget!) : undefined}
        />
      </RecordSection>

      <SatelliteSection
        title={appLabel('rechnungspositionen')}
        items={rechnungspositionenList.filter(r => extractRecordId(r.fields.rechnung) === record.record_id)}
        map={r => ({ name: displayNameOf('rechnungspositionen', r.fields as Record<string, unknown>) || appLabel('rechnungspositionen'), meta: undefined })}
        onOpen={onOpenRechnungspositionen}
        onAdd={onAddRechnungspositionen}
        getKey={r => r.record_id}
      />

      <RecordAttachments appId={APP_IDS.RECHNUNGEN} recordId={record.record_id} readOnly={!perms.canWrite('rechnungen')} />
    </>
  );
}
