import { BloodType } from '../common/enums';

/**
 * Authoritative ABO/Rh blood-compatibility matrix (SRS FR-M2, Design §5.4).
 * Key: RECIPIENT blood type (the type the hospital requested).
 * Value: the set of DONOR blood types that may safely give to that recipient.
 *
 * Implemented as a constant map + pure functions so it is unit-testable
 * without any database or framework (NFR-T1).
 */
const COMPATIBILITY: Record<BloodType, readonly BloodType[]> = {
  [BloodType.A_POS]: [BloodType.A_POS, BloodType.A_NEG, BloodType.O_POS, BloodType.O_NEG],
  [BloodType.A_NEG]: [BloodType.A_NEG, BloodType.O_NEG],
  [BloodType.B_POS]: [BloodType.B_POS, BloodType.B_NEG, BloodType.O_POS, BloodType.O_NEG],
  [BloodType.B_NEG]: [BloodType.B_NEG, BloodType.O_NEG],
  [BloodType.AB_POS]: [
    BloodType.A_POS,
    BloodType.A_NEG,
    BloodType.B_POS,
    BloodType.B_NEG,
    BloodType.AB_POS,
    BloodType.AB_NEG,
    BloodType.O_POS,
    BloodType.O_NEG,
  ],
  [BloodType.AB_NEG]: [BloodType.A_NEG, BloodType.B_NEG, BloodType.AB_NEG, BloodType.O_NEG],
  [BloodType.O_POS]: [BloodType.O_POS, BloodType.O_NEG],
  [BloodType.O_NEG]: [BloodType.O_NEG],
};

/** Donor types that may give to the given recipient type. */
export function compatibleDonorTypes(recipient: BloodType): BloodType[] {
  return [...COMPATIBILITY[recipient]];
}

/** True if `donor` blood may be given to `recipient`. */
export function canDonateTo(donor: BloodType, recipient: BloodType): boolean {
  return COMPATIBILITY[recipient].includes(donor);
}
