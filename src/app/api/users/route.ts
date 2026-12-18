import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';

const CATEGORY_ROLES: Record<string, string[]> = {
  DOCTOR: ['DOCTOR'],
  NURSE: ['NURSE'],
  STAFF: ['CHARGE_NURSE', 'SENIOR_RESIDENT', 'RRT'],
};

export async function GET() {
  try {
    const users = await prisma.user.findMany({
      orderBy: { staffId: 'asc' },
      select: {
        id: true,
        staffId: true,
        name: true,
        role: true,
        department: true,
        shift: true,
      },
    });
    return NextResponse.json({ users });
  } catch (error) {
    console.error('Error fetching users:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const staffId = String(body.staffId ?? '').trim().toUpperCase();
    const name = String(body.name ?? '').trim();
    const category = body.category ? String(body.category).toUpperCase() : '';

    if (!staffId || !name) {
      return NextResponse.json(
        { error: 'Both Staff ID number and Full Name are required.' },
        { status: 400 }
      );
    }

    const user = await prisma.user.findUnique({
      where: { staffId },
      select: {
        id: true,
        staffId: true,
        name: true,
        role: true,
        department: true,
        shift: true,
      },
    });

    if (!user) {
      return NextResponse.json(
        { error: `No staff member found with ID "${staffId}".` },
        { status: 404 }
      );
    }

    if (category && CATEGORY_ROLES[category] && !CATEGORY_ROLES[category].includes(user.role)) {
      return NextResponse.json(
        { error: `ID "${staffId}" belongs to ${user.role.replace('_', ' ')}, not this portal.` },
        { status: 403 }
      );
    }

    if (user.name.toLowerCase() !== name.toLowerCase()) {
      return NextResponse.json(
        { error: `Name does not match Staff ID "${staffId}". Expected "${user.name}".` },
        { status: 401 }
      );
    }

    return NextResponse.json({ user });
  } catch (error) {
    console.error('Error authenticating user:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}
