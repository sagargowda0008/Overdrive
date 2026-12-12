import test from 'node:test';
import assert from 'node:assert/strict';
import { calculateLossModel } from '../lossCalculator.ts';

test('calculates standard GBP loss model correctly', () => {
  const result = calculateLossModel({
    lossPerIncident: 35000,
    incidentsPerYear: 12,
    callsScreenedPerYear: 50000,
    pricePerCheck: 0.25,
    assumedAvoidedSharePct: 40,
    includeOptionalOpsCost: false,
    optionalOpsCostPerYear: 15000,
  });

  assert.equal(result.annualExposure, 420000);
  assert.equal(result.screeningCost, 12500);
  assert.equal(result.illustrativeAvoidedLoss, 168000);
  assert.equal(result.optionalOpsCost, 0);
  assert.equal(result.illustrativeNetValue, 155500);
});

test('includes optional implementation and ops cost only when enabled', () => {
  const result = calculateLossModel({
    lossPerIncident: 25000,
    incidentsPerYear: 10,
    callsScreenedPerYear: 40000,
    pricePerCheck: 0.3,
    assumedAvoidedSharePct: 50,
    includeOptionalOpsCost: true,
    optionalOpsCostPerYear: 18000,
  });

  assert.equal(result.annualExposure, 250000);
  assert.equal(result.screeningCost, 12000);
  assert.equal(result.illustrativeAvoidedLoss, 125000);
  assert.equal(result.optionalOpsCost, 18000);
  assert.equal(result.illustrativeNetValue, 95000);
});

test('clamps negative inputs and out-of-range percentages safely', () => {
  const result = calculateLossModel({
    lossPerIncident: -500,
    incidentsPerYear: 5,
    callsScreenedPerYear: -100,
    pricePerCheck: 1,
    assumedAvoidedSharePct: 140,
    includeOptionalOpsCost: false,
    optionalOpsCostPerYear: 0,
  });

  assert.equal(result.annualExposure, 0);
  assert.equal(result.screeningCost, 0);
  assert.equal(result.illustrativeAvoidedLoss, 0);
  assert.equal(result.illustrativeNetValue, 0);
});
