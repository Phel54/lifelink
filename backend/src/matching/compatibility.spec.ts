import { BloodType } from '../common/enums';
import { canDonateTo, compatibleDonorTypes } from './compatibility';

const ALL = Object.values(BloodType);

/**
 * TC-U1..TC-U10 — unit tests for the compatibility matrix (FR-M2).
 * Verifies all 8 recipient rows of the authoritative matrix (Design §5.4)
 * plus the two well-known universal properties.
 */
describe('compatibility matrix (FR-M2)', () => {
  const expected: Record<string, string[]> = {
    'A+': ['A+', 'A-', 'O+', 'O-'],
    'A-': ['A-', 'O-'],
    'B+': ['B+', 'B-', 'O+', 'O-'],
    'B-': ['B-', 'O-'],
    'AB+': ['A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-'],
    'AB-': ['A-', 'B-', 'AB-', 'O-'],
    'O+': ['O+', 'O-'],
    'O-': ['O-'],
  };

  it.each(Object.entries(expected))('recipient %s accepts exactly %j', (recipient, donors) => {
    const got = compatibleDonorTypes(recipient as BloodType).sort();
    expect(got).toEqual([...donors].sort());
  });

  it('O- is a universal donor (can give to every type)', () => {
    for (const r of ALL) expect(canDonateTo(BloodType.O_NEG, r)).toBe(true);
  });

  it('AB+ is a universal recipient (can receive from every type)', () => {
    for (const d of ALL) expect(canDonateTo(d, BloodType.AB_POS)).toBe(true);
  });

  it('rejects known-dangerous pairs', () => {
    expect(canDonateTo(BloodType.A_POS, BloodType.O_NEG)).toBe(false);
    expect(canDonateTo(BloodType.AB_POS, BloodType.A_POS)).toBe(false);
    expect(canDonateTo(BloodType.B_POS, BloodType.A_POS)).toBe(false);
    expect(canDonateTo(BloodType.O_POS, BloodType.A_NEG)).toBe(false); // Rh mismatch
  });
});
