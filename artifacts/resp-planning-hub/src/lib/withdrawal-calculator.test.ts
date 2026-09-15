import { describe, it, expect } from 'vitest';
import { calculateWithdrawals, WithdrawalInputs } from './withdrawal-calculator';

describe('calculateWithdrawals', () => {
  const baseInputs: WithdrawalInputs = {
    contributionAvailable: 36000,
    grantsAvailable: 7200,
    growthAvailable: 10000,
    studyStartYear: 2024,
    yearsOfStudy: 4,
    annualEligibleCosts: 20000,
    annualCostInflation: 0,
    studentOtherTaxableIncome: 5000,
    lowTaxThreshold: 15000,
    studyStatus: 'full-time',
    initialPeriodEapLimitFullTime: 8000,
    initialPeriodEapLimitPartTime: 4000,
  };

  it('calculates standard withdrawal correctly, drawing proportional grants and growth', () => {
    const res = calculateWithdrawals(baseInputs);
    expect(res.projections.length).toBe(4);

    const yr1 = res.projections[0];
    
    // EAP room below threshold is 15000 - 5000 = 10000
    // Total EAP available is 17200
    // Suggested EAP = min(17200, 20000, 10000) = 10000
    expect(yr1.suggestedEap).toBe(10000);
    
    // EAP should be proportional from grants/growth
    // Grant ratio = 7200 / 17200 = ~0.4186
    const expectedGrants = 10000 * (7200 / 17200);
    const expectedGrowth = 10000 - expectedGrants;
    expect(yr1.eapFromGrants).toBeCloseTo(expectedGrants);
    expect(yr1.eapFromGrowth).toBeCloseTo(expectedGrowth);
    
    // Remaining cost = 20000 - 10000 = 10000
    // Suggested PSE = min(36000, 10000) = 10000
    expect(yr1.suggestedPse).toBe(10000);
    
    // Limits check
    // initial period limit is 8000, EAP is 10000 => exceeds
    expect(yr1.exceedsInitialLimit).toBe(true);
  });

  it('clamps negative inputs to 0', () => {
    const res = calculateWithdrawals({
      ...baseInputs,
      contributionAvailable: -100,
      grantsAvailable: -50,
      growthAvailable: -10,
      annualEligibleCosts: -2000,
      annualCostInflation: -5,
      studentOtherTaxableIncome: -100,
      lowTaxThreshold: -15000,
      initialPeriodEapLimitFullTime: -8000,
      initialPeriodEapLimitPartTime: -4000,
      annualEapOverride: -1000,
    });
    
    const yr1 = res.projections[0];
    expect(yr1.startContributions).toBe(0);
    expect(yr1.startGrants).toBe(0);
    expect(yr1.startGrowth).toBe(0);
    expect(yr1.inflatedCost).toBe(0);
    expect(yr1.suggestedEap).toBe(0);
    expect(yr1.suggestedPse).toBe(0);
    expect(yr1.exceedsInitialLimit).toBe(false);
  });

  it('applies inflation to education costs', () => {
    const res = calculateWithdrawals({
      ...baseInputs,
      annualEligibleCosts: 10000,
      annualCostInflation: 5,
    });
    
    expect(res.projections[0].inflatedCost).toBeCloseTo(10000);
    expect(res.projections[1].inflatedCost).toBeCloseTo(10500);
    expect(res.projections[2].inflatedCost).toBeCloseTo(11025);
  });

  it('breaks out tuition and room and board while funding the combined cost', () => {
    const res = calculateWithdrawals({
      ...baseInputs,
      yearsOfStudy: 2,
      annualEligibleCosts: 0,
      annualTuitionCosts: 12000,
      annualRoomBoardCosts: 8000,
      annualCostInflation: 5,
    });

    expect(res.projections[0].inflatedTuitionCost).toBe(12000);
    expect(res.projections[0].inflatedRoomBoardCost).toBe(8000);
    expect(res.projections[0].inflatedCost).toBe(20000);
    expect(res.projections[1].inflatedTuitionCost).toBeCloseTo(12600);
    expect(res.projections[1].inflatedRoomBoardCost).toBeCloseTo(8400);
    expect(res.totalTuitionCost).toBeCloseTo(24600);
    expect(res.totalRoomBoardCost).toBeCloseTo(16400);
    expect(res.totalCost).toBeCloseTo(41000);
  });

  it('applies separate tuition and room and board inflation rates', () => {
    const res = calculateWithdrawals({
      ...baseInputs,
      yearsOfStudy: 2,
      annualEligibleCosts: 0,
      annualTuitionCosts: 10000,
      annualRoomBoardCosts: 10000,
      annualCostInflation: 0,
      annualTuitionInflation: 10,
      annualRoomBoardInflation: 2,
    });

    expect(res.projections[1].inflatedTuitionCost).toBeCloseTo(11000);
    expect(res.projections[1].inflatedRoomBoardCost).toBeCloseTo(10200);
    expect(res.projections[1].inflatedCost).toBeCloseTo(21200);
  });

  it('applies an editable return to assets remaining after withdrawals', () => {
    const res = calculateWithdrawals({
      ...baseInputs,
      contributionAvailable: 10000,
      grantsAvailable: 0,
      growthAvailable: 0,
      yearsOfStudy: 2,
      annualEligibleCosts: 5000,
      studentOtherTaxableIncome: 0,
      lowTaxThreshold: 0,
      annualReturnRate: 10,
    });

    expect(res.projections[0].investmentGrowth).toBeCloseTo(500);
    expect(res.projections[0].endBalance).toBeCloseTo(5500);
    expect(res.projections[1].startGrowth).toBeCloseTo(500);
    expect(res.projections[1].investmentGrowth).toBeCloseTo(50);
    expect(res.totalInvestmentGrowth).toBeCloseTo(550);
  });

  it('respects the annual EAP override if provided', () => {
    const res = calculateWithdrawals({
      ...baseInputs,
      annualEapOverride: 5000,
    });
    
    const yr1 = res.projections[0];
    expect(yr1.suggestedEap).toBe(5000);
    // Cost is 20000, EAP is 5000 => remaining 15000
    // PSE available is 36000 => takes 15000
    expect(yr1.suggestedPse).toBe(15000);
    expect(yr1.shortfall).toBe(0);
    
    // limit is 8000, so 5000 doesn't exceed
    expect(yr1.exceedsInitialLimit).toBe(false);
  });

  it('limits annual EAP override to available EAP funds', () => {
    const res = calculateWithdrawals({
      ...baseInputs,
      annualEapOverride: 30000, // more than 17200 available
    });
    
    const yr1 = res.projections[0];
    expect(yr1.suggestedEap).toBe(17200); // capped at total available
  });

  it('handles insufficient balances and calculates shortfall', () => {
    const res = calculateWithdrawals({
      ...baseInputs,
      contributionAvailable: 5000,
      grantsAvailable: 2000,
      growthAvailable: 1000,
      annualEligibleCosts: 20000,
    });
    
    const yr1 = res.projections[0];
    // EAP room below threshold is 10000
    // available EAP is 3000 => min(3000, 20000, 10000) = 3000
    expect(yr1.suggestedEap).toBe(3000);
    
    // remaining cost is 17000
    // available PSE is 5000 => min(5000, 17000) = 5000
    expect(yr1.suggestedPse).toBe(5000);
    
    expect(yr1.costFunded).toBe(8000);
    expect(yr1.shortfall).toBe(12000);
    
    const yr2 = res.projections[1];
    expect(yr2.suggestedEap).toBe(0);
    expect(yr2.suggestedPse).toBe(0);
    expect(yr2.shortfall).toBe(20000);
  });
  
  it('identifies initial period limits for part-time', () => {
    const res = calculateWithdrawals({
      ...baseInputs,
      studyStatus: 'part-time',
      studentOtherTaxableIncome: 0,
      annualEligibleCosts: 5000,
      initialPeriodEapLimitPartTime: 4000,
    });
    
    const yr1 = res.projections[0];
    // EAP available 17200, cost 5000, threshold 15000 => suggests 5000
    expect(yr1.suggestedEap).toBe(5000);
    expect(yr1.exceedsInitialLimit).toBe(true); // 5000 > 4000 limit
  });
});
