import { prisma } from './prisma';
import { createAuditEvent } from './audit';
import { CRITICAL_ACK_MINUTES, URGENT_ACK_MINUTES, ESCALATION_LADDER, EscalationLevel } from '@/config/escalation';

export interface AlertPayload {
  patientId: string;
  type: 'CRITICAL_LAB' | 'URGENT_ORDER' | 'HANDOVER_TIMEOUT' | 'NEWS2_ESCALATION';
  severity: 'LOW' | 'MEDIUM' | 'HIGH' | 'CRITICAL';
  message: string;
  initialOwnerId: string; // The doctor/nurse who should first receive this
}

/**
 * Create an alert and send to the appropriate clinician
 */
export async function createAlert(payload: AlertPayload): Promise<void> {
  // Determine who to send to based on current ownership
  const ownership = await prisma.ownership.findFirst({
    where: {
      patientId: payload.patientId,
      shiftId: getCurrentShiftId(),
    },
  });

  let sentToId = payload.initialOwnerId;

  // If there's an accepted doctor/nurse, send to them
  if (ownership) {
    if (ownership.doctorId && ownership.status === 'ACCEPTED') {
      sentToId = ownership.doctorId;
    } else if (ownership.nurseId && ownership.status === 'ACCEPTED') {
      sentToId = ownership.nurseId;
    }
  }

  const alert = await prisma.alert.create({
    data: {
      patientId: payload.patientId,
      type: payload.type,
      severity: payload.severity,
      sentToId,
      escalationLevel: 'OWNER',
    },
  });

  await createAuditEvent({
    actorId: 'SYSTEM',
    patientId: payload.patientId,
    type: 'ALERT_CREATED',
    payload: {
      alertId: alert.id,
      alertType: payload.type,
      severity: payload.severity,
      sentToId,
      message: payload.message,
    },
  });

  // TODO: Trigger in-app notification with sound
  // TODO: Trigger SMS stub
  console.log(`ALERT: ${payload.message} sent to user ${sentToId}`);
}

/**
 * Acknowledge an alert
 */
export async function acknowledgeAlert(alertId: string, actorId: string, actionNote?: string): Promise<void> {
  const alert = await prisma.alert.update({
    where: { id: alertId },
    data: {
      acknowledgedAt: new Date(),
      actionNote: actionNote || 'Acknowledged',
    },
  });

  await createAuditEvent({
    actorId,
    patientId: alert.patientId,
    type: 'ALERT_ACKNOWLEDGED',
    payload: {
      alertId,
      alertType: alert.type,
      actionNote: actionNote || 'Acknowledged',
    },
  });
}

/**
 * Record action taken on an alert
 */
export async function actionAlert(alertId: string, actorId: string, actionNote: string): Promise<void> {
  const alert = await prisma.alert.update({
    where: { id: alertId },
    data: {
      actionNote,
      closedAt: new Date(),
    },
  });

  await createAuditEvent({
    actorId,
    patientId: alert.patientId,
    type: 'ALERT_ACTION_TAKEN',
    payload: {
      alertId,
      alertType: alert.type,
      actionNote,
    },
  });
}

/**
 * Escalate an alert to the next level
 */
export async function escalateAlert(alertId: string): Promise<void> {
  const alert = await prisma.alert.findUniqueOrThrow({ where: { id: alertId } });

  const currentIndex = ESCALATION_LADDER.indexOf(alert.escalationLevel as EscalationLevel);
  if (currentIndex >= ESCALATION_LADDER.length - 1) {
    // Already at highest level
    return;
  }

  const nextLevel = ESCALATION_LADDER[currentIndex + 1];

  // Find the appropriate user for the next escalation level
  let nextUserId: string | null = null;

  if (nextLevel === 'SENIOR_RESIDENT') {
    const senior = await prisma.user.findFirst({ where: { role: 'SENIOR_RESIDENT' } });
    nextUserId = senior?.id ?? null;
  } else if (nextLevel === 'RRT') {
    const rrt = await prisma.user.findFirst({ where: { role: 'RRT' } });
    nextUserId = rrt?.id ?? null;
  }

  if (!nextUserId) {
    console.error(`No user found for escalation level ${nextLevel}`);
    return;
  }

  await prisma.alert.update({
    where: { id: alertId },
    data: {
      sentToId: nextUserId,
      escalationLevel: nextLevel,
      acknowledgedAt: null, // Reset acknowledgement for new recipient
    },
  });

  await createAuditEvent({
    actorId: 'SYSTEM',
    patientId: alert.patientId,
    type: 'ALERT_ESCALATED',
    payload: {
      alertId,
      fromLevel: alert.escalationLevel,
      toLevel: nextLevel,
      newRecipientId: nextUserId,
    },
  });

  // TODO: Trigger notification to new recipient
  console.log(`ALERT ESCALATED: ${alertId} to ${nextLevel} (${nextUserId})`);
}

/**
 * Check and process escalations for unacknowledged alerts
 * This should be run periodically (e.g., every minute)
 */
export async function processEscalations(): Promise<void> {
  const now = new Date();

  // Find unacknowledged alerts that need escalation
  const alerts = await prisma.alert.findMany({
    where: {
      acknowledgedAt: null,
      closedAt: null,
    },
    include: { patient: true },
  });

  for (const alert of alerts) {
    const timeSinceSent = now.getTime() - alert.sentAt.getTime();
    const minutesSinceSent = timeSinceSent / (1000 * 60);

    let ackThreshold: number;

    if (alert.severity === 'CRITICAL') {
      ackThreshold = CRITICAL_ACK_MINUTES;
    } else if (alert.severity === 'HIGH') {
      ackThreshold = URGENT_ACK_MINUTES;
    } else {
      ackThreshold = URGENT_ACK_MINUTES; // Default to urgent for MEDIUM/LOW
    }

    // Check if it's time to escalate
    const escalationInterval = 10; // minutes between escalation levels
    const timeAtCurrentLevel = alert.escalationLevel === 'OWNER'
      ? minutesSinceSent
      : minutesSinceSent % escalationInterval; // Simplified - in reality track per-level time

    if (timeAtCurrentLevel >= ackThreshold && alert.escalationLevel !== 'RRT') {
      await escalateAlert(alert.id);
    }
  }
}

/**
 * Get current shift ID (DAY or NIGHT)
 */
export function getCurrentShiftId(): string {
  const hour = new Date().getHours();
  return hour >= 7 && hour < 19 ? 'DAY' : 'NIGHT';
}

/**
 * Create alerts for critical lab results
 */
export async function checkCriticalLabs(patientId: string): Promise<void> {
  const criticalLabs = await prisma.labResult.findMany({
    where: {
      patientId,
      isCritical: true,
      time: { gte: new Date(Date.now() - 30 * 60 * 1000) }, // Last 30 minutes
    },
  });

  for (const lab of criticalLabs) {
    await createAlert({
      patientId,
      type: 'CRITICAL_LAB',
      severity: 'CRITICAL',
      message: `Critical lab result: ${lab.test} = ${lab.value} ${lab.unit} (ref: ${lab.refRange})`,
      initialOwnerId: '', // Will be resolved in createAlert
    });
  }
}

/**
 * Create alerts for urgent orders
 */
export async function checkUrgentOrders(patientId: string): Promise<void> {
  const urgentOrders = await prisma.order.findMany({
    where: {
      patientId,
      urgency: { in: ['URGENT', 'STAT'] },
      status: 'OPEN',
      createdAt: { gte: new Date(Date.now() - 30 * 60 * 1000) },
    },
  });

  for (const order of urgentOrders) {
    await createAlert({
      patientId,
      type: 'URGENT_ORDER',
      severity: order.urgency === 'STAT' ? 'CRITICAL' : 'HIGH',
      message: `Urgent order: ${order.text}`,
      initialOwnerId: '',
    });
  }
}

/**
 * Create handover timeout alert
 */
export async function checkHandoverTimeouts(): Promise<void> {
  const ownerships = await prisma.ownership.findMany({
    where: {
      status: 'PENDING',
      shiftId: getCurrentShiftId(),
    },
    include: { patient: true },
  });

  for (const ownership of ownerships) {
    const timeSinceCreated = Date.now() - ownership.createdAt.getTime();
    const minutesSinceCreated = timeSinceCreated / (1000 * 60);

    if (minutesSinceCreated >= 10) { // HANDOVER_ACCEPT_MINUTES
      // Alert charge nurse
      const chargeNurse = await prisma.user.findFirst({ where: { role: 'CHARGE_NURSE' } });
      if (chargeNurse) {
        await createAlert({
          patientId: ownership.patientId,
          type: 'HANDOVER_TIMEOUT',
          severity: 'HIGH',
          message: `Handover not accepted for ${ownership.patient.name} (Bed ${ownership.patient.bed}) after ${Math.round(minutesSinceCreated)} minutes`,
          initialOwnerId: chargeNurse.id,
        });
      }
    }
  }
}