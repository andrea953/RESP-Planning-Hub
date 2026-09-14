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
    
    // 2500/yr for 18 years (age 0 to 17) -> 14 years to hit max CESG (14.4 yrs actually)
    // 14 years * 500 = 7000. 15th year = 200. Total = 7200.
    expect(result.totalCESG).toBe(7200);
    expect(result.totalFamilyContributions).toBe(2500 * 18);
    expect(result.projections.length).toBe(18);
    expect(result.totalInvestmentGrowth).toBeGreaterThan(0);
  });

  it('caps at lifetime contribution limit', () => {
    const highContribution = {
      ...defaultAssumptions,
      contributionAmount: 5000, // 5000 * 10 = 50000 (hits limit at age 10)
    };
    const result = calculateRESP(highContribution);
    
    expect(result.totalFamilyContributions).toBe(50000);
    // Since we hit the contribution limit in 10 years, we only get 10 * 500 = 5000 CESG
    expect(result.totalCESG).toBe(5000);
  });

  it('monthly contributions are annualized', () => {
    const monthly = {
      ...defaultAssumptions,
      contributionAmount: 2500 / 12, // exactly 2500 a year
      contributionFrequency: 'monthly' as const,
    };
    const result = calculateRESP(monthly);
    
    // ~2500 a year
    expect(result.totalFamilyContributions).toBeCloseTo(2500 * 18, 0);
  });

  it('calculates tuition inflation correctly', () => {
    const result = calculateRESP(defaultAssumptions);
    
    // First year cost = 20000 * (1.03)^18
    const expectedFirstYear = 20000 * Math.pow(1.03, 18);
    expect(result.inflatedAnnualCost).toBeCloseTo(expectedFirstYear, 0);
  });

  it('does not give CESG after age 17', () => {
    const lateStart = {
      ...defaultAssumptions,
      childAge: 16,
      educationStartAge: 20,
    };
    const result = calculateRESP(lateStart);
    
    // Age 16, 17 get CESG. Age 18, 19 do not.
    // 2 years of max CESG = 1000
    expect(result.totalCESG).toBe(1000);
  });
});