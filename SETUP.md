# Setup Instructions

## Prerequisites
- Node.js 18+ 
- npm (comes with Node.js)

## Installation
```bash
# Navigate to project directory
cd handover-system

# Install dependencies
npm install

# Generate Prisma client and create database
npx prisma generate
npx prisma migrate dev --name init

# Seed with synthetic data
npm run seed

# Start development server
npm run dev
```

The app will be available at http://localhost:3000

## Environment Variables
Copy `.env.example` to `.env` and optionally add your Anthropic API key:
```
DATABASE_URL="file:./dev.db"
ANTHROPIC_API_KEY="sk-ant-..."  # Optional - for AI SBAR drafts
```

## Running Tests
```bash
npm run test
```

## Demo Scenarios
1. Log in as **Charge Nurse** → go to Ward Board
2. Use **Simulated Clock** (+5 min, +15 min, +1 hr) to fast-forward time
3. Click **Trigger Scenario** menu:
   - **A) Critical K+ at 02:10** - Adds critical potassium, triggers escalation
   - **B) Doctor never accepts** - Creates pending handover, charge nurse alerted after timeout
   - **C) NEWS2 rises 2→7** - Adds deteriorating observations, patient moves to top of risk list

## Architecture Notes
- **Data Model**: `prisma/schema.prisma` - all domain entities
- **Business Logic**: `src/lib/` - NEWS2, audit log, SBAR generation, alerts
- **UI**: Next.js App Router with Tailwind CSS, mobile-first
- **Audit Log**: Hash-chained with SHA-256, verify/tamper buttons in timeline
- **Simulated Clock**: Context provider for time manipulation without waiting