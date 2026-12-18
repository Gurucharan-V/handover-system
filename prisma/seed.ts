import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

/** Utility helpers */
function randomChoice<T>(arr: readonly T[]): T {
  return arr[Math.floor(Math.random() * arr.length)];
}

function randomInt(min: number, max: number): number {
  return Math.floor(Math.random() * (max - min + 1)) + min;
}

const firstNames = ['James', 'Mary', 'John', 'Patricia', 'Robert', 'Jennifer', 'Michael', 'Linda', 'William', 'Elizabeth', 'David', 'Barbara', 'Richard', 'Susan', 'Joseph', 'Jessica', 'Thomas', 'Sarah', 'Christopher', 'Karen'];
const lastNames = ['Smith', 'Johnson', 'Williams', 'Brown', 'Jones', 'Garcia', 'Miller', 'Davis', 'Rodriguez', 'Martinez', 'Hernandez', 'Lopez', 'Gonzalez', 'Wilson', 'Anderson', 'Thomas', 'Taylor', 'Moore', 'Jackson', 'Martin'];

function randomName(): string {
  return `${randomChoice(firstNames)} ${randomChoice(lastNames)}`;
}

const diagnoses = [
  'Pneumonia', 'Heart Failure', 'COPD Exacerbation', 'Sepsis', 'Stroke',
  'Myocardial Infarction', 'Atrial Fibrillation', 'Renal Failure', 'Diabetic Ketoacidosis',
  'Gastrointestinal Bleed', 'Pulmonary Embolism', 'Cellulitis', 'Pancreatitis',
  'Bowel Obstruction', 'Hip Fracture', 'Delirium', 'Hypertensive Crisis', 'Asthma Exacerbation'
];

/** Generate synthetic vitals for an observation */
function generateObservation(patientId: string) {
  const onOxygen = Math.random() < 0.2; // 20% on oxygen
  const spo2 = onOxygen ? randomInt(84, 99) : randomInt(92, 100);
  const rr = randomInt(8, 30);
  const temp = parseFloat((randomInt(350, 410) / 10).toFixed(1)); // 35.0 - 41.0°C
  const systolicBP = randomInt(80, 200);
  const hr = randomInt(40, 140);
  const consciousnessOptions = ['A', 'V', 'P', 'U'] as const;
  const consciousness = randomChoice(consciousnessOptions);

  return prisma.observation.create({
    data: {
      patientId,
      time: new Date(Date.now() - randomInt(0, 12 * 60 * 60 * 1000)), // within last 12h
      rr,
      spo2,
      onOxygen,
      temp,
      systolicBP,
      hr,
      consciousness,
    },
  });
}

/** Generate a lab result */
function generateLabResult(patientId: string) {
  const tests = [
    { test: 'Potassium', unit: 'mmol/L', normal: [3.5, 5.0] },
    { test: 'Sodium', unit: 'mmol/L', normal: [135, 145] },
    { test: 'Creatinine', unit: 'mg/dL', normal: [0.6, 1.3] },
    { test: 'WBC', unit: '10^9/L', normal: [4, 11] },
    { test: 'Hemoglobin', unit: 'g/dL', normal: [12, 16] },
  ];
  const { test, unit, normal } = randomChoice(tests);
  const isCritical = Math.random() < 0.1; // 10% critical
  const value = isCritical
    ? (Math.random() < 0.5 ? normal[0] - randomInt(1, 3) : normal[1] + randomInt(1, 5))
    : randomInt(normal[0] * 10, normal[1] * 10) / 10;

  const refRange = `${normal[0]}-${normal[1]} ${unit}`;

  return prisma.labResult.create({
    data: {
      patientId,
      test,
      value,
      unit,
      refRange,
      isCritical,
      time: new Date(Date.now() - randomInt(0, 12 * 60 * 60 * 1000)),
    },
  });
}

/** Generate an order */
function generateOrder(patientId: string) {
  const urgencies = ['ROUTINE', 'URGENT', 'STAT'] as const;
  const urgency = randomChoice(urgencies);
  const texts = [
    'IV fluids 1L normal saline over 4 hours',
    'Chest X-ray portable',
    'Blood cultures x2',
    'ECG stat',
    'CT head without contrast',
    'Urinalysis and culture',
    'ABG on room air',
    'Troponin x3 serial',
    'Consult cardiology',
    'Consult surgery',
    'NPO for procedure',
    'Type and screen',
  ];
  const text = randomChoice(texts);
  const dueAt = new Date(Date.now() + randomInt(30 * 60 * 1000, 4 * 60 * 60 * 1000));

  return prisma.order.create({
    data: {
      patientId,
      text,
      urgency,
      status: 'OPEN',
      dueAt,
    },
  });
}

/** Generate a medication */
function generateMedication(patientId: string) {
  const drugs = [
    'Metoprolol 25mg', 'Furosemide 40mg', 'Insulin glargine 20 units', 'Vancomycin 1g IV',
    'Piperacillin-tazobactam 4.5g IV', 'Acetaminophen 1g', 'Ondansetron 4mg',
    'Heparin 5000 units SC', 'Enoxaparin 40mg SC', 'Pantoprazole 40mg IV',
    'Labetalol 10mg IV', 'Nitroglycerin paste 1 inch', 'Albuterol 2.5mg neb',
    'Dexamethasone 10mg IV', 'Mannitol 25g IV', 'Sodium bicarbonate 50mEq IV',
  ];
  const drug = randomChoice(drugs);
  const dueAt = new Date(Date.now() + randomInt(0, 6 * 60 * 60 * 1000));

  return prisma.medication.create({
    data: {
      patientId,
      drug,
      dueAt,
    },
  });
}

/** Generate a task */
function generateTask(patientId: string, creatorId: string) {
  const texts = [
    'Review latest lab results and adjust medications',
    'Discuss code status with patient/family',
    'Arrange physiotherapy assessment',
    'Follow up on radiology report',
    'Check anticoagulation levels',
    'Monitor fluid balance chart',
    'Assess wound and change dressing',
    'Review antibiotic therapy with microbiology',
    'Arrange social work referral',
    'Update care plan for discharge',
    'Check blood glucose Q4H',
    'Monitor neurological observations Q1H',
  ];
  const text = randomChoice(texts);
  return prisma.task.create({
    data: {
      patientId,
      text,
      createdById: creatorId,
      status: 'OPEN',
    },
  });
}

/** Main seeding function */
async function main() {
  console.log('🌱 Deleting existing data...');
  await prisma.alert.deleteMany();
  await prisma.task.deleteMany();
  await prisma.medication.deleteMany();
  await prisma.order.deleteMany();
  await prisma.labResult.deleteMany();
  await prisma.observation.deleteMany();
  await prisma.ownership.deleteMany();
  await prisma.patient.deleteMany();
  await prisma.user.deleteMany();
  await prisma.auditEvent.deleteMany();

  console.log('👥 Creating hospital staff...');
  const staffSeeds = [
    // Doctors
    { staffId: 'DOC-101', name: 'Dr. Sarah Chen', role: 'DOCTOR', department: 'Internal Medicine', shift: 'DAY' },
    { staffId: 'DOC-102', name: 'Dr. James Wilson', role: 'DOCTOR', department: 'Internal Medicine', shift: 'NIGHT' },
    { staffId: 'DOC-103', name: 'Dr. Priya Patel', role: 'DOCTOR', department: 'Cardiology', shift: 'DAY' },
    { staffId: 'DOC-104', name: 'Dr. Marcus Vance', role: 'DOCTOR', department: 'Emergency Medicine', shift: 'NIGHT' },
    // Nurses
    { staffId: 'NUR-201', name: 'RN Maria Rodriguez', role: 'NURSE', department: 'General Medical Ward', shift: 'DAY' },
    { staffId: 'NUR-202', name: 'RN David Park', role: 'NURSE', department: 'General Medical Ward', shift: 'NIGHT' },
    { staffId: 'NUR-203', name: 'RN Emily Brooks', role: 'NURSE', department: 'Telemetry Unit', shift: 'DAY' },
    { staffId: 'NUR-204', name: 'RN Kevin O\'Connor', role: 'NURSE', department: 'Telemetry Unit', shift: 'NIGHT' },
    // Other Department Staff
    { staffId: 'CHG-301', name: 'Charge Nurse Patricia Lee', role: 'CHARGE_NURSE', department: 'Ward Management', shift: undefined },
    { staffId: 'SR-401', name: 'Dr. Robert Kim', role: 'SENIOR_RESIDENT', department: 'Critical Care & Escalation', shift: undefined },
    { staffId: 'RRT-501', name: 'Alex Torres', role: 'RRT', department: 'Rapid Response Team', shift: undefined },
  ];

  const users = [];
  for (const s of staffSeeds) {
    const user = await prisma.user.create({ data: s });
    users.push(user);
  }

  console.log('🧑‍⚕️ Creating hospital patients...');
  const samplePatients = [
    { name: 'Arthur Pendelton', bed: '3A-01', age: 72, diagnosis: 'Community-Acquired Pneumonia' },
    { name: 'Eleanor Vance', bed: '3A-02', age: 68, diagnosis: 'Acute Decompensated Heart Failure' },
    { name: 'Carlos Mendoza', bed: '3A-03', age: 59, diagnosis: 'COPD Exacerbation' },
    { name: 'Margaret Holloway', bed: '3A-04', age: 81, diagnosis: 'Urosepsis' },
    { name: 'Samuel Okafor', bed: '3A-05', age: 64, diagnosis: 'Ischemic Stroke (Left MCA)' },
    { name: 'Beatrice Lin', bed: '3A-06', age: 75, diagnosis: 'NSTEMI / Myocardial Infarction' },
    { name: 'Harold Whitaker', bed: '3B-01', age: 70, diagnosis: 'Atrial Fibrillation with RVR' },
    { name: 'Nadia Kowalski', bed: '3B-02', age: 54, diagnosis: 'Acute Kidney Injury' },
    { name: 'Daniel Alvarez', bed: '3B-03', age: 42, diagnosis: 'Diabetic Ketoacidosis' },
    { name: 'Ruthven Sterling', bed: '3B-04', age: 77, diagnosis: 'Upper Gastrointestinal Bleed' },
    { name: 'Clara Johansson', bed: '3B-05', age: 61, diagnosis: 'Pulmonary Embolism' },
    { name: 'Victor Frankenstein', bed: '3B-06', age: 66, diagnosis: 'Acute Pancreatitis' },
    { name: 'Dorothy Chambers', bed: '3C-01', age: 84, diagnosis: 'Hip Fracture (Post-Op Day 1)' },
    { name: 'thomas Gallagher', bed: '3C-02', age: 58, diagnosis: 'Hypertensive Urgency' },
  ];

  const patients = [];
  for (const sp of samplePatients) {
    const formattedName = sp.name.charAt(0).toUpperCase() + sp.name.slice(1);
    const patient = await prisma.patient.create({
      data: {
        name: formattedName,
        bed: sp.bed,
        age: sp.age,
        diagnosis: sp.diagnosis,
        admittedAt: new Date(Date.now() - randomInt(1, 14) * 24 * 60 * 60 * 1000),
      },
    });
    patients.push(patient);
  }

  console.log('🔗 Creating ownerships for DAY shift...');
  const dayDoctors = users.filter(u => u.role === 'DOCTOR' && u.shift === 'DAY');
  const dayNurses = users.filter(u => u.role === 'NURSE' && u.shift === 'DAY');
  for (let i = 0; i < patients.length; i++) {
    const patient = patients[i];
    const doctor = dayDoctors[i % dayDoctors.length];
    const nurse = dayNurses[i % dayNurses.length];
    await prisma.ownership.create({
      data: {
        patientId: patient.id,
        doctorId: doctor.id,
        nurseId: nurse.id,
        shiftId: 'DAY',
        status: 'ACCEPTED',
        acceptedAt: new Date(),
      },
    });
  }

  // Also create NIGHT shift ownerships (pending for handover demo)
  const nightDoctors = users.filter(u => u.role === 'DOCTOR' && u.shift === 'NIGHT');
  const nightNurses = users.filter(u => u.role === 'NURSE' && u.shift === 'NIGHT');
  for (let i = 0; i < patients.length; i++) {
    const patient = patients[i];
    const doctor = nightDoctors[i % nightDoctors.length];
    const nurse = nightNurses[i % nightNurses.length];
    await prisma.ownership.create({
      data: {
        patientId: patient.id,
        doctorId: doctor.id,
        nurseId: nurse.id,
        shiftId: 'NIGHT',
        status: i % 2 === 0 ? 'ACCEPTED' : 'PENDING',
        acceptedAt: i % 2 === 0 ? new Date() : undefined,
      },
    });
  }

  console.log('📊 Generating observations, labs, orders, meds, tasks...');
  for (const patient of patients) {
    // 5 observations per patient
    for (let i = 0; i < 5; i++) {
      await generateObservation(patient.id);
    }
    // 2 labs per patient
    for (let i = 0; i < 2; i++) {
      await generateLabResult(patient.id);
    }
    // 2 orders per patient
    for (let i = 0; i < 2; i++) {
      await generateOrder(patient.id);
    }
    // 2 meds per patient
    for (let i = 0; i < 2; i++) {
      await generateMedication(patient.id);
    }
    // 2 tasks per patient, creator random doctor or nurse
    const creators = users.filter(u => u.role === 'DOCTOR' || u.role === 'NURSE');
    for (let i = 0; i < 2; i++) {
      const creator = randomChoice(creators);
      await generateTask(patient.id, creator.id);
    }
  }

  console.log('🚨 Creating sample alerts...');
  const seniorUser = users.find(u => u.role === 'SENIOR_RESIDENT');
  const rrtUser = users.find(u => u.role === 'RRT');
  const firstDoc = dayDoctors[0];
  const firstNightDoc = nightDoctors[0];
  if (seniorUser && patients[0]) {
    await prisma.alert.create({
      data: {
        patientId: patients[0].id,
        type: 'NEWS2_ESCALATION',
        severity: 'HIGH',
        sentToId: seniorUser.id,
        escalationLevel: 'SENIOR_RESIDENT',
        actionNote: 'NEWS2 score rose to 7 - requires senior review',
      },
    });
  }
  if (rrtUser && patients[1]) {
    await prisma.alert.create({
      data: {
        patientId: patients[1].id,
        type: 'CRITICAL_LAB',
        severity: 'CRITICAL',
        sentToId: rrtUser.id,
        escalationLevel: 'RRT',
        actionNote: 'Critical K+ 6.4 mmol/L - unacknowledged by primary team',
      },
    });
  }
  if (firstDoc && patients[2]) {
    await prisma.alert.create({
      data: {
        patientId: patients[2].id,
        type: 'URGENT_ORDER',
        severity: 'HIGH',
        sentToId: firstDoc.id,
        escalationLevel: 'OWNER',
        actionNote: 'STAT ECG ordered - pending review',
      },
    });
  }
  if (firstNightDoc && patients[3]) {
    await prisma.alert.create({
      data: {
        patientId: patients[3].id,
        type: 'HANDOVER_TIMEOUT',
        severity: 'MEDIUM',
        sentToId: firstNightDoc.id,
        escalationLevel: 'OWNER',
        actionNote: 'Handover pending acceptance for > 10 minutes',
      },
    });
  }

  console.log('✅ Seeding complete.');
}

main()
  .catch(e => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });