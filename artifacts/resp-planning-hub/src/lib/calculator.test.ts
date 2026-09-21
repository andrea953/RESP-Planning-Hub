import { describe, it, expect } from 'vitest';
import { calculateRESP, CalculatorAssumptions } from './calculator';

describe('calculateRESP', () => {
  const defaultAssumptions: CalculatorAssumptions = {
    childAge: 0,
    educationStartAge: 18,
    currentBalance: 0,
    contributionAmount: 2500,
    contributionFrequency: 'annual',
    expectedReturn: 5,
    tuitionInflation: 3,
    currentAnnualCost: 20000,
    yearsOfStudy: 4,
    basicCESGRate: 20,
    annualCESGMax: 500,
    lifetimeCESGMax: 7200,
    lifetimeContributionLimit: 50000,
  };

  it('calculates 18 years of max CESG correctly', () => {
    const result = calculateRESP(defaultAssumptions);
    expect(result.totalCESG).toBe(7200);
    expect(result.totalFamilyContributions).toBe(2500 * 18);
    expect(result.projections.length).toBe(18);
    expect(result.totalInvestmentGrowth).toBeGreaterThan(0);
  });

  it('caps at lifetime contribution limit', () => {
    const highContribution = {
      ...defaultAssumptions,
      contributionAmount: 5000,
    };
    const result = calculateRESP(highContribution);
    expect(result.totalFamilyContributions).toBe(50000);
    expect(result.totalCESG).toBe(5000);
  });

  it('monthly contributions are annualized', () => {
    const monthly = {
      ...defaultAssumptions,
      contributionAmount: 2500 / 12,
      contributionFrequency: 'monthly' as const,
    };
    const result = calculateRESP(monthly);
    expect(result.totalFamilyContributions).toBeCloseTo(2500 * 18, 0);
  });

  it('calculates tuition inflation correctly', () => {
    const result = calculateRESP(defaultAssumptions);
    const expectedFirstYear = 20000 * Math.pow(1.03, 18);
    expect(result.inflatedAnnualCost).toBeCloseTo(expectedFirstYear, 0);
  });

  it('inflates tuition and room and board at different rates', () => {
    const result = calculateRESP({
      ...defaultAssumptions,
      childAge: 17,
      educationStartAge: 18,
      contributionAmount: 0,
      currentAnnualTuition: 10000,
      currentAnnualRoomBoard: 10000,
      tuitionInflation: 10,
      roomBoardInflation: 2,
      yearsOfStudy: 1,
    });

    expect(result.inflatedAnnualTuition).toBeCloseTo(11000);
    expect(result.inflatedAnnualRoomBoard).toBeCloseTo(10200);
    expect(result.totalInflatedCost).toBeCloseTo(21200);
  });

  it('does not give CESG after age 17', () => {
    const lateStart = {
      ...defaultAssumptions,
      childAge: 16,
      educationStartAge: 20,
    };
    const result = calculateRESP(lateStart);
    expect(result.totalCESG).toBe(1000);
  });

  it('handles day-one funding correctly with limit clamping', () => {
    const dayOne = {
      ...defaultAssumptions,
      contributionSchedule: [50000],
    };
    const result = calculateRESP(dayOne);
    expect(result.totalFamilyContributions).toBe(50000);
    expect(result.projections[0].familyContribution).toBe(50000);
    expect(result.projections[1].familyContribution).toBe(0);
    // Year 1 CESG cap is 500
    expect(result.projections[0].cesgReceived).toBe(500);
    expect(result.totalCESG).toBe(500);
  });

  it('handles traditional maximizer correctly', () => {
    const traditional = {
      ...defaultAssumptions,
      contributionSchedule: [16500, ...Array(13).fill(2500), 1000],
    };
    const result = calculateRESP(traditional);
    expect(result.totalFamilyContributions).toBe(50000);
    expect(result.projections[0].familyContribution).toBe(16500);
    expect(result.projections[1].familyContribution).toBe(2500);
    // Max lifetime CESG is hit
    expect(result.totalCESG).toBe(7200);
  });

  it('applies residency-based catch-up grants to the year-by-year projection', () => {
    const currentYear = new Date().getFullYear();
    const result = calculateRESP({
      ...defaultAssumptions,
      childAge: 12,
      educationStartAge: 18,
      birthDate: `${currentYear - 12}-07-13`,
      residencyStartDate: `${currentYear - 1}-01-01`,
      contributionSchedule: Array(6).fill(5000),
    });

    expect(result.projections[0].cesgReceived).toBe(1000);
    expect(result.projections[1].cesgReceived).toBe(500);
  });

  it('does not award catch-up CESG in the residency start year', () => {
    const currentYear = new Date().getFullYear();
    const result = calculateRESP({
      ...defaultAssumptions,
      childAge: 12,
      educationStartAge: 18,
      birthDate: `${currentYear - 12}-07-13`,
      residencyStartDate: `${currentYear}-01-01`,
      contributionSchedule: Array(6).fill(5000),
    });

    expect(result.projections[0].cesgReceived).toBe(500);
  });

  it('handles levelized schedules and limits totals exactly', () => {
    const level3 = {
      ...defaultAssumptions,
      contributionSchedule: [16666.67, 16666.67, 16666.66],
    };
    const result = calculateRESP(level3);
    expect(result.totalFamilyContributions).toBeCloseTo(50000, 2);
    expect(result.projections[0].familyContribution).toBe(16666.67);
    expect(result.projections[1].familyContribution).toBe(16666.67);
    expect(result.projections[2].familyContribution).toBeCloseTo(16666.66, 2);
    expect(result.projections[3].familyContribution).toBe(0);
  });

  it('falls back to zero if schedule array ends before schooling', () => {
    const shortSchedule = {
      ...defaultAssumptions,
      contributionSchedule: [1000, 1000],
    };
    const result = calculateRESP(shortSchedule);
    expect(result.totalFamilyContributions).toBe(2000);
    expect(result.projections[0].familyContribution).toBe(1000);
    expect(result.projections[1].familyContribution).toBe(1000);
    expect(result.projections[2].familyContribution).toBe(0);
  });

  it('reduces capacity based on prior contributions and prior CESG', () => {
    const priorAssumptions = {
      ...defaultAssumptions,
      priorContributions: 48000,
      priorCESG: 7000,
      contributionAmount: 5000, // Wants to contribute 5000
    };
    const result = calculateRESP(priorAssumptions);
    // Can only contribute 2000 more
    expect(result.totalFamilyContributions).toBe(2000);
    // Can only receive 200 more CESG
    expect(result.totalCESG).toBe(200);
  });

  it('applies a linear return glidepath through the final savings year', () => {
    const result = calculateRESP({
      ...defaultAssumptions,
      childAge: 14,
      educationStartAge: 18,
      expectedReturn: 6,
      glidepathEndReturn: 2,
    });

    expect(result.projections.map(year => year.annualReturnRate)).toEqual([
      6,
      6 - 4 / 3,
      6 - 8 / 3,
      2,
    ]);
  });

  it('keeps a flat return when no glidepath is selected', () => {
    const result = calculateRESP({
      ...defaultAssumptions,
      childAge: 16,
      educationStartAge: 18,
    });

    expect(result.projections.map(year => year.annualReturnRate)).toEqual([5, 5]);
  });

  it('supports the education target-date equity glidepath shape', () => {
    const result = calculateRESP({
      ...defaultAssumptions,
      glidepathEndReturn: 2,
      glidepathStyle: 'education_target_date',
      glidepathAnnualFees: 0.7,
    });

    const projectionAtEquity = (equity: number) =>
      result.projections.find(year => year.targetEquityAllocation === equity);

    expect(projectionAtEquity(80)?.annualReturnRate).toBeCloseTo(5.06);
    expect(projectionAtEquity(70)?.annualReturnRate).toBeCloseTo(4.74);
    expect(projectionAtEquity(50)?.annualReturnRate).toBeCloseTo(4.1);
    expect(projectionAtEquity(36)?.annualReturnRate).toBeCloseTo(3.652);
    expect(projectionAtEquity(20)?.annualReturnRate).toBeCloseTo(3.14);
    expect(projectionAtEquity(5)?.annualReturnRate).toBeCloseTo(2.66);
  });
});
