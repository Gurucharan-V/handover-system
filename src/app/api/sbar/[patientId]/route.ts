import { NextRequest, NextResponse } from 'next/server';
import { getPatientClinicalData, generateClaudeSBAR, generateTemplateSBAR, getCriticalValues } from '@/lib/sbar';

export const dynamic = 'force-dynamic';

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ patientId: string }> }
) {
  try {
    const { patientId } = await params;
    const { searchParams } = new URL(request.url);
    const useTemplate = searchParams.get('template') === 'true';

    const clinicalData = await getPatientClinicalData(patientId);
    const criticalValues = await getCriticalValues(patientId);

    let sbar;
    if (useTemplate || !process.env.ANTHROPIC_API_KEY) {
      sbar = generateTemplateSBAR(clinicalData);
    } else {
      sbar = await generateClaudeSBAR(clinicalData);
    }

    return NextResponse.json({ sbar, criticalValues, clinicalData });
  } catch (error) {
    console.error('Error generating SBAR:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}