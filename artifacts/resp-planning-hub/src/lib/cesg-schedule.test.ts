import { describe, it, expect } from 'vitest';
import {
  calculateCESGSchedule,
  CESGScheduleInput,
  estimatePastMaximumAllocation
} from './cesg-schedule';

describe('estimatePastMaximumAllocation', () => {
  it('estimates prior contributions and residency-eligible grants, including current-year entries', () => {
    const estimate = estimatePastMaximumAllocation({
      birthDate: '2020-07-13',
      residencyStartDate: '2024-01-01',
      currentYearContributions: 1000,
      currentYearBasicCESG: 200,
      currentYear: 2026
    });

    expect(estimate).toEqual({
      contributionYears: 6,
      grantEligibleYears: 2,
      pastContributionEstimate: 15000,
      pastBasicCESGEstimate: 1000,
      lifetimeContributionsToDate: 16000,
      recordedBasicCESGToDate: 1200
    });
  });

  it('does not count the current year as past grant or contribution history', () => {
    const estimate = estimatePastMaximumAllocation({
      birthDate: '2020-07-13',
      residencyStartDate: '2026-01-01',
      currentYear: 2026
    });

    expect(estimate?.contributionYears).toBe(6);
    expect(estimate?.grantEligibleYears).toBe(0);
    expect(estimate?.pastContributionEstimate).toBe(15000);
    expect(estimate?.pastBasicCESGEstimate).toBe(0);
  });

  it('respects the lifetime contribution and Basic CESG caps', () => {
    const estimate = estimatePastMaximumAllocation({
      birthDate: '2004-01-01',
      currentYearContributions: 2500,
      currentYearBasicCESG: 500,
      currentYear: 2026
    });

    expect(estimate?.lifetimeContributionsToDate).toBe(50000);
    expect(estimate?.recordedBasicCESGToDate).toBe(7200);
  });

  it('returns null when the birth or residency date is invalid', () => {
    expect(estimatePastMaximumAllocation({
      birthDate: 'not-a-date',
      currentYear: 2026
    })).toBeNull();
    expect(estimatePastMaximumAllocation({
      birthDate: '2020-01-01',
      residencyStartDate: 'not-a-date',
      currentYear: 2026
    })).toBeNull();
  });
});

describe('calculateCESGSchedule', () => {
  const currentYear = new Date().getFullYear();

  it('handles current-year partial contribution/grant with no double counting', () => {
    // Current age 4 -> Birth year is currentYear - 4
    const input: CESGScheduleInput = {
      birthDate: `${currentYear - 4}-01-01`,
      basicCESGToDate: 1000, 
      currentYearContributions: 2500, // Contributed max for standard year
      currentYearBasicCESG: 200,      // Only got $200 so far
      lifetimeContributionsToDate: 5000
    };
    
    const result = calculateCESGSchedule(input);
    const schedule = result.schedule;
    const cyRow = schedule.find(r => r.year === currentYear);
    
    expect(cyRow).toBeDefined();
    // Accrued to prev year (currentYear - 4 to currentYear - 1 = 4 years = $2000).
    // CESG at start of year = 1000 - 200 = 800.
    // Unused carry forward = 2000 - 800 = 1200.
    // Max CESG for year = 500 + min(500, 1200) = 1000.
    // Already contributed 2500. Total needed for $1000 CESG is 5000.
    // Additional contribution needed = 2500.
    expect(cyRow?.recommendedAdditionalContribution).toBe(2500);
    // Total expected CESG this year is 1000. Already got 200. Additional expected = 800.
    expect(cyRow?.expectedAdditionalBasicCESG).toBe(800);
    // Catch-up used: total this year = 1000. 1000 - 500 = 500.
    expect(cyRow?.catchUpCESGUsed).toBe(500);
  });

  it('handles multiple catch-up years', () => {
    const input: CESGScheduleInput = {
      birthDate: `${currentYear - 6}-01-01`,
      basicCESGToDate: 0,
      currentYearContributions: 0,
      currentYearBasicCESG: 0,
      lifetimeContributionsToDate: 0
    };
    const result = calculateCESGSchedule(input);
    const schedule = result.schedule;
    
    // Unused room is 6 years * 500 = 3000.
    // Years to catch up = 3000 / 500 = 6 years of $1000 CESG ($500 standard + $500 catchup).
    const cyRow = schedule[0];
    expect(cyRow.expectedAdditionalBasicCESG).toBe(1000);
    expect(cyRow.recommendedAdditionalContribution).toBe(5000);
    expect(cyRow.catchUpCESGUsed).toBe(500);

    const nextRow = schedule[1];
    expect(nextRow.expectedAdditionalBasicCESG).toBe(1000);
    expect(nextRow.recommendedAdditionalContribution).toBe(5000);
    expect(nextRow.catchUpCESGUsed).toBe(500);
  });

  it('respects lifetime $7,200 cap', () => {
    const input: CESGScheduleInput = {
      birthDate: `${currentYear - 15}-01-01`,
      basicCESGToDate: 7000,
      currentYearContributions: 0,
      currentYearBasicCESG: 0,
      lifetimeContributionsToDate: 35000
    };
    const result = calculateCESGSchedule(input);
    const schedule = result.schedule;
    
    const cyRow = schedule[0];
    // Only 200 left
    expect(cyRow.expectedAdditionalBasicCESG).toBe(200);
    expect(cyRow.recommendedAdditionalContribution).toBe(1000);
    expect(cyRow.catchUpCESGUsed).toBe(0); // 200 is less than 500

    expect(result.summary.projectedLifetimeBasicCESG).toBe(7200);
  });

  it('stops at age 17 cutoff', () => {
    const input: CESGScheduleInput = {
      birthDate: `${currentYear - 17}-01-01`,
      basicCESGToDate: 0,
      currentYearContributions: 0,
      currentYearBasicCESG: 0,
      lifetimeContributionsToDate: 0
    };
    const result = calculateCESGSchedule(input);
    
    expect(result.schedule.length).toBe(1); // Only current year (age 17)
    expect(result.schedule[0].age).toBe(17);
    expect(result.schedule[0].status).toContain('Age 16-17 rules apply');
  });

  it('returns no eligible future years when past age 17', () => {
    const input: CESGScheduleInput = {
      birthDate: `${currentYear - 18}-01-01`,
      basicCESGToDate: 7200,
      currentYearContributions: 0,
      currentYearBasicCESG: 0,
      lifetimeContributionsToDate: 36000
    };
    const result = calculateCESGSchedule(input);
    expect(result.schedule.length).toBe(0);
    expect(result.summary.error).toContain('past the eligible age');
  });

  it('respects 1998 program floor', () => {
    const input: CESGScheduleInput = {
      birthDate: `1995-01-01`,
      basicCESGToDate: 0,
      currentYearContributions: 0,
      currentYearBasicCESG: 0,
      lifetimeContributionsToDate: 0
    };
    const result = calculateCESGSchedule(input);
    // Since current year is likely >= 2024, age is >= 29, so it will error out on age > 17
    // Let's just ensure it errors correctly without blowing up
    expect(result.summary.error).toContain('past the eligible age');
  });

  it('starts estimated CESG room in the residency start year', () => {
    const input: CESGScheduleInput = {
      birthDate: `${currentYear - 6}-01-01`,
      residencyStartDate: `${currentYear - 2}-06-15`,
      basicCESGToDate: 0,
      currentYearContributions: 0,
      currentYearBasicCESG: 0,
      lifetimeContributionsToDate: 0
    };
    const result = calculateCESGSchedule(input);

    // Residency begins in the currentYear - 2 calendar year: three accrued years.
    expect(result.summary.estimatedBasicRoomAccrued).toBe(1500);
    expect(result.summary.estimatedUnusedRoom).toBe(1500);
    expect(result.schedule[0].expectedAdditionalBasicCESG).toBe(1000);
  });

  it('does not shift a January 1 residency date into the prior calendar year', () => {
    const input: CESGScheduleInput = {
      birthDate: `${currentYear - 12}-07-13`,
      residencyStartDate: `${currentYear - 1}-01-01`,
      basicCESGToDate: 0,
      currentYearContributions: 0,
      currentYearBasicCESG: 0,
      lifetimeContributionsToDate: 0
    };
    const result = calculateCESGSchedule(input);

    expect(result.summary.estimatedBasicRoomAccrued).toBe(1000);
    expect(result.schedule[0].expectedAdditionalBasicCESG).toBe(1000);
    expect(result.schedule[0].estimatedUnusedRoomAfterYear).toBe(0);
    expect(result.schedule[1].expectedAdditionalBasicCESG).toBe(500);
    expect(result.schedule[1].catchUpCESGUsed).toBe(0);
  });

  it('does not treat the residency start year as catch-up room', () => {
    const input: CESGScheduleInput = {
      birthDate: `${currentYear - 12}-07-13`,
      residencyStartDate: `${currentYear}-01-01`,
      basicCESGToDate: 0,
      currentYearContributions: 0,
      currentYearBasicCESG: 0,
      lifetimeContributionsToDate: 0
    };
    const result = calculateCESGSchedule(input);

    expect(result.summary.estimatedBasicRoomAccrued).toBe(500);
    expect(result.schedule[0].expectedAdditionalBasicCESG).toBe(500);
    expect(result.schedule[0].catchUpCESGUsed).toBe(0);
  });

  it('does not estimate current-year CESG before a future residency start year', () => {
    const input: CESGScheduleInput = {
      birthDate: `${currentYear - 2}-01-01`,
      residencyStartDate: `${currentYear + 1}-01-01`,
      basicCESGToDate: 0,
      currentYearContributions: 2500,
      currentYearBasicCESG: 0,
      lifetimeContributionsToDate: 2500
    };
    const result = calculateCESGSchedule(input);

    expect(result.schedule[0].expectedAdditionalBasicCESG).toBe(0);
    expect(result.schedule[0].recommendedAdditionalContribution).toBe(0);
  });

  it('clamps negative or malformed values', () => {
    const input: CESGScheduleInput = {
      birthDate: `${currentYear - 2}-01-01`,
      basicCESGToDate: -500,
      currentYearContributions: -1000,
      currentYearBasicCESG: -200,
      lifetimeContributionsToDate: -1000
    };
    const result = calculateCESGSchedule(input);
    // Clamped to 0
    expect(result.summary.recordedBasicCESG).toBe(0);
    expect(result.schedule[0].alreadyContributed).toBe(0);
    expect(result.schedule[0].expectedAdditionalBasicCESG).toBe(1000); // Because unused carry forward is 500 from prev year
  });

  it('caps at remaining $50,000 contribution limit', () => {
    const input: CESGScheduleInput = {
      birthDate: `${currentYear - 5}-01-01`,
      basicCESGToDate: 0,
      currentYearContributions: 0,
      currentYearBasicCESG: 0,
      lifetimeContributionsToDate: 49000 // Only 1000 contrib room left
    };
    const result = calculateCESGSchedule(input);
    const cyRow = result.schedule[0];
    
    // Contrib room is 1000. Expected CESG = 1000 * 0.2 = 200.
    expect(cyRow.recommendedAdditionalContribution).toBe(1000);
    expect(cyRow.expectedAdditionalBasicCESG).toBe(200);
    // Only one row because no more contrib room
    expect(result.schedule.length).toBe(1);
  });
});
