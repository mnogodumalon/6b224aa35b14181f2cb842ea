import type { Honigernten, Standorte, Bienenvoelker, Rechnungspositionen } from '@/types/app';
import { APP_IDS } from '@/types/app';
import { extractRecordId } from '@/services/livingAppsService';
import {
  RecordSection, RecordField, RecordRelation, RecordAttachments,
} from '@/components/widgets/RecordView';
import { t, appLabel, fieldLabel } from '@/i18n';
import { SatelliteSection } from '@/components/SatelliteSection';
import { usePermissions } from '@/lib/permissions';
import { displayNameOf } from '@/lib/journey/rules';

export interface HonigerntenDetailsProps {
  /** Der Record — enriched oder roh; alle Felder werden hier gerendert. */
  record: Honigernten;
  /** N:1-Ziel „Standorte": volle Liste (Hook-Array) — der Block löst Name + Schlüsselfelder selbst auf. */
  standorteList: Standorte[];
  /** Klick auf die Standorte-Relation → overlay.push auf dessen Detail. */
  onOpenStandorte?: (record: Standorte) => void;
  /** N:1-Ziel „Bienenvoelker": volle Liste (Hook-Array) — der Block löst Name + Schlüsselfelder selbst auf. */
  bienenvoelkerList: Bienenvoelker[];
  /** Reserviert — Bienenvoelker ist hier nur über ein Mehrfach-Feld verknüpft (Text-Join, keine Einzel-Relation); Übergabe erlaubt, aber ohne Wirkung. */
  onOpenBienenvoelker?: (record: Bienenvoelker) => void;
  /** 1:N „Rechnungspositionen" (ernte): VOLLE Liste — der Block filtert auf diesen Record. */
  rechnungspositionenList: Rechnungspositionen[];
  /** Zeilen-Klick → overlay.push auf das Rechnungspositionen-Detail (nie der Edit-Dialog). */
  onOpenRechnungspositionen: (record: Rechnungspositionen) => void;
  /** Kontextuelles „+": öffnet den Rechnungspositionen-Dialog mit diesem Record vorgesetzt. */
  onAddRechnungspositionen?: () => void;
}

export function HonigerntenDetails({
  record,
  standorteList,
  onOpenStandorte,
  bienenvoelkerList,
  rechnungspositionenList,
  onOpenRechnungspositionen,
  onAddRechnungspositionen,
}: HonigerntenDetailsProps) {
  // attachments are a write to this record — read-only without the platform right
  const perms = usePermissions();
  const standortTarget = standorteList.find(r => r.record_id === extractRecordId(record.fields.standort));
  return (
    <>
      <RecordSection title={t('details')} cols={2}>
        <RecordField label={fieldLabel('honigernten', 'erntedatum')} value={record.fields.erntedatum} format="date" />
        <RecordField label={fieldLabel('honigernten', 'voelker')} value={Array.isArray(record.fields.voelker) ? record.fields.voelker.map((u: unknown) => bienenvoelkerList.find(t => t.record_id === extractRecordId(u))?.fields.volksbezeichnung ?? '—').join(', ') : null} format="text" />
        <RecordField label={fieldLabel('honigernten', 'honigsorte')} value={record.fields.honigsorte} format="pill" />
        <RecordField label={fieldLabel('honigernten', 'erntemenge_kg')} value={record.fields.erntemenge_kg} format="text" />
        <RecordField label={fieldLabel('honigernten', 'wassergehalt')} value={record.fields.wassergehalt} format="text" />
        <RecordField label={fieldLabel('honigernten', 'chargennummer')} value={record.fields.chargennummer} format="text" />
        <RecordField label={fieldLabel('honigernten', 'bemerkungen')} value={record.fields.bemerkungen} format="longtext" className="md:col-span-2" />
      </RecordSection>

      {/* N:1 — verknüpfte Records: IMMER klickbar, nie eine Text-Sackgasse. */}
      <RecordSection title={t('relations')} cols={1}>
        <RecordRelation
          label={fieldLabel('honigernten', 'standort')}
          name={standortTarget ? (displayNameOf('standorte', standortTarget.fields as Record<string, unknown>) || '—') : '—'}
          meta={[standortTarget?.fields.strasse, standortTarget?.fields.hausnummer].filter(Boolean).join(' · ') || undefined}
          onClick={standortTarget && onOpenStandorte ? () => onOpenStandorte!(standortTarget!) : undefined}
        />
      </RecordSection>

      <SatelliteSection
        title={appLabel('rechnungspositionen')}
        items={rechnungspositionenList.filter(r => extractRecordId(r.fields.ernte) === record.record_id)}
        map={r => ({ name: displayNameOf('rechnungspositionen', r.fields as Record<string, unknown>) || appLabel('rechnungspositionen'), meta: undefined })}
        onOpen={onOpenRechnungspositionen}
        onAdd={onAddRechnungspositionen}
        getKey={r => r.record_id}
      />

      <RecordAttachments appId={APP_IDS.HONIGERNTEN} recordId={record.record_id} readOnly={!perms.canWrite('honigernten')} />
    </>
  );
}
