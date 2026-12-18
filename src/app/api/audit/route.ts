import { NextRequest, NextResponse } from 'next/server';
import { verifyAuditChain, tamperAuditEvent, getPatientAuditTrail } from '@/lib/audit';
import { prisma } from '@/lib/prisma';

export const dynamic = 'force-dynamic';

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const patientId = searchParams.get('patientId');
    const limit = searchParams.get('limit');

    if (patientId) {
      const events = await getPatientAuditTrail(patientId);
      return NextResponse.json({ events });
    }

    const events = await prisma.auditEvent.findMany({
      orderBy: { seq: 'asc' },
      take: limit ? parseInt(limit) : 100,
      include: { actor: true, patient: true },
    });

    return NextResponse.json({
      events: events.map(e => ({
        ...e,
        payload: typeof e.payload === 'string' ? JSON.parse(e.payload) : e.payload,
      })),
    });
  } catch (error) {
    console.error('Error fetching audit events:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { action } = body;

    if (action === 'verify') {
      const brokenEntry = await verifyAuditChain();
      return NextResponse.json({
        valid: brokenEntry === null,
        brokenEntry,
      });
    }

    if (action === 'tamper') {
      if (process.env.NODE_ENV === 'production') {
        return NextResponse.json({ error: 'Not allowed' }, { status: 403 });
      }

      // Find a random event to tamper with
      const events = await prisma.auditEvent.findMany({
        orderBy: { seq: 'asc' },
        take: 10,
      });

      if (events.length < 3) {
        return NextResponse.json({ error: 'Not enough events to tamper' }, { status: 400 });
      }

      const targetSeq = events[1].seq; // Tamper with second event
      await tamperAuditEvent(targetSeq, { tampered: true, original: 'modified by dev button' });

      return NextResponse.json({
        success: true,
        tamperedSeq: targetSeq,
        message: `Tampered with audit event #${targetSeq}. Click "Verify log" to see the break.`,
      });
    }

    return NextResponse.json({ error: 'Invalid action' }, { status: 400 });
  } catch (error) {
    console.error('Error handling audit action:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}