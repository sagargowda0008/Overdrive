import type { LossCalculatorInputs } from '../types/demo.ts';

export interface LossCalculatorResults {
  annualExposure: number;
  screeningCost: number;
  illustrativeAvoidedLoss: number;
  optionalOpsCost: number;
  illustrativeNetValue: number;
}

/**
 * Computes illustrative annual exposure, screening cost, avoided loss, and net value
 * strictly from buyer-entered assumptions. Never represents observed results or forecasts.
 */
export function calculateLossModel(inputs: LossCalculatorInputs): LossCalculatorResults {
  const lossPerIncident = Math.max(0, Number.isFinite(inputs.lossPerIncident) ? inputs.lossPerIncident : 0);
  const incidentsPerYear = Math.max(0, Number.isFinite(inputs.incidentsPerYear) ? inputs.incidentsPerYear : 0);
  const callsScreenedPerYear = Math.max(
    0,
    Number.isFinite(inputs.callsScreenedPerYear) ? inputs.callsScreenedPerYear : 0,
  );
  const pricePerCheck = Math.max(0, Number.isFinite(inputs.pricePerCheck) ? inputs.pricePerCheck : 0);
  const clampedSharePct = Math.min(
    100,
    Math.max(0, Number.isFinite(inputs.assumedAvoidedSharePct) ? inputs.assumedAvoidedSharePct : 0),
  );
  const optionalOpsCost =
    inputs.includeOptionalOpsCost && Number.isFinite(inputs.optionalOpsCostPerYear)
      ? Math.max(0, inputs.optionalOpsCostPerYear)
      : 0;

  const annualExposure = lossPerIncident * incidentsPerYear;
  const screeningCost = callsScreenedPerYear * pricePerCheck;
  const illustrativeAvoidedLoss = annualExposure * (clampedSharePct / 100);
  const illustrativeNetValue = illustrativeAvoidedLoss - screeningCost - optionalOpsCost;

  return {
    annualExposure,
    screeningCost,
    illustrativeAvoidedLoss,
    optionalOpsCost,
    illustrativeNetValue,
  };
}
