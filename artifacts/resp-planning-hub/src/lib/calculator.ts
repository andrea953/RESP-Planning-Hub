export interface CalculatorAssumptions {
  childAge: number;
  educationStartAge: number;
  currentBalance: number;
  contributionAmount: number;
  contributionFrequency: 'monthly' | 'annual';
  expectedReturn: number; // percentage, e.g. 5
  tuitionInflation: number; // percentage, e.g. 3
  currentAnnualCost: number;
  yearsOfStudy: number;
  basicCESGRate: number; // percentage, e.g. 20
  annualCESGMax: number;
  lifetimeCESGMax: number;
  lifetimeContributionLimit: number;
}

export interface YearProjection {
  year: number;
  childAge: number;
  startBalance: number;
  familyContribution: number;
  cesgReceived: number;
  investmentGrowth: number;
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
    lifetimeContributionLimit
  } = assumptions;

  // Prevent negative values from crashing
  childAge = Math.max(0, childAge);
  educationStartAge = Math.max(childAge, educationStartAge);
  
  const returnRate = expectedReturn / 100;
  const inflationRate = tuitionInflation / 100;
  const cesgRate = basicCESGRate / 100;

  const annualContribution = contributionFrequency === 'monthly' ? contributionAmount * 12 : contributionAmount;
  
  let currentAccumulatedContributions = 0; // Assuming starting from scratch for limit tracking unless specified. 
  // But since we don't have past contributions input, we assume the limit applies to future contributions.
  let currentAccumulatedCESG = 0; // Same, assuming future tracking for the max limits.

  const projections: YearProjection[] = [];
  
  let balance = currentBalance;
  let totalFamily = 0;
  let totalCESG = 0;
  let totalGrowth = 0;

  for (let age = childAge; age < educationStartAge; age++) {
    const yearIndex = age - childAge;
    const startBalance = balance;
    
    // Determine contribution
    let maxAllowedContribution = lifetimeContributionLimit - currentAccumulatedContributions;
    let actualContribution = Math.min(annualContribution, Math.max(0, maxAllowedContribution));
    
    // CESG Eligibility: typically only up to age 17
    let actualCESG = 0;
    if (age <= 17) {
      let maxPossibleCESG = lifetimeCESGMax - currentAccumulatedCESG;
      let calculatedCESG = actualContribution * cesgRate;
      actualCESG = Math.min(calculatedCESG, annualCESGMax, Math.max(0, maxPossibleCESG));
    }
    
    // Simple annual compounding: assume contribution & CESG happen mid-year or beginning. 
    // Usually beginning of year is standard for these planners to show max growth.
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