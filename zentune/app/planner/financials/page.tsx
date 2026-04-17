export default function Financials() {
  return (
    <div className="flex-1 p-8 h-screen overflow-y-auto bg-zen-bg text-zen-text">
      <header className="mb-8 border-b border-zen-muted/20 pb-4">
        <h1 className="text-3xl font-light">Financial Command</h1>
        <p className="text-zen-muted mt-2">Deep dive into budgets, actuals, and projections.</p>
      </header>
      
      <div className="grid grid-cols-2 gap-6">
        <div className="bg-zen-card border border-zen-emerald/30 p-6 rounded-xl">
          <h3 className="text-zen-emerald font-medium mb-2">Total Actuals</h3>
          <p className="text-3xl font-mono">$24,500.00</p>
        </div>
        <div className="bg-zen-card border border-zen-purple/30 p-6 rounded-xl">
          <h3 className="text-zen-purple font-medium mb-2">Total Budgeted</h3>
          <p className="text-3xl font-mono">$28,000.00</p>
        </div>
      </div>
    </div>
  );
}
