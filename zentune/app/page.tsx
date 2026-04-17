export default function Home() {
  return (
    <main className="flex min-h-screen flex-col items-center justify-center p-24 bg-zen-bg">
      <h1 className="text-4xl font-light tracking-tight text-zen-text mb-4">
        Welcome to <span className="text-zen-emerald font-semibold">Zyntune</span>
      </h1>
      <p className="text-zen-muted mb-8 text-center max-w-md">
        Event Elegance Execution. The Maestro is currently offline.
      </p>
      <div className="flex gap-4">
        <button className="px-6 py-3 bg-zen-emerald text-white rounded-md font-medium hover:bg-emerald-400 transition-colors">
          Planner Login
        </button>
        <button className="px-6 py-3 border border-zen-purple text-zen-purple rounded-md font-medium hover:bg-zen-purple hover:text-white transition-colors">
          Client Portal
        </button>
      </div>
    </main>
  );
}
