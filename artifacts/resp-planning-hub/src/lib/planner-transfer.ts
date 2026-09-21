import { CalculatorAssumptions, CalculatorResult } from './calculator';
import { WithdrawalInputs } from './withdrawal-calculator';

export const TRANSFER_VERSION = 1;
export const TRANSFER_STORAGE_KEY = 'resp_planner_transfer_v1';

export interface TransferPayload {
  version: number;
  timestamp: number;
  sourceAccountName: string;
  sourceBeneficiaryName: string;
  mappedInputs: Partial<WithdrawalInputs>;
}

export function createTransferPayload(
  accountName: string,
  beneficiaryName: string,
  assumptions: CalculatorAssumptions,
  result: CalculatorResult
): TransferPayload {
  const priorContributions = assumptions.priorContributions || 0;
  const priorCESG = assumptions.priorCESG || 0;
  
  const mappedContributions = priorContributions + result.totalFamilyContributions;
  const mappedGrants = priorCESG + result.totalCESG;
  const mappedGrowth = Math.max(0, result.projectedBalanceAtSchoolStart - mappedContributions - mappedGrants);
  const firstYearTuition =
    result.inflatedAnnualTuition ??
    assumptions.currentAnnualTuition ??
    assumptions.currentAnnualCost;
  const firstYearRoomBoard =
    result.inflatedAnnualRoomBoard ??
    assumptions.currentAnnualRoomBoard ??
    0;
  const finalSavingsYear = result.projections[result.projections.length - 1];
  const finalSavingsReturn =
    assumptions.glidepathStyle !== 'education_target_date' &&
    assumptions.glidepathEndReturn !== undefined
      ? assumptions.glidepathEndReturn
      : finalSavingsYear?.annualReturnRate ?? assumptions.expectedReturn;
  
  const yearsUntilSchool = Math.max(0, assumptions.educationStartAge - assumptions.childAge);
  const studyStartYear = new Date().getFullYear() + yearsUntilSchool;

  return {
    version: TRANSFER_VERSION,
    timestamp: Date.now(),
    sourceAccountName: accountName || 'Unnamed Account',
    sourceBeneficiaryName: beneficiaryName || 'Unnamed Beneficiary',
    mappedInputs: {
      contributionAvailable: mappedContributions,
      grantsAvailable: mappedGrants,
      growthAvailable: mappedGrowth,
      studyStartYear,
      yearsOfStudy: assumptions.yearsOfStudy,
      annualEligibleCosts: firstYearTuition + firstYearRoomBoard,
      annualTuitionCosts: firstYearTuition,
      annualRoomBoardCosts: firstYearRoomBoard,
      annualCostInflation: assumptions.tuitionInflation,
      annualTuitionInflation: assumptions.tuitionInflation,
      annualRoomBoardInflation: assumptions.roomBoardInflation ?? assumptions.tuitionInflation,
      // Match the one-decimal rate displayed in the Savings Planner table.
      annualReturnRate: Math.round(finalSavingsReturn * 10) / 10
    }
  };
}

export function parseTransferPayload(data: string | null): TransferPayload | null {
  if (!data) return null;
  try {
    const parsed = JSON.parse(data);
    if (
      parsed && 
      parsed.version === TRANSFER_VERSION && 
      typeof parsed.timestamp === 'number' && 
      Date.now() - parsed.timestamp < 1000 * 60 * 60 * 24 // 24 hours max
    ) {
       const inputs = parsed.mappedInputs;
       if (!inputs || typeof inputs !== 'object') return null;
       
       const validateNum = (val: any) => typeof val === 'number' && isFinite(val) && val >= 0;
       
       if (
         validateNum(inputs.contributionAvailable) &&
         validateNum(inputs.grantsAvailable) &&
         validateNum(inputs.growthAvailable) &&
         validateNum(inputs.studyStartYear) &&
         validateNum(inputs.yearsOfStudy) &&
          validateNum(inputs.annualEligibleCosts) &&
          (inputs.annualTuitionCosts === undefined || validateNum(inputs.annualTuitionCosts)) &&
          (inputs.annualRoomBoardCosts === undefined || validateNum(inputs.annualRoomBoardCosts)) &&
           (inputs.annualTuitionInflation === undefined || validateNum(inputs.annualTuitionInflation)) &&
           (inputs.annualRoomBoardInflation === undefined || validateNum(inputs.annualRoomBoardInflation)) &&
           (inputs.annualReturnRate === undefined || validateNum(inputs.annualReturnRate)) &&
         validateNum(inputs.annualCostInflation)
       ) {
         return parsed;
       }
    }
    return null;
  } catch {
    return null;
  }
}
