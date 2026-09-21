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
  roomBoardInflation?: number;
  currentAnnualCost: number;
  currentAnnualTuition?: number;
  currentAnnualRoomBoard?: number;
  yearsOfStudy: number;
  basicCESGRate: number; // percentage, e.g. 20
  annualCESGMax: number;
  lifetimeCESGMax: number;
  lifetimeContributionLimit: number;
  contributionSchedule?: number[];
  priorContributions?: number;
  priorCESG?: number;
  birthDate?: string;
  residencyStartDate?: string;
  currentYearContributions?: number;
  currentYearBasicCESG?: number;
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
  inflatedAnnualTuition: number;
  inflatedAnnualRoomBoard: number;
  totalInflatedCost: number;
  totalInflatedTuition: number;
  totalInflatedRoomBoard: number;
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
  
  const tuitionInflationRate = Math.max(0, tuitionInflation || 0) / 100;
  const roomBoardInflationRate = Math.max(
    0,
    assumptions.roomBoardInflation ?? tuitionInflation ?? 0
  ) / 100;
  const hasCostBreakdown =
    assumptions.currentAnnualTuition !== undefined ||
    assumptions.currentAnnualRoomBoard !== undefined;
  const currentAnnualTuition = Math.max(
    0,
    hasCostBreakdown ? assumptions.currentAnnualTuition || 0 : currentAnnualCost || 0
  );
  const currentAnnualRoomBoard = Math.max(
    0,
    assumptions.currentAnnualRoomBoard || 0
  );
  const cesgRate = basicCESGRate / 100;
  const currentYear = new Date().getFullYear();
  const dateYear = (value?: string) => {
    const match = value ? /^(\d{4})-\d{2}-\d{2}$/.exec(value) : null;
    return match ? Number(match[1]) : undefined;
  };
  const birthYear = dateYear(assumptions.birthDate) ?? currentYear - childAge;
  const residencyStartYear = dateYear(assumptions.residencyStartDate) ?? birthYear;
  const cesgEligibilityStartYear = Math.max(1998, birthYear, residencyStartYear);
  const currentYearContributions = Math.max(0, assumptions.currentYearContributions || 0);
  const currentYearBasicCESG = Math.max(0, assumptions.currentYearBasicCESG || 0);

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
    
    // Basic CESG room accrues by calendar year while the beneficiary is eligible.
    // Unused room can raise the annual basic CESG maximum by at most one additional
    // year's amount. Current-year recorded grants are already included in priorCESG.
    let actualCESG = 0;
    const projectionYear = currentYear + yearIndex;
    const eligibleForCESG =
      age <= 17 &&
      projectionYear >= cesgEligibilityStartYear;
    if (eligibleForCESG) {
      const isCurrentYear = yearIndex === 0;
      const alreadyContributedThisYear = isCurrentYear ? currentYearContributions : 0;
      const alreadyReceivedThisYear = isCurrentYear ? currentYearBasicCESG : 0;
      const cesgAtStartOfYear = Math.max(
        0,
        currentAccumulatedCESG - alreadyReceivedThisYear
      );
      const previousYear = projectionYear - 1;
      const eligibleYearsBeforeThisYear = previousYear >= cesgEligibilityStartYear
        ? Math.min(previousYear, birthYear + 17) - cesgEligibilityStartYear + 1
        : 0;
      const accruedRoomBeforeYear = Math.max(0, eligibleYearsBeforeThisYear) * annualCESGMax;
      const unusedCarryForward = Math.max(0, accruedRoomBeforeYear - cesgAtStartOfYear);
      const annualGrantLimit =
        annualCESGMax + Math.min(annualCESGMax, unusedCarryForward);
      const lifetimeRemainingAtStart =
        lifetimeCESGMax - cesgAtStartOfYear;
      const totalGrantSupportedByContributions =
        (alreadyContributedThisYear + actualContribution) * cesgRate;
      const expectedTotalGrantForYear = Math.min(
        annualGrantLimit,
        totalGrantSupportedByContributions,
        Math.max(0, lifetimeRemainingAtStart)
      );

      actualCESG = Math.max(0, expectedTotalGrantForYear - alreadyReceivedThisYear);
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
      year: projectionYear,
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
  let totalInflatedTuition = 0;
  let totalInflatedRoomBoard = 0;
  let firstYearTuition = 0;
  let firstYearRoomBoard = 0;

  for (let year = 0; year < yearsOfStudy; year++) {
    const tuitionForYear =
      currentAnnualTuition * Math.pow(1 + tuitionInflationRate, yearsUntilSchool + year);
    const roomBoardForYear =
      currentAnnualRoomBoard * Math.pow(1 + roomBoardInflationRate, yearsUntilSchool + year);
    if (year === 0) {
      firstYearTuition = tuitionForYear;
      firstYearRoomBoard = roomBoardForYear;
    }
    totalInflatedTuition += tuitionForYear;
    totalInflatedRoomBoard += roomBoardForYear;
    totalInflatedCost += tuitionForYear + roomBoardForYear;
  }

  const gapOrSurplus = projectedBalanceAtSchoolStart - totalInflatedCost;

  return {
    projections,
    projectedBalanceAtSchoolStart,
    totalFamilyContributions: totalFamily,
    totalCESG,
    totalInvestmentGrowth: totalGrowth,
    inflatedAnnualCost: firstYearTuition + firstYearRoomBoard,
    inflatedAnnualTuition: firstYearTuition,
    inflatedAnnualRoomBoard: firstYearRoomBoard,
    totalInflatedCost,
    totalInflatedTuition,
    totalInflatedRoomBoard,
    gapOrSurplus
  };
}
