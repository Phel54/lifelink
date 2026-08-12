import { evaluateEligibility, restCutoffDate, MS_PER_DAY } from './eligibility';

/**
 * TC-U11..TC-U16 — unit tests for the donor-eligibility rule (FR-D3).
 */
describe('donor eligibility (FR-D3)', () => {
  const now = new Date('2026-08-13T12:00:00Z');

  it('never-donated, active + available donor is eligible', () => {
    expect(evaluateEligibility({ isActive: true, available: true, lastDonationDate: null }, now)).toEqual({
      eligible: true,
      reason: 'ELIGIBLE',
    });
  });

  it('donor who donated 91 days ago is eligible again', () => {
    const last = new Date(now.getTime() - 91 * MS_PER_DAY);
    expect(evaluateEligibility({ isActive: true, available: true, lastDonationDate: last }, now).eligible).toBe(true);
  });

  it('donor who donated exactly 90 days ago is eligible (boundary)', () => {
    const last = new Date(now.getTime() - 90 * MS_PER_DAY);
    expect(evaluateEligibility({ isActive: true, available: true, lastDonationDate: last }, now).eligible).toBe(true);
  });

  it('donor who donated 89 days ago is RESTING with a restingUntil date', () => {
    const last = new Date(now.getTime() - 89 * MS_PER_DAY);
    const r = evaluateEligibility({ isActive: true, available: true, lastDonationDate: last }, now);
    expect(r.eligible).toBe(false);
    expect(r.reason).toBe('RESTING');
    expect(r.restingUntil).toEqual(new Date(last.getTime() + 90 * MS_PER_DAY));
  });

  it('unavailable donor is never eligible', () => {
    const r = evaluateEligibility({ isActive: true, available: false, lastDonationDate: null }, now);
    expect(r).toEqual({ eligible: false, reason: 'UNAVAILABLE' });
  });

  it('deactivated donor is never eligible', () => {
    const r = evaluateEligibility({ isActive: false, available: true, lastDonationDate: null }, now);
    expect(r).toEqual({ eligible: false, reason: 'INACTIVE' });
  });

  it('restCutoffDate is exactly 90 days before now', () => {
    expect(restCutoffDate(now)).toEqual(new Date(now.getTime() - 90 * MS_PER_DAY));
  });
});
