
import FinancialChart from "./components/FinancialChart";
import MaestroPanel from "./components/MaestroPanel";
import ActiveEvents from "./components/ActiveEvents";

export default function PlannerDashboard() {
  return (
    <div className="flex h-screen bg-zen-bg text-zen-text overflow-hidden">
      
      {/* Sidebar Navigation */}
      <aside className="w-64 bg-zen-card border-r border-zen-muted/20 flex flex-col justify-between hidden md:flex">
        <div className="p-6">
          <h2 className="text-2xl font-light tracking-tight mb-8">
            <span className="text-zen-emerald font-semibold">Zyntune</span>
          </h2>
          <nav className="space-y-4">
            <a href="/planner" className="block text-zen-emerald font-medium">Dashboard</a>
            <a href="/planner/timeline" className="block text-zen-muted hover:text-zen-text transition-colors">Master Timeline</a>
            <a href="/planner/roster" className="block text-zen-muted hover:text-zen-text transition-colors">Client Roster</a>
            <a href="/planner/financials" className="block text-zen-muted hover:text-zen-text transition-colors">Financials</a>
            <a href="/planner/reports" className="block text-zen-muted hover:text-zen-text transition-colors">Printable Reports</a>
          </nav>
        </div>
        <div className="p-6 border-t border-zen-muted/20">
          <p className="text-sm text-zen-muted">Planner Profile</p>
        </div>
      </aside>

      {/* Main Content Area */}
      <main className="flex-1 overflow-y-auto p-8 relative">
        <header className="mb-8">
          <h1 className="text-3xl font-light">Welcome back, Maestro.</h1>
          <p className="text-zen-muted mt-2">Here is your operational overview for today.</p>
        </header>

        {/* Dashboard Grid */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          
          {/* Financial Snapshot Module with Chart */}
          <div className="bg-zen-card p-6 rounded-xl border border-zen-emerald/30 shadow-[0_0_15px_rgba(16,185,129,0.1)]">
            <div className="flex justify-between items-center mb-2">
              <h3 className="text-lg font-medium text-zen-emerald">Financial Overview</h3>
              <span className="text-xs font-mono bg-zen-alert/20 text-zen-alert px-2 py-1 rounded border border-zen-alert/30">
                Tax Est: $4,200
              </span>
            </div>
            <p className="text-zen-muted text-sm mb-4">Tracking actuals against budget projections.</p>
            
            <div className="flex gap-4 mb-2">
              <div className="bg-zen-bg p-3 rounded-lg border border-zen-muted/10 flex-1">
                <span className="text-xs text-zen-muted block mb-1">YTD Actual</span>
                <span className="text-xl text-zen-emerald font-mono">$24,500</span>
              </div>
              <div className="bg-zen-bg p-3 rounded-lg border border-zen-muted/10 flex-1">
                <span className="text-xs text-zen-muted block mb-1">YTD Budgeted</span>
                <span className="text-xl text-zen-purple font-mono">$24,200</span>
              </div>
            </div>

            {/* Mount the Recharts Component */}
            <FinancialChart />
          </div>

          {/* Active Events Module */}
          <div className="bg-zen-card p-6 rounded-xl border border-zen-muted/10 h-full">
            <div className="flex justify-between items-center mb-4">
              <h3 className="text-lg font-medium">Upcoming Events</h3>
              <button className="text-xs text-zen-muted hover:text-zen-emerald transition-colors">
                View Master Calendar →
              </button>
            </div>
            
            {/* Mount the Timeline Component */}
            <ActiveEvents />
          </div>
        </div>

        {/* Interactive Maestro AI Slide-Out */}
        <MaestroPanel />
      </main>
      
    </div>
  );
}
