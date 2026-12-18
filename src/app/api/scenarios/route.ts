import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { createAlert } from '@/lib/alerts';
import { createAuditEvent } from '@/lib/audit';
import { getCurrentShiftId } from '@/lib/alerts';

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { scenario, userId } = body;

    const currentShift = getCurrentShiftId();

    switch (scenario) {
      case 'a': {
        // Critical potassium result arrives at 02:10
        // Find a patient to add critical K+ lab
        const patient = await prisma.patient.findFirst({
          where: {
            ownerships: { some: { shiftId: currentShift, status: 'ACCEPTED' } },
          },
          include: { ownerships: true },
        });

        if (!patient) {
          return NextResponse.json({ error: 'No suitable patient found' }, { status: 404 });
        }

        // Add critical potassium lab
        await prisma.labResult.create({
          data: {
            patientId: patient.id,
            test: 'Potassium',
            value: 6.8, // Critical high
            unit: 'mmol/L',
            refRange: '3.5-5.0 mmol/L',
            isCritical: true,
            time: new Date(),
          },
        });

        // Create alert
        await createAlert({
          patientId: patient.id,
          type: 'CRITICAL_LAB',
          severity: 'CRITICAL',
          message: `Critical lab result: Potassium = 6.8 mmol/L (ref: 3.5-5.0 mmol/L)`,
          initialOwnerId: '',
        });

        await createAuditEvent({
          actorId: 'SYSTEM',
          patientId: patient.id,
          type: 'SCENARIO_TRIGGERED',
          payload: { scenario: 'a', description: 'Critical potassium result added' },
        });

        return NextResponse.json({
          message: `Scenario A triggered: Critical K+ (6.8 mmol/L) added for ${patient.name} (Bed ${patient.bed}). Alert sent to current owner.`,
        });
      }

      case 'b': {
        // Incoming doctor never accepts a patient
        // Create a pending handover
        const patient = await prisma.patient.findFirst({
          where: {
            ownerships: { none: { shiftId: currentShift, status: 'ACCEPTED' } },
          },
        });

        if (!patient) {
          return NextResponse.json({ error: 'No suitable patient found' }, { status: 404 });
        }

        // Find incoming doctor (night shift if day, day if night)
        const incomingShift = currentShift === 'DAY' ? 'NIGHT' : 'DAY';
        const incomingDoctor = await prisma.user.findFirst({
          where: { role: 'DOCTOR', shift: incomingShift as any },
        });
        const incomingNurse = await prisma.user.findFirst({
          where: { role: 'NURSE', shift: incomingShift as any },
        });

        if (!incomingDoctor || !incomingNurse) {
          return NextResponse.json({ error: 'No incoming staff found' }, { status: 404 });
        }

        // Create pending ownership
        await prisma.ownership.upsert({
          where: { patientId_shiftId: { patientId: patient.id, shiftId: currentShift } },
          update: {
            doctorId: incomingDoctor.id,
            nurseId: incomingNurse.id,
            status: 'PENDING',
            acceptedAt: null,
          },
          create: {
            patientId: patient.id,
            doctorId: incomingDoctor.id,
            nurseId: incomingNurse.id,
            shiftId: currentShift,
            status: 'PENDING',
          },
        });

        await createAuditEvent({
          actorId: 'SYSTEM',
          patientId: patient.id,
          type: 'SCENARIO_TRIGGERED',
          payload: { scenario: 'b', description: 'Pending handover created for incoming staff' },
        });

        return NextResponse.json({
          message: `Scenario B triggered: Pending handover created for ${patient.name} (Bed ${patient.bed}) to Dr. ${incomingDoctor.name} and RN ${incomingNurse.name}. Charge nurse will be alerted after timeout.`,
        });
      }

      case 'c': {
        // Patient's NEWS2 rises from 2 to 7 over 3 hours
        // Add deteriorating observations
        const patient = await prisma.patient.findFirst({
          where: {
            ownerships: { some: { shiftId: currentShift, status: 'ACCEPTED' } },
          },
          include: { ownerships: true },
        });

        if (!patient) {
          return NextResponse.json({ error: 'No suitable patient found' }, { status: 404 });
        }

        // Add series of worsening observations
        const now = new Date();
        const observations = [
          { time: new Date(now.getTime() - 3 * 60 * 60 * 1000), rr: 16, spo2: 98, onOxygen: false, temp: 37.0, systolicBP: 125, hr: 75, consciousness: 'A' as const }, // NEWS2 ~2
          { time: new Date(now.getTime() - 2 * 60 * 60 * 1000), rr: 22, spo2: 94, onOxygen: false, temp: 37.5, systolicBP: 115, hr: 95, consciousness: 'A' as const }, // NEWS2 ~4
          { time: new Date(now.getTime() - 1 * 60 * 60 * 1000), rr: 28, spo2: 91, onOxygen: true, temp: 38.2, systolicBP: 105, hr: 115, consciousness: 'V' as const }, // NEWS2 ~7
        ];

        for (const obs of observations) {
          await prisma.observation.create({
            data: {
              patientId: patient.id,
              ...obs,
            },
          });
        }

        // Create NEWS2 escalation alert
        await createAlert({
          patientId: patient.id,
          type: 'NEWS2_ESCALATION',
          severity: 'HIGH',
          message: `NEWS2 score increased to 7 (was 2 three hours ago)`,
          initialOwnerId: '',
        });

        await createAuditEvent({
          actorId: 'SYSTEM',
          patientId: patient.id,
          type: 'SCENARIO_TRIGGERED',
          payload: { scenario: 'c', description: 'Deteriorating observations added, NEWS2 now 7' },
        });

        return NextResponse.json({
          message: `Scenario C triggered: Deteriorating observations added for ${patient.name} (Bed ${patient.bed}). NEWS2 now 7. Patient moves to top of risk list.`,
        });
      }

      default:
        return NextResponse.json({ error: 'Invalid scenario' }, { status: 400 });
    }
  } catch (error) {
    console.error('Error triggering scenario:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}