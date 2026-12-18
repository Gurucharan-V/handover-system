import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { acknowledgeAlert, actionAlert, escalateAlert, createAlert } from '@/lib/alerts';
import { verifyAuditChain } from '@/lib/audit';

export const dynamic = 'force-dynamic';

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const userId = searchParams.get('userId');

    const whereClause = userId ? { sentToId: userId } : {};

    const alerts = await prisma.alert.findMany({
      where: whereClause,
      include: { patient: true },
      orderBy: { sentAt: 'desc' },
    });

    return NextResponse.json({ alerts });
  } catch (error) {
    console.error('Error fetching alerts:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { action, alertId, actorId, actionNote, patientId, type, severity, message, initialOwnerId } = body;

    switch (action) {
      case 'acknowledge':
        await acknowledgeAlert(alertId, actorId);
        return NextResponse.json({ success: true });

      case 'action':
        await actionAlert(alertId, actorId, actionNote || 'Action taken');
        return NextResponse.json({ success: true });

      case 'escalate':
        await escalateAlert(alertId);
        return NextResponse.json({ success: true });

      case 'create':
        await createAlert({
          patientId,
          type,
          severity,
          message,
          initialOwnerId: initialOwnerId || '',
        });
        return NextResponse.json({ success: true });

      default:
        return NextResponse.json({ error: 'Invalid action' }, { status: 400 });
    }
  } catch (error) {
    console.error('Error handling alert action:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}