import { prisma } from './prisma';

export interface SBARData {
  situation: string;
  background: string;
  assessment: string;
  recommendation: string;
}

export interface PatientClinicalData {
  patient: {
    id: string;
    name: string;
    bed: string;
    age: number;
    diagnosis: string;
    admittedAt: Date;
  };
  observations: Array<{
    time: Date;
    rr: number;
    spo2: number;
    onOxygen: boolean;
    temp: number;
    systolicBP: number;
    hr: number;
    consciousness: string;
  }>;
  labResults: Array<{
    test: string;
    value: number;
    unit: string;
    refRange: string;
    isCritical: boolean;
    time: Date;
  }>;
  orders: Array<{
    text: string;
    urgency: string;
    status: string;
    dueAt: Date;
  }>;
  medications: Array<{
    drug: string;
    dueAt: Date;
    givenAt: Date | null;
  }>;
  tasks: Array<{
    text: string;
    status: string;
    createdBy: string;
  }>;
}

/**
 * Fetch all clinical data for a patient from the last 12 hours
 */
export async function getPatientClinicalData(patientId: string): Promise<PatientClinicalData> {
  const twelveHoursAgo = new Date(Date.now() - 12 * 60 * 60 * 1000);

  const [patient, observations, labResults, orders, medications, tasks] = await Promise.all([
    prisma.patient.findUniqueOrThrow({ where: { id: patientId } }),
    prisma.observation.findMany({
      where: { patientId, time: { gte: twelveHoursAgo } },
      orderBy: { time: 'desc' },
    }),
    prisma.labResult.findMany({
      where: { patientId, time: { gte: twelveHoursAgo } },
      orderBy: { time: 'desc' },
    }),
    prisma.order.findMany({
      where: { patientId },
      orderBy: { dueAt: 'asc' },
    }),
    prisma.medication.findMany({
      where: { patientId },
      orderBy: { dueAt: 'asc' },
    }),
    prisma.task.findMany({
      where: { patientId },
      orderBy: { createdAt: 'desc' },
    }),
  ]);

  return {
    patient: {
      id: patient.id,
      name: patient.name,
      bed: patient.bed,
      age: patient.age,
      diagnosis: patient.diagnosis,
      admittedAt: patient.admittedAt,
    },
    observations: observations.map(o => ({
      time: o.time,
      rr: o.rr,
      spo2: o.spo2,
      onOxygen: o.onOxygen,
      temp: o.temp,
      systolicBP: o.systolicBP,
      hr: o.hr,
      consciousness: o.consciousness,
    })),
    labResults: labResults.map(l => ({
      test: l.test,
      value: l.value,
      unit: l.unit,
      refRange: l.refRange,
      isCritical: l.isCritical,
      time: l.time,
    })),
    orders: orders.map(o => ({
      text: o.text,
      urgency: o.urgency,
      status: o.status,
      dueAt: o.dueAt,
    })),
    medications: medications.map(m => ({
      drug: m.drug,
      dueAt: m.dueAt,
      givenAt: m.givenAt,
    })),
    tasks: tasks.map(t => ({
      text: t.text,
      status: t.status,
      createdBy: t.createdById,
    })),
  };
}

/**
 * Generate SBAR draft using template-based fallback (when no API key)
 */
export function generateTemplateSBAR(data: PatientClinicalData): SBARData {
  const { patient, observations, labResults, orders, medications, tasks } = data;

  // Latest vitals
  const latestObs = observations[0];
  const criticalLabs = labResults.filter(l => l.isCritical);
  const openOrders = orders.filter(o => o.status === 'OPEN');
  const overdueMeds = medications.filter(m => !m.givenAt && m.dueAt < new Date());
  const openTasks = tasks.filter(t => t.status === 'OPEN');

  // Format observations
  const obsText = latestObs
    ? `RR ${latestObs.rr}, SpO2 ${latestObs.spo2}%${latestObs.onOxygen ? ' on O2' : ' on air'}, Temp ${latestObs.temp}°C, BP ${latestObs.systolicBP}/?, HR ${latestObs.hr}, Consciousness ${latestObs.consciousness}`
    : 'No recent observations recorded';

  // Format critical labs
  const criticalLabsText = criticalLabs.length > 0
    ? criticalLabs.map(l => `${l.test}: ${l.value} ${l.unit} (ref: ${l.refRange}) at ${l.time.toLocaleTimeString()}`).join('; ')
    : 'No critical lab results';

  // Format orders
  const ordersText = openOrders.length > 0
    ? openOrders.map(o => `[${o.urgency}] ${o.text} (due ${o.dueAt.toLocaleTimeString()})`).join('; ')
    : 'No open orders';

  // Format meds
  const medsText = overdueMeds.length > 0
    ? overdueMeds.map(m => `${m.drug} (due ${m.dueAt.toLocaleTimeString()})`).join(', ')
    : 'No overdue medications';

  // Format tasks
  const tasksText = openTasks.length > 0
    ? openTasks.map(t => t.text).join('; ')
    : 'No open tasks';

  return {
    situation: `${patient.name}, ${patient.age}y, Bed ${patient.bed}. Admitted with ${patient.diagnosis}. Current vitals: ${obsText}.`,
    background: `Admitted ${patient.admittedAt.toLocaleDateString()}. Key recent labs: ${criticalLabsText}. Active orders: ${ordersText}. Overdue meds: ${medsText}.`,
    assessment: `Patient is ${latestObs ? 'currently stable' : 'status unclear - no recent observations'}. ${criticalLabs.length > 0 ? `Critical lab values present: ${criticalLabsText}.` : ''} ${overdueMeds.length > 0 ? `${overdueMeds.length} overdue medication(s).` : ''}`,
    recommendation: `Continue current management. ${openOrders.length > 0 ? `Prioritize: ${ordersText}.` : ''} ${overdueMeds.length > 0 ? `Administer overdue medications: ${medsText}.` : ''} ${openTasks.length > 0 ? `Complete outstanding tasks: ${tasksText}.` : ''} Reassess in 4 hours or sooner if condition changes.`,
  };
}

/**
 * Generate SBAR draft using Claude API
 */
export async function generateClaudeSBAR(data: PatientClinicalData): Promise<SBARData> {
  const apiKey = process.env.ANTHROPIC_API_KEY;

  if (!apiKey) {
    return generateTemplateSBAR(data);
  }

  const { patient, observations, labResults, orders, medications, tasks } = data;

  // Format data for prompt
  const obsText = observations.slice(0, 20).map(o =>
    `${o.time.toLocaleTimeString()}: RR ${o.rr}, SpO2 ${o.spo2}%${o.onOxygen ? ' on O2' : ' on air'}, Temp ${o.temp}°C, BP ${o.systolicBP}/?, HR ${o.hr}, Consciousness ${o.consciousness}`
  ).join('\n');

  const labsText = labResults.map(l =>
    `${l.time.toLocaleTimeString()}: ${l.test} ${l.value} ${l.unit} (ref: ${l.refRange})${l.isCritical ? ' **CRITICAL**' : ''}`
  ).join('\n');

  const ordersText = orders.filter(o => o.status === 'OPEN').map(o =>
    `[${o.urgency}] ${o.text} (due ${o.dueAt.toLocaleTimeString()})`
  ).join('\n');

  const medsText = medications.map(m =>
    `${m.drug} due ${m.dueAt.toLocaleTimeString()}${m.givenAt ? ` given ${m.givenAt.toLocaleTimeString()}` : ' NOT GIVEN'}`
  ).join('\n');

  const tasksText = tasks.filter(t => t.status === 'OPEN').map(t => t.text).join('\n');

  const prompt = `You are a clinical handover assistant. Generate an SBAR summary from the following patient data.
IMPORTANT RULES:
- Summarize ONLY from the data given
- NEVER invent values not in the data
- Say "not recorded" when something is missing
- Return ONLY valid JSON with keys: situation, background, assessment, recommendation

Patient: ${patient.name}, ${patient.age}y, Bed ${patient.bed}
Diagnosis: ${patient.diagnosis}
Admitted: ${patient.admittedAt.toLocaleString()}

OBSERVATIONS (last 12h, most recent first):
${obsText || 'No observations recorded'}

LAB RESULTS (last 12h):
${labsText || 'No lab results recorded'}

ACTIVE ORDERS:
${ordersText || 'No open orders'}

MEDICATIONS:
${medsText || 'No medications recorded'}

OPEN TASKS:
${tasksText || 'No open tasks'}`;

  try {
    const response = await fetch('https://api.anthropic.com/v1/messages', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-api-key': apiKey,
        'anthropic-version': '2023-06-01',
      },
      body: JSON.stringify({
        model: 'claude-sonnet-5-5',
        max_tokens: 1000,
        system: 'You are a clinical handover assistant. Generate SBAR summaries from patient data. Only use provided data. Never invent values. Say "not recorded" for missing data. Return only valid JSON.',
        messages: [{ role: 'user', content: prompt }],
      }),
    });

    if (!response.ok) {
      console.error('Claude API error:', await response.text());
      return generateTemplateSBAR(data);
    }

    const result = await response.json();
    const content = result.content[0]?.text?.trim();

    if (!content) {
      return generateTemplateSBAR(data);
    }

    // Parse JSON from response
    const jsonMatch = content.match(/\{[\s\S]*\}/);
    if (jsonMatch) {
      return JSON.parse(jsonMatch[0]) as SBARData;
    }

    return generateTemplateSBAR(data);
  } catch (error) {
    console.error('Error calling Claude API:', error);
    return generateTemplateSBAR(data);
  }
}

/**
 * Get critical values directly from database (not AI)
 */
export async function getCriticalValues(patientId: string) {
  const twelveHoursAgo = new Date(Date.now() - 12 * 60 * 60 * 1000);

  const [criticalLabs, overdueMeds, urgentOrders] = await Promise.all([
    prisma.labResult.findMany({
      where: { patientId, isCritical: true, time: { gte: twelveHoursAgo } },
      orderBy: { time: 'desc' },
    }),
    prisma.medication.findMany({
      where: { patientId, givenAt: null, dueAt: { lt: new Date() } },
      orderBy: { dueAt: 'asc' },
    }),
    prisma.order.findMany({
      where: { patientId, urgency: { in: ['URGENT', 'STAT'] }, status: 'OPEN' },
      orderBy: { dueAt: 'asc' },
    }),
  ]);

  return {
    criticalLabs: criticalLabs.map(l => ({
      test: l.test,
      value: l.value,
      unit: l.unit,
      refRange: l.refRange,
      time: l.time,
    })),
    overdueMeds: overdueMeds.map(m => ({
      drug: m.drug,
      dueAt: m.dueAt,
    })),
    urgentOrders: urgentOrders.map(o => ({
      text: o.text,
      urgency: o.urgency,
      dueAt: o.dueAt,
    })),
  };
}