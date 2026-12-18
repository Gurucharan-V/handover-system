import { calculateNEWS2, getNews2Trend } from '@/lib/news2';

describe('NEWS2 Scoring', () => {
  // Respiratory Rate tests
  describe('Respiratory Rate', () => {
    test('RR <= 8 scores 3', () => {
      const result = calculateNEWS2({ rr: 8, spo2: 98, onOxygen: false, systolicBP: 120, hr: 70, consciousness: 'A', temp: 37.0 });
      expect(result.breakdown.rr).toBe(3);
    });

    test('RR 9-11 scores 1', () => {
      const result = calculateNEWS2({ rr: 10, spo2: 98, onOxygen: false, systolicBP: 120, hr: 70, consciousness: 'A', temp: 37.0 });
      expect(result.breakdown.rr).toBe(1);
    });

    test('RR 12-20 scores 0', () => {
      const result = calculateNEWS2({ rr: 15, spo2: 98, onOxygen: false, systolicBP: 120, hr: 70, consciousness: 'A', temp: 37.0 });
      expect(result.breakdown.rr).toBe(0);
    });

    test('RR 21-24 scores 2', () => {
      const result = calculateNEWS2({ rr: 22, spo2: 98, onOxygen: false, systolicBP: 120, hr: 70, consciousness: 'A', temp: 37.0 });
      expect(result.breakdown.rr).toBe(2);
    });

    test('RR >= 25 scores 3', () => {
      const result = calculateNEWS2({ rr: 25, spo2: 98, onOxygen: false, systolicBP: 120, hr: 70, consciousness: 'A', temp: 37.0 });
      expect(result.breakdown.rr).toBe(3);
    });
  });

  // SpO2 Scale 1 (on air) tests
  describe('SpO2 Scale 1 (on air)', () => {
    test('SpO2 <= 91 scores 3', () => {
      const result = calculateNEWS2({ rr: 15, spo2: 90, onOxygen: false, systolicBP: 120, hr: 70, consciousness: 'A', temp: 37.0 });
      expect(result.breakdown.spo2).toBe(3);
    });

    test('SpO2 92-93 scores 2', () => {
      const result = calculateNEWS2({ rr: 15, spo2: 92, onOxygen: false, systolicBP: 120, hr: 70, consciousness: 'A', temp: 37.0 });
      expect(result.breakdown.spo2).toBe(2);
    });

    test('SpO2 94-95 scores 1', () => {
      const result = calculateNEWS2({ rr: 15, spo2: 94, onOxygen: false, systolicBP: 120, hr: 70, consciousness: 'A', temp: 37.0 });
      expect(result.breakdown.spo2).toBe(1);
    });

    test('SpO2 >= 96 scores 0', () => {
      const result = calculateNEWS2({ rr: 15, spo2: 98, onOxygen: false, systolicBP: 120, hr: 70, consciousness: 'A', temp: 37.0 });
      expect(result.breakdown.spo2).toBe(0);
    });
  });

  // SpO2 Scale 2 (on oxygen) tests
  describe('SpO2 Scale 2 (on oxygen)', () => {
    test('SpO2 <= 83 scores 3', () => {
      const result = calculateNEWS2({ rr: 15, spo2: 83, onOxygen: true, systolicBP: 120, hr: 70, consciousness: 'A', temp: 37.0 });
      expect(result.breakdown.spo2).toBe(3);
    });

    test('SpO2 84-85 scores 2', () => {
      const result = calculateNEWS2({ rr: 15, spo2: 84, onOxygen: true, systolicBP: 120, hr: 70, consciousness: 'A', temp: 37.0 });
      expect(result.breakdown.spo2).toBe(2);
    });

    test('SpO2 86-87 scores 1', () => {
      const result = calculateNEWS2({ rr: 15, spo2: 86, onOxygen: true, systolicBP: 120, hr: 70, consciousness: 'A', temp: 37.0 });
      expect(result.breakdown.spo2).toBe(1);
    });

    test('SpO2 88-92 scores 0', () => {
      const result = calculateNEWS2({ rr: 15, spo2: 90, onOxygen: true, systolicBP: 120, hr: 70, consciousness: 'A', temp: 37.0 });
      expect(result.breakdown.spo2).toBe(0);
    });

    test('SpO2 93-94 scores 1', () => {
      const result = calculateNEWS2({ rr: 15, spo2: 93, onOxygen: true, systolicBP: 120, hr: 70, consciousness: 'A', temp: 37.0 });
      expect(result.breakdown.spo2).toBe(1);
    });

    test('SpO2 95-96 scores 2', () => {
      const result = calculateNEWS2({ rr: 15, spo2: 95, onOxygen: true, systolicBP: 120, hr: 70, consciousness: 'A', temp: 37.0 });
      expect(result.breakdown.spo2).toBe(2);
    });

    test('SpO2 >= 97 scores 3', () => {
      const result = calculateNEWS2({ rr: 15, spo2: 97, onOxygen: true, systolicBP: 120, hr: 70, consciousness: 'A', temp: 37.0 });
      expect(result.breakdown.spo2).toBe(3);
    });
  });

  // Systolic BP tests
  describe('Systolic BP', () => {
    test('SBP <= 90 scores 3', () => {
      const result = calculateNEWS2({ rr: 15, spo2: 98, onOxygen: false, systolicBP: 90, hr: 70, consciousness: 'A', temp: 37.0 });
      expect(result.breakdown.bp).toBe(3);
    });

    test('SBP 91-100 scores 2', () => {
      const result = calculateNEWS2({ rr: 15, spo2: 98, onOxygen: false, systolicBP: 95, hr: 70, consciousness: 'A', temp: 37.0 });
      expect(result.breakdown.bp).toBe(2);
    });

    test('SBP 101-110 scores 1', () => {
      const result = calculateNEWS2({ rr: 15, spo2: 98, onOxygen: false, systolicBP: 105, hr: 70, consciousness: 'A', temp: 37.0 });
      expect(result.breakdown.bp).toBe(1);
    });

    test('SBP 111-219 scores 0', () => {
      const result = calculateNEWS2({ rr: 15, spo2: 98, onOxygen: false, systolicBP: 120, hr: 70, consciousness: 'A', temp: 37.0 });
      expect(result.breakdown.bp).toBe(0);
    });

    test('SBP >= 220 scores 3', () => {
      const result = calculateNEWS2({ rr: 15, spo2: 98, onOxygen: false, systolicBP: 220, hr: 70, consciousness: 'A', temp: 37.0 });
      expect(result.breakdown.bp).toBe(3);
    });
  });

  // Heart Rate tests
  describe('Heart Rate', () => {
    test('HR <= 40 scores 3', () => {
      const result = calculateNEWS2({ rr: 15, spo2: 98, onOxygen: false, systolicBP: 120, hr: 40, consciousness: 'A', temp: 37.0 });
      expect(result.breakdown.hr).toBe(3);
    });

    test('HR 41-50 scores 1', () => {
      const result = calculateNEWS2({ rr: 15, spo2: 98, onOxygen: false, systolicBP: 120, hr: 45, consciousness: 'A', temp: 37.0 });
      expect(result.breakdown.hr).toBe(1);
    });

    test('HR 51-90 scores 0', () => {
      const result = calculateNEWS2({ rr: 15, spo2: 98, onOxygen: false, systolicBP: 120, hr: 70, consciousness: 'A', temp: 37.0 });
      expect(result.breakdown.hr).toBe(0);
    });

    test('HR 91-110 scores 1', () => {
      const result = calculateNEWS2({ rr: 15, spo2: 98, onOxygen: false, systolicBP: 120, hr: 100, consciousness: 'A', temp: 37.0 });
      expect(result.breakdown.hr).toBe(1);
    });

    test('HR 111-130 scores 2', () => {
      const result = calculateNEWS2({ rr: 15, spo2: 98, onOxygen: false, systolicBP: 120, hr: 120, consciousness: 'A', temp: 37.0 });
      expect(result.breakdown.hr).toBe(2);
    });

    test('HR >= 131 scores 3', () => {
      const result = calculateNEWS2({ rr: 15, spo2: 98, onOxygen: false, systolicBP: 120, hr: 135, consciousness: 'A', temp: 37.0 });
      expect(result.breakdown.hr).toBe(3);
    });
  });

  // Consciousness tests
  describe('Consciousness', () => {
    test('A (Alert) scores 0', () => {
      const result = calculateNEWS2({ rr: 15, spo2: 98, onOxygen: false, systolicBP: 120, hr: 70, consciousness: 'A', temp: 37.0 });
      expect(result.breakdown.consciousness).toBe(0);
    });

    test('V (Voice) scores 3', () => {
      const result = calculateNEWS2({ rr: 15, spo2: 98, onOxygen: false, systolicBP: 120, hr: 70, consciousness: 'V', temp: 37.0 });
      expect(result.breakdown.consciousness).toBe(3);
    });

    test('P (Pain) scores 3', () => {
      const result = calculateNEWS2({ rr: 15, spo2: 98, onOxygen: false, systolicBP: 120, hr: 70, consciousness: 'P', temp: 37.0 });
      expect(result.breakdown.consciousness).toBe(3);
    });

    test('U (Unresponsive) scores 3', () => {
      const result = calculateNEWS2({ rr: 15, spo2: 98, onOxygen: false, systolicBP: 120, hr: 70, consciousness: 'U', temp: 37.0 });
      expect(result.breakdown.consciousness).toBe(3);
    });
  });

  // Temperature tests
  describe('Temperature', () => {
    test('Temp <= 35.0 scores 3', () => {
      const result = calculateNEWS2({ rr: 15, spo2: 98, onOxygen: false, systolicBP: 120, hr: 70, consciousness: 'A', temp: 35.0 });
      expect(result.breakdown.temp).toBe(3);
    });

    test('Temp 35.1-36.0 scores 1', () => {
      const result = calculateNEWS2({ rr: 15, spo2: 98, onOxygen: false, systolicBP: 120, hr: 70, consciousness: 'A', temp: 35.5 });
      expect(result.breakdown.temp).toBe(1);
    });

    test('Temp 36.1-38.0 scores 0', () => {
      const result = calculateNEWS2({ rr: 15, spo2: 98, onOxygen: false, systolicBP: 120, hr: 70, consciousness: 'A', temp: 37.0 });
      expect(result.breakdown.temp).toBe(0);
    });

    test('Temp 38.1-39.0 scores 1', () => {
      const result = calculateNEWS2({ rr: 15, spo2: 98, onOxygen: false, systolicBP: 120, hr: 70, consciousness: 'A', temp: 38.5 });
      expect(result.breakdown.temp).toBe(1);
    });

    test('Temp >= 39.1 scores 2', () => {
      const result = calculateNEWS2({ rr: 15, spo2: 98, onOxygen: false, systolicBP: 120, hr: 70, consciousness: 'A', temp: 39.5 });
      expect(result.breakdown.temp).toBe(2);
    });
  });

  // Total score and risk level tests
  describe('Total score and risk levels', () => {
    test('Score 0-2 = LOW risk', () => {
      const result = calculateNEWS2({ rr: 15, spo2: 98, onOxygen: false, systolicBP: 120, hr: 70, consciousness: 'A', temp: 37.0 });
      expect(result.totalScore).toBe(0);
      expect(result.riskLevel).toBe('LOW');
    });

    test('Score 3-4 = MEDIUM risk', () => {
      // Single parameter of 3 (consciousness) triggers MEDIUM
      const result = calculateNEWS2({ rr: 15, spo2: 98, onOxygen: false, systolicBP: 120, hr: 70, consciousness: 'V', temp: 37.0 });
      expect(result.totalScore).toBe(3);
      expect(result.riskLevel).toBe('MEDIUM');
    });

    test('Score 5-6 = MEDIUM risk (urgent review)', () => {
      // RR 22 (2) + HR 120 (2) + Temp 38.5 (1) = 5
      const result = calculateNEWS2({ rr: 22, spo2: 98, onOxygen: false, systolicBP: 120, hr: 120, consciousness: 'A', temp: 38.5 });
      expect(result.totalScore).toBe(5);
      expect(result.riskLevel).toBe('MEDIUM');
    });

    test('Score >= 7 = HIGH risk', () => {
      // RR 25 (3) + SpO2 85 on O2 (2) + HR 135 (3) = 8
      const result = calculateNEWS2({ rr: 25, spo2: 85, onOxygen: true, systolicBP: 120, hr: 135, consciousness: 'A', temp: 37.0 });
      expect(result.totalScore).toBe(8);
      expect(result.riskLevel).toBe('HIGH');
    });

    test('Single parameter score 3 triggers MEDIUM even if total < 3', () => {
      // Only consciousness V (3), everything else normal
      const result = calculateNEWS2({ rr: 15, spo2: 98, onOxygen: false, systolicBP: 120, hr: 70, consciousness: 'V', temp: 37.0 });
      expect(result.totalScore).toBe(3);
      expect(result.riskLevel).toBe('MEDIUM');
    });
  });

  // Clinical response messages
  describe('Clinical response messages', () => {
    test('LOW risk has continue routine monitoring message', () => {
      const result = calculateNEWS2({ rr: 15, spo2: 98, onOxygen: false, systolicBP: 120, hr: 70, consciousness: 'A', temp: 37.0 });
      expect(result.clinicalResponse).toContain('routine');
    });

    test('MEDIUM risk has clinical review message', () => {
      const result = calculateNEWS2({ rr: 15, spo2: 98, onOxygen: false, systolicBP: 120, hr: 70, consciousness: 'V', temp: 37.0 });
      expect(result.clinicalResponse).toContain('Clinical review');
    });

    test('HIGH risk has urgent/critical care message', () => {
      const result = calculateNEWS2({ rr: 25, spo2: 85, onOxygen: true, systolicBP: 120, hr: 135, consciousness: 'A', temp: 37.0 });
      expect(result.clinicalResponse).toContain('Urgent');
    });
  });

  // Trend tests
  describe('NEWS2 Trend', () => {
    test('Improving trend detected', () => {
      const scores = [5, 5, 5, 4, 3, 2];
      expect(getNews2Trend(scores)).toBe('improving');
    });

    test('Deteriorating trend detected', () => {
      const scores = [2, 2, 2, 3, 4, 5];
      expect(getNews2Trend(scores)).toBe('deteriorating');
    });

    test('Stable trend detected', () => {
      const scores = [3, 3, 3, 3, 3, 3];
      expect(getNews2Trend(scores)).toBe('stable');
    });

    test('Insufficient data returns stable', () => {
      const scores = [3];
      expect(getNews2Trend(scores)).toBe('stable');
    });

    test('Empty array returns stable', () => {
      const scores: number[] = [];
      expect(getNews2Trend(scores)).toBe('stable');
    });
  });
});