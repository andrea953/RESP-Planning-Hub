import { describe, it, expect } from 'vitest';
import { 
  calculateHousehold, 
  allocateFamilyBalance,
  validateHouseholdState, 
  findDuplicateBeneficiaryNames,
  defaultHouseholdState
} from './household';
import { defaultBeneficiary } from './household';

describe('Household Logic', () => {
  it('calculates totals correctly across multiple accounts and beneficiaries', () => {
    const state = {
      accounts: [
        {
          id: 'acc1',
          name: 'Acc 1',
          type: 'Individual' as const,
          beneficiaries: [
            {
              ...defaultBeneficiary,
              id: 'ben1',
              name: 'Alice',
              contributionAmount: 1000,
              contributionFrequency: 'annual' as const,
              priorContributions: 0,
              priorCESG: 0,
            }
          ]
        },
        {
          id: 'acc2',
          name: 'Acc 2',
          type: 'Family' as const,
          beneficiaries: [
            {
              ...defaultBeneficiary,
              id: 'ben2',
              name: 'Bob',
              contributionAmount: 2000,
              contributionFrequency: 'annual' as const,
            },
            {
              ...defaultBeneficiary,
              id: 'ben3',
              name: 'Charlie',
              contributionAmount: 3000,
              contributionFrequency: 'annual' as const,
            }
          ]
        }
      ]
    };

    const result = calculateHousehold(state);
    
    // Alice 1000/yr for 18 years = 18000
    // Bob 2000/yr for 18 years = 36000
    // Charlie 3000/yr for 18 years = 50000 (hits limit of 50k)
    // Total family contribs = 18000 + 36000 + 50000 = 104000

    expect(result.accountResults['acc1'].totalFamilyContributions).toBe(18000);
    expect(result.accountResults['acc2'].totalFamilyContributions).toBe(86000); // 36000 + 50000
    expect(result.totalFamilyContributions).toBe(104000);
  });

  it('detects duplicate beneficiary names', () => {
    const state = {
      accounts: [
        {
          id: '1',
          name: 'A',
          type: 'Individual' as const,
          beneficiaries: [
            { ...defaultBeneficiary, id: 'b1', name: 'Alice ' }
          ]
        },
        {
          id: '2',
          name: 'B',
          type: 'Family' as const,
          beneficiaries: [
            { ...defaultBeneficiary, id: 'b2', name: 'alice' },
            { ...defaultBeneficiary, id: 'b3', name: 'Bob' }
          ]
        }
      ]
    };
    const duplicates = findDuplicateBeneficiaryNames(state);
    expect(duplicates).toEqual(['alice']);
  });

  it('validates and repairs broken state', () => {
    expect(validateHouseholdState(null)).toEqual(defaultHouseholdState);
    expect(validateHouseholdState({})).toEqual(defaultHouseholdState);
    expect(validateHouseholdState({ accounts: [] })).toEqual(defaultHouseholdState);

    const badState = {
      accounts: [
        {
          id: 'acc1',
          type: 'Individual', // Should be limited to 1 ben
          beneficiaries: [
            { id: 'b1', name: 'b1' },
            { id: 'b2', name: 'b2' }
          ]
        }
      ]
    };

    const fixed = validateHouseholdState(badState);
    expect(fixed.accounts[0].beneficiaries.length).toBe(1);
    expect(fixed.accounts[0].beneficiaries[0].id).toBe('b1');
  });

  it('allocates a pooled family balance using contributions and grants', () => {
    const beneficiaries = [
      {
        ...defaultBeneficiary,
        id: 'b1',
        name: 'Alice',
        priorContributions: 20000,
        basicCESGToDate: 4000
      },
      {
        ...defaultBeneficiary,
        id: 'b2',
        name: 'Bob',
        priorContributions: 10000,
        basicCESGToDate: 2000
      }
    ];

    const allocations = allocateFamilyBalance(beneficiaries, 45000);

    expect(allocations[0].allocationWeight).toBe(24000);
    expect(allocations[0].allocatedBalance).toBe(30000);
    expect(allocations[1].allocatedBalance).toBe(15000);
  });

  it('splits a pooled family balance equally when no history is entered', () => {
    const beneficiaries = [
      { ...defaultBeneficiary, id: 'b1', name: 'Alice' },
      { ...defaultBeneficiary, id: 'b2', name: 'Bob' }
    ];

    const allocations = allocateFamilyBalance(beneficiaries, 10000);

    expect(allocations.map(item => item.allocatedBalance)).toEqual([5000, 5000]);
  });
});