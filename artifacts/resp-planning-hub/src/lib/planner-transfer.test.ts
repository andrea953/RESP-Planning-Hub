import { describe, it, expect } from 'vitest';
import { createTransferPayload, parseTransferPayload } from './planner-transfer';
import { defaultBeneficiary } from './household';

describe('planner-transfer', () => {
  it('creates and parses payload correctly', () => {
    const payload = createTransferPayload('Acc', 'Ben', defaultBeneficiary, {
      projections: [],
      projectedBalanceAtSchoolStart: 100000,
      totalFamilyContributions: 20000,
      totalCESG: 4000,
      totalInvestmentGrowth: 76000,
      inflatedAnnualCost: 25000,
      totalInflatedCost: 100000,
      gapOrSurplus: 0
    });
    
    expect(payload.mappedInputs.contributionAvailable).toBe(20000);
    expect(payload.mappedInputs.grantsAvailable).toBe(4000);
    expect(payload.mappedInputs.growthAvailable).toBe(76000);
    expect(payload.mappedInputs.annualEligibleCosts).toBe(20000);
    expect(payload.mappedInputs.annualTuitionCosts).toBe(20000);
    expect(payload.mappedInputs.annualRoomBoardCosts).toBe(0);
    
    const parsed = parseTransferPayload(JSON.stringify(payload));
    expect(parsed).toBeTruthy();
    expect(parsed?.sourceAccountName).toBe('Acc');
  });

  it('rejects malformed payload', () => {
    expect(parseTransferPayload(null)).toBeNull();
    expect(parseTransferPayload('{}')).toBeNull();
    expect(parseTransferPayload(JSON.stringify({ version: 999 }))).toBeNull();
    
    const stalePayload = createTransferPayload('Acc', 'Ben', defaultBeneficiary, {
      projections: [],
      projectedBalanceAtSchoolStart: 0,
      totalFamilyContributions: 0,
      totalCESG: 0,
      totalInvestmentGrowth: 0,
      inflatedAnnualCost: 0,
      totalInflatedCost: 0,
      gapOrSurplus: 0
    });
    stalePayload.timestamp = Date.now() - 1000 * 60 * 60 * 25; // 25 hours ago
    expect(parseTransferPayload(JSON.stringify(stalePayload))).toBeNull();
  });
});
