/**
 * Rechnung versenden — 2-Schritt-Wizard.
 * Steps: 1) Entwurfsrechnung auswählen → 2) Prüfen & als versendet markieren (Fälligkeitsdatum wird vom System vorbelegt).
 * Reads: rechnungen (rechnungsnummer, kunde, rechnungsdatum). Writes: rechnungen (status = versendet, update).
 * Composes: IntentWizardShell, EntitySelectStep, SummaryStep, SuccessStep.
 */
import { useState } from 'react';
import { IntentWizardShell, WizardStep } from '@/components/blocks/IntentWizardShell';
import { EntitySelectStep } from '@/components/blocks/EntitySelectStep';
import { SummaryStep } from '@/components/blocks/SummaryStep';
import { SuccessStep } from '@/components/blocks/SuccessStep';
import { fieldText, fieldDate } from '@/lib/journey';
import { useRechnungVersendenFlow } from '@/lib/journey/flows/RechnungVersenden';
import { formatDate } from '@/lib/formatters';
import { tx } from '@/i18n';

export default function RechnungVersendenPage() {
  const [step, setStep] = useState(1);
  const flow = useRechnungVersendenFlow({
    steps: { rechnungen: 1 },
    items: {
      rechnungen: (r, ctx) => {
        const datum = fieldDate(r, 'rechnungsdatum');
        const kunde = ctx.ref('kunde');
        return {
          id: r.id,
          title: fieldText(r, 'rechnungsnummer'),
          subtitle: [kunde, datum ? formatDate(datum) : undefined].filter(Boolean).join(' · '),
        };
      },
    },
  });

  const pickedId = flow.pick('rechnungen').selectedId;
  const picked = pickedId ? flow.picks.rechnungen.recordOf(pickedId) : undefined;
  const faellig = picked ? fieldDate(picked, 'faelligkeitsdatum') : null;

  return (
    <IntentWizardShell
      title={tx('Rechnung versenden')}
      currentStep={step}
      onStepChange={setStep}
      forms={flow.formList}
      draftKey={flow.draftKey}
      intro={{
        description: tx('Eine Entwurfsrechnung als versendet markieren.'),
        needs: [tx('Eine fertige Entwurfsrechnung')],
      }}
    >
      <WizardStep label={tx('Rechnung')} description={tx('Welche Entwurfsrechnung soll raus?')}>
        <EntitySelectStep
          {...flow.picks.rechnungen.select}
          {...flow.pick('rechnungen')}
          searchPlaceholder={tx('Rechnungsnummer suchen …')}
          emptyText={tx('Es gibt keine Entwurfsrechnung, die versendet werden kann.')}
        />
      </WizardStep>
      <WizardStep label={tx('Prüfen')}>
        {!flow.submit.done && (
          <SummaryStep
            forms={flow.formList}
            submit={flow.submit}
            items={[
              {
                key: 'faelligkeit',
                label: tx('Fälligkeitsdatum'),
                value: faellig ? formatDate(faellig) : tx('Wird vom System gesetzt'),
              },
              { key: 'neuer-status', label: tx('Neuer Status'), value: tx('Versendet') },
            ]}
            whatHappensNext={tx('Die Rechnung wird als versendet markiert und ihr Fälligkeitsdatum festgehalten.')}
          />
        )}
      </WizardStep>
      {flow.submit.result && (
        <SuccessStep
          result={flow.submit.result}
          forms={flow.formList}
          submit={flow.submit}
          undo={flow.undo}
          actions={{ copy: false, print: false }}
          next={[
            { label: tx('Zahlung erfassen'), href: '#/intents/zahlung-erfassen' },
            { label: tx('Zum Dashboard'), href: '#/' },
          ]}
        />
      )}
    </IntentWizardShell>
  );
}
