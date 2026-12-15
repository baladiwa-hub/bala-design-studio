/* ==========================================================================
   Bala Studio — case study content
   One structure for every case study, in this order:
   problem → contribution → research → users → flow → decisions →
   iterations → states & edge cases → constraints → validation → reflection.
   Content comes from the existing full case-study pages. Measured-result
   metrics are removed on purpose, and every case says plainly what has and
   has not been tested.
   ========================================================================== */

window.BALA_DOMAINS = {
  medical: {
    user: 'I’ve had chest tightness since this morning.',
    ai: 'That can be serious. If it’s severe, spreading, or comes with breathlessness, call emergency services now. If not, I can help you decide what to do next.',
    chips: ['Symptom-aware', 'Escalation-mapped', 'Safety-first'],
    label: 'Escalate to a human',
    level: 92
  },
  finance: {
    user: 'Should I move my savings into equity funds?',
    ai: 'It depends on your time horizon and comfort with risk. Here is what I can say, what I can’t, and the risks to weigh before you decide.',
    chips: ['Confidence-calibrated', 'Audit-transparent', 'Risk-disclosed'],
    label: 'Calibrated · medium',
    level: 55
  },
  education: {
    user: 'Just tell me the answer to question 4.',
    ai: 'Let’s try a hint first: what happens to the angle when the two lines are parallel? Tell me what you notice and we’ll go from there.',
    chips: ['Scaffolded', 'Hint-first', 'Mastery-focused'],
    label: 'Hint level 1',
    level: 35
  },
  wellness: {
    user: 'I’ve skipped my walks all week.',
    ai: 'That’s okay — weeks like that happen. A five-minute walk today could be a gentle restart. Want a reminder this evening?',
    chips: ['Emotion-aware', 'Habit-focused', 'Non-prescriptive'],
    label: 'Gentle suggestion',
    level: 45
  }
};

/* Where each project sits on the range map (used by the Work page). */
window.BALA_MORE = [
  { title: 'NOVA — AI Personal Financial OS', kind: 'Concept · Fintech', body: 'An AI financial assistant for the Indian market. The language model never does the maths: calculations stay deterministic, and every consequential action needs human approval.', tags: ['Fintech', 'AI product', 'India'], status: 'Interactive concept' },
  { title: 'CareerOS — AI career operating system', kind: 'Concept · Agentic AI', body: 'A multi-agent career assistant with a four-level autonomy ladder: Observe, Recommend, Prepare, then Apply on the user’s behalf. Built around trust and governance, not just features.', tags: ['Agentic AI', 'Trust & governance', 'Product strategy'], status: 'Case study in progress' },
  { title: 'Forever 21 — homepage audit and redesign', kind: 'UX audit · Redesign', body: 'A UX/UI review of the retailer’s homepage and a redesign proposal that gives a reason and the evidence for every change.', tags: ['UX audit', 'Retail', 'Visual design'], status: 'Audit and proposal' },
  { title: 'Guide to Senior UX Design', kind: 'Content · Interactive', body: 'A study guide for senior UX and AI product design roles, from fundamentals to agentic UX and design systems, published as a PDF and an interactive site.', tags: ['Editorial', 'Interactive', 'Design systems'], status: 'PDF and interactive site' }
];

window.BALA_CASES = {

  /* ------------------------------------------------------------------ */
  clinico: {
    short: 'Clinico AI',
    color: 'var(--clinico)',
    kicker: 'Case study — Healthcare AI',
    title: 'Clinico AI — Intelligent Care Copilot System',
    tags: ['Healthcare AI', 'SaaS', 'Dual-user system'],
    meta: [['Project type', 'Product case study'], ['My role', 'Senior UX/UI Designer'], ['Platform', 'Web SaaS + Mobile'], ['Deliverables', 'Interaction model · UI · Prototype']],
    file: 'clinico-ai-case-study.html',
    live: 'clinico-ai-prototype-standalone.html',
    sections: [
      { type: 'problem', title: 'Problem statement',
        statement: 'Healthcare fails in the gaps between visits. A patient leaves with instructions they only half understood, nobody tracks what happens next, and the doctor sees the consequences weeks later.',
        rows: [
          ['Who it affects', 'Clinicians with large caseloads and short visits, and patients managing a chronic condition between appointments.'],
          ['Why current tools fail', 'The data exists but nobody interprets it at the right moment. Clinicians get alert-heavy dashboards. Patients get dense summaries and raw lab values.'],
          ['Design goal', 'Translate clinical reality into the right signal for the right person: a ranked, explainable view for the clinician and a plain-language next step for the patient.']
        ] },
      { type: 'list', check: true, title: 'My contribution', items: [
        'Framed the problem around two users with opposite needs, and defined a context layer that renders one model as two different interfaces.',
        'Defined the interaction rules for three AI modes (Copilot, Chat and Agent), including what the AI may never do on its own.',
        'Designed the clinician and patient interfaces, from the explainable insight panel to the patient care timeline.',
        'Designed the edge cases: wrong output, missing data, low confidence and alert fatigue.',
        'Built the interactive prototype and reworked the designs after testing.'
      ] },
      { type: 'list', title: 'Research insights', items: [
        'Clinicians needed signal prioritisation, not raw data. Alert fatigue was a safety issue.',
        'Patients understood “Medication gap detected” far better than “metoprolol adherence: 34%”.',
        'A false-positive alert during surgery or a critical consultation is not free. It can be dangerous.',
        'Trust in AI recommendations dropped quickly after a few inconsistent outputs.'
      ] },
      { type: 'personas', title: 'Users', items: [
        { initials: 'DA', name: 'Dr. Anand, 44', role: 'Cardiologist, 80-patient caseload', quote: '“I don’t need more data. I need to know which patient needs me today.”' },
        { initials: 'RJ', name: 'Rajan, 62', role: 'Patient with a chronic condition', quote: '“The numbers scare me. Tell me what I should actually do.”' }
      ] },
      { type: 'flow', title: 'User flow',
        lanes: [
          { label: 'Clinician', steps: ['Open patient record', 'Top three insights surface', '“Why?” shows reasoning and source data', 'Ask in Chat, or let the Agent draft', 'Review and edit the draft', 'Approve in one tap'] },
          { label: 'Patient', steps: ['Open care timeline', 'Milestones in plain language', '“What does this mean?”', 'One clear next step', 'Reminder, works offline'] },
          { label: 'Signal routing', steps: ['Model flags a signal', { t: 'Confidence high enough?', k: 'decision' }, { t: 'Yes: batched alert at a natural moment', k: 'ok' }, { t: 'No: opt-in low-signal tray', k: 'warn' }] }
        ],
        note: 'The AI infers which mode fits, and the doctor can always override it. Copilot shows at most three insights and never interrupts an active workflow. Chat always shows its source data. The Agent always produces a draft.' },
      { type: 'prototype', title: 'Interactive prototype', src: 'clinico-ai-prototype-standalone.html',
        body: 'A real, clickable build of the core interaction model, with demo patients and the same data rendered two ways: one for the doctor, one for the patient. It runs entirely in your browser.',
        hint: 'Start on Rajan Krishnan (flagged high-risk), then open the “Critical Pattern” AI insight.' },
      { type: 'decisions', title: 'Key decisions', items: [
        { title: 'Who has the final say', chose: 'Human in the loop: the AI pre-fills, the doctor approves in one tap.', over: 'Full clinical automation', why: 'Unreviewed actions carry clinical, legal and trust risk, and removing the physician removes accountability.' },
        { title: 'When alerts arrive', chose: 'Batched, context-aware delivery at natural workflow moments. Immediate interrupts only for genuine emergencies.', over: 'Real-time alert on every threshold crossing', why: 'Constant alerts degrade care and can be dangerous at critical moments.' },
        { title: 'One interface or two', chose: 'Dual rendering: one context layer, two distinct interfaces.', over: 'A single adaptive UI for everyone', why: 'Patients and doctors have structurally different needs. A compromise serves neither.' },
        { title: 'Explainability', chose: 'A “why?” on every AI output, with reasoning and source data.', over: 'Black-box scoring', why: 'A doctor can’t act on, or challenge, a score they can’t interrogate.' },
        { title: 'Customisation in V1', chose: 'Standard flows first, with self-adjusting alert thresholds.', over: 'Per-physician layouts and alert rules from day one', why: 'Good defaults weren’t known yet, and customisation would have fragmented the experience and limited learning.' }
      ] },
      { type: 'iterations', title: 'Design iterations', items: [
        { title: 'AI Copilot panel', before: 'Every generated insight, organised into tabs.', why: 'It created more work than the chart itself. Each insight demanded a decision.', after: 'A prioritisation layer ranks insights for the current visit and shows only the top few. The rest sit in a collapsed “More signals” tray.' },
        { title: 'Alert system', before: 'Every model flag was passed straight to the doctor.', why: 'Doctors were overwhelmed and began dismissing alerts by reflex. When most alerts need no action, the important one becomes invisible.', after: 'A higher confidence bar for surfacing, quarantine for weaker signals, and per-doctor calibration.' },
        { title: 'Patient care timeline', before: 'A timeline that mirrored the clinical record, with raw values.', why: 'Patients didn’t understand it, and some stopped using the app. Data without interpretation caused anxiety.', after: 'Raw values became plain-language milestones, with “What does this mean?” and “What happens next?” links.' },
        { title: 'AI clinical chat', before: 'A general clinical model giving accurate but generic answers.', why: 'Doctors can search general guidelines anywhere. The value was patient-specific synthesis.', after: 'Chat is limited to the patient’s own record, cites its evidence, and says so when it lacks enough data.' }
      ] },
      { type: 'cards', title: 'States & edge cases', items: [
        { tag: 'Wrong output', title: 'Doctor flags an insight', body: 'It stays visible but is marked “under review”, and later clinicians see the flag.' },
        { tag: 'Missing data', title: 'Name the gap', body: 'The AI says exactly what is missing and suggests what to order, instead of producing a weak insight silently.' },
        { tag: 'Low confidence', title: 'Hold it back', body: 'Weak insights go to a separate, opt-in tray and are never shown automatically.' },
        { tag: 'Alert fatigue', title: 'Raise the bar', body: 'If acknowledgement drops too low, the threshold rises so fewer, better alerts appear until engagement recovers.' }
      ] },
      { type: 'cards', title: 'Constraints & trade-offs', items: [
        { tag: 'Latency', title: 'Load before the greeting ends', body: 'The copilot had to be ready before the doctor finished greeting the patient. A cached summary and the top insight render first; the full panel loads behind them.' },
        { tag: 'Integration', title: 'Read-only EHR in V1', body: 'Nothing could be written back automatically, so every write-back goes through manual approval. The limit became the review design.' },
        { tag: 'Connectivity', title: 'Offline-first patient app', body: 'The timeline, reminders and checklists work fully offline and sync later, with a visible “last synced” time.' },
        { tag: 'Data', title: 'Incomplete records', body: 'Records were spread across systems, so every insight shows a data-completeness indicator and names the missing sources.' },
        { tag: 'Scope', title: 'The cut that hurt most', body: 'A patient-facing AI chat was largely built, then cut because the regulatory path for patient-facing clinical advice was long. The design is shelved.' },
        { tag: 'Phasing', title: 'MVP, then V2, then V3', body: 'The MVP shipped a read-only timeline, basic reminders and a static dashboard. AI features, personalisation and scale came in later phases.' }
      ] },
      { type: 'status', title: 'Validation', columns: [
        { label: 'What I learned from testing', tone: 'ok', items: [
          'Showing the system’s data limits raised physician trust. Doctors trusted confident outputs more once they could see the blind spots.',
          'Patients disengaged from raw values and re-engaged with interpreted milestones.',
          'Doctors ignored alert-heavy designs, which led directly to the calibrated alert system.'
        ] },
        { label: 'Not yet done', tone: 'warn', items: [
          'A formal accessibility audit for an older patient audience.',
          'Patient-facing AI chat, which is shelved pending regulatory work.',
          'Wearables, predictive alerts and deep customisation, deferred to later versions.'
        ] }
      ] },
      { type: 'quote', title: 'Reflection', body: 'The counterintuitive lesson: showing what the system doesn’t know made doctors trust what it does know. Transparency about limits was a feature, not a weakness.' }
    ]
  },

  /* ------------------------------------------------------------------ */
  quickcash: {
    short: 'QuickCash',
    color: 'var(--quickcash)',
    kicker: 'Case study — Fintech UX · Mobile',
    title: 'QuickCash — Cardless cash.',
    tags: ['Fintech UX', 'Mobile', 'Interaction design'],
    meta: [['Project type', 'Concept · live prototype'], ['My role', 'UX / UI Designer'], ['Platform', 'Mobile (Android + iOS)'], ['Deliverables', 'Flow · 9 screens · Prototype']],
    file: 'QuickCash_Case_Study.html',
    live: 'https://skilled-quick-cash-go.base44.app/',
    sections: [
      { type: 'problem', title: 'Problem statement',
        statement: 'Traditional ATM withdrawal assumes a physical debit card. If people already pay with UPI on their phones every day, getting cash should be just as effortless.',
        rows: [
          ['Who it affects', 'UPI-first users who don’t carry a card, and people who left their wallet behind and need a reliable backup.'],
          ['Why it’s hard', 'The flow has to bridge a digital UPI interaction and a physical machine, at a moment of time pressure and with money at stake.'],
          ['Design goal', 'A cardless flow that feels familiar, secure and fast, where the user always knows what happens next.']
        ] },
      { type: 'list', check: true, title: 'My contribution', items: [
        'Defined the end-to-end cardless withdrawal flow, with one decision or system state per screen.',
        'Designed all nine screens, including processing, success and failure.',
        'Designed the security checkpoint (QR and UPI PIN) so the user can see and trust it.',
        'Built a live, clickable prototype.'
      ] },
      { type: 'list', title: 'Research insights', items: [
        'Time pressure at an ATM creates anxiety, so the whole flow had to stay short and focused.',
        'OTP-style confirmations were the most trusted security pattern, so the PIN step is deliberate and visible.',
        'Users expect clear session-expiry feedback, so a failed withdrawal is never a surprise.',
        'Success and failure must be unambiguous. Money is involved and the stakes are high.'
      ] },
      { type: 'personas', title: 'Users', items: [
        { initials: 'RA', name: 'Rahul, 22', role: 'College student, UPI-first user', quote: '“I never carry my card but I need cash sometimes — this should just work.”' },
        { initials: 'ME', name: 'Meera, 38', role: 'Professional, frequent traveller', quote: '“I left my wallet at home again — I need a reliable backup fast.”' }
      ] },
      { type: 'flow', title: 'User flow',
        lanes: [
          { label: 'Main path', steps: ['Home', 'ATM locator', 'QR scanner', 'Enter amount', 'UPI PIN', 'Processing'] },
          { label: 'Outcome', from: 'Processing', steps: [{ t: 'Cash dispensed?', k: 'decision' }, { t: 'Success', k: 'ok' }, 'Transaction history'] },
          { label: 'Failure', from: 'Processing', steps: [{ t: 'Failed', k: 'warn' }, 'Clear way to recover'] }
        ],
        note: 'Each screen holds one decision or one system state. That keeps cognitive load low and makes error recovery easier to design.' },
      { type: 'decisions', title: 'Key decisions', items: [
        { title: 'Screen structure', chose: 'One decision or one system state per screen.', over: 'A single dense withdrawal form', why: 'Lower cognitive load under time pressure, and each failure point can be designed for on its own.' },
        { title: 'Security', chose: 'QR scan and UPI PIN as a visible checkpoint before cash is released.', over: 'Silent or implicit authorisation', why: 'People trust a step they can see, built on an authentication pattern they already know.' },
        { title: 'Outcome states', chose: 'Explicit processing, success and failure states.', over: 'Designing only the happy path', why: 'Money is involved, so the user must be able to tell whether cash was actually dispensed.' }
      ] },
      { type: 'cards', title: 'States & edge cases', items: [
        { tag: 'Processing', title: 'Something is happening', body: 'The user sees that the request is in progress, so they never wonder whether to try again.' },
        { tag: 'Success', title: 'Unambiguous completion', body: 'Confirms the withdrawal clearly and leads naturally to the transaction history.' },
        { tag: 'Failure', title: 'Separate and recoverable', body: 'Failure is kept distinct from the rest of the flow and gives the user a clear way to recover.' }
      ] },
      { type: 'status', title: 'Validation', columns: [
        { label: 'What exists', tone: 'ok', items: [
          'A complete flow with nine designed screens.',
          'A live prototype you can click through.'
        ] },
        { label: 'Not yet done', tone: 'warn', items: [
          'Usability testing with real users.',
          'An accessibility review.',
          'Real ATM constraints, network failures and transaction-reconciliation edge cases.'
        ] }
      ] },
      { type: 'quote', title: 'Reflection', body: 'The strongest part of the concept is not removing the card. It is making every transition feel intentional enough that the user trusts what is happening to their money.' }
    ]
  },

  /* ------------------------------------------------------------------ */
  edupulse: {
    short: 'EduPulse AI',
    color: 'var(--edupulse)',
    kicker: 'Case study — AI EdTech · School Intelligence Platform',
    title: 'EduPulse AI — Schools have data. They’ve never had intelligence.',
    tags: ['EdTech', 'AI SaaS', 'Multi-role UX'],
    meta: [['Project type', 'Product case study'], ['My role', 'Lead UX / AI Experience Designer'], ['Platform', 'Web SaaS + Tablet'], ['Users', 'Teachers · Admins · Parents · Students']],
    file: 'eduplusecasestudy.html',
    sections: [
      { type: 'problem', title: 'Problem statement',
        statement: 'Schools are drowning in data but starved of insight. Student information, learning signals and wellbeing notes sit in separate systems, so problems are noticed late.',
        rows: [
          ['Who it affects', 'Teachers, counsellors and admins who must act early, and students and parents who get generic updates.'],
          ['Why current tools fail', 'Schools run several disconnected platforms. Teachers correlate signals by hand or skip it, and interventions are reactive.'],
          ['Design goal', 'Surface intelligence instead of data, with a separate surface for each role, so staff can act before a student disengages.']
        ] },
      { type: 'list', check: true, title: 'My contribution', items: [
        'Mapped four roles (admin, teacher, student, parent) and designed a separate surface for each.',
        'Defined four AI interaction modes (passive, conversational, assistive, autonomous) and the escalation rules between them.',
        'Designed the conversational wellbeing companion and its prompt strategy.',
        'Set the ethics rules: data minimisation, transparent escalation, bias review and no permanent labels.',
        'Reworked the alert system after the first version overwhelmed teachers.'
      ] },
      { type: 'list', title: 'Research insights', items: [
        'Teachers switched between several disconnected tools just to understand one student.',
        'At-risk students were identified too late because signals were siloed across systems.',
        'Teacher action should feed back into the AI, so future signals improve over time.',
        'Wellbeing data needed extreme sensitivity in the UI. Reducing stigma was a requirement, not a bonus.'
      ] },
      { type: 'personas', title: 'Users', items: [
        { initials: 'DV', name: 'Divya, 34', role: 'Class teacher, 120 students', quote: '“I can tell something is off with a student but I have no data to act on.”' },
        { initials: 'SU', name: 'Suresh, 48', role: 'Principal / school admin', quote: '“I’m seeing outputs, not signals. I can’t get ahead of problems.”' }
      ] },
      { type: 'flow', title: 'User flow',
        lanes: [
          { label: 'Intelligence loop', steps: ['Student action', 'SIS + LMS capture', 'AI combines signals', 'Insight with rationale', 'Teacher or counsellor acts', 'Outcome logged'] },
          { label: 'Teacher’s day', steps: ['Pre-class AI briefing', 'Dashboard of flagged students', 'Alert shows its reasoning', 'Counsellor check-in'] },
          { label: 'Wellbeing companion', steps: ['Student opens the companion', 'Conversational check-in', 'Sentiment kept, transcript discarded', { t: 'Explicit risk language?', k: 'decision' }, { t: 'Escalate to a counsellor', k: 'warn' }] }
        ],
        note: 'Outcomes feed back into the model. The student is told a check-in was started, never what was said.' },
      { type: 'decisions', title: 'Key decisions', items: [
        { title: 'Dashboards', chose: 'A separate dashboard for each role.', over: 'One unified dashboard', why: 'Teachers and admins have different mental models. A unified view forces compromises.' },
        { title: 'Capturing wellbeing', chose: 'A conversational companion.', over: 'Mood forms', why: 'Forms give answerable but not honest data, and students game them. The cost: it is harder to quantify and needs NLP.' },
        { title: 'Motivation', chose: 'Effort-based rewards, earned regardless of score.', over: 'Grade-based rewards', why: 'Grade-based rewards raise anxiety for struggling students. The cost: harder to explain to parents who watch grades.' },
        { title: 'Alerting', chose: 'Tiered alerts that need compound signals.', over: 'A stream of notifications', why: 'Teachers ignored frequent notifications within days. The cost: some early signals are missed, so the threshold stays conservative.' },
        { title: 'Privacy', chose: 'Student-controlled privacy, with mood detail private by default.', over: 'Full visibility for staff', why: 'Feeling watched stops students being honest. The AI still escalates on explicit mentions of danger.' }
      ] },
      { type: 'iterations', title: 'Design iterations', items: [
        { title: 'Information architecture', before: 'Paper sketches and flows of the teacher’s journey.', why: 'The sketches showed the journey starts before class, not at the dashboard.', after: 'A pre-class AI briefing became the entry point.' },
        { title: 'Check-in interaction', before: 'A mood grid in the real-data wireframes.', why: 'It felt clinical to the students it was meant to help.', after: 'Conversational chips that feel like talking, not filling in a form.' },
        { title: 'Alert volume', before: 'The first dashboard raised many AI alerts per class each day.', why: 'Within days teachers treated the panel as background noise and nearly stopped checking in. We had built a notification system wearing an intelligence costume.', after: 'Alerts now need sustained, correlated signals across several days, with a quiet mode and written rationale on every alert.' }
      ] },
      { type: 'cards', title: 'Ethics & safeguards', items: [
        { tag: 'Data', title: 'Minimise', body: 'Raw conversation transcripts are not stored. Derived sentiment is kept, source text is discarded, and students can request deletion.' },
        { tag: 'Escalation', title: 'Be transparent', body: 'Students are told a check-in was started, not what was said.' },
        { tag: 'Fairness', title: 'Audit for bias', body: 'Risk models and alert rates are reviewed regularly for demographic bias.' },
        { tag: 'Labels', title: 'Signals, not labels', body: 'The system gives risk signals, not permanent “at-risk” tags, and scores reset.' }
      ] },
      { type: 'cards', title: 'Constraints & trade-offs', items: [
        { tag: 'Data', title: 'Messy school data', body: 'Export formats and student IDs didn’t match, so freshness and completeness indicators sit beside every AI insight.' },
        { tag: 'Adoption', title: 'Teacher scepticism', body: 'Earlier “AI tools” added to workload, so onboarding is short and the briefing is useful on day one, even with incomplete data.' },
        { tag: 'Privacy', title: 'Everyone nervous about wellbeing data', body: 'Student privacy came first. Parents see the direction of a mood trend, not the detail.' },
        { tag: 'Accountability', title: '“Not flagged” is not “fine”', body: 'Counsellor views state the system’s coverage limits, and a manual flag is always available. The AI supports judgement and never replaces it.' }
      ] },
      { type: 'status', title: 'Validation', columns: [
        { label: 'What I learned from testing', tone: 'ok', items: [
          'Teachers stopped using a high-volume alert panel within days, which drove the alert redesign.',
          'Students found a mood grid clinical and responded better to conversational chips.'
        ] },
        { label: 'Not yet done', tone: 'warn', items: [
          'Voice check-ins and multilingual support.',
          'A shorter parent digest, reduced to one “most important thing” card.',
          'District-scale deployment, with model drift and differing privacy rules.',
          'An accessibility audit, including the dark companion palette.'
        ] }
      ] },
      { type: 'quote', title: 'Reflection', body: 'Counsellors need to see why an alert fired. Explainability is what turns an AI flag into something a professional will act on.' }
    ]
  },

  /* ------------------------------------------------------------------ */
  'ai-patterns': {
    short: 'AI Patterns',
    color: 'var(--ai-patterns)',
    kicker: 'Case study — AI Interaction Design · System-level UX',
    title: 'Designing AI Systems — Prompt Libraries & Interaction Patterns',
    tags: ['AI interaction design', 'System-level UX', 'Multi-domain'],
    meta: [['Project type', 'Design framework'], ['My role', 'Interaction and prompt designer'], ['Domains', 'Medical · Finance · Education · Wellness'], ['Deliverables', 'Stack · Patterns · Prompt library']],
    file: 'AIdesign.html',
    sections: [
      { type: 'problem', title: 'Problem statement',
        statement: 'AI products succeed or fail on interaction design and prompt systems, not just model capability. Most feel broken because the experience around the model was never designed.',
        rows: [
          ['What goes wrong', 'Inconsistent outputs, one tone for every topic, no memory of context, and unsafe behaviour in high-stakes domains.'],
          ['Who it affects', 'Anyone who relies on an AI answer for health, money, learning or wellbeing.'],
          ['Design goal', 'A reusable framework, not one product: layers, patterns, prompts and guardrails that adapt to the domain.']
        ] },
      { type: 'list', check: true, title: 'My contribution', items: [
        'Defined a five-layer interaction stack: input, context, prompt, reasoning and response.',
        'Mapped six interaction patterns, each with when to use it, its risk and its UX win.',
        'Wrote the prompt architecture (system, user, context and dynamic prompts) with a domain library.',
        'Designed AI states and the transitions between them, and the guardrails for each domain.'
      ] },
      { type: 'list', title: 'Research insights', items: [
        'Trust drops quickly after a few inconsistent or wrong outputs.',
        'Users read confident-sounding AI as factual, so tone is a safety issue.',
        'The same prompt can give different results on different days, so consistency is a UX problem.'
      ] },
      { type: 'flow', title: 'User flow',
        lanes: [
          { label: 'Interaction stack', steps: ['Input: classify intent', 'Context: history and goals', 'Prompt: instructions and modifiers', 'Reasoning: model and safety checks', 'Response: validate, disclaim, present'] },
          { label: 'AI states', steps: ['Neutral', 'Coaching', { t: 'High-urgency signal?', k: 'decision' }, { t: 'Alert mode', k: 'warn' }, 'Recovery mode'] }
        ],
        note: 'Transitions are rule-based, each with a trigger, a confirmation signal and a cool-down. Any state moves to Alert on a high-urgency signal and stays there until it is resolved.' },
      { type: 'cards', title: 'Interaction patterns', items: [
        { tag: 'Conversational', title: 'Natural Q&A', body: 'Low friction, but hard to keep on-topic and safe in regulated domains.' },
        { tag: 'Guided flow', title: 'Intake and planning', body: 'Complete and safe, but can feel rigid or paternalistic.' },
        { tag: 'Proactive', title: 'Habits and alerts', body: 'Timely and coach-like, with a risk of notification fatigue.' },
        { tag: 'Reactive', title: 'Lookups and checks', body: 'Predictable and user-controlled, but can miss the moment help matters.' },
        { tag: 'Adaptive', title: 'Long-term coaching', body: 'Feels personal over time, with a risk of echo chambers.' },
        { tag: 'Ambient', title: 'Wearables and monitors', body: 'Near-zero effort, but raises privacy and false-positive concerns.' }
      ] },
      { type: 'cards', title: 'The prompt architecture', items: [
        { title: 'A. System prompts', body: 'Establish the AI’s identity, tone, constraints and domain specialisation. Written by designers and engineers and changed deliberately, not per session.' },
        { title: 'B. User prompts', body: 'Raw natural language. Highly variable in clarity, intent and emotional state, so it must be interpreted, not just forwarded.' },
        { title: 'C. Context prompts', body: 'History, preferences, behavioural signals and goals, injected by the system into each request. The main route to personalisation.' },
        { title: 'D. Dynamic prompts', body: 'Real-time modifiers that change behaviour based on detected state: fatigue, urgency, distress, learning pace or financial risk.' }
      ] },
      { type: 'decisions', title: 'Key decisions', items: [
        { title: 'Level of automation', chose: 'Guided automation with visible reasoning and escape hatches.', over: 'Full automation or full manual control', why: 'People stay in control in high-stakes moments and still get the help.' },
        { title: 'Depth of information', chose: 'Progressive depth: simple surfaces with expandable detail.', over: 'Forced simplicity, or detail by default', why: 'The same answer works for a quick glance and a careful read.' },
        { title: 'Personalisation', chose: 'Session-based, with a persistent profile only with consent.', over: 'Rich long-term profiling', why: 'Profiling carries privacy risk that most domains can’t justify.' },
        { title: 'Where AI leads', chose: 'AI-first flows only where they reduce cognitive load.', over: 'AI for everything, or for nothing', why: 'AI should earn its place in each flow.' }
      ] },
      { type: 'cards', title: 'Guardrails by domain', items: [
        { tag: 'Medical', title: 'Safety-first', body: 'Blocks diagnostic language, routes urgent cases to emergency information, and always shows a “not medical advice” note.' },
        { tag: 'Finance', title: 'Risk-disclosed', body: 'Blocks specific instrument recommendations, requires risk context, and sources every data point.' },
        { tag: 'Education', title: 'Hint-first', body: 'Socratic responses only, with no bare answers and a progression of hints. The teaching approach is explained on first use.' },
        { tag: 'Wellness', title: 'Non-prescriptive', body: 'Avoids weight or calorie shaming, routes mental-health signals to resources, and shows the user the state it detected.' }
      ] },
      { type: 'status', title: 'Validation', columns: [
        { label: 'What exists', tone: 'ok', items: [
          'A complete framework with example prompts and conversations in four domains.',
          'An interactive pattern library on the Work page.'
        ] },
        { label: 'Not yet done', tone: 'warn', items: [
          'Structured testing of the prompts. Small wording changes can change outputs, so brittleness is still open.',
          'Measured impact. Nothing here is a measured result.',
          'Voice, multimodal input and cross-domain memory with consent.'
        ] }
      ] },
      { type: 'quote', title: 'Reflection', body: 'Guardrails often conflict with what the user wants in the moment. The detour has to feel helpful, not bureaucratic. That tension is where most of the design work sits.' }
    ]
  }
};