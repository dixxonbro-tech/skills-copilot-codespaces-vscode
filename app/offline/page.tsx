'use client';

export default function OfflinePage() {
  return (
    <html lang="en">
      <head>
        <meta charSet="utf-8" />
        <meta name="viewport" content="width=device-width, initial-scale=1" />
        <title>Offline | Zyntune</title>
        <style>{`
          * { margin: 0; padding: 0; box-sizing: border-box; }
          body {
            min-height: 100vh;
            display: flex;
            align-items: center;
            justify-content: center;
            background: #0a0a0a;
            color: #fafafa;
            font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif;
          }
          .container {
            text-align: center;
            padding: 2rem;
            max-width: 400px;
          }
          .icon {
            width: 64px; height: 64px;
            background: linear-gradient(135deg, #6366f1, #7c3aed);
            border-radius: 16px;
            display: inline-flex;
            align-items: center;
            justify-content: center;
            font-size: 28px;
            margin-bottom: 24px;
          }
          h1 { font-size: 24px; font-weight: 900; margin-bottom: 8px; }
          p { color: #71717a; font-size: 14px; line-height: 1.6; margin-bottom: 24px; }
          .badge {
            display: inline-flex;
            align-items: center;
            gap: 8px;
            padding: 6px 16px;
            background: rgba(245, 158, 11, 0.1);
            border: 1px solid rgba(245, 158, 11, 0.2);
            border-radius: 999px;
            font-size: 11px;
            font-weight: 700;
            color: #f59e0b;
            text-transform: uppercase;
            letter-spacing: 1px;
          }
          .dot {
            width: 6px; height: 6px;
            background: #f59e0b;
            border-radius: 50%;
            animation: pulse 2s infinite;
          }
          @keyframes pulse {
            0%, 100% { opacity: 1; }
            50% { opacity: 0.4; }
          }
          .retry {
            margin-top: 24px;
            padding: 12px 32px;
            background: #6366f1;
            color: white;
            border: none;
            border-radius: 12px;
            font-size: 14px;
            font-weight: 700;
            cursor: pointer;
            transition: background 0.2s;
          }
          .retry:hover { background: #4f46e5; }
        `}</style>
      </head>
      <body>
        <div className="container">
          <div className="icon">✨</div>
          <h1>You&apos;re Offline</h1>
          <p>
            Zyntune is designed for the field — your cached data is still available.
            Reconnect to sync your latest changes.
          </p>
          <div className="badge">
            <div className="dot" />
            Offline Mode Active
          </div>
          <br />
          <button className="retry" onClick={() => window.location.reload()}>
            Try Again
          </button>
        </div>
      </body>
    </html>
  );
}
