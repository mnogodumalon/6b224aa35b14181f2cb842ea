import type { Bienenvoelker, Standorte, Honigernten } from '@/types/app';
import { APP_IDS } from '@/types/app';
import { extractRecordId } from '@/services/livingAppsService';
import {
  RecordSection, RecordField, RecordRelation, RecordAttachments,
} from '@/components/widgets/RecordView';
import { t, appLabel, fieldLabel } from '@/i18n';
import { SatelliteSection } from '@/components/SatelliteSection';
import { usePermissions } from '@/lib/permissions';
import { displayNameOf, displayPart } from '@/lib/journey/rules';

export interface BienenvoelkerDetailsProps {
  /** Der Record — enriched oder roh; alle Felder werden hier gerendert. */
  record: Bienenvoelker;
  /** N:1-Ziel „Standorte": volle Liste (Hook-Array) — der Block löst Name + Schlüsselfelder selbst auf. */
  standorteList: Standorte[];
  /** Klick auf die Standorte-Relation → overlay.push auf dessen Detail. */
  onOpenStandorte?: (record: Standorte) => void;
  /** 1:N „Honigernten" (voelker): VOLLE Liste — der Block filtert auf diesen Record. */
  honigerntenList: Honigernten[];
  /** Zeilen-Klick → overlay.push auf das Honigernten-Detail (nie der Edit-Dialog). */
  onOpenHonigernten: (record: Honigernten) => void;
  /** Kontextuelles „+": öffnet den Honigernten-Dialog mit diesem Record vorgesetzt. */
  onAddHonigernten?: () => void;
  /** „Vorhandene wählen": Listenfeld-Rückbezug — hängt diesen Record an einen bestehenden Honigernten-Datensatz. */
  onPickHonigernten?: () => void;
}

export function BienenvoelkerDetails({
  record,
  standorteList,
  onOpenStandorte,
  honigerntenList,
  onOpenHonigernten,
  onAddHonigernten,
  onPickHonigernten,
}: BienenvoelkerDetailsProps) {
  // attachments are a write to this record — read-only without the platform right
  const perms = usePermissions();
  const standortTarget = standorteList.find(r => r.record_id === extractRecordId(record.fields.standort));
  return (
    <>
      <RecordSection title={t('details')} cols={2}>
        <RecordField label={fieldLabel('bienenvoelker', 'volksbezeichnung')} value={record.fields.volksbezeichnung} format="text" />
        <RecordField label={fieldLabel('bienenvoelker', 'stocknummer')} value={record.fields.stocknummer} format="text" />
        <RecordField label={fieldLabel('bienenvoelker', 'bienenrasse')} value={record.fields.bienenrasse} format="pill" />
        <RecordField label={fieldLabel('bienenvoelker', 'koenigin_baujahr')} value={record.fields.koenigin_baujahr} format="text" />
        <RecordField label={fieldLabel('bienenvoelker', 'status')} value={record.fields.status} format="pill" />
        <RecordField label={fieldLabel('bienenvoelker', 'bemerkungen')} value={record.fields.bemerkungen} format="longtext" className="md:col-span-2" />
      </RecordSection>

      {/* N:1 — verknüpfte Records: IMMER klickbar, nie eine Text-Sackgasse. */}
      <RecordSection title={t('relations')} cols={1}>
        <RecordRelation
          label={fieldLabel('bienenvoelker', 'standort')}
          name={standortTarget ? (displayNameOf('standorte', standortTarget.fields as Record<string, unknown>) || '—') : '—'}
          meta={[standortTarget?.fields.strasse, standortTarget?.fields.hausnummer].filter(Boolean).join(' · ') || undefined}
          onClick={standortTarget && onOpenStandorte ? () => onOpenStandorte!(standortTarget!) : undefined}
        />
      </RecordSection>

      <SatelliteSection
        title={appLabel('honigernten')}
        items={honigerntenList.filter(r => Array.isArray(r.fields.voelker) && r.fields.voelker.some((u: unknown) => extractRecordId(u) === record.record_id))}
        map={r => ({ name: displayNameOf('honigernten', r.fields as Record<string, unknown>) || appLabel('honigernten'), meta: displayPart(r.fields.erntedatum) })}
        onOpen={onOpenHonigernten}
        onAdd={onAddHonigernten}
        onPick={onPickHonigernten}
        getKey={r => r.record_id}
      />

      <RecordAttachments appId={APP_IDS.BIENENVOELKER} recordId={record.record_id} readOnly={!perms.canWrite('bienenvoelker')} />
    </>
  );
}
