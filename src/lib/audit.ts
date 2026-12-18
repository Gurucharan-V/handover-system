import { createHash } from 'crypto';
import { prisma } from './prisma';

export interface AuditEventInput {
  actorId: string;
  patientId?: string;
  type: string;
  payload: Record<string, unknown>;
}

/**
 * Create a hash-chained audit event
 * hash = SHA-256(seq + time + actorId + patientId + type + JSON(payload) + prevHash)
 */
export async function createAuditEvent(input: AuditEventInput): Promise<void> {
  // Get the last audit event to chain from
  const lastEvent = await prisma.auditEvent.findFirst({
    orderBy: { seq: 'desc' },
    select: { hash: true, seq: true },
  });

  const seq = (lastEvent?.seq ?? 0) + 1;
  const time = new Date();
  const prevHash = lastEvent?.hash ?? '0'.repeat(64);

  const payloadStr = JSON.stringify(input.payload);
  const patientIdStr = input.patientId ?? '';

  const hashInput = `${seq}${time.toISOString()}${input.actorId}${patientIdStr}${input.type}${payloadStr}${prevHash}`;
  const hash = createHash('sha256').update(hashInput).digest('hex');

  await prisma.auditEvent.create({
    data: {
      seq,
      time,
      actorId: input.actorId,
      patientId: input.patientId,
      type: input.type,
      payload: payloadStr,
      prevHash,
      hash,
    },
  });
}

/**
 * Verify the integrity of the audit log chain
 * Returns the first broken entry, or null if chain is valid
 */
export async function verifyAuditChain(): Promise<{ seq: number; expectedHash: string; actualHash: string } | null> {
  const events = await prisma.auditEvent.findMany({
    orderBy: { seq: 'asc' },
  });

  let prevHash = '0'.repeat(64);

  for (const event of events) {
    const payloadStr = typeof event.payload === 'string' ? event.payload : JSON.stringify(event.payload);
    const patientIdStr = event.patientId ?? '';

    const hashInput = `${event.seq}${event.time.toISOString()}${event.actorId}${patientIdStr}${event.type}${payloadStr}${prevHash}`;
    const expectedHash = createHash('sha256').update(hashInput).digest('hex');

    if (expectedHash !== event.hash) {
      return {
        seq: event.seq,
        expectedHash,
        actualHash: event.hash,
      };
    }

    prevHash = event.hash;
  }

  return null;
}

/**
 * Get audit events for a patient (for timeline replay)
 */
export async function getPatientAuditTrail(patientId: string) {
  const events = await prisma.auditEvent.findMany({
    where: { patientId },
    orderBy: { seq: 'asc' },
    include: { actor: true },
  });
  return events.map(e => ({
    ...e,
    payload: JSON.parse(e.payload),
  }));
}

/**
 * DEV ONLY: Tamper with an audit event to demonstrate verification catching it
 */
export async function tamperAuditEvent(seq: number, newPayload: Record<string, unknown>): Promise<void> {
  if (process.env.NODE_ENV === 'production') {
    throw new Error('Tampering not allowed in production');
  }

  await prisma.auditEvent.update({
    where: { seq },
    data: { payload: JSON.stringify(newPayload) },
  });
}