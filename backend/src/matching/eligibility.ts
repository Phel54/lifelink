import { REST_PERIOD_DAYS } from '../common/enums';

export const MS_PER_DAY = 24 * 60 * 60 * 1000;

export interface DonorEligibilityInput {
  isActive: boolean;
  available: boolean;
  lastDonationDate?: Date | null;
}

export interface EligibilityResult {
  eligible: boolean;
  /** UNAVAILABLE | RESTING | ELIGIBLE */
  reason: 'ELIGIBLE' | 'UNAVAILABLE' | 'RESTING' | 'INACTIVE';
  /** Date the rest period ends, when reason is RESTING. */
  restingUntil?: Date;
}

/**
 * Donor eligibility rule (SRS FR-D3): eligible iff the account is active,
 * availability is on, and the last whole-blood donation was ≥ 90 days ago
 * (or the donor has never donated). Pure function — unit-testable (NFR-T1).
 */
export function evaluateEligibility(donor: DonorEligibilityInput, now: Date = new Date()): EligibilityResult {
  if (!donor.isActive) return { eligible: false, reason: 'INACTIVE' };
  if (!donor.available) return { eligible: false, reason: 'UNAVAILABLE' };
  if (donor.lastDonationDate) {
    const restEnds = new Date(donor.lastDonationDate.getTime() + REST_PERIOD_DAYS * MS_PER_DAY);
    if (now < restEnds) {
      return { eligible: false, reason: 'RESTING', restingUntil: restEnds };
    }
  }
  return { eligible: true, reason: 'ELIGIBLE' };
}

/** Earliest lastDonationDate that still counts as rested, for use in DB queries. */
export function restCutoffDate(now: Date = new Date()): Date {
  return new Date(now.getTime() - REST_PERIOD_DAYS * MS_PER_DAY);
}
