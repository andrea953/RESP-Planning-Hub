export interface CalculatorAssumptions {
  childAge: number;
  educationStartAge: number;
  currentBalance: number;
  contributionAmount: number;
  contributionFrequency: 'monthly' | 'annual';
  expectedReturn: number; // percentage, e.g. 5
  glidepathEndReturn?: number; // percentage in the final year before school
  glidepathStyle?: 'linear' | 'education_target_date';
  glidepathAnnualFees?: number;
  tuitionInflation: number; // percentage, e.g. 3
  currentAnnualCost: number;
  yearsOfStudy: number;
  basicCESGRate: number; // percentage, e.g. 20
  annualCESGMax: number;
  lifetimeCESGMax: number;
  lifetimeContributionLimit: number;
  contributionSchedule?: number[];
  priorContributions?: number;
  priorCESG?: number;
}

export interface YearProjection {
  year: number;
  childAge: number;
  startBalance: number;
  familyContribution: number;
  cesgReceived: number;
  investmentGrowth: number;
  annualReturnRate: number;
  targetEquityAllocation?: number;
  endBalance: number;
  cumulativeContributions: number;
  cumulativeCESG: number;
}

export interface CalculatorResult {
  projections: YearProjection[];
  projectedBalanceAtSchoolStart: number;
  totalFamilyContributions: number;
  totalCESG: number;
  totalInvestmentGrowth: number;
  inflatedAnnualCost: number; // first year of school
  totalInflatedCost: number;
  gapOrSurplus: number;
}

export function calculateRESP(assumptions: CalculatorAssumptions): CalculatorResult {
  let {
    childAge,
    educationStartAge,
    currentBalance,
    contributionAmount,
    contributionFrequency,
    expectedReturn,
    tuitionInflation,
    currentAnnualCost,
    yearsOfStudy,
    basicCESGRate,
    annualCESGMax,
    lifetimeCESGMax,
    lifetimeContributionLimit,
    priorContributions = 0,
    priorCESG = 0
  } = assumptions;

  // Prevent negative values from crashing
  childAge = Math.max(0, childAge);
  educationStartAge = Math.max(childAge, educationStartAge);
  
  const inflationRate = tuitionInflation / 100;
  const cesgRate = basicCESGRate / 100;

  const annualContribution = contributionFrequency === 'monthly' ? contributionAmount * 12 : contributionAmount;
  
  let currentAccumulatedContributions = priorContributions; 
  let currentAccumulatedCESG = priorCESG; 

  const projections: YearProjection[] = [];
  
  let balance = currentBalance;
  let totalFamily = 0;
  let totalCESG = 0;
  let totalGrowth = 0;

  for (let age = childAge; age < educationStartAge; age++) {
    const yearIndex = age - childAge;
    const projectionYears = educationStartAge - childAge;
    const hasGlidepath = assumptions.glidepathEndReturn !== undefined;
    const glidepathProgress = projectionYears > 1 ? yearIndex / (projectionYears - 1) : 1;
    const yearsUntilEnrollment = Math.max(0, educationStartAge - age - 1);
    const targetDateEquityRisk = (() => {
      const targets = [
        { years: 18, equity: 80 },
        { years: 15, equity: 80 },
        { years: 12, equity: 70 },
        { years: 9, equity: 50 },
        { years: 6, equity: 36 },
        { years: 3, equity: 20 },
        { years: 0, equity: 5 }
      ];
      if (yearsUntilEnrollment >= targets[0].years) return targets[0].equity;
      if (yearsUntilEnrollment <= targets[targets.length - 1].years) return targets[targets.length - 1].equity;

      for (let index = 0; index < targets.length - 1; index++) {
        const upper = targets[index];
        const lower = targets[index + 1];
        if (yearsUntilEnrollment <= upper.years && yearsUntilEnrollment >= lower.years) {
          const progress = (upper.years - yearsUntilEnrollment) / (upper.years - lower.years);
          return upper.equity + (lower.equity - upper.equity) * progress;
        }
      }
      return 5;
    })();
    const fpCanadaBlendedEquityReturn =
      0.4 * 6.3 + // Canadian equities
      0.4 * 6.4 + // U.S. equities
      0.2 * 6.6;  // International developed-market equities
    const fpCanadaFixedIncomeReturn = 3.2;
    const annualFees = Math.max(0, assumptions.glidepathAnnualFees ?? 0.7);
    const targetDateGrossReturn =
      (targetDateEquityRisk / 100) * fpCanadaBlendedEquityReturn +
      ((100 - targetDateEquityRisk) / 100) * fpCanadaFixedIncomeReturn;
    const annualReturnPercent = hasGlidepath
      ? assumptions.glidepathStyle === 'education_target_date'
        ? targetDateGrossReturn - annualFees
        : expectedReturn + (assumptions.glidepathEndReturn! - expectedReturn) * glidepathProgress
      : expectedReturn;
    const returnRate = annualReturnPercent / 100;
    const startBalance = balance;
    
    // Determine contribution
    let baseContribution = annualContribution;
    if (assumptions.contributionSchedule !== undefined) {
      if (yearIndex < assumptions.contributionSchedule.length) {
        baseContribution = assumptions.contributionSchedule[yearIndex];
      } else {
        baseContribution = 0;
      }
    }

    let maxAllowedContribution = lifetimeContributionLimit - currentAccumulatedContributions;
    let actualContribution = Math.min(baseContribution, Math.max(0, maxAllowedContribution));
    
    // CESG Eligibility: typically only up to age 17
    let actualCESG = 0;
    if (age <= 17) {
      let maxPossibleCESG = lifetimeCESGMax - currentAccumulatedCESG;
      let calculatedCESG = actualContribution * cesgRate;
      actualCESG = Math.min(calculatedCESG, annualCESGMax, Math.max(0, maxPossibleCESG));
    }
    
    // Simple annual compounding
    const growth = (startBalance + actualContribution + actualCESG) * returnRate;
    
    const endBalance = startBalance + actualContribution + actualCESG + growth;

    currentAccumulatedContributions += actualContribution;
    currentAccumulatedCESG += actualCESG;
    
    totalFamily += actualContribution;
    totalCESG += actualCESG;
    totalGrowth += growth;

    projections.push({
      year: new Date().getFullYear() + yearIndex,
      childAge: age,
      startBalance,
      familyContribution: actualContribution,
      cesgReceived: actualCESG,
      investmentGrowth: growth,
      annualReturnRate: annualReturnPercent,
      targetEquityAllocation:
        hasGlidepath && assumptions.glidepathStyle === 'education_target_date'
          ? targetDateEquityRisk
          : undefined,
      endBalance: endBalance,
      cumulativeContributions: currentAccumulatedContributions,
      cumulativeCESG: currentAccumulatedCESG
    });
    
    balance = endBalance;
  }

  const projectedBalanceAtSchoolStart = balance;

  // Calculate costs
  const yearsUntilSchool = educationStartAge - childAge;
  let totalInflatedCost = 0;
  let firstYearCost = 0;

  for (let year = 0; year < yearsOfStudy; year++) {
    const costForYear = currentAnnualCost * Math.pow(1 + inflationRate, yearsUntilSchool + year);
    if (year === 0) firstYearCost = costForYear;
    totalInflatedCost += costForYear;
  }

  const gapOrSurplus = projectedBalanceAtSchoolStart - totalInflatedCost;

  return {
    projections,
    projectedBalanceAtSchoolStart,
    totalFamilyContributions: totalFamily,
    totalCESG,
    totalInvestmentGrowth: totalGrowth,
    inflatedAnnualCost: firstYearCost,
    totalInflatedCost,
    gapOrSurplus
  };
}
