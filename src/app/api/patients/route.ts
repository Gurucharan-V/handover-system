import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { calculateNEWS2 } from '@/lib/news2';
import { getCriticalValues } from '@/lib/sbar';
import { getCurrentShiftId } from '@/lib/alerts';

export const dynamic = 'force-dynamic';

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    if (searchParams.get('preview') === 'true') {
      const previewPatients = await prisma.patient.findMany({
        orderBy: { bed: 'asc' },
        select: {
          id: true,
          name: true,
          bed: true,
          age: true,
          diagnosis: true,
          admittedAt: true,
        },
      });
      return NextResponse.json({ patients: previewPatients });
    }

    const userId = searchParams.get('userId');
    const role = searchParams.get('role');
    const shift = searchParams.get('shift');

    if (!userId) {
      return NextResponse.json({ error: 'userId required' }, { status: 400 });
    }

    const currentShift = shift || getCurrentShiftId();

    // Build where clause based on role
    let whereClause: any = {};

    if (role === 'CHARGE_NURSE') {
      // Charge nurse sees all patients in current shift
      whereClause = {
        ownerships: {
          some: { shiftId: currentShift },
        },
      };
    } else if (role === 'DOCTOR' || role === 'NURSE') {
      // Doctor/Nurse sees their accepted patients + pending handovers
      whereClause = {
        ownerships: {
          some: {
            shiftId: currentShift,
            OR: [
              { doctorId: userId, status: 'ACCEPTED' },
              { nurseId: userId, status: 'ACCEPTED' },
              { doctorId: userId, status: 'PENDING' },
              { nurseId: userId, status: 'PENDING' },
            ],
          },
        },
      };
    } else if (role === 'SENIOR_RESIDENT' || role === 'RRT') {
      // Senior/RRT see patients with alerts sent to them
      whereClause = {
        alerts: {
          some: { sentToId: userId },
        },
      };
    }

    const patients = await prisma.patient.findMany({
      where: whereClause,
      include: {
        ownerships: {
          where: { shiftId: currentShift },
          include: { doctor: true, nurse: true },
        },
        observations: {
          orderBy: { time: 'desc' },
          take: 1,
        },
        labResults: {
          where: { isCritical: true, time: { gte: new Date(Date.now() - 12 * 60 * 60 * 1000) } },
          orderBy: { time: 'desc' },
        },
        orders: {
          where: { status: 'OPEN', urgency: { in: ['URGENT', 'STAT'] } },
          orderBy: { dueAt: 'asc' },
        },
        medications: {
          where: { givenAt: null, dueAt: { lt: new Date() } },
          orderBy: { dueAt: 'asc' },
        },
        tasks: {
          where: { status: 'OPEN' },
          orderBy: { createdAt: 'desc' },
        },
        alerts: {
          where: { acknowledgedAt: null, closedAt: null },
          orderBy: { sentAt: 'desc' },
        },
      },
    });

    // Calculate NEWS2 and flags for each patient
    const patientsWithScores = await Promise.all(
      patients.map(async (patient) => {
        const latestObs = patient.observations[0];

        let news2Score = 0;
        let news2Breakdown: any = {};
        let news2Risk: 'LOW' | 'MEDIUM' | 'HIGH' = 'LOW';

        if (latestObs) {
          const result = calculateNEWS2({
            rr: latestObs.rr,
            spo2: latestObs.spo2,
            onOxygen: latestObs.onOxygen,
            systolicBP: latestObs.systolicBP,
            hr: latestObs.hr,
            consciousness: latestObs.consciousness as 'A' | 'V' | 'P' | 'U',
            temp: latestObs.temp,
          });
          news2Score = result.totalScore;
          news2Breakdown = result.breakdown;
          news2Risk = result.riskLevel;
        }

        // Get NEWS2 trend (last 6 observations)
        const allObs = await prisma.observation.findMany({
          where: { patientId: patient.id },
          orderBy: { time: 'desc' },
          take: 6,
        });
        const trendScores = allObs.map(o => {
          const r = calculateNEWS2({
            rr: o.rr,
            spo2: o.spo2,
            onOxygen: o.onOxygen,
            systolicBP: o.systolicBP,
            hr: o.hr,
            consciousness: o.consciousness as 'A' | 'V' | 'P' | 'U',
            temp: o.temp,
          });
          return r.totalScore;
        }).reverse();

        const { getNews2Trend } = await import('@/lib/news2');
        const trend = getNews2Trend(trendScores);

        // Flags
        const criticalLabs = patient.labResults.length;
        const urgentOrders = patient.orders.length;
        const overdueMeds = patient.medications.length;
        const openTasks = patient.tasks.length;
        const unackedAlerts = patient.alerts.length;

        // Determine ownership status for this user
        const ownership = patient.ownerships[0];
        let myOwnershipStatus: 'ACCEPTED' | 'PENDING' | 'NOT_MINE' = 'NOT_MINE';

        if (ownership) {
          if ((role === 'DOCTOR' && ownership.doctorId === userId) ||
              (role === 'NURSE' && ownership.nurseId === userId)) {
            myOwnershipStatus = ownership.status as 'ACCEPTED' | 'PENDING' | 'NOT_MINE';
          }
        }

        // Critical values for panel
        const criticalValues = await getCriticalValues(patient.id);

        return {
          id: patient.id,
          name: patient.name,
          bed: patient.bed,
          age: patient.age,
          diagnosis: patient.diagnosis,
          admittedAt: patient.admittedAt,
          ownership: ownership ? {
            doctorId: ownership.doctorId,
            doctorName: ownership.doctor?.name,
            nurseId: ownership.nurseId,
            nurseName: ownership.nurse?.name,
            status: ownership.status,
            acceptedAt: ownership.acceptedAt,
            myStatus: myOwnershipStatus,
          } : null,
          latestObservation: latestObs ? {
            time: latestObs.time,
            rr: latestObs.rr,
            spo2: latestObs.spo2,
            onOxygen: latestObs.onOxygen,
            temp: latestObs.temp,
            systolicBP: latestObs.systolicBP,
            hr: latestObs.hr,
            consciousness: latestObs.consciousness,
          } : null,
          news2: {
            score: news2Score,
            breakdown: news2Breakdown,
            riskLevel: news2Risk,
            trend,
          },
          flags: {
            criticalLabs,
            urgentOrders,
            overdueMeds,
            openTasks,
            unackedAlerts,
          },
          criticalValues,
        };
      })
    );

    // Sort by NEWS2 score descending (highest risk first)
    patientsWithScores.sort((a, b) => b.news2.score - a.news2.score);

    return NextResponse.json({ patients: patientsWithScores });
  } catch (error) {
    console.error('Error fetching patients:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}