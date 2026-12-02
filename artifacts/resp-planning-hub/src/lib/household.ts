import { CalculatorAssumptions, calculateRESP, CalculatorResult } from './calculator';
import {
  getEffectiveHistoryTotals,
  normalizeContributionHistory,
  normalizeHistoryOpening,
  type ContributionHistoryEntry,
  type ContributionHistoryOpening,
} from './contribution-history';

export type AccountType = 'Individual' | 'Family';

export interface BeneficiaryAllocation extends CalculatorAssumptions {
  id: string;
  name: string;
  // We'll store active scenario on the beneficiary to persist it
  activeScenarioId?: string;
  birthDate?: string;
  residencyStartDate?: string;
  basicCESGToDate?: number;
  currentYearContributions?: number;
  currentYearBasicCESG?: number;
  lastContributionDate?: string;
  lastGrantDate?: string;
  contributionHistory?: ContributionHistoryEntry[];
  historyOpening?: ContributionHistoryOpening;
}

export interface RESPAccount {
  id: string;
  name: string;
  type: AccountType;
  pooledCurrentBalance?: number;
  beneficiaries: BeneficiaryAllocation[];
}

export interface FamilyBalanceAllocation {
  beneficiaryId: string;
  attributedContributions: number;
  attributedGrants: number;
  allocationWeight: number;
  allocatedBalance: number;
}

export interface HouseholdState {
  accounts: RESPAccount[];
}

export interface AccountResult {
  accountId: string;
  beneficiaryResults: Record<string, CalculatorResult>;
  totalProjectedBalance: number;
  totalFamilyContributions: number;
  totalCESG: number;
  totalInvestmentGrowth: number;
  totalInflatedCost: number;
  totalGapOrSurplus: number;
}

export interface HouseholdResult {
  accountResults: Record<string, AccountResult>;
  totalProjectedBalance: number;
  totalFamilyContributions: number;
  totalCESG: number;
  totalInvestmentGrowth: number;
  totalInflatedCost: number;
  totalGapOrSurplus: number;
}

export function generateId() {
  return Math.random().toString(36).substring(2, 9);
}

export const defaultBeneficiary: Omit<BeneficiaryAllocation, 'id' | 'name'> = {
  childAge: 0,
  educationStartAge: 18,
  currentBalance: 0,
  contributionAmount: 2500,
  contributionFrequency: 'annual',
  expectedReturn: 5,
  glidepathEndReturn: undefined,
  glidepathStyle: 'linear',
  glidepathAnnualFees: 0.7,
  tuitionInflation: 2.23,
  roomBoardInflation: 2.1,
  currentAnnualCost: 19734,
  currentAnnualTuition: 7734,
  currentAnnualRoomBoard: 12000,
  yearsOfStudy: 4,
  basicCESGRate: 20,
  annualCESGMax: 500,
  lifetimeCESGMax: 7200,
  lifetimeContributionLimit: 50000,
  priorContributions: 0,
  priorCESG: 0,
  activeScenarioId: 'annual_grant',
  birthDate: `${new Date().getFullYear()}-01-01`,
  residencyStartDate: `${new Date().getFullYear()}-01-01`,
  basicCESGToDate: 0,
  currentYearContributions: 0,
  currentYearBasicCESG: 0,
  lastContributionDate: '',
  lastGrantDate: '',
};

export const defaultHouseholdState: HouseholdState = {
  accounts: []
};

export function allocateFamilyBalance(
  beneficiaries: BeneficiaryAllocation[],
  pooledBalance: number
): FamilyBalanceAllocation[] {
  const safeBalance = Math.max(0, pooledBalance || 0);
  const weights = beneficiaries.map((beneficiary) => {
    const effective = getEffectiveBeneficiary(beneficiary);
    const attributedContributions = Math.max(0, effective.priorContributions || 0);
    const attributedGrants = Math.max(
      0,
      effective.basicCESGToDate ?? effective.priorCESG ?? 0
    );

    return {
      beneficiaryId: beneficiary.id,
      attributedContributions,
      attributedGrants,
      allocationWeight: attributedContributions + attributedGrants
    };
  });
  const totalWeight = weights.reduce((sum, item) => sum + item.allocationWeight, 0);

  return weights.map((item) => ({
    ...item,
    allocatedBalance: beneficiaries.length === 0
      ? 0
      : totalWeight > 0
        ? safeBalance * (item.allocationWeight / totalWeight)
        : safeBalance / beneficiaries.length
  }));
}

export function getEffectiveBeneficiary(beneficiary: BeneficiaryAllocation): BeneficiaryAllocation {
  const entries = normalizeContributionHistory(beneficiary.contributionHistory);
  const opening = normalizeHistoryOpening(beneficiary.historyOpening);
  const totals = getEffectiveHistoryTotals(beneficiary, opening, entries);
  const lastOfKind = (kind: ContributionHistoryEntry['kind'], legacyDate?: string) =>
    [entries.find((entry) => entry.kind === kind)?.date, legacyDate]
      .filter((date): date is string => Boolean(date))
      .sort((left, right) => right.localeCompare(left))[0] ?? '';
  return {
    ...beneficiary,
    priorContributions: totals.lifetimeContributions,
    basicCESGToDate: totals.basicCESGToDate,
    priorCESG: totals.basicCESGToDate,
    currentYearContributions: totals.currentYearContributions,
    currentYearBasicCESG: totals.currentYearBasicCESG,
    lastContributionDate: lastOfKind('contribution', beneficiary.lastContributionDate),
    lastGrantDate: lastOfKind('basic_cesg', beneficiary.lastGrantDate),
    contributionHistory: entries,
    ...(opening ? { historyOpening: opening } : {}),
  };
}

export function calculateHousehold(state: HouseholdState): HouseholdResult {
  let totalProjectedBalance = 0;
  let totalFamilyContributions = 0;
  let totalCESG = 0;
  let totalInvestmentGrowth = 0;
  let totalInflatedCost = 0;
  let totalGapOrSurplus = 0;

  const accountResults: Record<string, AccountResult> = {};

  for (const account of state.accounts) {
    let accProjectedBalance = 0;
    let accFamilyContributions = 0;
    let accCESG = 0;
    let accInvestmentGrowth = 0;
    let accInflatedCost = 0;
    let accGapOrSurplus = 0;

    const beneficiaryResults: Record<string, CalculatorResult> = {};

    for (const sourceBeneficiary of account.beneficiaries) {
      const ben = getEffectiveBeneficiary(sourceBeneficiary);
      const res = calculateRESP(ben);
      beneficiaryResults[ben.id] = res;

      accProjectedBalance += res.projectedBalanceAtSchoolStart;
      accFamilyContributions += res.totalFamilyContributions;
      accCESG += res.totalCESG;
      accInvestmentGrowth += res.totalInvestmentGrowth;
      accInflatedCost += res.totalInflatedCost;
      accGapOrSurplus += res.gapOrSurplus;
    }

    accountResults[account.id] = {
      accountId: account.id,
      beneficiaryResults,
      totalProjectedBalance: accProjectedBalance,
      totalFamilyContributions: accFamilyContributions,
      totalCESG: accCESG,
      totalInvestmentGrowth: accInvestmentGrowth,
      totalInflatedCost: accInflatedCost,
      totalGapOrSurplus: accGapOrSurplus
    };

    totalProjectedBalance += accProjectedBalance;
    totalFamilyContributions += accFamilyContributions;
    totalCESG += accCESG;
    totalInvestmentGrowth += accInvestmentGrowth;
    totalInflatedCost += accInflatedCost;
    totalGapOrSurplus += accGapOrSurplus;
  }

  return {
    accountResults,
    totalProjectedBalance,
    totalFamilyContributions,
    totalCESG,
    totalInvestmentGrowth,
    totalInflatedCost,
    totalGapOrSurplus
  };
}

export function findDuplicateBeneficiaryNames(state: HouseholdState): string[] {
  const nameCounts: Record<string, number> = {};
  for (const acc of state.accounts) {
    for (const ben of acc.beneficiaries) {
      const normalized = ben.name.trim().toLowerCase();
      if (normalized) {
        nameCounts[normalized] = (nameCounts[normalized] || 0) + 1;
      }
    }
  }
  return Object.keys(nameCounts).filter(name => nameCounts[name] > 1);
}

export function validateHouseholdState(state: any): HouseholdState {
  if (!state || typeof state !== 'object' || !Array.isArray(state.accounts)) {
    return defaultHouseholdState;
  }
  
  const validAccounts = state.accounts.map((acc: any) => {
    if (!acc || typeof acc !== 'object') return null;
    const isFamily = acc.type === 'Family';
    
    let beneficiaries = Array.isArray(acc.beneficiaries) ? acc.beneficiaries : [];
    if (!isFamily && beneficiaries.length > 1) {
      beneficiaries = [beneficiaries[0]]; // Individual only has 1
    }
    
    // Ensure every beneficiary has required fields
    const validBeneficiaries = beneficiaries.map((ben: any) => {
      const b = {
        ...defaultBeneficiary,
        ...ben, // overwrite defaults with saved values
        id: ben.id || generateId(),
        name: ben.name || 'Child',
        residencyStartDate: ben.residencyStartDate || ben.birthDate || defaultBeneficiary.birthDate,
        contributionHistory: normalizeContributionHistory(ben.contributionHistory),
        historyOpening: normalizeHistoryOpening(ben.historyOpening)
      };
      if (
        ben.currentAnnualTuition === undefined &&
        ben.currentAnnualRoomBoard === undefined
      ) {
        b.currentAnnualTuition = Math.max(0, ben.currentAnnualCost ?? defaultBeneficiary.currentAnnualCost);
        b.currentAnnualRoomBoard = 0;
      }
      b.currentAnnualCost =
        Math.max(0, b.currentAnnualTuition || 0) +
        Math.max(0, b.currentAnnualRoomBoard || 0);
      // Migrate priorCESG to basicCESGToDate if basicCESGToDate is newly added
      if (b.basicCESGToDate === 0 && b.priorCESG > 0 && ben.basicCESGToDate === undefined) {
        b.basicCESGToDate = b.priorCESG;
      }
      return b;
    });

    if (validBeneficiaries.length === 0) {
      validBeneficiaries.push({
        ...defaultBeneficiary,
        id: generateId(),
        name: 'Child 1'
      });
    }

    return {
      id: acc.id || generateId(),
      name: acc.name === 'Sample RESP' ? 'RESP 1' : (acc.name || 'RESP Account'),
      type: isFamily ? 'Family' : 'Individual',
      pooledCurrentBalance: Math.max(0, Number(acc.pooledCurrentBalance) || 0),
      beneficiaries: validBeneficiaries
    };
  }).filter(Boolean);

  return { accounts: validAccounts as RESPAccount[] };
}
