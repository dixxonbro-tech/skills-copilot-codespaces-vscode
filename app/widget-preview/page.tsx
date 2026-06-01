/**
 * app/widget-preview/page.tsx
 *
 * Public-facing page that loads the widget script and renders a live demo.
 * Accessible at /widget-preview?agency=xxx&color=%236366f1
 * Used as the "Test Live" target from the booking widget settings page.
 */

import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'Booking Widget Preview — Zyntune',
  description: 'Preview your Zyntune booking widget before publishing.',
};

interface Props {
  searchParams: Promise<{ agency?: string; color?: string; lead_time?: string }>;
}

export default async function WidgetPreviewPage({ searchParams }: Props) {
  const params = await searchParams;
  const agency   = params.agency    ?? 'demo';
  const color    = params.color     ?? '#6366f1';
  const leadTime = params.lead_time ?? '14';

  const widgetSrc =
    `${process.env.NEXT_PUBLIC_APP_URL ?? 'https://zyntune.site'}/api/widget` +
    `?agency=${encodeURIComponent(agency)}&color=${encodeURIComponent(color)}&lead_time=${encodeURIComponent(leadTime)}`;

  return (
    <html lang="en">
      <head>
        <meta charSet="utf-8" />
        <meta name="viewport" content="width=device-width, initial-scale=1" />
        <title>Booking Widget Preview — Zyntune</title>
        <style>{`
          * { box-sizing: border-box; margin: 0; padding: 0; }
          body {
            font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
            background: linear-gradient(135deg, #0f0f1a 0%, #1a1a2e 100%);
            min-height: 100vh;
            display: flex;
            flex-direction: column;
            align-items: center;
            justify-content: center;
            padding: 32px 16px;
          }
          .preview-label {
            display: inline-flex;
            align-items: center;
            gap: 8px;
            background: rgba(99,102,241,0.12);
            border: 1px solid rgba(99,102,241,0.25);
            color: #a5b4fc;
            font-size: 11px;
            font-weight: 700;
            letter-spacing: 0.1em;
            text-transform: uppercase;
            padding: 6px 14px;
            border-radius: 999px;
            margin-bottom: 20px;
          }
          .preview-label span { width: 6px; height: 6px; background: #6366f1; border-radius: 50%; animation: pulse 1.5s infinite; }
          @keyframes pulse { 0%,100%{opacity:1;transform:scale(1)} 50%{opacity:.4;transform:scale(0.85)} }
          #zyntune-booking { width: 100%; max-width: 480px; }
          .preview-footer {
            margin-top: 20px;
            font-size: 12px;
            color: rgba(255,255,255,0.25);
          }
          .preview-footer a { color: rgba(99,102,241,0.7); text-decoration: none; }
        `}</style>
      </head>
      <body>
        <div className="preview-label">
          <span /> Live Widget Preview
        </div>

        {/* Widget container — script will mount into this */}
        <div id="zyntune-booking"
          data-agency={agency}
          data-color={color}
          data-lead-time={leadTime}
        />

        <p className="preview-footer">
          This widget is embedded on your website via{' '}
          <a href="https://zyntune.site" rel="noopener noreferrer">zyntune.site</a>
        </p>

        {/* Load the widget script */}
        {/* eslint-disable-next-line @next/next/no-sync-scripts */}
        <script src={widgetSrc} />
      </body>
    </html>
  );
}
