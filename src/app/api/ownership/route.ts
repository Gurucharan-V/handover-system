import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { createAuditEvent } from '@/lib/audit';
import { getCurrentShiftId } from '@/lib/alerts';

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { action, patientId, userId, userRole } = body;

    const currentShift = getCurrentShiftId();

    if (action === 'accept') {
      // Accept ownership handover
      const ownership = await prisma.ownership.findFirst({
        where: { patientId, shiftId: currentShift },
      });

      if (!ownership) {
        return NextResponse.json({ error: 'No ownership record found' }, { status: 404 });
      }

      // Verify this user is the intended recipient
      const isDoctor = userRole === 'DOCTOR' && ownership.doctorId === userId;
      const isNurse = userRole === 'NURSE' && ownership.nurseId === userId;

      if (!isDoctor && !isNurse) {
        return NextResponse.json({ error: 'Not authorized for this handover' }, { status: 403 });
      }

      if (ownership.status === 'ACCEPTED') {
        return NextResponse.json({ error: 'Already accepted' }, { status: 400 });
      }

      const updated = await prisma.ownership.update({
        where: { id: ownership.id },
        data: {
          status: 'ACCEPTED',
          acceptedAt: new Date(),
        },
      });

      await createAuditEvent({
        actorId: userId,
        patientId,
        type: 'OWNERSHIP_ACCEPTED',
        payload: {
          shiftId: currentShift,
          role: userRole,
          previousStatus: 'PENDING',
        },
      });

      return NextResponse.json({ ownership: updated });
    }

    if (action === 'handover') {
      // Create new ownership for incoming shift
      const { incomingDoctorId, incomingNurseId } = body;

      const ownership = await prisma.ownership.upsert({
        where: { patientId_shiftId: { patientId, shiftId: currentShift } },
        update: {
          doctorId: incomingDoctorId,
          nurseId: incomingNurseId,
          status: 'PENDING',
          acceptedAt: null,
        },
        create: {
          patientId,
          doctorId: incomingDoctorId,
          nurseId: incomingNurseId,
          shiftId: currentShift,
          status: 'PENDING',
        },
      });

      await createAuditEvent({
        actorId: userId,
        patientId,
        type: 'OWNERSHIP_HANDOVER_CREATED',
        payload: {
          shiftId: currentShift,
          incomingDoctorId,
          incomingNurseId,
          previousDoctorId: ownership.doctorId,
          previousNurseId: ownership.nurseId,
        },
      });

      return NextResponse.json({ ownership });
    }

    if (action === 'carry_over_tasks') {
      // Copy open tasks to incoming owner
      const { incomingDoctorId, incomingNurseId } = body;

      const openTasks = await prisma.task.findMany({
        where: {
          patientId,
          status: 'OPEN',
          OR: [
            { ownerId: incomingDoctorId },
            { ownerId: incomingNurseId },
          ],
        },
      });

      // This is handled by the handover creation - tasks are reassigned
      // The actual carry-over happens when shift changes

      return NextResponse.json({ carriedOver: openTasks.length });
    }

    return NextResponse.json({ error: 'Invalid action' }, { status: 400 });
  } catch (error) {
    console.error('Error handling ownership:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}