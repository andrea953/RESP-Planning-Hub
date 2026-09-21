import { describe, it, expect } from 'vitest';
import { createTransferPayload, parseTransferPayload } from './planner-transfer';
import { defaultBeneficiary } from './household';
import { calculateRESP } from './calculator';

describe('planner-transfer', () => {
  it('creates and parses payload correctly', () => {
    const payload = createTransferPayload('Acc', 'Ben', defaultBeneficiary, {
      projections: [],
      projectedBalanceAtSchoolStart: 100000,
      totalFamilyContributions: 20000,
      totalCESG: 4000,
      totalInvestmentGrowth: 76000,
      inflatedAnnualCost: 25000,
      inflatedAnnualTuition: 10000,
      inflatedAnnualRoomBoard: 15000,
      totalInflatedCost: 100000,
      totalInflatedTuition: 40000,
      totalInflatedRoomBoard: 60000,
      gapOrSurplus: 0
    });
    
    expect(payload.mappedInputs.contributionAvailable).toBe(20000);
    expect(payload.mappedInputs.grantsAvailable).toBe(4000);
    expect(payload.mappedInputs.growthAvailable).toBe(76000);
    expect(payload.mappedInputs.annualEligibleCosts).toBe(25000);
    expect(payload.mappedInputs.annualTuitionCosts).toBe(10000);
    expect(payload.mappedInputs.annualRoomBoardCosts).toBe(15000);
    expect(payload.mappedInputs.annualTuitionInflation).toBe(2.23);
    expect(payload.mappedInputs.annualRoomBoardInflation).toBe(2.1);
    expect(payload.mappedInputs.annualReturnRate).toBe(5);
    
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
      inflatedAnnualTuition: 0,
      inflatedAnnualRoomBoard: 0,
      totalInflatedCost: 0,
      totalInflatedTuition: 0,
      totalInflatedRoomBoard: 0,
      gapOrSurplus: 0
    });
    stalePayload.timestamp = Date.now() - 1000 * 60 * 60 * 25; // 25 hours ago
    expect(parseTransferPayload(JSON.stringify(stalePayload))).toBeNull();
  });

  it('rolls over costs already inflated to the education start date', () => {
    const assumptions = {
      ...defaultBeneficiary,
      childAge: 17,
      educationStartAge: 18,
      currentAnnualTuition: 10000,
      currentAnnualRoomBoard: 10000,
      tuitionInflation: 10,
      roomBoardInflation: 2,
      yearsOfStudy: 2,
    };
    const result = calculateRESP(assumptions);
    const payload = createTransferPayload('Acc', 'Ben', assumptions, result);

    expect(payload.mappedInputs.annualTuitionCosts).toBeCloseTo(11000);
    expect(payload.mappedInputs.annualRoomBoardCosts).toBeCloseTo(10200);
    expect(payload.mappedInputs.annualTuitionInflation).toBe(10);
    expect(payload.mappedInputs.annualRoomBoardInflation).toBe(2);
    const finalDisplayedReturn = Number(
      result.projections[result.projections.length - 1].annualReturnRate.toFixed(1)
    );
    expect(payload.mappedInputs.annualReturnRate).toBe(finalDisplayedReturn);
  });

  it('uses the same one-decimal final return shown in the Savings Planner', () => {
    const assumptions = {
      ...defaultBeneficiary,
      childAge: 17,
      educationStartAge: 18,
      glidepathStyle: 'education_target_date' as const,
      glidepathEndReturn: 2,
      glidepathAnnualFees: 0.7,
    };
    const result = calculateRESP(assumptions);
    const payload = createTransferPayload('Acc', 'Ben', assumptions, result);

    expect(result.projections[0].annualReturnRate).toBeCloseTo(2.66);
    expect(payload.mappedInputs.annualReturnRate).toBe(2.7);
  });

  it('rolls over the explicitly entered linear glidepath end return', () => {
    const assumptions = {
      ...defaultBeneficiary,
      glidepathStyle: 'linear' as const,
      glidepathEndReturn: 4,
    };
    const result = calculateRESP(assumptions);
    const finalProjection = result.projections[result.projections.length - 1];
    const payload = createTransferPayload('Acc', 'Ben', assumptions, {
      ...result,
      projections: [
        ...result.projections.slice(0, -1),
        { ...finalProjection, annualReturnRate: 2.66 }
      ]
    });

    expect(payload.mappedInputs.annualReturnRate).toBe(4);
  });
});
