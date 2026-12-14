/**
 * app/api/widget/route.ts
 *
 * GET /api/widget?agency=<agencyId>&color=<hex>&lead_time=<days>
 *
 * Returns a self-contained JavaScript bundle that renders an interactive
 * booking/inquiry form on any third-party website via:
 *
 *   <script src="https://upque.app/api/widget?agency=YOUR_ID"></script>
 *   <div id="upque-booking" data-agency="YOUR_ID" data-color="#6366f1"></div>
 *
 * The script:
 *  1. Finds all [id="upque-booking"] elements on the host page
 *  2. Injects a fully styled booking form (no external CSS deps)
 *  3. POSTs the submission to /api/widget/submit
 *  4. Shows a success confirmation inline
 *
 * Security: CORS open (widget is meant to be embedded anywhere).
 */

import { NextResponse } from 'next/server';

const APP_URL = process.env.NEXT_PUBLIC_APP_URL ?? 'https://upque.app';

export async function GET(req: Request) {
  const { searchParams } = new URL(req.url);
  const agencyId = searchParams.get('agency') ?? '';
  const color    = searchParams.get('color') ?? '#6366f1';
  const leadTime = parseInt(searchParams.get('lead_time') ?? '14', 10);

  // Sanitise color (must be valid hex)
  const safeColor = /^#[0-9a-fA-F]{3,8}$/.test(color) ? color : '#6366f1';

  const js = buildWidgetScript({ agencyId, color: safeColor, leadTime, appUrl: APP_URL });

  return new NextResponse(js, {
    status: 200,
    headers: {
      'Content-Type': 'application/javascript; charset=utf-8',
      'Cache-Control': 'public, max-age=300, stale-while-revalidate=60',
      'Access-Control-Allow-Origin': '*',
      'Access-Control-Allow-Methods': 'GET',
    },
  });
}

// ── Widget Script Builder ─────────────────────────────────────────────────────

function buildWidgetScript({
  agencyId,
  color,
  leadTime,
  appUrl,
}: {
  agencyId: string;
  color: string;
  leadTime: number;
  appUrl: string;
}) {
  // Self-contained IIFE — no dependencies, no global pollution
  return `
(function() {
  'use strict';

  var AGENCY_ID  = ${JSON.stringify(agencyId)};
  var BRAND      = ${JSON.stringify(color)};
  var LEAD_DAYS  = ${JSON.stringify(leadTime)};
  var API_BASE   = ${JSON.stringify(appUrl)};

  var EVENT_TYPES = [
    'Wedding', 'Corporate Event', 'Birthday / Milestone',
    'Concert / Festival', 'Private Party', 'Other'
  ];

  // ── Styles (injected once per page) ──────────────────────────────────────
  var STYLE_ID = 'upque-widget-styles';
  if (!document.getElementById(STYLE_ID)) {
    var style = document.createElement('style');
    style.id = STYLE_ID;
    style.textContent = [
      '.zyn-widget *{box-sizing:border-box;font-family:-apple-system,BlinkMacSystemFont,"Segoe UI",Roboto,sans-serif}',
      '.zyn-widget{max-width:480px;background:#fff;border-radius:16px;box-shadow:0 4px 32px rgba(0,0,0,.12);overflow:hidden}',
      '.zyn-header{padding:24px 24px 0;border-bottom:1px solid #f1f1f1;padding-bottom:20px}',
      '.zyn-header h2{margin:0 0 4px;font-size:20px;font-weight:700;color:#111}',
      '.zyn-header p{margin:0;font-size:13px;color:#888}',
      '.zyn-body{padding:24px}',
      '.zyn-field{margin-bottom:16px}',
      '.zyn-label{display:block;font-size:12px;font-weight:600;color:#555;margin-bottom:6px;text-transform:uppercase;letter-spacing:.05em}',
      '.zyn-input,.zyn-select,.zyn-textarea{width:100%;padding:10px 14px;border:1.5px solid #e5e7eb;border-radius:10px;font-size:14px;color:#111;outline:none;transition:border-color .15s}',
      '.zyn-input:focus,.zyn-select:focus,.zyn-textarea:focus{border-color:' + BRAND + '}',
      '.zyn-textarea{resize:vertical;min-height:80px}',
      '.zyn-row{display:grid;grid-template-columns:1fr 1fr;gap:12px}',
      '.zyn-btn{width:100%;padding:13px;border:none;border-radius:10px;font-size:15px;font-weight:700;cursor:pointer;transition:opacity .15s;margin-top:4px}',
      '.zyn-btn:hover{opacity:.9}',
      '.zyn-btn:disabled{opacity:.5;cursor:not-allowed}',
      '.zyn-footer{text-align:center;font-size:11px;color:#ccc;padding:12px 24px;border-top:1px solid #f1f1f1}',
      '.zyn-footer a{color:' + BRAND + ';text-decoration:none;font-weight:600}',
      '.zyn-success{text-align:center;padding:40px 24px}',
      '.zyn-success .zyn-check{font-size:48px;margin-bottom:12px}',
      '.zyn-success h3{margin:0 0 8px;font-size:18px;font-weight:700;color:#111}',
      '.zyn-success p{margin:0;font-size:14px;color:#888}',
      '.zyn-error{background:#fef2f2;border:1px solid #fecaca;color:#b91c1c;padding:10px 14px;border-radius:8px;font-size:13px;margin-bottom:12px}',
    ].join('');
    document.head.appendChild(style);
  }

  // ── Build the form HTML ───────────────────────────────────────────────────
  function buildFormHTML() {
    var eventOpts = EVENT_TYPES.map(function(t) {
      return '<option value="' + t + '">' + t + '</option>';
    }).join('');

    return [
      '<div class="zyn-header">',
        '<h2>Book a Consultation</h2>',
        '<p>Tell us about your event and we\'ll be in touch within 24 hours.</p>',
      '</div>',
      '<form class="zyn-body" id="zyn-form">',
        '<div class="zyn-row">',
          '<div class="zyn-field">',
            '<label class="zyn-label">First Name</label>',
            '<input class="zyn-input" type="text" name="first_name" placeholder="Sarah" required>',
          '</div>',
          '<div class="zyn-field">',
            '<label class="zyn-label">Last Name</label>',
            '<input class="zyn-input" type="text" name="last_name" placeholder="Johnson" required>',
          '</div>',
        '</div>',
        '<div class="zyn-field">',
          '<label class="zyn-label">Email</label>',
          '<input class="zyn-input" type="email" name="email" placeholder="you@example.com" required>',
        '</div>',
        '<div class="zyn-field">',
          '<label class="zyn-label">Phone</label>',
          '<input class="zyn-input" type="tel" name="phone" placeholder="+1 (555) 000-0000">',
        '</div>',
        '<div class="zyn-row">',
          '<div class="zyn-field">',
            '<label class="zyn-label">Event Type</label>',
            '<select class="zyn-select" name="event_type">',
              '<option value="">Select type…</option>',
              eventOpts,
            '</select>',
          '</div>',
          '<div class="zyn-field">',
            '<label class="zyn-label">Approx. Date</label>',
            '<input class="zyn-input" type="date" name="event_date" min="' + minDateStr(LEAD_DAYS) + '">',
          '</div>',
        '</div>',
        '<div class="zyn-field">',
          '<label class="zyn-label">Guest Count</label>',
          '<input class="zyn-input" type="number" name="guest_count" placeholder="100" min="1">',
        '</div>',
        '<div class="zyn-field">',
          '<label class="zyn-label">Tell us about your vision</label>',
          '<textarea class="zyn-textarea" name="notes" placeholder="Share any details, themes, or special requests…"></textarea>',
        '</div>',
        '<div id="zyn-error-msg"></div>',
        '<button class="zyn-btn" type="submit" style="background:' + BRAND + ';color:#fff">',
          'Send Inquiry',
        '</button>',
      '</form>',
      '<div class="zyn-footer">',
        'Powered by <a href="https://upque.app" target="_blank" rel="noopener">upQue</a>',
      '</div>',
    ].join('');
  }

  function escapeHTML(str) {
    return String(str || '').replace(/[&<>"']/g, function(ch) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[ch];
    });
  }

  function buildSuccessHTML(firstName) {
    return [
      '<div class="zyn-success">',
        '<div class="zyn-check">🎉</div>',
        '<h3>Thanks, ' + escapeHTML(firstName) + '!</h3>',
        '<p>Your inquiry has been received. Expect a response within 24 hours.</p>',
      '</div>',
      '<div class="zyn-footer">',
        'Powered by <a href="https://upque.app" target="_blank" rel="noopener">upQue</a>',
      '</div>',
    ].join('');
  }

  // ── Helpers ───────────────────────────────────────────────────────────────
  function minDateStr(days) {
    var d = new Date();
    d.setDate(d.getDate() + days);
    return d.toISOString().split('T')[0];
  }

  function formDataToObj(form) {
    var obj = {};
    var fd = new FormData(form);
    fd.forEach(function(v, k) { obj[k] = v; });
    return obj;
  }

  // ── Mount & wire each widget container ───────────────────────────────────
  function mount(container) {
    container.classList.add('zyn-widget');
    // Read per-instance overrides from data attributes
    var aid   = container.dataset.agency   || container.dataset.companyId || AGENCY_ID;
    var color = container.dataset.color    || BRAND;
    var lead  = parseInt(container.dataset.leadTime || LEAD_DAYS, 10);

    container.innerHTML = buildFormHTML();

    var form     = container.querySelector('#zyn-form');
    var errorBox = container.querySelector('#zyn-error-msg');
    var btn      = container.querySelector('.zyn-btn');

    form.addEventListener('submit', function(e) {
      e.preventDefault();
      errorBox.innerHTML = '';
      btn.disabled = true;
      btn.textContent = 'Sending…';

      var payload = Object.assign({ agency_id: aid }, formDataToObj(form));

      fetch(API_BASE + '/api/widget/submit', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      })
      .then(function(r) { return r.json(); })
      .then(function(json) {
        if (json.error) throw new Error(json.error);
        var first = (payload.first_name || 'there').toString().split(' ')[0];
        container.innerHTML = buildSuccessHTML(first);
      })
      .catch(function(err) {
        errorBox.innerHTML = '<div class="zyn-error">' + escapeHTML(err.message || 'Something went wrong. Please try again.') + '</div>';
        btn.disabled = false;
        btn.textContent = 'Send Inquiry';
      });
    });
  }

  // ── Init ──────────────────────────────────────────────────────────────────
  function init() {
    var containers = document.querySelectorAll('[id="upque-booking"], [data-upque-widget]');
    containers.forEach(function(c) { mount(c); });
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
`.trim();
}
