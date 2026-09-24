export interface CESGScheduleInput {
  birthDate: string; // YYYY-MM-DD
  residencyStartDate?: string; // YYYY-MM-DD; optional Canadian residency start for estimating CESG room
  basicCESGToDate: number;
  currentYearContributions: number;
  currentYearBasicCESG: number;
  lifetimeContributionsToDate: number;
}

export interface ScheduleRow {
  year: number;
  age: number;
  alreadyContributed: number;
  recommendedAdditionalContribution: number;
  expectedAdditionalBasicCESG: number;
  catchUpCESGUsed: number;
  cumulativeBasicCESG: number;
  estimatedUnusedRoomAfterYear: number;
  lifetimeCESGRemaining: number;
  status: string;
}

export interface CESGSummary {
  estimatedBasicRoomAccrued: number;
  recordedBasicCESG: number;
  estimatedUnusedRoom: number;
  projectedNewBasicCESG: number;
  projectedLifetimeBasicCESG: number;
  projectedContributionsNeeded: number;
  error?: string;
}

export interface CESGScheduleResult {
  schedule: ScheduleRow[];
  summary: CESGSummary;
}

export interface PastMaximumAllocationEstimate {
  contributionYears: number;
  grantEligibleYears: number;
  pastContributionEstimate: number;
  pastBasicCESGEstimate: number;
  lifetimeContributionsToDate: number;
  recordedBasicCESGToDate: number;
}

const LIFETIME_CESG_LIMIT = 7200;
const LIFETIME_CONTRIB_LIMIT = 50000;
const PROGRAM_START_YEAR = 1998;
const ANNUAL_MAX_CONTRIBUTION_FOR_BASIC_CESG = 2500;
const ANNUAL_MAX_BASIC_CESG = 500;

function parseCalendarYear(value: string): number | null {
  const match = /^(\d{4})-\d{2}-\d{2}$/.exec(value);
  if (!match) return null;

  const year = Number(match[1]);
  const date = new Date(`${value}T12:00:00`);
  return Number.isNaN(date.getTime()) ? null : year;
}

export function estimatePastMaximumAllocation(input: {
  birthDate: string;
  residencyStartDate?: string;
  currentYearContributions?: number;
  currentYearBasicCESG?: number;
  currentYear?: number;
}): PastMaximumAllocationEstimate | null {
  const birthYear = parseCalendarYear(input.birthDate);
  if (birthYear === null) return null;

  const residencyStartYear = input.residencyStartDate
    ? parseCalendarYear(input.residencyStartDate)
    : birthYear;
  if (residencyStartYear === null) return null;

  const currentYear = input.currentYear ?? new Date().getFullYear();
  const lastPastYear = currentYear - 1;
  const contributionYears = Math.max(0, lastPastYear - birthYear + 1);
  const firstGrantEligibleYear = Math.max(
    birthYear,
    residencyStartYear,
    PROGRAM_START_YEAR
  );
  const lastGrantEligibleYear = Math.min(lastPastYear, birthYear + 17);
  const grantEligibleYears = Math.max(
    0,
    lastGrantEligibleYear - firstGrantEligibleYear + 1
  );
  const pastContributionEstimate = Math.min(
    LIFETIME_CONTRIB_LIMIT,
    contributionYears * ANNUAL_MAX_CONTRIBUTION_FOR_BASIC_CESG
  );
  const pastBasicCESGEstimate = Math.min(
    LIFETIME_CESG_LIMIT,
    grantEligibleYears * ANNUAL_MAX_BASIC_CESG
  );

  return {
    contributionYears,
    grantEligibleYears,
    pastContributionEstimate,
    pastBasicCESGEstimate,
    lifetimeContributionsToDate: Math.min(
      LIFETIME_CONTRIB_LIMIT,
      pastContributionEstimate + Math.max(0, input.currentYearContributions || 0)
    ),
    recordedBasicCESGToDate: Math.min(
      LIFETIME_CESG_LIMIT,
      pastBasicCESGEstimate + Math.max(0, input.currentYearBasicCESG || 0)
    )
  };
}

export function calculateCESGSchedule(input: CESGScheduleInput): CESGScheduleResult {
  const currentYear = new Date().getFullYear();
  const summary: CESGSummary = {
    estimatedBasicRoomAccrued: 0,
    recordedBasicCESG: Math.max(0, input.basicCESGToDate || 0),
    estimatedUnusedRoom: 0,
    projectedNewBasicCESG: 0,
    projectedLifetimeBasicCESG: Math.max(0, input.basicCESGToDate || 0),
    projectedContributionsNeeded: 0
  };

  if (!input.birthDate) {
    summary.error = "Birth date is required.";
    return { schedule: [], summary };
  }

  const birthYear = parseCalendarYear(input.birthDate);
  if (birthYear === null) {
    summary.error = "Invalid birth date provided.";
    return { schedule: [], summary };
  }

  let residencyStartYear = PROGRAM_START_YEAR;
  if (input.residencyStartDate) {
    const parsedResidencyStartYear = parseCalendarYear(input.residencyStartDate);
    if (parsedResidencyStartYear === null) {
      summary.error = "Invalid Canadian residency start date provided.";
      return { schedule: [], summary };
    }
    residencyStartYear = parsedResidencyStartYear;
  }

  let cumulativeBasicCESG = Math.max(0, input.basicCESGToDate || 0);
  let cumulativeContributions = Math.max(0, input.lifetimeContributionsToDate || 0);
  
  // Calculate accrued room up to current year
  let accruedRoom = 0;
  const startYear = Math.max(birthYear, PROGRAM_START_YEAR, residencyStartYear);
  const endAccrualYear = Math.min(currentYear, birthYear + 17);
  
  if (endAccrualYear >= startYear) {
    accruedRoom = (endAccrualYear - startYear + 1) * 500;
  }
  accruedRoom = Math.min(LIFETIME_CESG_LIMIT, accruedRoom);
  
  summary.estimatedBasicRoomAccrued = accruedRoom;
  summary.estimatedUnusedRoom = Math.max(0, accruedRoom - cumulativeBasicCESG);

  if (currentYear > birthYear + 17) {
    summary.error = "Beneficiary is past the eligible age (17) for CESG.";
    return { schedule: [], summary };
  }

  const schedule: ScheduleRow[] = [];
  const currentYearContributions = Math.max(0, input.currentYearContributions || 0);
  const currentYearBasicCESG = Math.max(0, input.currentYearBasicCESG || 0);
  
  // Start projection loop
  for (let y = currentYear; y <= birthYear + 17; y++) {
    const age = y - birthYear;
    let lifetimeCESGRemaining = LIFETIME_CESG_LIMIT - cumulativeBasicCESG;
    let lifetimeContribsRemaining = LIFETIME_CONTRIB_LIMIT - cumulativeContributions;

    if (lifetimeCESGRemaining <= 0 || lifetimeContribsRemaining <= 0) break;
    
    // Accrued up to prev year
    let accruedToPrevYear = 0;
    const prevYear = y - 1;
    if (prevYear >= startYear) {
      accruedToPrevYear = (Math.min(prevYear, birthYear + 17) - startYear + 1) * 500;
    }
    
    // For unused carry-forward, we need the CESG balance before this year's grants
    let cesgAtStartOfYear = y === currentYear ? (cumulativeBasicCESG - currentYearBasicCESG) : cumulativeBasicCESG;
    cesgAtStartOfYear = Math.max(0, cesgAtStartOfYear);
    
    let unusedCarryForward = Math.max(0, accruedToPrevYear - cesgAtStartOfYear);
    
    const residentForGrantEstimate = y >= startYear;
    let maxCesgForYear = residentForGrantEstimate
      ? 500 + Math.min(500, unusedCarryForward)
      : 0;
    
    let lifetimeRemainingAtStartOfYear = LIFETIME_CESG_LIMIT - cesgAtStartOfYear;
    maxCesgForYear = Math.min(maxCesgForYear, lifetimeRemainingAtStartOfYear);
    
    let alreadyContributed = 0;
    let alreadyGotCESG = 0;
    
    if (y === currentYear) {
      alreadyContributed = currentYearContributions;
      alreadyGotCESG = currentYearBasicCESG;
    }
    
    let totalContribNeeded = maxCesgForYear / 0.20;
    let recommendedAdditionalContrib = Math.max(0, totalContribNeeded - alreadyContributed);
    
    let lifetimeContribsRemainingAtStart = LIFETIME_CONTRIB_LIMIT - (y === currentYear ? (cumulativeContributions - currentYearContributions) : cumulativeContributions);
    let maxAdditionalContrib = Math.max(0, lifetimeContribsRemainingAtStart - alreadyContributed);
    
    recommendedAdditionalContrib = Math.min(recommendedAdditionalContrib, maxAdditionalContrib);
    
    let expectedTotalCESGForYear = Math.min(maxCesgForYear, (alreadyContributed + recommendedAdditionalContrib) * 0.20);
    expectedTotalCESGForYear = Math.min(expectedTotalCESGForYear, lifetimeRemainingAtStartOfYear);
    
    let expectedAdditionalCESG = Math.max(0, expectedTotalCESGForYear - alreadyGotCESG);
    
    let totalCesgForYear = alreadyGotCESG + expectedAdditionalCESG;
    let catchUpCESGUsed = Math.max(0, totalCesgForYear - 500);
    
    cumulativeBasicCESG += expectedAdditionalCESG;
    cumulativeContributions += recommendedAdditionalContrib;
    
    let accruedByEndOfYear = 0;
    if (y >= startYear) {
      accruedByEndOfYear = (Math.min(y, birthYear + 17) - startYear + 1) * 500;
    }
    let estimatedUnusedRoomAfterYear = Math.max(0, accruedByEndOfYear - cumulativeBasicCESG);
    
    let status = "";
    if (age === 16 || age === 17) {
      status = "Age 16-17 rules apply. Verify prior contributions met minimums before contributing.";
    }

    if (y > currentYear && expectedAdditionalCESG === 0 && recommendedAdditionalContrib === 0) {
      break; 
    }

    schedule.push({
      year: y,
      age,
      alreadyContributed,
      recommendedAdditionalContribution: recommendedAdditionalContrib,
      expectedAdditionalBasicCESG: expectedAdditionalCESG,
      catchUpCESGUsed,
      cumulativeBasicCESG,
      estimatedUnusedRoomAfterYear,
      lifetimeCESGRemaining: LIFETIME_CESG_LIMIT - cumulativeBasicCESG,
      status
    });
    
    summary.projectedNewBasicCESG += expectedAdditionalCESG;
    summary.projectedContributionsNeeded += recommendedAdditionalContrib;
    summary.projectedLifetimeBasicCESG = cumulativeBasicCESG;
  }

  return { schedule, summary };
}
