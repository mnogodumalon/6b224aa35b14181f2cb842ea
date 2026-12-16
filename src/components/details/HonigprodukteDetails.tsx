import type { Honigprodukte, Rechnungspositionen } from '@/types/app';
import { APP_IDS } from '@/types/app';
import { extractRecordId } from '@/services/livingAppsService';
import {
  RecordSection, RecordField, RecordRelation, RecordAttachments,
} from '@/components/widgets/RecordView';
import { t, appLabel, fieldLabel } from '@/i18n';
import { SatelliteSection } from '@/components/SatelliteSection';
import { usePermissions } from '@/lib/permissions';
import { displayNameOf } from '@/lib/journey/rules';

export interface HonigprodukteDetailsProps {
  /** Der Record — enriched oder roh; alle Felder werden hier gerendert. */
  record: Honigprodukte;
  /** 1:N „Rechnungspositionen" (produkt): VOLLE Liste — der Block filtert auf diesen Record. */
  rechnungspositionenList: Rechnungspositionen[];
  /** Zeilen-Klick → overlay.push auf das Rechnungspositionen-Detail (nie der Edit-Dialog). */
  onOpenRechnungspositionen: (record: Rechnungspositionen) => void;
  /** Kontextuelles „+": öffnet den Rechnungspositionen-Dialog mit diesem Record vorgesetzt. */
  onAddRechnungspositionen?: () => void;
}

export function HonigprodukteDetails({
  record,
  rechnungspositionenList,
  onOpenRechnungspositionen,
  onAddRechnungspositionen,
}: HonigprodukteDetailsProps) {
  // attachments are a write to this record — read-only without the platform right
  const perms = usePermissions();
  return (
    <>
      <RecordSection title={t('details')} cols={2}>
        <RecordField label={fieldLabel('honigprodukte', 'artikelnummer')} value={record.fields.artikelnummer} format="text" />
        <RecordField label={fieldLabel('honigprodukte', 'honigsorte')} value={record.fields.honigsorte} format="pill" />
        <RecordField label={fieldLabel('honigprodukte', 'gebinde')} value={record.fields.gebinde} format="pill" />
        <RecordField label={fieldLabel('honigprodukte', 'preis_netto')} value={record.fields.preis_netto} format="text" />
        <RecordField label={fieldLabel('honigprodukte', 'umsatzsteuersatz')} value={record.fields.umsatzsteuersatz} format="pill" />
        <RecordField label={fieldLabel('honigprodukte', 'aktiv')} value={record.fields.aktiv} format="bool" />
        <RecordField label={fieldLabel('honigprodukte', 'bezeichnung')} value={record.fields.bezeichnung} format="text" />
      </RecordSection>

      <SatelliteSection
        title={appLabel('rechnungspositionen')}
        items={rechnungspositionenList.filter(r => extractRecordId(r.fields.produkt) === record.record_id)}
        map={r => ({ name: displayNameOf('rechnungspositionen', r.fields as Record<string, unknown>) || appLabel('rechnungspositionen'), meta: undefined })}
        onOpen={onOpenRechnungspositionen}
        onAdd={onAddRechnungspositionen}
        getKey={r => r.record_id}
      />

      <RecordAttachments appId={APP_IDS.HONIGPRODUKTE} recordId={record.record_id} readOnly={!perms.canWrite('honigprodukte')} />
    </>
  );
}
