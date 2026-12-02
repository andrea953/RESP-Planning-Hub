import { describe, expect, it } from 'vitest';
import {
  getEffectiveHistoryTotals,
  getLocalCalendarDate,
  makeHistoryOpeningFromLegacy,
  contributionEntrySchema,
  normalizeContributionHistory,
  normalizeHistoryOpening,
  type ContributionHistoryEntry,
} from './contribution-history';
import { allocateFamilyBalance, calculateHousehold, defaultBeneficiary, getEffectiveBeneficiary } from './household';

describe('contribution history', () => {
  it('keeps legacy totals as an opening balance and adds dated history once', () => {
    const legacy = {
      priorContributions: 12_000,
      basicCESGToDate: 2_400,
      currentYearContributions: 1_000,
      currentYearBasicCESG: 200,
    };
    const opening = makeHistoryOpeningFromLegacy(legacy);
    const today = getLocalCalendarDate();
    const thisYear = today.slice(0, 4);
    const entries: ContributionHistoryEntry[] = [
      { id: 'c1', date: today, kind: 'contribution', amount: 500 },
      { id: 'g1', date: today, kind: 'basic_cesg', amount: 100 },
      { id: 'c2', date: `${Number(thisYear) - 1}-06-05`, kind: 'contribution', amount: 1_250 },
    ];

    expect(getEffectiveHistoryTotals(legacy, opening, entries, Number(thisYear))).toEqual({
      lifetimeContributions: 13_750,
      basicCESGToDate: 2_500,
      currentYearContributions: 1_500,
      currentYearBasicCESG: 300,
    });
  });

  it('uses dated entries for lifetime contribution limits in projections', () => {
    const year = getLocalCalendarDate().slice(0, 4);
    const result = calculateHousehold({ accounts: [{
      id: 'account',
      name: 'Individual RESP',
      type: 'Individual',
      beneficiaries: [{
        ...defaultBeneficiary,
        id: 'beneficiary',
        name: 'Child',
        childAge: 10,
        educationStartAge: 11,
        contributionAmount: 2_500,
        priorContributions: 0,
        historyOpening: {
          contributionsToDate: 49_000,
          basicCESGToDate: 7_200,
          currentYearContributions: 0,
          currentYearBasicCESG: 0,
        },
        contributionHistory: [{
          id: 'last-thousand',
          date: `${year}-04-10`,
          kind: 'contribution',
          amount: 1_000,
        }],
      }],
    }] });

    expect(result.accountResults.account.totalFamilyContributions).toBe(0);
  });

  it('counts current-year CESG records before projecting additional grant', () => {
    const today = getLocalCalendarDate();
    const year = today.slice(0, 4);
    const result = calculateHousehold({ accounts: [{
      id: 'account',
      name: 'Individual RESP',
      type: 'Individual',
      beneficiaries: [{
        ...defaultBeneficiary,
        id: 'beneficiary',
        name: 'Child',
        childAge: 8,
        educationStartAge: 9,
        contributionAmount: 2_500,
        currentBalance: 0,
        birthDate: `${Number(year) - 8}-01-01`,
        residencyStartDate: `${Number(year) - 8}-01-01`,
        historyOpening: {
          contributionsToDate: 0,
          basicCESGToDate: 0,
          currentYearContributions: 0,
          currentYearBasicCESG: 0,
        },
        contributionHistory: [
          { id: 'contribution', date: today, kind: 'contribution', amount: 2_500 },
          { id: 'grant', date: today, kind: 'basic_cesg', amount: 500 },
        ],
      }],
    }] });

    expect(result.accountResults.account.beneficiaryResults.beneficiary.totalCESG).toBe(500);
  });

  it('uses logged contributions and grants for family RESP allocation weights', () => {
    const effective = getEffectiveBeneficiary({
      ...defaultBeneficiary,
      id: 'child-a',
      name: 'Child A',
      priorContributions: 0,
      priorCESG: 0,
      historyOpening: {
        contributionsToDate: 10_000,
        basicCESGToDate: 2_000,
        currentYearContributions: 0,
        currentYearBasicCESG: 0,
      },
      contributionHistory: [{
        id: 'extra-contribution',
        date: getLocalCalendarDate(),
        kind: 'contribution',
        amount: 10_000,
      }],
    });
    expect(effective.priorContributions).toBe(20_000);
    expect(effective.basicCESGToDate).toBe(2_000);
    const allocation = allocateFamilyBalance([
      effective,
      {
        ...defaultBeneficiary,
        id: 'child-b',
        name: 'Child B',
        priorContributions: 10_000,
        basicCESGToDate: 2_000,
      },
    ], 34_000);
    expect(allocation[0].allocationWeight).toBe(22_000);
    expect(allocation[0].allocatedBalance).toBe(22_000);
    expect(allocation[1].allocatedBalance).toBe(12_000);
  });

  it('filters malformed stored entries and sorts valid entries newest first', () => {
    const validDate = getLocalCalendarDate();
    const entries = normalizeContributionHistory([
      { id: 'old', date: '2024-01-31', kind: 'contribution', amount: 200 },
      { id: 'future-or-invalid', date: '2026-02-31', kind: 'contribution', amount: 400 },
      { id: 'new', date: validDate, kind: 'basic_cesg', amount: 50 },
      { id: 'negative', date: validDate, kind: 'contribution', amount: -1 },
    ]);
    expect(entries.map((entry) => entry.id)).toEqual(
      validDate > '2024-01-31' ? ['new', 'old'] : ['old', 'new'],
    );
    expect(normalizeHistoryOpening({})).toBeUndefined();
    expect(normalizeHistoryOpening({
      contributionsToDate: -1,
      basicCESGToDate: 0,
      currentYearContributions: 0,
      currentYearBasicCESG: 0,
    })).toBeUndefined();
  });

  it('rejects invalid amounts, calendar dates, and future transactions', () => {
    const tomorrow = new Date();
    tomorrow.setDate(tomorrow.getDate() + 1);
    expect(contributionEntrySchema.safeParse({
      date: getLocalCalendarDate(tomorrow),
      kind: 'contribution',
      amount: 100,
    }).success).toBe(false);
    expect(contributionEntrySchema.safeParse({
      date: '2026-02-31',
      kind: 'contribution',
      amount: 100,
    }).success).toBe(false);
    expect(contributionEntrySchema.safeParse({
      date: getLocalCalendarDate(),
      kind: 'basic_cesg',
      amount: 0,
    }).success).toBe(false);
  });
});
