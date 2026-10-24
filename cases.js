/* ==========================================================================
   Bala Studio — case study content (step 2)
   Content is taken from the existing portfolio. Measured-result metrics
   have been removed on purpose.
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

window.BALA_CASES = {
  clinico: {
    short: 'Clinico AI',
    color: 'var(--clinico)',
    kicker: 'Case study — Healthcare AI',
    title: 'Clinico AI — Intelligent Care Copilot System',
    tags: ['Healthcare AI', 'SaaS', 'Dual-user system'],
    meta: [['My role', 'Senior UX/UI Designer'], ['Duration', '14 months'], ['Platform', 'Web SaaS + Mobile']],
    file: 'clinico-ai-case-study.html',
    sections: [
      { type: 'text', title: 'Overview', body: 'Clinico AI is a continuous intelligence layer between patients and doctors — built to prevent the silent failures that happen between appointments. The system surfaces the right signals to the right user at the right time, serving two fundamentally different audiences: clinicians managing caseloads and patients managing their own health.' },
      { type: 'text', title: 'Problem', body: 'A cardiologist managing 80 patients with real-time push alerts for every metric shift would be non-functional within a day. Patients shown raw lab values like “BNP 287, eGFR 64” without context experienced anxiety, not clarity. The challenge was designing AI that translates clinical reality into actionable signals — for both sides.' },
      { type: 'list', title: 'Research insights', items: [
        'Clinicians needed signal prioritisation, not raw data — alert fatigue was a critical safety issue.',
        'Patients understood “Medication gap detected” far better than “metoprolol adherence: 34%”.',
        'The interruption cost of a false-positive alert during surgery or a critical consultation is not zero — it’s dangerous.',
        'Trust in AI recommendations collapsed after 3–4 bad experiences with inconsistent outputs.'
      ] },
      { type: 'personas', title: 'User personas', items: [
        { initials: 'DA', name: 'Dr. Anand, 44', role: 'Cardiologist, 80-patient caseload', quote: '“I don’t need more data. I need to know which patient needs me today.”' },
        { initials: 'RJ', name: 'Rajan, 62', role: 'Patient with chronic condition', quote: '“The numbers scare me. Tell me what I should actually do.”' }
      ] },
      { type: 'process', title: 'Design process', items: [
        ['Discover', 'Understand the healthcare problem.'], ['Define', 'Identify high-impact problems.'],
        ['AI opportunity', 'Find where AI can help.'], ['Structure', 'Create clear user journeys.'],
        ['Design', 'Translate ideas into interfaces.'], ['Prototype', 'Bring interactions to life.'],
        ['Validate', 'Test and iterate.'], ['Refine', 'Balance intelligence with trust.']
      ] },
      { type: 'list', check: true, title: 'Key design decisions', items: [
        'Clinician layer: severity-ranked alerts with AI confidence scores, not chronological feeds.',
        'Patient layer: plain-language summaries with one clear action, not lab value dumps.',
        'Transparency layer: AI shows its reasoning so clinicians can override with context.'
      ] }
    ]
  },

  quickcash: {
    short: 'QuickCash',
    color: 'var(--quickcash)',
    kicker: 'Case study — Fintech UX · Mobile',
    title: 'QuickCash — Cardless cash.',
    tags: ['Fintech UX', 'Mobile', 'Interaction design'],
    meta: [['My role', 'UX / UI Designer'], ['Focus', 'Product UX · Interaction · UI'], ['Platform', 'Mobile (Android + iOS)']],
    file: 'QuickCash_Case_Study.html',
    live: 'https://skilled-quick-cash-go.base44.app/',
    sections: [
      { type: 'text', title: 'Overview', body: 'QuickCash explores a simple question: if people already use UPI on their phones every day, can getting physical cash be just as effortless? The concept connects the user’s phone, a nearby ATM, and a secure UPI payment flow — intentionally broken into clear, focused steps so the user always knows what happens next.' },
      { type: 'text', title: 'Problem', body: 'Traditional ATM withdrawal assumes a physical debit card. QuickCash removes that dependency entirely. The design challenge: create a cardless withdrawal flow that feels familiar, secure and fast — while bridging a digital UPI interaction with a physical ATM machine.' },
      { type: 'flow', title: 'User flow', steps: ['Home', 'ATM Locator', 'QR Scanner', 'Withdraw Amount', 'UPI PIN', 'Processing', 'Success / Failed', 'History'], note: 'Each screen represents one decision or system state — this reduces cognitive load and makes error recovery easier to design.' },
      { type: 'list', title: 'Research insights', items: [
        'Time pressure at ATMs creates anxiety — the entire flow needed to be completable in under 30 seconds.',
        'OTP-based confirmations were the most trusted security pattern among users.',
        'Users expected clear session expiry feedback to avoid failed withdrawals.',
        'Success and failure states needed to be unambiguous — money is involved, stakes are high.'
      ] },
      { type: 'personas', title: 'User personas', items: [
        { initials: 'RA', name: 'Rahul, 22', role: 'College student, UPI-first user', quote: '“I never carry my card but I need cash sometimes — this should just work.”' },
        { initials: 'ME', name: 'Meera, 38', role: 'Professional, frequent traveller', quote: '“I left my wallet at home again — I need a reliable backup fast.”' }
      ] },
      { type: 'quote', title: 'Reflection', body: 'The strongest part of the concept is not removing the card — it is making every transition feel intentional enough that the user trusts what is happening to their money.' }
    ]
  },

  edupulse: {
    short: 'EduPulse AI',
    color: 'var(--edupulse)',
    kicker: 'Case study — AI EdTech · School Intelligence Platform',
    title: 'EduPulse AI — Schools have data. They’ve never had intelligence.',
    tags: ['EdTech', 'AI SaaS', 'Multi-role UX'],
    meta: [['My role', 'Lead UX / AI Experience Designer'], ['Platform', 'Web SaaS + Tablet'], ['Users', 'Teachers · Admins · Parents · Students']],
    file: 'eduplusecasestudy.html',
    sections: [
      { type: 'text', title: 'Overview', body: 'EduPulse AI connects student information, learning signals and wellbeing data into a single living system — so schools can act before students fall through the cracks. Unlike traditional SIS platforms, EduPulse surfaces intelligence, not just data.' },
      { type: 'text', title: 'Problem', body: 'Schools were drowning in data but starved of insight. A teacher and an admin have fundamentally different cognitive contexts — a unified dashboard forces uncomfortable compromises: too much detail for the admin, too little for the teacher. Role-specific surfaces let us design for actual mental models, not theoretical ones.' },
      { type: 'list', title: 'Research insights', items: [
        'Teachers averaged 4.8 context switches per hour across disconnected tools.',
        'At-risk students were identified weeks too late because signals were siloed across systems.',
        'The feedback loop: teacher action feeds back into the AI model — improving future signal accuracy over time.',
        'Wellbeing data required extreme sensitivity in UI — stigma reduction was a design requirement, not a nice-to-have.'
      ] },
      { type: 'personas', title: 'User personas', items: [
        { initials: 'DV', name: 'Divya, 34', role: 'Class Teacher, 120 students', quote: '“I can tell something is off with a student but I have no data to act on.”' },
        { initials: 'SU', name: 'Suresh, 48', role: 'Principal / School Admin', quote: '“I’m seeing outputs, not signals. I can’t get ahead of problems.”' }
      ] },
      { type: 'process', title: 'Design process', items: [
        ['Discover', 'Understand the education ecosystem.'], ['Define', 'Identify workflow friction.'],
        ['Prioritize', 'Focus on meaningful AI opportunities.'], ['Structure', 'Build the information architecture.'],
        ['Explore', 'Test different interaction models.'], ['Design', 'Create the product experience.'],
        ['Systemize', 'Build scalable UI patterns.'], ['Iterate', 'Prototype, validate and refine.']
      ] }
    ]
  },

  'ai-patterns': {
    short: 'AI Patterns',
    color: 'var(--ai-patterns)',
    kicker: 'Case study — AI Interaction Design · System-level UX',
    title: 'Designing AI Systems — Prompt Libraries & Interaction Patterns',
    tags: ['AI interaction design', 'System-level UX', 'Multi-domain'],
    meta: [['Type', 'System-level AI UX design'], ['Domains', 'Medical · Finance · Education · Wellness'], ['Core skill', 'AI interaction · Prompt engineering · UX strategy']],
    file: 'AIdesign.html',
    sections: [
      { type: 'quote', title: 'Thesis', body: 'AI products succeed or fail based on interaction design and prompt systems — not just model capability.' },
      { type: 'text', title: 'Overview', body: 'A system-level design project examining how prompt architecture, interaction patterns and behavior modeling determine whether AI products succeed — across four high-stakes domains. The output is a reusable framework, not a single product.' },
      { type: 'cards', title: 'Domain patterns', items: [
        { title: 'Medical', body: 'Symptom-aware · Escalation-mapped · Safety-first prompting.' },
        { title: 'Finance', body: 'Confidence-calibrated · Audit-transparent · Risk-disclosed responses.' },
        { title: 'Education', body: 'Scaffolded · Hint-first · Mastery-focused learning interactions.' },
        { title: 'Wellness', body: 'Emotion-aware · Habit-focused · Non-prescriptive support patterns.' }
      ] },
      { type: 'list', title: 'Research insights', items: [
        'AI trust collapses after 3–4 bad experiences with inconsistent or wrong outputs.',
        'Users interpret confident-sounding AI responses as factual — tone design is a safety issue.',
        'The same prompt produces different results on different days — behavioral consistency is a UX problem.'
      ] },
      { type: 'cards', title: 'The prompt architecture', items: [
        { title: 'A. System prompts', body: 'Establish the AI’s identity, tone, constraints and domain specialization. Written by designers and engineers, updated deliberately, not per session.' },
        { title: 'B. User prompts', body: 'Raw natural language from the user. Highly variable in clarity, intent and emotional state. Must be interpreted, not just forwarded.' },
        { title: 'C. Context prompts', body: 'User history, preferences, behavioral signals and goals. Injected by the system into each request — the primary mechanism for personalization.' },
        { title: 'D. Dynamic prompts', body: 'Real-time modifiers that change the AI’s behavior based on detected user state — fatigue, urgency, emotional distress, learning pace or financial risk level.' }
      ] }
    ]
  }
};