# Clinical Shift-Handover System

> **Prototype — synthetic data only — not for clinical use**

## The Idea

Hospital shift changes are one of the highest-risk moments in inpatient care: critical lab values, deteriorating vitals, and pending tasks can easily fall through the cracks when responsibility passes from one team to the next.

This application is a **ward shift-handover and clinical escalation system** designed to make every handover **explicit, accountable, and auditable**:

- **Explicit Ownership & Acceptance**: Incoming doctors and nurses sign in to their own role portals and explicitly accept handover responsibility for their assigned patients—no silent or assumed handoffs.
- **Early Deterioration Detection (NEWS2)**: Automatically scores patient vitals using the National Early Warning Score 2 (NEWS2) and surfaces risk trends (`improving`, `stable`, `deteriorating`) so the sickest patients rise to the top.
- **Structured SBAR Summaries**: Generates and lets clinicians review/confirm Situation–Background–Assessment–Recommendation (SBAR) handover notes backed by live labs, orders, and medications.
- **Timed Escalation Ladder**: Unacknowledged critical labs, urgent orders, or overdue handover acceptances automatically escalate from the primary owner to the **Senior Resident** and **Rapid Response Team (RRT)**, with Charge Nurse ward oversight.
- **Tamper-Evident Audit Trail**: Every clinical action, handover acceptance, and escalation is recorded in a SHA-256 hash-chained audit log with timeline replay and PDF export.

For local installation and demo instructions, see [SETUP.md](./SETUP.md).
