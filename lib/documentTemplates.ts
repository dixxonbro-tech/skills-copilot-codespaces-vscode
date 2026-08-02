// lib/documentTemplates.ts — Built-in document template library for upQue

export type TemplateCategory = 'Wedding' | 'Corporate' | 'DJ & Music' | 'General';

export interface DocumentTemplate {
  id: string;
  name: string;
  category: TemplateCategory;
  description: string;
  icon: string;
  color: string;
  accentBg: string;
  accentBorder: string;
  tags: string[];
  estimatedMinutes: number;
  content: string;
}

export const TEMPLATE_CATEGORIES: TemplateCategory[] = ['Wedding', 'Corporate', 'DJ & Music', 'General'];

export const CATEGORY_META: Record<TemplateCategory, { icon: string; color: string; bg: string; border: string; description: string }> = {
  Wedding:      { icon: 'Heart',     color: 'text-rose-400',    bg: 'bg-rose-500/10',    border: 'border-rose-500/20',    description: 'Venue contracts, budgets, timelines & vendor lists for wedding events' },
  Corporate:    { icon: 'Briefcase', color: 'text-blue-400',    bg: 'bg-blue-500/10',    border: 'border-blue-500/20',    description: 'Proposals, AV riders, catering agreements & timelines for corporate events' },
  'DJ & Music': { icon: 'Music',     color: 'text-purple-400',  bg: 'bg-purple-500/10',  border: 'border-purple-500/20',  description: 'Performance contracts, tech riders & playlist forms for DJs and live acts' },
  General:      { icon: 'FileText',  color: 'text-emerald-400', bg: 'bg-emerald-500/10', border: 'border-emerald-500/20', description: 'All-purpose contracts, invoices, proposals & briefing documents' },
};

export const BUILT_IN_TEMPLATES: DocumentTemplate[] = [

  // ── Wedding ───────────────────────────────────────────────────────────────

  {
    id: 'wedding-venue-contract',
    name: 'Wedding Venue Contract',
    category: 'Wedding',
    description: 'Comprehensive venue rental agreement covering deposit, capacity, exclusivity, and day-of terms.',
    icon: 'Building2', color: 'text-rose-400', accentBg: 'bg-rose-500/10', accentBorder: 'border-rose-500/20',
    tags: ['contract', 'venue', 'legal'], estimatedMinutes: 15,
    content: `# Wedding Venue Contract

**Event Name:** ___________________________
**Client Names:** _________________________
**Event Date:** __________________________
**Venue:** _______________________________
**Contract Date:** _______________________

---

## 1. Venue Details

The venue agrees to provide the following facilities for exclusive use on the Event Date:

- **Ceremony Space:** Capacity ______ guests
- **Reception Hall:** Capacity ______ guests
- **Event Hours:** _______ AM/PM to _______ AM/PM
- **Setup Access:** _______ AM/PM

---

## 2. Fees & Payment Schedule

| Item | Amount |
|------|--------|
| Venue Rental Fee | $ |
| Security Deposit | $ |
| Cleaning Fee | $ |
| **Total** | **$** |

**Payment Schedule:**
- 25% deposit due upon signing: $______
- 50% due 90 days before event: $______
- 25% balance due 14 days before event: $______

---

## 3. Cancellation Policy

| Notice Period | Refund |
|--------------|--------|
| 180+ days | 100% refund |
| 90–179 days | 50% refund |
| Less than 90 days | No refund |

---

## 4. Venue Rules

- Maximum occupancy: ______ persons
- Noise ordinance: Music must conclude by _______ PM
- Outside catering: ☐ Permitted  ☐ Not Permitted
- Open flame/candles: ☐ Permitted  ☐ Not Permitted

---

## Signatures

**Client Signature:** _________________________ Date: _________

**Venue Representative:** ____________________ Date: _________`,
  },

  {
    id: 'wedding-budget-tracker',
    name: 'Wedding Day Budget Tracker',
    category: 'Wedding',
    description: 'Full budget spreadsheet with vendor categories, estimated vs. actual costs, and running total.',
    icon: 'DollarSign', color: 'text-rose-400', accentBg: 'bg-rose-500/10', accentBorder: 'border-rose-500/20',
    tags: ['budget', 'finance', 'planning'], estimatedMinutes: 20,
    content: `# Wedding Budget Tracker

**Event:** _______________________________
**Total Budget:** $________________________
**Event Date:** __________________________

---

## Budget Summary

| Category | Estimated | Actual | Paid | Balance |
|----------|-----------|--------|------|---------|
| Venue | $ | $ | $ | $ |
| Catering & Bar | $ | $ | $ | $ |
| Photography | $ | $ | $ | $ |
| Videography | $ | $ | $ | $ |
| Florals & Décor | $ | $ | $ | $ |
| Music / DJ / Band | $ | $ | $ | $ |
| Wedding Cake | $ | $ | $ | $ |
| Officiant | $ | $ | $ | $ |
| Transportation | $ | $ | $ | $ |
| Hair & Makeup | $ | $ | $ | $ |
| Wedding Attire | $ | $ | $ | $ |
| Miscellaneous | $ | $ | $ | $ |
| **TOTAL** | **$** | **$** | **$** | **$** |

---

## Notes

_______________________________________________`,
  },

  {
    id: 'wedding-run-of-show',
    name: 'Ceremony Run-of-Show Timeline',
    category: 'Wedding',
    description: 'Minute-by-minute timeline from vendor arrival through reception exit.',
    icon: 'Clock', color: 'text-rose-400', accentBg: 'bg-rose-500/10', accentBorder: 'border-rose-500/20',
    tags: ['timeline', 'run-of-show', 'day-of'], estimatedMinutes: 25,
    content: `# Wedding Day Run-of-Show Timeline

**Event:** _______________________________
**Date:** ________________________________
**Lead Coordinator:** ____________________

---

## Morning / Setup

| Time | Task | Responsible |
|------|------|-------------|
| 7:00 AM | Venue access / setup begins | Venue staff |
| 8:00 AM | Florist arrives | Florist |
| 9:00 AM | Caterer arrives | Caterer |
| 10:00 AM | Photographer arrives | Photographer |
| 11:00 AM | DJ / Band arrives — sound check | DJ |
| 1:30 PM | First look (if applicable) | Couple + Photo |

---

## Ceremony

| Time | Task | Responsible |
|------|------|-------------|
| 3:00 PM | Doors open — guests seated | Ushers |
| 3:20 PM | Wedding party processional | Coordinator |
| 3:25 PM | Bride processional | Coordinator |
| 3:25–4:00 PM | Ceremony | Officiant |
| 4:00 PM | Recessional | DJ |

---

## Reception

| Time | Task | Responsible |
|------|------|-------------|
| 5:00 PM | Reception room opens | Venue |
| 5:15 PM | Grand entrance — newlyweds | DJ |
| 5:20 PM | First dance | Couple + DJ |
| 5:35 PM | Welcome toast | DJ |
| 5:45 PM | Dinner service begins | Caterer |
| 7:00 PM | Open dance floor | DJ |
| 10:00 PM | Send-off / sparkler exit | Coordinator |`,
  },

  {
    id: 'wedding-vendor-list',
    name: 'Vendor Master List',
    category: 'Wedding',
    description: 'Complete vendor contact sheet with contract status and payment tracking.',
    icon: 'Users', color: 'text-rose-400', accentBg: 'bg-rose-500/10', accentBorder: 'border-rose-500/20',
    tags: ['vendors', 'contacts', 'planning'], estimatedMinutes: 15,
    content: `# Vendor Master List

**Event:** _______________________________
**Date:** ________________________________

---

## Venue
| Field | Detail |
|-------|--------|
| Venue Name | |
| Manager | |
| Phone | |
| Email | |
| Contract Signed | ☐ Yes  ☐ No |
| Deposit Paid | $ |
| Balance Due | $ |

---

## Catering
| Field | Detail |
|-------|--------|
| Company | |
| Contact | |
| Phone | |
| Contract Signed | ☐ Yes  ☐ No |
| Total Cost | $ |

---

## Photography
| Field | Detail |
|-------|--------|
| Photographer | |
| Phone | |
| Package | |
| Contract Signed | ☐ Yes  ☐ No |
| Total Cost | $ |

---

## DJ / Music
| Field | Detail |
|-------|--------|
| DJ / Band Name | |
| Contact | |
| Phone | |
| Contract Signed | ☐ Yes  ☐ No |
| Total Cost | $ |`,
  },

  {
    id: 'wedding-floor-plan',
    name: 'Reception Floor Plan & Seating Chart',
    category: 'Wedding',
    description: 'Room layout, table configuration, seating assignments, and AV placement guide.',
    icon: 'LayoutDashboard', color: 'text-rose-400', accentBg: 'bg-rose-500/10', accentBorder: 'border-rose-500/20',
    tags: ['floor plan', 'seating', 'layout'], estimatedMinutes: 30,
    content: `# Reception Floor Plan & Seating Chart

**Event:** _______________________________
**Venue:** _______________________________
**Total Guest Count:** ___________________

---

## Room Specs
| Field | Detail |
|-------|--------|
| Room Dimensions | ft x ft |
| Maximum Capacity | |
| Confirmed Guest Count | |
| Table Style | ☐ Round  ☐ Rectangular  ☐ Mix |
| Chairs Per Table | |

---

## Table Count
| Area | # Tables | Seats/Table | Total |
|------|----------|-------------|-------|
| Head / Sweetheart | 1 | | |
| Family — Front | | | |
| Friends — Main | | | |
| Children | | | |
| **TOTAL** | | | |

---

## Head Table
| Seat | Name | Role |
|------|------|------|
| 1 | | Bride |
| 2 | | Groom |
| 3 | | Maid of Honor |
| 4 | | Best Man |

---

## AV & Equipment Placement
| Item | Location |
|------|----------|
| DJ Stage | |
| Dance Floor | |
| Bar | |
| Gift Table | |
| Cake Table | |`,
  },

  {
    id: 'wedding-photo-agreement',
    name: 'Photography & Videography Agreement',
    category: 'Wedding',
    description: 'Vendor service agreement with deliverables, usage rights, and payment timeline.',
    icon: 'Camera', color: 'text-rose-400', accentBg: 'bg-rose-500/10', accentBorder: 'border-rose-500/20',
    tags: ['contract', 'vendor', 'photography'], estimatedMinutes: 12,
    content: `# Photography & Videography Agreement

**Client Names:** ________________________
**Event Date:** __________________________
**Photographer:** ________________________
**Contract Date:** _______________________

---

## Services
| Service | Included |
|---------|----------|
| Ceremony coverage | ☐ Yes  ☐ No |
| Cocktail hour | ☐ Yes  ☐ No |
| Reception | ☐ Yes  ☐ No |
| Second shooter | ☐ Yes  ☐ No |
| Online gallery | ☐ Yes  ☐ No |
| Album | ☐ Yes  ☐ No |

**Coverage Hours:** ______ | Start: ______ | End: ______

---

## Deliverables
| Item | Qty | Timeline |
|------|-----|----------|
| Edited photos | min | weeks |
| Online gallery | | months |
| Highlight video | min | weeks |

---

## Fees
| Item | Amount |
|------|--------|
| Package Fee | $ |
| Retainer (non-refundable) | $ |
| Balance Due | $ |

---

## Signatures

**Client:** ______________________________ Date: _______

**Photographer:** ________________________ Date: _______`,
  },

  // ── Corporate ─────────────────────────────────────────────────────────────

  {
    id: 'corporate-event-proposal',
    name: 'Corporate Event Proposal',
    category: 'Corporate',
    description: 'Professional proposal with executive summary, scope of work, timeline, and investment overview.',
    icon: 'Briefcase', color: 'text-blue-400', accentBg: 'bg-blue-500/10', accentBorder: 'border-blue-500/20',
    tags: ['proposal', 'corporate', 'sales'], estimatedMinutes: 20,
    content: `# Corporate Event Proposal

**Prepared For:** ________________________
**Company:** ____________________________
**Date:** ________________________________

---

## Executive Summary

**Event Name:** __________________________
**Proposed Date:** _______________________
**Location:** ____________________________
**Estimated Attendance:** _________________
**Format:** ☐ In-Person  ☐ Hybrid  ☐ Virtual

---

## Objectives

1. ______________________________________
2. ______________________________________
3. ______________________________________

---

## Scope of Services

| Service | Included |
|---------|----------|
| Venue sourcing & booking | ☐ |
| AV & production | ☐ |
| Catering & bar | ☐ |
| Event branding & signage | ☐ |
| Guest management | ☐ |
| Day-of coordination | ☐ |

---

## Investment Overview

| Item | Estimated Cost |
|------|---------------|
| Venue | $ |
| AV & Tech | $ |
| Catering | $ |
| Staffing | $ |
| Design & Print | $ |
| **Total** | **$** |

---

## Timeline

| Milestone | Date |
|-----------|------|
| Venue confirmed | |
| Invitations sent | |
| Final headcount | |
| Event day | |

---

## Terms

- Deposit: ____% due upon signing
- Balance due: ______ days before event
- Cancellation: ______________________

---

**Accepted by:** _________________________ Date: _______`,
  },

  {
    id: 'corporate-av-rider',
    name: 'AV & Production Rider',
    category: 'Corporate',
    description: 'Audio-visual requirements doc for conferences, galas, and corporate presentations.',
    icon: 'Monitor', color: 'text-blue-400', accentBg: 'bg-blue-500/10', accentBorder: 'border-blue-500/20',
    tags: ['AV', 'production', 'technical'], estimatedMinutes: 15,
    content: `# AV & Production Rider

**Event:** _______________________________
**Date:** ________________________________
**Venue:** _______________________________
**AV Company:** __________________________

---

## Stage & Set

| Item | Qty | Notes |
|------|-----|-------|
| Main stage (ft x ft) | 1 | |
| Podium | | |
| Backdrop / LED wall | | |
| Stage lighting rigs | | |

---

## Audio

| Item | Qty | Notes |
|------|-----|-------|
| Main PA speakers | | |
| Stage monitors | | |
| Wireless handheld mics | | |
| Wireless lapel mics | | |
| Audio mixer | | |
| DI boxes | | |

---

## Video & Projection

| Item | Qty | Notes |
|------|-----|-------|
| Projector (lumens) | | |
| Projection screens | | |
| IMAG cameras | | |
| Video switcher | | |
| Recording deck | | |

---

## Connectivity

- Dedicated internet speed required: _______ Mbps up / _______ Mbps down
- Ethernet drops needed: _______
- Streaming platform: _______________________

---

## Load-In Schedule

| Time | Activity |
|------|----------|
| | AV team arrives |
| | Rigging complete |
| | Sound check |
| | Full run-through |
| | Doors open |`,
  },

  {
    id: 'corporate-catering-agreement',
    name: 'Catering & Bar Service Agreement',
    category: 'Corporate',
    description: 'Full-service catering contract covering menu, staffing, alcohol, and liability.',
    icon: 'UtensilsCrossed', color: 'text-blue-400', accentBg: 'bg-blue-500/10', accentBorder: 'border-blue-500/20',
    tags: ['catering', 'contract', 'food'], estimatedMinutes: 12,
    content: `# Catering & Bar Service Agreement

**Client:** ______________________________
**Event Date:** __________________________
**Venue:** _______________________________
**Guest Count:** _________________________

---

## Menu Selection

**Meal Service:** ☐ Plated  ☐ Buffet  ☐ Stations  ☐ Heavy Appetizers

| Course | Item | Dietary Options |
|--------|------|-----------------|
| Starter | | |
| Main | | |
| Side | | |
| Dessert | | |

---

## Bar Service

**Bar Type:** ☐ Full Open Bar  ☐ Beer & Wine  ☐ Hosted Bar  ☐ Cash Bar

**Service Hours:** _______ to _______

Specialty cocktails: ____________________

---

## Staffing

| Role | # Staff | Hours |
|------|---------|-------|
| Head Chef | | |
| Catering Staff | | |
| Bartenders | | |
| Bussers | | |

---

## Pricing

| Item | Cost |
|------|------|
| Per-person food cost | $ |
| Bar package | $ |
| Staffing | $ |
| Setup / breakdown fee | $ |
| **Total** | **$** |

---

## Signatures

**Client:** ______________________________ Date: _______

**Caterer:** _____________________________ Date: _______`,
  },

  {
    id: 'corporate-event-timeline',
    name: 'Corporate Event Run Sheet',
    category: 'Corporate',
    description: 'Detailed run-of-show for conferences, galas, and product launches.',
    icon: 'Clock', color: 'text-blue-400', accentBg: 'bg-blue-500/10', accentBorder: 'border-blue-500/20',
    tags: ['timeline', 'run sheet', 'day-of'], estimatedMinutes: 20,
    content: `# Corporate Event Run Sheet

**Event:** _______________________________
**Date:** ________________________________
**Lead Coordinator:** ____________________
**On-site Contact:** _____________________

---

## Setup & Load-In

| Time | Task | Owner |
|------|------|-------|
| | Venue opens / vendor access | |
| | AV team arrives | |
| | Catering setup begins | |
| | Signage & branding in place | |
| | Run-through / tech check | |
| | Registration desk ready | |

---

## Program

| Time | Item | Speaker / Owner |
|------|------|-----------------|
| | Doors open | |
| | Welcome / opening remarks | |
| | Keynote | |
| | Break | |
| | Panel / session | |
| | Lunch / networking | |
| | Afternoon sessions | |
| | Closing remarks | |
| | Networking reception | |

---

## Load-Out

| Time | Task | Owner |
|------|------|-------|
| | AV breakdown | |
| | Catering clear | |
| | Venue handback | |

---

## Emergency Contacts

| Role | Name | Phone |
|------|------|-------|
| Venue Manager | | |
| AV Lead | | |
| Catering Manager | | |
| Medical / First Aid | | |`,
  },

  // ── DJ & Music ────────────────────────────────────────────────────────────

  {
    id: 'dj-performance-contract',
    name: 'DJ Performance Contract',
    category: 'DJ & Music',
    description: 'Standard performance agreement covering set time, payment, equipment, and cancellation.',
    icon: 'Headphones', color: 'text-purple-400', accentBg: 'bg-purple-500/10', accentBorder: 'border-purple-500/20',
    tags: ['contract', 'performance', 'DJ'], estimatedMinutes: 10,
    content: `# DJ Performance Contract

**DJ / Artist:** _________________________
**Client:** ______________________________
**Event:** _______________________________
**Venue:** _______________________________
**Event Date:** __________________________
**Contract Date:** _______________________

---

## Performance Details

| Field | Detail |
|-------|--------|
| Set Start Time | |
| Set End Time | |
| Total Set Length | hours |
| Load-in Time | |
| Sound Check Time | |
| Genre / Style | |

---

## Equipment Provided By DJ

☐ DJ Controller / CDJs
☐ Mixer
☐ Speakers (self-powered)
☐ Subwoofer
☐ Lighting rig
☐ Microphone

**Equipment Provided By Venue:** ____________________

---

## Fees

| Item | Amount |
|------|--------|
| Performance Fee | $ |
| Travel / Lodging | $ |
| Equipment Rental | $ |
| **Total** | **$** |

**Deposit (non-refundable):** $______ due by: ____________

**Balance:** $______ due by: ______________________________

---

## Cancellation

- Client cancellation 30+ days out: deposit forfeited
- Client cancellation < 30 days: 100% of fee due
- DJ cancellation: full refund + reasonable replacement sourcing costs

---

## Signatures

**Client:** ______________________________ Date: _______

**DJ / Artist:** _________________________ Date: _______`,
  },

  {
    id: 'dj-tech-rider',
    name: 'DJ Technical Rider',
    category: 'DJ & Music',
    description: 'Venue requirements doc specifying power, stage plot, backline, and hospitality needs.',
    icon: 'Zap', color: 'text-purple-400', accentBg: 'bg-purple-500/10', accentBorder: 'border-purple-500/20',
    tags: ['rider', 'technical', 'production'], estimatedMinutes: 10,
    content: `# DJ Technical Rider

**Artist:** ______________________________
**Venue:** _______________________________
**Date:** ________________________________

---

## Power Requirements

| Item | Spec |
|------|------|
| Dedicated circuits needed | # |
| Amperage per circuit | A |
| Phase | ☐ Single  ☐ Three |
| Location | within __ ft of DJ booth |

---

## DJ Booth / Stage

| Item | Spec |
|------|------|
| Booth width | ft minimum |
| Booth depth | ft minimum |
| Table height | 36" standard |
| Riser / stage | ☐ Required  ☐ Not required |

---

## Sound System (if venue-provided)

| Item | Spec |
|------|------|
| Main PA | |
| Subs | |
| DJ monitor | required |
| XLR from booth | ☐ Left  ☐ Right  ☐ Both |

---

## Backline / Extras

☐ 2x CDJ-3000 (or equivalent)
☐ DJM-900NXS2 mixer (or equivalent)
☐ Laptop stand
☐ Dedicated monitor (for DJ booth)
☐ Ethernet to DJ booth

---

## Hospitality

- Dressing room: ☐ Required
- Towels: ☐ Required
- Beverages: ______________________
- Meals: ________________________
- Hotel: ☐ Not required  ☐ Required (1 night)

---

## Contact

For technical questions: ____________________________

Phone: _________________  Email: ____________________`,
  },

  {
    id: 'dj-playlist-brief',
    name: 'Event Playlist & Music Brief',
    category: 'DJ & Music',
    description: 'Client music brief with must-plays, do-not-plays, genres, and timeline cues.',
    icon: 'ListMusic', color: 'text-purple-400', accentBg: 'bg-purple-500/10', accentBorder: 'border-purple-500/20',
    tags: ['playlist', 'music', 'client brief'], estimatedMinutes: 8,
    content: `# Event Playlist & Music Brief

**Event:** _______________________________
**Client:** ______________________________
**Date:** ________________________________
**DJ:** __________________________________

---

## Music Profile

**Overall Vibe:** ☐ Upbeat / Party  ☐ Elegant / Classy  ☐ Chill / Lounge  ☐ Mix

**Primary Genres:**
1. ______________________________________
2. ______________________________________

**Era preference:** ☐ Current  ☐ 2000s  ☐ 90s  ☐ 80s  ☐ Mix

---

## Must-Play Songs

| Song | Artist | Moment |
|------|--------|--------|
| | | Arrival |
| | | First dance |
| | | Parent dance |
| | | Last song |
| | | |
| | | |

---

## Do-Not-Play List

| Song / Artist | Reason |
|--------------|--------|
| | |
| | |

---

## Genre / Style Do-Not-Plays

☐ No explicit lyrics
☐ No country
☐ No heavy metal / rock
☐ No: ___________________________

---

## Timeline Cues

| Time | Mood Change | Notes |
|------|-------------|-------|
| | Background / ambient | |
| | Pick it up | |
| | Peak energy | |
| | Wind down | |

---

## Special Announcements

☐ Grand entrance cue: _________________
☐ Cake cutting song: __________________
☐ Farewell / send-off song: ___________`,
  },

  {
    id: 'live-band-contract',
    name: 'Live Band Performance Contract',
    category: 'DJ & Music',
    description: 'Multi-musician agreement with set schedule, hospitality, backline, and payment terms.',
    icon: 'Guitar', color: 'text-purple-400', accentBg: 'bg-purple-500/10', accentBorder: 'border-purple-500/20',
    tags: ['contract', 'live music', 'band'], estimatedMinutes: 15,
    content: `# Live Band Performance Contract

**Band Name:** __________________________
**# of Members:** _______________________
**Client:** ______________________________
**Event:** _______________________________
**Event Date:** __________________________

---

## Performance Schedule

| Set | Start | End | Notes |
|-----|-------|-----|-------|
| Sound check | | | |
| Set 1 | | | |
| Break | | | |
| Set 2 | | | |

---

## Backline (provided by venue / client)

☐ Full PA system
☐ Stage monitors (# __)
☐ Drum riser
☐ Drum kit (if applicable)
☐ Keyboard amp
☐ Bass amp
☐ Guitar amp(s)
☐ Wired vocal mics (# __)
☐ Wireless vocal mics (# __)
☐ Stage lighting

---

## Hospitality

- Green room: ☐ Required
- Meals: ______ per member
- Drinks: _____________________________
- Hotel (# rooms): ____________________

---

## Fees

| Item | Amount |
|------|--------|
| Performance Fee | $ |
| Travel | $ |
| Lodging | $ |
| Backline Rental | $ |
| **Total** | **$** |

**Deposit:** $______ by: _________________
**Balance:** $______ by: _________________

---

## Signatures

**Client:** ______________________________ Date: _______

**Band Representative:** _________________ Date: _______`,
  },

  // ── General ───────────────────────────────────────────────────────────────

  {
    id: 'general-service-contract',
    name: 'Event Services Contract',
    category: 'General',
    description: 'Flexible all-purpose contract for any event service — photography, florals, coordination, etc.',
    icon: 'FileText', color: 'text-emerald-400', accentBg: 'bg-emerald-500/10', accentBorder: 'border-emerald-500/20',
    tags: ['contract', 'general', 'services'], estimatedMinutes: 10,
    content: `# Event Services Contract

**Service Provider:** ____________________
**Client:** ______________________________
**Event:** _______________________________
**Event Date:** __________________________
**Contract Date:** _______________________

---

## Services Provided

_____________________________________________
_____________________________________________
_____________________________________________

---

## Deliverables & Timeline

| Deliverable | Deadline |
|-------------|----------|
| | |
| | |
| | |

---

## Fees

| Item | Amount |
|------|--------|
| Service Fee | $ |
| Materials / Supplies | $ |
| Travel | $ |
| **Total** | **$** |

**Deposit (non-refundable):** $______ due: ____________
**Balance Due:** $______ due: ________________________

**Payment Methods Accepted:** ______________________

---

## Cancellation Policy

- 60+ days notice: deposit forfeited
- 30–59 days: 50% of total due
- < 30 days: 100% of total due

---

## Terms & Conditions

1. This agreement is binding upon both parties.
2. Any changes must be agreed in writing.
3. Provider is not responsible for acts of God, illness, or circumstances beyond reasonable control.

---

## Signatures

**Client:** ______________________________ Date: _______

**Provider:** ___________________________ Date: _______`,
  },

  {
    id: 'general-invoice',
    name: 'Event Services Invoice',
    category: 'General',
    description: 'Clean, professional invoice template with itemized services and payment instructions.',
    icon: 'Receipt', color: 'text-emerald-400', accentBg: 'bg-emerald-500/10', accentBorder: 'border-emerald-500/20',
    tags: ['invoice', 'billing', 'finance'], estimatedMinutes: 8,
    content: `# Invoice

**Invoice #:** _____________
**Invoice Date:** ___________
**Due Date:** _______________

---

**From:**
Company: ____________________________
Address: ____________________________
Phone: ______________________________
Email: ______________________________

**To:**
Client: ____________________________
Address: ___________________________
Email: _____________________________

---

## Services

| # | Description | Qty | Rate | Amount |
|---|-------------|-----|------|--------|
| 1 | | | $ | $ |
| 2 | | | $ | $ |
| 3 | | | $ | $ |
| 4 | | | $ | $ |

---

## Summary

| | |
|-|-|
| Subtotal | $ |
| Tax (___%) | $ |
| Discount | -$ |
| **Total Due** | **$** |
| Deposit Paid | -$ |
| **Balance Due** | **$** |

---

## Payment Instructions

**Pay by:** ☐ Bank Transfer  ☐ Check  ☐ Zelle  ☐ PayPal

**Bank / Transfer details:** ______________________

**Notes / Terms:** Payment due within 14 days of invoice date. Late payments subject to 1.5% monthly fee.`,
  },

  {
    id: 'general-event-brief',
    name: 'Event Planning Brief',
    category: 'General',
    description: 'Client intake brief capturing event vision, goals, logistics, and key preferences.',
    icon: 'ClipboardList', color: 'text-emerald-400', accentBg: 'bg-emerald-500/10', accentBorder: 'border-emerald-500/20',
    tags: ['brief', 'intake', 'planning'], estimatedMinutes: 15,
    content: `# Event Planning Brief

**Client:** ______________________________
**Event Type:** _________________________
**Proposed Date(s):** ____________________
**Completed By:** ________________________

---

## Event Overview

**Event Name:** __________________________
**Purpose / Occasion:** __________________
**Guest Count (estimated):** _____________
**Venue (if known):** ____________________
**Location Preference:** _________________

---

## Budget

**Total Budget:** $________________________
**Flexible?** ☐ Yes  ☐ No

**Biggest priority for spend:**
☐ Venue  ☐ Catering  ☐ Entertainment  ☐ Decor  ☐ Photography

---

## Vision & Style

**In 3 words, describe the vibe:** __________, __________, __________

**Color palette:** _______________________

**Inspiration (links / references):** ____________________

---

## Logistics

| Item | Detail |
|------|--------|
| Setup time needed | |
| Breakdown by | |
| Parking needs | |
| AV / tech needs | |
| Accessibility requirements | |

---

## Guest Needs

☐ Dietary restrictions: ________________
☐ Kids in attendance
☐ Elderly guests needing special access
☐ Out-of-town guests (hotel block?)

---

## Key Contacts

| Role | Name | Phone | Email |
|------|------|-------|-------|
| Primary client | | | |
| Day-of contact | | | |
| Venue contact | | | |`,
  },

  {
    id: 'general-vendor-proposal',
    name: 'Vendor Services Proposal',
    category: 'General',
    description: 'Outbound proposal template for pitching event planning services to prospective clients.',
    icon: 'Send', color: 'text-emerald-400', accentBg: 'bg-emerald-500/10', accentBorder: 'border-emerald-500/20',
    tags: ['proposal', 'sales', 'outbound'], estimatedMinutes: 18,
    content: `# Services Proposal

**Prepared By:** _________________________
**Prepared For:** ________________________
**Date:** ________________________________
**Valid Until:** _________________________

---

## About Us

_____________________________________________
_____________________________________________

---

## Proposed Services

| Service | Description | Investment |
|---------|-------------|------------|
| | | $ |
| | | $ |
| | | $ |
| **Total** | | **$** |

---

## Why Us

✓ ________________________________________
✓ ________________________________________
✓ ________________________________________

---

## Process

1. **Discovery Call** — Understand your vision and goals
2. **Proposal & Agreement** — Scope, timeline, and payment confirmed
3. **Planning Phase** — Vendor sourcing, logistics, communication
4. **Event Day** — On-site coordination and execution
5. **Follow-up** — Debrief, photos, feedback

---

## Testimonials

> "_______________________________________" — Client Name

> "_______________________________________" — Client Name

---

## Next Steps

☐ Review this proposal
☐ Schedule a call: ______________________
☐ Sign & return contract

**Questions?** Contact us at: _______________________`,
  },

  {
    id: 'general-staff-agreement',
    name: 'Event Staff Agreement',
    category: 'General',
    description: 'Freelance staff / day-of crew agreement covering role, hours, pay, and conduct.',
    icon: 'UserCheck', color: 'text-emerald-400', accentBg: 'bg-emerald-500/10', accentBorder: 'border-emerald-500/20',
    tags: ['staff', 'HR', 'freelance'], estimatedMinutes: 10,
    content: `# Event Staff Agreement

**Employer:** ___________________________
**Staff Member:** ________________________
**Event:** _______________________________
**Event Date:** __________________________

---

## Role & Responsibilities

**Position:** ____________________________

Responsibilities include:
- ______________________________________
- ______________________________________
- ______________________________________

---

## Schedule

| Item | Detail |
|------|--------|
| Report time | |
| Event start | |
| Event end | |
| Estimated hours | |
| Dress code | |

---

## Compensation

| Item | Detail |
|------|--------|
| Hourly Rate | $ |
| Total Estimated Hours | |
| Total Compensation | $ |
| Overtime (if applicable) | $ / hr |

**Payment method:** ______________________
**Payment date:** ________________________

---

## Conduct

Staff agrees to:
1. Arrive on time and in appropriate attire
2. Maintain professional conduct at all times
3. Follow all event protocols and instructions
4. Maintain confidentiality of client information

---

## Signatures

**Staff Member:** ________________________ Date: _______

**Employer:** ___________________________ Date: _______`,
  },
];
