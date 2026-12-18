import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { createAuditEvent } from '@/lib/audit';

export const dynamic = 'force-dynamic';

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const patientId = searchParams.get('patientId');
    const userId = searchParams.get('userId');

    const whereClause: any = {};
    if (patientId) whereClause.patientId = patientId;
    if (userId) whereClause.ownerId = userId;

    const tasks = await prisma.task.findMany({
      where: whereClause,
      include: { patient: true, owner: true },
      orderBy: { createdAt: 'desc' },
    });

    return NextResponse.json({ tasks });
  } catch (error) {
    console.error('Error fetching tasks:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { action, taskId, actorId, text, patientId, ownerId } = body;

    if (action === 'create') {
      const task = await prisma.task.create({
        data: {
          patientId,
          text,
          createdById: actorId,
          ownerId: ownerId || actorId,
          status: 'OPEN',
        },
      });

      await createAuditEvent({
        actorId,
        patientId,
        type: 'TASK_CREATED',
        payload: { taskId: task.id, text, ownerId: task.ownerId },
      });

      return NextResponse.json({ task });
    }

    if (action === 'accept') {
      // Accept a carried-over task
      const task = await prisma.task.update({
        where: { id: taskId },
        data: { status: 'OPEN' },
      });

      await createAuditEvent({
        actorId,
        patientId: task.patientId,
        type: 'TASK_ACCEPTED',
        payload: { taskId, text: task.text },
      });

      return NextResponse.json({ task });
    }

    if (action === 'done') {
      const task = await prisma.task.update({
        where: { id: taskId },
        data: { status: 'DONE' },
      });

      await createAuditEvent({
        actorId,
        patientId: task.patientId,
        type: 'TASK_COMPLETED',
        payload: { taskId, text: task.text },
      });

      return NextResponse.json({ task });
    }

    if (action === 'carry_over') {
      // Mark task as carried over to new shift
      const task = await prisma.task.update({
        where: { id: taskId },
        data: { status: 'CARRIED_OVER', ownerId },
      });

      await createAuditEvent({
        actorId,
        patientId: task.patientId,
        type: 'TASK_CARRIED_OVER',
        payload: { taskId, text: task.text, newOwnerId: ownerId },
      });

      return NextResponse.json({ task });
    }

    return NextResponse.json({ error: 'Invalid action' }, { status: 400 });
  } catch (error) {
    console.error('Error handling task action:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}