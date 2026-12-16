/**
 * Zahlung erfassen — 3-Schritt-Wizard.
 * Steps: 1) Offene oder überfällige Rechnung wählen → 2) Zahlungsdatum erfassen → 3) Prüfen (Status wird auf „Bezahlt“ gesetzt).
 * Reads: rechnungen. Writes: rechnungen (zahlungsdatum, status = bezahlt) über useZahlungErfassenFlow.
 * Composes: IntentWizardShell, EntitySelectStep, Bound, StepNav, SummaryStep, SuccessStep.
 */
import { useState } from 'react';
import { IntentWizardShell, WizardStep } from '@/components/blocks/IntentWizardShell';
import { EntitySelectStep } from '@/components/blocks/EntitySelectStep';
import { Bound } from '@/components/blocks/Bound';
import { StepNav } from '@/components/blocks/StepNav';
import { SummaryStep } from '@/components/blocks/SummaryStep';
import { SuccessStep } from '@/components/blocks/SuccessStep';
import { fieldText, fieldDate, fieldLookup, todayIso } from '@/lib/journey';
import { useZahlungErfassenFlow } from '@/lib/journey/flows/ZahlungErfassen';
import { optionsOf } from '@/lib/journey';
import { tx } from '@/i18n';

export default function ZahlungErfassenPage() {
  const [step, setStep] = useState(1);
  const flow = useZahlungErfassenFlow({
    steps: { rechnungen: 1, zahlungsdatum: 2 },
    initial: { zahlungsdatum: todayIso() },
    where: {
      rechnungen: r => {
        const key = fieldLookup(r, 'status')?.key;
        return key === 'versendet' || key === 'ueberfaellig';
      },
    },
    items: {
      rechnungen: (r, ctx) => {
        const due = fieldDate(r, 'faelligkeitsdatum');
        const status = fieldLookup(r, 'status');
        return {
          id: r.id,
          title: fieldText(r, 'rechnungsnummer'),
          subtitle: [ctx.ref('kunde'), due ? tx`fällig ${due}` : ''].filter(Boolean).join(' · '),
          status: status ?? undefined,
        };
      },
    },
  });

  const bezahltLabel = optionsOf('rechnungen', 'status').find(o => o.key === 'bezahlt')?.label ?? tx('Bezahlt');
  const picked = flow.pick('rechnungen');

  return (
    <IntentWizardShell
      title={tx('Zahlung erfassen')}
      currentStep={step}
      onStepChange={setStep}
      forms={flow.formList}
      draftKey={flow.draftKey}
      intro={{
        description: tx('Den Zahlungseingang zu einer offenen Rechnung buchen.'),
        needs: [tx('Rechnungsnummer'), tx('Datum des Zahlungseingangs')],
      }}
    >
      <WizardStep label={tx('Rechnung')} description={tx('Welche Rechnung wurde bezahlt?')}>
        <EntitySelectStep
          {...flow.picks.rechnungen.select}
          {...picked}
          searchPlaceholder={tx('Rechnungsnummer suchen …')}
          emptyText={tx('Keine offene oder überfällige Rechnung gefunden.')}
        />
      </WizardStep>
      <WizardStep label={tx('Zahlungsdatum')} description={tx('Wann ist das Geld eingegangen?')}>
        {picked.selectedId ? (
          <div className="space-y-4">
            <Bound form={flow.forms.rechnungen} name="zahlungsdatum" />
            <StepNav
              onBack={() => setStep(1)}
              onNext={() => flow.validateStep(2)}
              nextStepLabel={tx('Prüfen')}
            />
          </div>
        ) : (
          <StepNav onBack={() => setStep(1)} nextDisabled>
            {tx('Dieser Schritt braucht die Auswahl aus Schritt 1.')}
          </StepNav>
        )}
      </WizardStep>
      <WizardStep label={tx('Prüfen')}>
        {!flow.submit.done && (
          <SummaryStep
            forms={flow.formList}
            submit={flow.submit}
            items={[{ key: 'status', label: tx('Status'), value: bezahltLabel }]}
            whatHappensNext={tx('Die Rechnung gilt danach als bezahlt.')}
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
            { label: tx('Weitere Zahlung erfassen'), onClick: () => flow.reset() },
            { label: tx('Rechnung versenden'), href: '#/intents/rechnung-versenden' },
            { label: tx('Zum Dashboard'), href: '#/' },
          ]}
        />
      )}
    </IntentWizardShell>
  );
}
