/** Every library rule lives here. Change a number and the whole app follows. */
export const RULES = {
  maxActiveLoans: 5,
  loanDays: 14,
  maxRenewals: 1,
  finePerDay: 5,
  currency: "EGP",
  reservationHoldDays: 3,
  dueSoonDays: 3,
} as const;
