/**
 * Honigernte erfassen — 4-Schritt-Wizard.
 * Steps: 1) Standort wählen → 2) Beteiligte Völker des Standorts wählen → 3) Erntedaten erfassen → 4) Prüfen & anlegen.
 * Reads: standorte, bienenvoelker. Writes: honigernten (via useHonigernteErfassenFlow).
 * Composes: IntentWizardShell, EntitySelectStep, Field, Bound, StepNav, SummaryStep, SuccessStep.
 */
import { useRef, useState } from 'react';
import { IntentWizardShell, WizardStep } from '@/components/blocks/IntentWizardShell';
import { EntitySelectStep } from '@/components/blocks/EntitySelectStep';
import { Bound } from '@/components/blocks/Bound';
import { Field } from '@/components/blocks/Field';
import { StepNav } from '@/components/blocks/StepNav';
import { SummaryStep } from '@/components/blocks/SummaryStep';
import { SuccessStep } from '@/components/blocks/SuccessStep';
import { fieldText, fieldRef, todayIso } from '@/lib/journey';
import { useHonigernteErfassenFlow } from '@/lib/journey/flows/HonigernteErfassen';
import { tx } from '@/i18n';

export default function HonigernteErfassenPage() {
  const [step, setStep] = useState(1);
  const chargeRef = useRef('');
  const standortRef = useRef<string | null>(null);

  const flow = useHonigernteErfassenFlow({
    steps: { standort: 1, voelker: 2, erntedatum: 3, honigsorte: 3, erntemenge_kg: 3, wassergehalt: 3, chargennummer: 3, bemerkungen: 3 },
    items: {
      standort: r => ({ id: r.id, title: fieldText(r, 'bezeichnung'), subtitle: fieldText(r, 'ort') }),
      voelker: r => ({ id: r.id, title: fieldText(r, 'volksbezeichnung'), subtitle: fieldText(r, 'stocknummer') }),
    },
    where: {
      voelker: r => !standortRef.current || fieldRef(r, 'standort') === standortRef.current,
    },
    initial: { erntedatum: todayIso() },
    check: async ctx => {
      const charge = chargeRef.current.trim().replace(/['"\\]/g, '');
      if (!charge) return null;
      const hits = await ctx.port.list('honigernten', { filter: `r.v_chargennummer == '${charge}'`, limit: 1 });
      return hits.length > 0 ? tx('Diese Chargennummer gibt es schon.') : null;
    },
  });

  const form = flow.forms.honigernten;
  chargeRef.current = String(form.get('chargennummer') ?? '');
  const pickedStandort = form.get('standort');
  standortRef.current = typeof pickedStandort === 'string' && pickedStandort ? pickedStandort : null;

  return (
    <IntentWizardShell
      title={tx('Honigernte erfassen')}
      currentStep={step}
      onStepChange={setStep}
      forms={flow.formList}
      draftKey={flow.draftKey}
      intro={{
        description: tx('Eine Ernte mit Standort, Völkern, Sorte, Menge und Charge festhalten.'),
        needs: [tx('Standort der Ernte'), tx('Erntemenge in kg'), tx('Chargennummer')],
      }}
    >
      <WizardStep label={tx('Standort')} description={tx('Wo wurde der Honig geerntet?')}>
        <EntitySelectStep
          {...flow.picks.standort.select}
          {...flow.pick('standort')}
          searchPlaceholder={tx('Standort suchen …')}
        />
      </WizardStep>

      <WizardStep label={tx('Völker')} description={tx('Welche Völker dieses Standorts haben zur Ernte beigetragen?')} needs={['standort']}>
        <div className="space-y-4">
          <Field form={form} name="voelker">
            <EntitySelectStep
              {...flow.picks.voelker.select}
              {...flow.pickMany('voelker')}
              searchPlaceholder={tx('Volk suchen …')}
            />
          </Field>
          <StepNav onBack={() => setStep(1)} onNext={() => flow.validateStep(2)} nextStepLabel={tx('Erntedaten')} />
        </div>
      </WizardStep>

      <WizardStep label={tx('Erntedaten')} description={tx('Datum, Sorte, Menge und Charge der Ernte eintragen.')} needs={['voelker']}>
        <div className="space-y-4">
          <Bound form={form} name="erntedatum" />
          <Bound form={form} name="honigsorte" />
          <Bound form={form} name="erntemenge_kg" hint={tx('In Kilogramm, z. B. 42,5')} />
          <Bound form={form} name="wassergehalt" hint={tx('In Prozent, z. B. 17,5')} />
          <Bound form={form} name="chargennummer" />
          <Bound form={form} name="bemerkungen" rows={3} />
          <StepNav onBack={() => setStep(2)} onNext={() => flow.validateStep(3)} nextStepLabel={tx('Prüfen')} />
        </div>
      </WizardStep>

      <WizardStep label={tx('Prüfen')}>
        {!flow.submit.done && (
          <SummaryStep
            forms={flow.formList}
            submit={flow.submit}
            whatHappensNext={tx('Die Ernte wird mit Standort und Völkern gespeichert und ist über die Chargennummer auffindbar.')}
          />
        )}
      </WizardStep>

      {flow.submit.result && (
        <SuccessStep
          result={flow.submit.result}
          forms={flow.formList}
          submit={flow.submit}
          title={tx('Honigernte erfasst')}
          next={[
            { label: tx('Noch eine Ernte erfassen'), onClick: () => { flow.reset(); setStep(1); } },
            { label: tx('Rechnung versenden'), href: '#/intents/rechnung-versenden' },
            { label: tx('Zum Dashboard'), href: '#/' },
          ]}
        />
      )}
    </IntentWizardShell>
  );
}
