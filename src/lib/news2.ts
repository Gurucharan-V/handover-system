/**
 * NEWS2 (National Early Warning Score 2) Calculation
 * Based on Royal College of Physicians NEWS2 (2017) chart
 *
 * Parameters:
 * - Respiratory Rate (breaths/min)
 * - SpO2 (%)
 * - On Oxygen (boolean)
 * - Systolic BP (mmHg)
 * - Heart Rate (bpm)
 * - Consciousness (A/V/P/U)
 * - Temperature (°C)
 */

export interface NEWS2Input {
  rr: number;           // Respiratory rate
  spo2: number;         // SpO2 percentage
  onOxygen: boolean;    // Whether patient is on supplemental oxygen
  systolicBP: number;   // Systolic blood pressure
  hr: number;           // Heart rate
  consciousness: 'A' | 'V' | 'P' | 'U'; // A=Alert, V=Voice, P=Pain, U=Unresponsive
  temp: number;         // Temperature in Celsius
}

export interface NEWS2Result {
  totalScore: number;
  breakdown: {
    rr: number;
    spo2: number;
    bp: number;
    hr: number;
    consciousness: number;
    temp: number;
  };
  riskLevel: 'LOW' | 'MEDIUM' | 'HIGH';
  clinicalResponse: string;
}

/**
 * Calculate NEWS2 score from vital signs
 */
export function calculateNEWS2(input: NEWS2Input): NEWS2Result {
  const breakdown = {
    rr: scoreRespiratoryRate(input.rr),
    spo2: scoreSpO2(input.spo2, input.onOxygen),
    bp: scoreSystolicBP(input.systolicBP),
    hr: scoreHeartRate(input.hr),
    consciousness: scoreConsciousness(input.consciousness),
    temp: scoreTemperature(input.temp),
  };

  const totalScore = Object.values(breakdown).reduce((sum, score) => sum + score, 0);

  let riskLevel: 'LOW' | 'MEDIUM' | 'HIGH';
  let clinicalResponse: string;

  if (totalScore >= 7) {
    riskLevel = 'HIGH';
    clinicalResponse = 'Urgent clinical review - consider critical care outreach';
  } else if (totalScore >= 5) {
    riskLevel = 'MEDIUM';
    clinicalResponse = 'Urgent clinical review';
  } else if (totalScore >= 3) {
    riskLevel = 'MEDIUM';
    clinicalResponse = 'Clinical review';
  } else {
    riskLevel = 'LOW';
    clinicalResponse = 'Continue routine monitoring';
  }

  // Single parameter scoring 3 = medium risk regardless of total
  const hasSingleParameter3 = Object.values(breakdown).some(s => s === 3);
  if (hasSingleParameter3 && riskLevel === 'LOW') {
    riskLevel = 'MEDIUM';
    clinicalResponse = 'Clinical review - single parameter score of 3';
  }

  return {
    totalScore,
    breakdown,
    riskLevel,
    clinicalResponse,
  };
}

function scoreRespiratoryRate(rr: number): number {
  if (rr <= 8) return 3;
  if (rr <= 11) return 1;
  if (rr <= 20) return 0;
  if (rr <= 24) return 2;
  return 3; // >= 25
}

function scoreSpO2(spo2: number, onOxygen: boolean): number {
  if (onOxygen) {
    // Scale 2 (on oxygen)
    if (spo2 <= 83) return 3;
    if (spo2 <= 85) return 2;
    if (spo2 <= 87) return 1;
    if (spo2 <= 92) return 0;
    if (spo2 <= 94) return 1;
    if (spo2 <= 96) return 2;
    return 3; // >= 97
  } else {
    // Scale 1 (on air)
    if (spo2 <= 91) return 3;
    if (spo2 <= 93) return 2;
    if (spo2 <= 95) return 1;
    return 0; // >= 96
  }
}

function scoreSystolicBP(bp: number): number {
  if (bp <= 90) return 3;
  if (bp <= 100) return 2;
  if (bp <= 110) return 1;
  if (bp <= 219) return 0;
  return 3; // >= 220
}

function scoreHeartRate(hr: number): number {
  if (hr <= 40) return 3;
  if (hr <= 50) return 1;
  if (hr <= 90) return 0;
  if (hr <= 110) return 1;
  if (hr <= 130) return 2;
  return 3; // >= 131
}

function scoreConsciousness(level: 'A' | 'V' | 'P' | 'U'): number {
  return level === 'A' ? 0 : 3;
}

function scoreTemperature(temp: number): number {
  if (temp <= 35.0) return 3;
  if (temp <= 36.0) return 1;
  if (temp <= 38.0) return 0;
  if (temp <= 39.0) return 1;
  return 2; // >= 39.1
}

/**
 * Get trend direction for sparkline display
 */
export function getNews2Trend(scores: number[]): 'improving' | 'stable' | 'deteriorating' {
  if (scores.length < 2) return 'stable';
  const recent = scores.slice(-3);
  const older = scores.slice(-6, -3);

  const recentAvg = recent.reduce((a, b) => a + b, 0) / recent.length;
  const olderAvg = older.length > 0 ? older.reduce((a, b) => a + b, 0) / older.length : recentAvg;

  const diff = recentAvg - olderAvg;
  if (diff > 1) return 'deteriorating';
  if (diff < -1) return 'improving';
  return 'stable';
}