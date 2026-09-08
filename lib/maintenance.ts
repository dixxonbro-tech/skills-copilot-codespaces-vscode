/**
 * Maintenance mode
 *
 * When MAINTENANCE_MODE is enabled (default: on until launch), `proxy.ts` short-circuits
 * every page request on every host and returns this page with HTTP 503 Service Unavailable
 * plus a Retry-After header, which tells search engines the outage is temporary.
 *
 * API routes are NOT affected — the proxy matcher excludes `api/`, so the Stripe webhook,
 * the day-of-brief cron, and the widget endpoints keep running normally.
 *
 * To turn the site back on: set MAINTENANCE_MODE=off in Vercel (Production) and redeploy,
 * or delete the maintenance block at the top of `proxy.ts`.
 *
 * To view the live site while maintenance mode is on: set MAINTENANCE_BYPASS to a secret
 * value in Vercel, then visit any page with `?bypass=<that value>` once — a cookie is set
 * for the rest of the session.
 */

export const MAINTENANCE_ENABLED = process.env.MAINTENANCE_MODE !== 'off';
export const MAINTENANCE_BYPASS_COOKIE = 'upque_maintenance_bypass';

export const maintenanceHtml = `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8" />
<meta name="viewport" content="width=device-width, initial-scale=1" />
<meta name="robots" content="noindex" />
<title>upQue — Under Maintenance</title>
<style>
  *, *::before, *::after { box-sizing: border-box; }
  html, body { margin: 0; height: 100%; }
  body {
    background: #09090b;
    color: #fafafa;
    font-family: ui-sans-serif, system-ui, -apple-system, "Segoe UI", Roboto, Helvetica, Arial, sans-serif;
    display: flex;
    align-items: center;
    justify-content: center;
    padding: 24px;
    text-align: center;
  }
  .glow {
    position: fixed;
    inset: -20% 0 auto 50%;
    transform: translateX(-50%);
    width: min(900px, 120vw);
    height: min(900px, 120vw);
    background: radial-gradient(circle, rgba(99,102,241,0.18) 0%, rgba(9,9,11,0) 65%);
    pointer-events: none;
  }
  main { position: relative; max-width: 560px; }
  .badge {
    display: inline-block;
    font-size: 12px;
    letter-spacing: 0.14em;
    text-transform: uppercase;
    color: #a5b4fc;
    border: 1px solid rgba(165,180,252,0.35);
    border-radius: 999px;
    padding: 6px 14px;
    margin-bottom: 28px;
  }
  .logo { font-size: 30px; font-weight: 700; letter-spacing: -0.02em; margin: 0 0 20px; }
  h1 { font-size: clamp(26px, 5vw, 40px); line-height: 1.15; font-weight: 700; letter-spacing: -0.02em; margin: 0 0 18px; }
  p { font-size: 17px; line-height: 1.6; color: #a1a1aa; margin: 0 auto; max-width: 44ch; }
  .rule { width: 56px; height: 2px; background: rgba(250,250,250,0.12); margin: 32px auto; border: 0; }
  a { color: #c7d2fe; text-decoration: none; }
  a:hover { text-decoration: underline; }
  .foot { font-size: 13px; color: #71717a; margin-top: 8px; }
</style>
</head>
<body>
<div class="glow"></div>
<main>
  <div class="badge">Maintenance</div>
  <p class="logo">upQue</p>
  <h1>Website is currently undergoing maintenance</h1>
  <p>Thank you for your patience &mdash; we will be online shortly.</p>
  <hr class="rule" />
  <p class="foot">Need help in the meantime? <a href="mailto:support@upque.app">support@upque.app</a></p>
</main>
</body>
</html>`;
