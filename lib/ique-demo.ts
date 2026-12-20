/**
 * upQue — iQ Demo Mode Capability Guide
 *
 * Used strictly on demo deployments (upque.dev) and when mode === 'demo'.
 * Limits iQ to read-only explanations of what each tool and automation can do
 * in the real paid versions of upQue (Solo Planner SP1 & Agency A1).
 */

export interface IQueDemoReplyInput {
  message: string;
  role?: string;
  engineMode?: 'chat' | 'workspace';
  pathname?: string;
}

export function generateIQueDemoResponse(input: IQueDemoReplyInput): string {
  const q = input.message.toLowerCase();
  const role = input.role || 'Mastermind';
  const modeLabel = input.engineMode === 'workspace' ? 'Workspace Mode' : 'Fast Chat';

  if (/\b(pdf|word|docx|powerpoint|pptx|slide|deck|chart|graph|svg|flyer|print|printable|document|export)\b/.test(q)) {
    return [
      `🔒 iQ Demo Mode (${role} · ${modeLabel}) — Preview Only`,
      '',
      'In the paid Solo Planner & Agency versions on upque.app, iQ Workspace Mode runs real server-side document tools:',
      '• Adobe PDF (.pdf): Formatted Run of Show packets, vendor call sheets, proposals & briefs.',
      '• Word Processor (.docx): Editable client agreements, SOWs, and agency SOPs.',
      '• PowerPoint Decks (.pptx): Multi-slide client pitch decks, creative concepts & post-event debriefs.',
      '• Charts & Graphs (.svg): crisp bar, line, and pie charts from your live budgets and guest counts.',
      '• Event Flyers (.html): Print-ready themed flyers auto-filled with event date, venue & RSVP details.',
      '• Printable Sheets (.html -> Print/PDF): Clean white-paper Run of Show, contract, budget & invoice views hydrated straight from your database.',
      '',
      'Demo Mode is limited to explaining these features. Upgrade or start a paid workspace at upque.app/onboarding to generate and download files.',
    ].join('\n');
  }

  if (/\b(ros|run of show|timeline|delay|cascade|cue|showtime|load-?in|strike)\b/.test(q)) {
    return [
      `🔒 iQ Demo Mode (${role} · ${modeLabel}) — Run of Show Preview`,
      '',
      'In the paid version of upQue, iQ orchestrates live production schedules:',
      '• Reads your event’s Run of Show cues and spots dock/load-in overlaps before show day.',
      '• Triggers cascade delays (/api/iQue/cascade-delay) to shift all downstream cues simultaneously.',
      '• Requires Coordinator/Mastermind approval before broadcasting schedule changes to external vendors & crew.',
      '• Switches automatically into concise Show-Day Command styling during active day_of events.',
      '',
      'Start a paid plan at upque.app/onboarding to run live ROS timelines and cascade alerts.',
    ].join('\n');
  }

  if (/\b(budget|margin|invoice|stripe|paypal|quickbooks|payment|deposit|overage|change order|financial)\b/.test(q)) {
    return [
      `🔒 iQ Demo Mode (${role} · ${modeLabel}) — Financials & Billing Preview`,
      '',
      'In the paid version of upQue, iQ protects event profitability and automates collections:',
      '• Tracks real-time category budgets vs. vendor quotes and alerts when margins dip below your agency floor.',
      '• Generates one-click Stripe & PayPal deposit or installment payment links directly in chat.',
      '• Logs mid-planning scope additions and day-of overages as structured change orders without unauthorized fee waivers.',
      '• Syncs settled payments, invoices, and payouts to QuickBooks Online.',
      '',
      'Demo Mode cannot create payment links or edit ledger items. Launch your live workspace at upque.app/onboarding.',
    ].join('\n');
  }

  if (/\b(vendor|coi|w-?9|beo|staff|crew|shift|backup|dj|setlist|music)\b/.test(q)) {
    return [
      `🔒 iQ Demo Mode (${role} · ${modeLabel}) — Vendors, Crew & DJ Booth Preview`,
      '',
      'In the paid version of upQue, iQ coordinates compliance and onsite teams with strict role isolation:',
      '• Vendors see only their load-in, dock, power, and BEO specs (never client margins) and receive automated COI / W-9 chasers into Appwrite storage.',
      '• Staff get T-72h and T-12h shift confirmation pings plus a mobile pocket concierge; cancellations immediately trigger backup-roster outreach.',
      '• DJs sync live setlists, BPM cues, and guest song requests inside /dashboard/dj-booth.',
      '',
      'Demo Mode explains capabilities only — start a paid account at upque.app/onboarding to enable automated outreach.',
    ].join('\n');
  }

  if (/\b(lead|prospect|widget|crm|mailchimp|calendar|ics|review|retention|rebook)\b/.test(q)) {
    return [
      `🔒 iQ Demo Mode (${role} · ${modeLabel}) — Leads, Calendar & Retention Preview`,
      '',
      'In the paid version of upQue, iQ runs 24/7 front-of-house & post-event workflows:',
      '• Embeddable Booking Widget qualifies inbound leads (event type, date, guest count, budget, location) against your minimum budget & blackout dates.',
      '• Syncs availability two-way with Google Calendar, Microsoft Outlook, and Apple Calendar (.ics feeds), plus Mailchimp lifecycle tags.',
      '• Runs T+2d sentiment-gated review requests (routing detractors privately to you and promoters to your Google review link) and T+9m rebooking reminders.',
      '',
      'Demo Mode is read-only. Create your live agency workspace at upque.app/onboarding.',
    ].join('\n');
  }

  return [
    `🔒 iQ Demo Mode (${role} · ${modeLabel}) — Feature Guide`,
    '',
    `In Demo Mode, iQ is limited to explaining what it automates in the paid Solo Planner & Agency versions on upque.app:`,
    '1. Workspace Deliverables: Export Adobe PDFs, Word (.docx) contracts, PowerPoint (.pptx) decks, SVG budget charts, event flyers, and printable ROS/invoice pages.',
    '2. Production & ROS Control: Detect timeline conflicts, trigger cascade delays with planner approval, and run T-72h vendor/crew sweeps.',
    '3. Financials & Billing: Generate Stripe/PayPal payment links, log change orders, guard margins, and sync QuickBooks Online.',
    '4. Lead Intake & Retention: 24/7 booking widget qualification, COI/W-9 chasers, DJ Booth sync, and sentiment-gated reviews.',
    '',
    'Ask me about any of those areas (for example: "How do Workspace PDFs work?" or "What can iQ do on show day?") — or launch a real account at upque.app/onboarding.',
  ].join('\n');
}
