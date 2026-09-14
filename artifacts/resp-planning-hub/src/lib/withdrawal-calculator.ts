export interface WithdrawalInputs {
  contributionAvailable: number;
  grantsAvailable: number;
  growthAvailable: number;
  studyStartYear: number;
  yearsOfStudy: number;
  annualEligibleCosts: number;
  annualTuitionCosts?: number;
  annualRoomBoardCosts?: number;
  annualCostInflation: number; // Percentage, e.g. 3 for 3%
  studentOtherTaxableIncome: number;
  lowTaxThreshold: number; 
  studyStatus: 'full-time' | 'part-time';
  initialPeriodEapLimitFullTime: number;
  initialPeriodEapLimitPartTime: number;
  annualEapOverride?: number; // Optional target
}

export interface YearlyWithdrawal {
  year: number;
  startContributions: number;
  startGrants: number;
  startGrowth: number;
  startEapTotal: number;
  startBalance: number;
  
  inflatedCost: number;
  inflatedTuitionCost: number;
  inflatedRoomBoardCost: number;
  
  suggestedEap: number;
  eapFromGrants: number;
  eapFromGrowth: number;
  
  suggestedPse: number;
  
  totalWithdrawal: number;
  costFunded: number;
  shortfall: number;
  
  studentTaxableIncome: number;
  
  endContributions: number;
  endGrants: number;
  endGrowth: number;
  endEapTotal: number;
  endBalance: number;
  
  exceedsInitialLimit: boolean;
}

export interface WithdrawalResults {
  projections: YearlyWithdrawal[];
  totalEap: number;
  totalPse: number;
  totalShortfall: number;
  totalCost: number;
  totalTuitionCost: number;
  totalRoomBoardCost: number;
}

export function calculateWithdrawals(inputs: WithdrawalInputs): WithdrawalResults {
  // Clamp inputs
  const contributionAvailable = Math.max(0, inputs.contributionAvailable || 0);
  const grantsAvailable = Math.max(0, inputs.grantsAvailable || 0);
  const growthAvailable = Math.max(0, inputs.growthAvailable || 0);
  const studyStartYear = Math.max(2000, inputs.studyStartYear || 2024);
  const yearsOfStudy = Math.max(1, inputs.yearsOfStudy || 1);
  const hasCostBreakdown =
    inputs.annualTuitionCosts !== undefined || inputs.annualRoomBoardCosts !== undefined;
  const annualTuitionCosts = Math.max(
    0,
    hasCostBreakdown ? inputs.annualTuitionCosts || 0 : inputs.annualEligibleCosts || 0
  );
  const annualRoomBoardCosts = Math.max(0, inputs.annualRoomBoardCosts || 0);
  const annualCostInflation = Math.max(0, inputs.annualCostInflation || 0);
  const studentOtherTaxableIncome = Math.max(0, inputs.studentOtherTaxableIncome || 0);
  const lowTaxThreshold = Math.max(0, inputs.lowTaxThreshold || 0);
  const initialPeriodEapLimitFullTime = Math.max(0, inputs.initialPeriodEapLimitFullTime || 0);
  const initialPeriodEapLimitPartTime = Math.max(0, inputs.initialPeriodEapLimitPartTime || 0);
  const annualEapOverride = inputs.annualEapOverride !== undefined && inputs.annualEapOverride !== null && !isNaN(inputs.annualEapOverride)
    ? Math.max(0, inputs.annualEapOverride) 
    : undefined;

  let currentContributions = contributionAvailable;
  let currentGrants = grantsAvailable;
  let currentGrowth = growthAvailable;
  
  const projections: YearlyWithdrawal[] = [];
  
  for (let i = 0; i < yearsOfStudy; i++) {
    const year = studyStartYear + i;
    
    // inflation
    const inflationFactor = Math.pow(1 + annualCostInflation / 100, i);
    const inflatedTuitionCost = annualTuitionCosts * inflationFactor;
    const inflatedRoomBoardCost = annualRoomBoardCosts * inflationFactor;
    const inflatedCost = inflatedTuitionCost + inflatedRoomBoardCost;
    
    const startContributions = currentContributions;
    const startGrants = currentGrants;
    const startGrowth = currentGrowth;
    const startEapTotal = startGrants + startGrowth;
    const startBalance = startContributions + startEapTotal;
    
    // Determine EAP
    const roomBelowThreshold = Math.max(0, lowTaxThreshold - studentOtherTaxableIncome);
    
    let suggestedEap = 0;
    if (annualEapOverride !== undefined) {
      // If user overrides, limit by what's actually available
      suggestedEap = Math.min(annualEapOverride, startEapTotal);
    } else {
      // Otherwise, the lesser of remaining funds, inflated cost, and room below threshold
      suggestedEap = Math.min(startEapTotal, inflatedCost, roomBelowThreshold);
    }
    
    let eapFromGrants = 0;
    let eapFromGrowth = 0;
    
    if (startEapTotal > 0 && suggestedEap > 0) {
      const grantRatio = startGrants / startEapTotal;
      eapFromGrants = suggestedEap * grantRatio;
      eapFromGrowth = suggestedEap - eapFromGrants; 
    }
    
    currentGrants -= eapFromGrants;
    currentGrowth -= eapFromGrowth;
    
    // Remaining cost after EAP is met
    const remainingCost = Math.max(0, inflatedCost - suggestedEap);
    
    // Fill remaining cost from PSE (Contributions)
    const suggestedPse = Math.min(startContributions, remainingCost);
    currentContributions -= suggestedPse;
    
    const costFunded = suggestedEap + suggestedPse;
    const shortfall = Math.max(0, inflatedCost - costFunded);
    
    const endEapTotal = currentGrants + currentGrowth;
    const endBalance = currentContributions + endEapTotal;
    
    // Initial limit check
    let exceedsInitialLimit = false;
    if (i === 0) {
      const limit = inputs.studyStatus === 'full-time' ? initialPeriodEapLimitFullTime : initialPeriodEapLimitPartTime;
      if (suggestedEap > limit) {
        exceedsInitialLimit = true;
      }
    }
    
    projections.push({
      year,
      startContributions,
      startGrants,
      startGrowth,
      startEapTotal,
      startBalance,
      inflatedCost,
      inflatedTuitionCost,
      inflatedRoomBoardCost,
      suggestedEap,
      eapFromGrants,
      eapFromGrowth,
      suggestedPse,
      totalWithdrawal: suggestedEap + suggestedPse,
      costFunded,
      shortfall,
      studentTaxableIncome: studentOtherTaxableIncome + suggestedEap,
      endContributions: currentContributions,
      endGrants: currentGrants,
      endGrowth: currentGrowth,
      endEapTotal,
      endBalance,
      exceedsInitialLimit
    });
  }
  
  return {
    projections,
    totalEap: projections.reduce((sum, p) => sum + p.suggestedEap, 0),
    totalPse: projections.reduce((sum, p) => sum + p.suggestedPse, 0),
    totalShortfall: projections.reduce((sum, p) => sum + p.shortfall, 0),
    totalCost: projections.reduce((sum, p) => sum + p.inflatedCost, 0),
    totalTuitionCost: projections.reduce((sum, p) => sum + p.inflatedTuitionCost, 0),
    totalRoomBoardCost: projections.reduce((sum, p) => sum + p.inflatedRoomBoardCost, 0),
  };
}
