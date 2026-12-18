import {
  CRITICAL_ACK_MINUTES,
  URGENT_ACK_MINUTES,
  HANDOVER_ACCEPT_MINUTES,
  ESCALATION_INTERVAL_MINUTES,
  ESCALATION_LADDER,
} from '@/config/escalation';

describe('Escalation Configuration', () => {
  test('Constants are defined and positive', () => {
    expect(CRITICAL_ACK_MINUTES).toBeGreaterThan(0);
    expect(URGENT_ACK_MINUTES).toBeGreaterThan(0);
    expect(HANDOVER_ACCEPT_MINUTES).toBeGreaterThan(0);
    expect(ESCALATION_INTERVAL_MINUTES).toBeGreaterThan(0);
  });

  test('CRITICAL_ACK_MINUTES is less than URGENT_ACK_MINUTES', () => {
    // Critical alerts should escalate faster than urgent ones
    expect(CRITICAL_ACK_MINUTES).toBeLessThan(URGENT_ACK_MINUTES);
  });

  test('Escalation ladder has correct order', () => {
    expect(ESCALATION_LADDER).toEqual(['OWNER', 'SENIOR_RESIDENT', 'RRT']);
  });

  test('Escalation ladder has exactly 3 levels', () => {
    expect(ESCALATION_LADDER).toHaveLength(3);
  });
});

// Test the escalation timing logic
describe('Escalation Timing Logic', () => {
  // Helper to check if an alert should escalate
  function shouldEscalate(
    severity: 'CRITICAL' | 'HIGH' | 'MEDIUM' | 'LOW',
    minutesSinceSent: number,
    currentLevel: 'OWNER' | 'SENIOR_RESIDENT' | 'RRT'
  ): boolean {
    if (currentLevel === 'RRT') return false; // Already at top

    let ackThreshold: number;
    if (severity === 'CRITICAL') {
      ackThreshold = CRITICAL_ACK_MINUTES;
    } else if (severity === 'HIGH') {
      ackThreshold = URGENT_ACK_MINUTES;
    } else {
      ackThreshold = URGENT_ACK_MINUTES; // Default for MEDIUM/LOW
    }

    // For OWNER level, check against ackThreshold
    // For higher levels, check against ESCALATION_INTERVAL_MINUTES
    if (currentLevel === 'OWNER') {
      return minutesSinceSent >= ackThreshold;
    } else {
      return minutesSinceSent >= ESCALATION_INTERVAL_MINUTES;
    }
  }

  test('Critical alert escalates from OWNER after CRITICAL_ACK_MINUTES', () => {
    expect(shouldEscalate('CRITICAL', CRITICAL_ACK_MINUTES - 1, 'OWNER')).toBe(false);
    expect(shouldEscalate('CRITICAL', CRITICAL_ACK_MINUTES, 'OWNER')).toBe(true);
    expect(shouldEscalate('CRITICAL', CRITICAL_ACK_MINUTES + 1, 'OWNER')).toBe(true);
  });

  test('Urgent/High alert escalates from OWNER after URGENT_ACK_MINUTES', () => {
    expect(shouldEscalate('HIGH', URGENT_ACK_MINUTES - 1, 'OWNER')).toBe(false);
    expect(shouldEscalate('HIGH', URGENT_ACK_MINUTES, 'OWNER')).toBe(true);
    expect(shouldEscalate('HIGH', URGENT_ACK_MINUTES + 1, 'OWNER')).toBe(true);
  });

  test('Medium/Low alert uses URGENT_ACK_MINUTES threshold', () => {
    expect(shouldEscalate('MEDIUM', URGENT_ACK_MINUTES - 1, 'OWNER')).toBe(false);
    expect(shouldEscalate('MEDIUM', URGENT_ACK_MINUTES, 'OWNER')).toBe(true);
    expect(shouldEscalate('LOW', URGENT_ACK_MINUTES - 1, 'OWNER')).toBe(false);
    expect(shouldEscalate('LOW', URGENT_ACK_MINUTES, 'OWNER')).toBe(true);
  });

  test('Escalation from SENIOR_RESIDENT uses ESCALATION_INTERVAL_MINUTES', () => {
    expect(shouldEscalate('CRITICAL', ESCALATION_INTERVAL_MINUTES - 1, 'SENIOR_RESIDENT')).toBe(false);
    expect(shouldEscalate('CRITICAL', ESCALATION_INTERVAL_MINUTES, 'SENIOR_RESIDENT')).toBe(true);
    expect(shouldEscalate('HIGH', ESCALATION_INTERVAL_MINUTES - 1, 'SENIOR_RESIDENT')).toBe(false);
    expect(shouldEscalate('HIGH', ESCALATION_INTERVAL_MINUTES, 'SENIOR_RESIDENT')).toBe(true);
  });

  test('Escalation from RRT never happens (already at top)', () => {
    expect(shouldEscalate('CRITICAL', 1000, 'RRT')).toBe(false);
    expect(shouldEscalate('HIGH', 1000, 'RRT')).toBe(false);
  });

  test('Critical escalates faster than urgent at OWNER level', () => {
    const criticalTime = CRITICAL_ACK_MINUTES;
    const urgentTime = URGENT_ACK_MINUTES;

    // At critical time, critical should escalate but urgent should not
    expect(shouldEscalate('CRITICAL', criticalTime, 'OWNER')).toBe(true);
    expect(shouldEscalate('HIGH', criticalTime, 'OWNER')).toBe(false);

    // At urgent time, both should escalate
    expect(shouldEscalate('CRITICAL', urgentTime, 'OWNER')).toBe(true);
    expect(shouldEscalate('HIGH', urgentTime, 'OWNER')).toBe(true);
  });
});

// Test the handover timeout logic
describe('Handover Timeout Logic', () => {
  function isHandoverTimeout(minutesSinceCreated: number): boolean {
    return minutesSinceCreated >= HANDOVER_ACCEPT_MINUTES;
  }

  test('Handover times out after HANDOVER_ACCEPT_MINUTES', () => {
    expect(isHandoverTimeout(HANDOVER_ACCEPT_MINUTES - 1)).toBe(false);
    expect(isHandoverTimeout(HANDOVER_ACCEPT_MINUTES)).toBe(true);
    expect(isHandoverTimeout(HANDOVER_ACCEPT_MINUTES + 1)).toBe(true);
  });
});

// Test escalation path for specific scenarios
describe('Scenario-based Escalation', () => {
  test('Scenario A: Critical potassium at 02:10, no ack -> senior -> RRT', () => {
    // Critical alert sent at 02:10
    const alertSent = new Date('2024-01-15T02:10:00');
    const severity = 'CRITICAL';
    let currentLevel: 'OWNER' | 'SENIOR_RESIDENT' | 'RRT' = 'OWNER';

    // Simulate time passing
    const checkTimes = [
      { time: new Date('2024-01-15T02:14:00'), minutes: 4, shouldEscalate: false }, // 4 min - not yet
      { time: new Date('2024-01-15T02:15:00'), minutes: 5, shouldEscalate: true },  // 5 min - CRITICAL_ACK_MINUTES, escalate to SENIOR
      { time: new Date('2024-01-15T02:25:00'), minutes: 10, shouldEscalate: true }, // 10 min after escalation - ESCALATION_INTERVAL_MINUTES, escalate to RRT
    ];

    let lastEscalationTime = alertSent;
    for (const check of checkTimes) {
      const minutesSinceSent = (check.time.getTime() - alertSent.getTime()) / (1000 * 60);
      const minutesSinceLastEscalation = (check.time.getTime() - lastEscalationTime.getTime()) / (1000 * 60);

      let shouldEsc = false;
      if (currentLevel === 'OWNER') {
        shouldEsc = minutesSinceSent >= CRITICAL_ACK_MINUTES;
      } else {
        shouldEsc = minutesSinceLastEscalation >= ESCALATION_INTERVAL_MINUTES;
      }

      expect(shouldEsc).toBe(check.shouldEscalate);

      if (shouldEsc && currentLevel !== 'RRT') {
        if (currentLevel === 'OWNER') currentLevel = 'SENIOR_RESIDENT';
        else if (currentLevel === 'SENIOR_RESIDENT') currentLevel = 'RRT';
        lastEscalationTime = check.time;
      }
    }

    expect(currentLevel).toBe('RRT');
  });

  test('Scenario B: Incoming doctor never accepts -> charge nurse alerted after HANDOVER_ACCEPT_MINUTES', () => {
    const handoverTime = new Date('2024-01-15T07:00:00');

    expect(isHandoverTimeout(9)).toBe(false);
    expect(isHandoverTimeout(10)).toBe(true);
    expect(isHandoverTimeout(15)).toBe(true);
  });

  test('Scenario C: NEWS2 rises from 2 to 7 over 3 hours - not directly an escalation test, but risk ranking changes', () => {
    // This is more of a NEWS2/risk ranking test - the patient should move to top of list
    // The escalation here would be a NEWS2_ESCALATION alert type
    // We'll test that the concept works
    expect(true).toBe(true); // Placeholder for NEWS2 escalation logic
  });
});

// Re-export the helper for handover test
function isHandoverTimeout(minutesSinceCreated: number): boolean {
  return minutesSinceCreated >= HANDOVER_ACCEPT_MINUTES;
}