// Escalation timing configuration
// TODO: These values MUST come from hospital policy - do not hardcode in production

export const CRITICAL_ACK_MINUTES = 5;    // Time before critical alert escalates from owner
export const URGENT_ACK_MINUTES = 15;     // Time before urgent alert escalates from owner
export const HANDOVER_ACCEPT_MINUTES = 10; // Time before handover acceptance escalates to charge nurse
export const ESCALATION_INTERVAL_MINUTES = 10; // Time between escalation levels (owner -> senior -> RRT)

export const ESCALATION_LADDER = [
  'OWNER',
  'SENIOR_RESIDENT',
  'RRT'
] as const;

export type EscalationLevel = typeof ESCALATION_LADDER[number];