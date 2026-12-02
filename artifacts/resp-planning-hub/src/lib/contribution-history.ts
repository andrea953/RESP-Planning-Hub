import { z } from 'zod';

export type ContributionEntryKind = 'contribution' | 'basic_cesg';

export interface ContributionHistoryEntry {
  id: string;
  date: string;
  kind: ContributionEntryKind;
  amount: number;
}

export interface ContributionHistoryOpening {
  contributionsToDate: number;
  basicCESGToDate: number;
  currentYearContributions: number;
  currentYearBasicCESG: number;
}

const calendarDate = z.string().regex(/^\d{4}-\d{2}-\d{2}$/).refine((value) => {
  const [year, month, day] = value.split('-').map(Number);
  const parsed = new Date(Date.UTC(year, month - 1, day));
  return !Number.isNaN(parsed.getTime()) && parsed.toISOString().slice(0, 10) === value;
}, 'Enter a valid calendar date.');

export const contributionEntrySchema = z.object({
  date: calendarDate.refine((value) => value <= getLocalCalendarDate(), 'A recorded transaction cannot be in the future.'),
  kind: z.enum(['contribution', 'basic_cesg']),
  amount: z.coerce.number().finite().min(0.01, 'Enter an amount greater than $0.').max(10_000_000, 'Enter an amount under $10,000,000.'),
});

export type ContributionEntryInput = z.input<typeof contributionEntrySchema>;
export type ContributionEntryValues = z.output<typeof contributionEntrySchema>;

const storedEntrySchema = z.object({
  id: z.string().min(1).max(80),
  date: calendarDate,
  kind: z.enum(['contribution', 'basic_cesg']),
  amount: z.number().finite().positive().max(10_000_000),
});

function nonNegativeAmount(value: unknown): number {
  const amount = typeof value === 'number' ? value : Number(value);
  return Number.isFinite(amount) ? Math.min(10_000_000, Math.max(0, amount)) : 0;
}

export function getLocalCalendarDate(date = new Date()): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export function normalizeContributionHistory(value: unknown): ContributionHistoryEntry[] {
  if (!Array.isArray(value)) return [];
  const validEntries = value
    .map((entry) => storedEntrySchema.safeParse(entry))
    .filter((result): result is { success: true; data: ContributionHistoryEntry } => result.success)
    .map((result) => result.data);
  const seenIds = new Set<string>();
  return validEntries
    .filter((entry) => {
      if (seenIds.has(entry.id)) return false;
      seenIds.add(entry.id);
      return true;
    })
    .sort((left, right) => right.date.localeCompare(left.date) || right.id.localeCompare(left.id));
}

export function normalizeHistoryOpening(value: unknown): ContributionHistoryOpening | undefined {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return undefined;
  const opening = value as Record<string, unknown>;
  const fields: Array<keyof ContributionHistoryOpening> = [
    'contributionsToDate',
    'basicCESGToDate',
    'currentYearContributions',
    'currentYearBasicCESG',
  ];
  if (fields.some((field) =>
    typeof opening[field] !== 'number' ||
    !Number.isFinite(opening[field]) ||
    (opening[field] as number) < 0 ||
    (opening[field] as number) > 10_000_000
  )) return undefined;
  return {
    contributionsToDate: nonNegativeAmount(opening.contributionsToDate),
    basicCESGToDate: nonNegativeAmount(opening.basicCESGToDate),
    currentYearContributions: nonNegativeAmount(opening.currentYearContributions),
    currentYearBasicCESG: nonNegativeAmount(opening.currentYearBasicCESG),
  };
}

export function makeHistoryOpeningFromLegacy(totals: {
  priorContributions?: number;
  basicCESGToDate?: number;
  priorCESG?: number;
  currentYearContributions?: number;
  currentYearBasicCESG?: number;
}): ContributionHistoryOpening {
  return {
    contributionsToDate: nonNegativeAmount(totals.priorContributions),
    basicCESGToDate: nonNegativeAmount(totals.basicCESGToDate ?? totals.priorCESG),
    currentYearContributions: nonNegativeAmount(totals.currentYearContributions),
    currentYearBasicCESG: nonNegativeAmount(totals.currentYearBasicCESG),
  };
}

export function getEffectiveHistoryTotals(
  legacy: {
    priorContributions?: number;
    basicCESGToDate?: number;
    priorCESG?: number;
    currentYearContributions?: number;
    currentYearBasicCESG?: number;
  },
  opening?: ContributionHistoryOpening,
  entries: ContributionHistoryEntry[] = [],
  year = new Date().getFullYear(),
) {
  if (!opening) {
    return {
      lifetimeContributions: nonNegativeAmount(legacy.priorContributions),
      basicCESGToDate: nonNegativeAmount(legacy.basicCESGToDate ?? legacy.priorCESG),
      currentYearContributions: nonNegativeAmount(legacy.currentYearContributions),
      currentYearBasicCESG: nonNegativeAmount(legacy.currentYearBasicCESG),
    };
  }

  const currentYear = String(year);
  const currentYearEntries = entries.filter((entry) => entry.date.slice(0, 4) === currentYear);
  const entryContributions = entries
    .filter((entry) => entry.kind === 'contribution')
    .reduce((sum, entry) => sum + entry.amount, 0);
  const entryBasicCESG = entries
    .filter((entry) => entry.kind === 'basic_cesg')
    .reduce((sum, entry) => sum + entry.amount, 0);
  return {
    lifetimeContributions: opening.contributionsToDate + entryContributions,
    basicCESGToDate: opening.basicCESGToDate + entryBasicCESG,
    currentYearContributions: opening.currentYearContributions + currentYearEntries
      .filter((entry) => entry.kind === 'contribution')
      .reduce((sum, entry) => sum + entry.amount, 0),
    currentYearBasicCESG: opening.currentYearBasicCESG + currentYearEntries
      .filter((entry) => entry.kind === 'basic_cesg')
      .reduce((sum, entry) => sum + entry.amount, 0),
  };
}
