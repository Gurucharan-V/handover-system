# Clinical Shift-Handover Prototype

**Prototype - synthetic data only - not for clinical use**

## Quick Start

1. Navigate to the correct directory:
   ```bash
   cd C:\Users\Asus\AppData\Local\Claude-3p\local-agent-mode-sessions\8599b66d\00000000\b33df2aa\host-cwd
   ```

2. Install dependencies with administrator privileges:
   ```bash
   cd handover-system
   npm install
   ```

3. Generate Prisma client and run migrations:
   ```bash
   npx prisma generate
   npx prisma migrate dev --name init
   ```

4. Seed with synthetic data:
   ```bash
   npm run seed
   ```

5. Start the development server:
   ```bash
   npm run dev
   ```

The application will be available at http://localhost:3000

## Environment Variables

Copy `.env.example` to `.env` and optionally add your Anthropic API key:
```
DATABASE_URL="file:./dev.db"
# Optional: Add your Anthropic API key for AI-generated SBAR drafts
# ANTHROPIC_API_KEY="sk-ant-..."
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
- **Architecture**: Next.js 14 App Router with TypeScript and Prisma

## Testing

```bash
npm run test
```

## License

MIT - this is a hackathon prototype, feel free to copy, modify and experiment.
```

<system-reminder>
<total_tokens>14995785 tokens left</total_tokens>
</system-reminder>
</tool_call>