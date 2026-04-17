export default function ClientRoster() {
  // Sample CRM data with strict color coding
  const clients = [
    {
      id: "C-101",
      name: "Vanguard Tech",
      contact: "Sarah Jenkins",
      email: "sarah@vanguard.io",
      eventsActive: 2,
      totalSpend: "$45,000",
      status: "Active",
      statusColor: "text-zen-emerald",
      statusBg: "bg-zen-emerald/10",
      statusBorder: "border-zen-emerald/20"
    },
    {
      id: "C-102",
      name: "Solstice Partners",
      contact: "Michael Chang",
      email: "m.chang@solstice.com",
      eventsActive: 1,
      totalSpend: "$12,500",
      status: "Onboarding",
      statusColor: "text-zen-purple",
      statusBg: "bg-zen-purple/10",
      statusBorder: "border-zen-purple/20"
    },
    {
      id: "C-103",
      name: "Apex Financial",
      contact: "Elena Rostova",
      email: "erostova@apex.net",
      eventsActive: 1,
      totalSpend: "$125,000",
      status: "Active",
      statusColor: "text-zen-emerald",
      statusBg: "bg-zen-emerald/10",
      statusBorder: "border-zen-emerald/20"
    },
    {
      id: "C-104",
      name: "Horizon Healthcare",
      contact: "Dr. Aris Thorne",
      email: "aris@horizon.org",
      eventsActive: 0,
      totalSpend: "$8,200",
      status: "Past",
      statusColor: "text-zen-muted",
      statusBg: "bg-zen-card",
      statusBorder: "border-zen-muted/10"
    }
  ];

  return (
    <div className="flex-1 p-8 h-screen overflow-y-auto bg-zen-bg text-zen-text flex flex-col">
      <header className="mb-8 border-b border-zen-muted/20 pb-4 shrink-0 flex justify-between items-end">
        <div>
          <h1 className="text-3xl font-light">Client Roster</h1>
          <p className="text-zen-muted mt-2">Manage your client relationships, contact details, and lifetime value.</p>
        </div>
        <button className="px-4 py-2 bg-zen-purple text-white rounded-md text-sm hover:bg-purple-500 transition-colors shadow-[0_0_10px_rgba(139,92,246,0.2)]">
          + Invite Client
        </button>
      </header>
      
      {/* Search and Filter Bar */}
      <div className="flex gap-4 mb-6 shrink-0">
        <div className="relative flex-1 max-w-md">
          <input 
            type="text" 
            placeholder="Search clients..." 
            className="w-full bg-zen-card border border-zen-muted/30 rounded-lg py-2 px-4 pl-10 text-sm focus:outline-none focus:border-zen-emerald focus:ring-1 focus:ring-zen-emerald transition-all"
          />
          {/* Magnifying Glass Icon */}
          <svg className="absolute left-3 top-1/2 -translate-y-1/2 text-zen-muted" xmlns="http://www.w3.org/2000/svg" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <circle cx="11" cy="11" r="8"></circle>
            <line x1="21" y1="21" x2="16.65" y2="16.65"></line>
          </svg>
        </div>
        
        <div className="flex bg-zen-card rounded-lg p-1 border border-zen-muted/20">
          <button className="px-4 py-1 text-sm bg-zen-bg rounded shadow-sm border border-zen-muted/10">All</button>
          <button className="px-4 py-1 text-sm text-zen-muted hover:text-zen-text transition-colors">Active</button>
          <button className="px-4 py-1 text-sm text-zen-muted hover:text-zen-text transition-colors">Past</button>
        </div>
      </div>

      {/* CRM Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-6 pb-8">
        {clients.map((client) => (
          <div key={client.id} className="bg-zen-card p-6 rounded-xl border border-zen-muted/10 hover:border-zen-muted/30 transition-colors group">
            
            <div className="flex justify-between items-start mb-4">
              <div>
                <h3 className="text-lg font-medium text-zen-text group-hover:text-zen-emerald transition-colors">{client.name}</h3>
                <p className="text-xs text-zen-muted font-mono mt-1">ID: {client.id}</p>
              </div>
              <span className={`text-xs px-2 py-1 rounded border ${client.statusBg} ${client.statusColor} ${client.statusBorder}`}>
                {client.status}
              </span>
            </div>

            <div className="space-y-3 mb-6">
              <div className="flex items-center gap-3 text-sm text-zen-muted">
                {/* User Icon */}
                <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"></path>
                  <circle cx="12" cy="7" r="4"></circle>
                </svg>
                {client.contact}
              </div>
              <div className="flex items-center gap-3 text-sm text-zen-muted">
                {/* Mail Icon */}
                <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M4 4h16c1.1 0 2 .9 2 2v12c0 1.1-.9 2-2 2H4c-1.1 0-2-.9-2-2V6c0-1.1.9-2 2-2z"></path>
                  <polyline points="22,6 12,13 2,6"></polyline>
                </svg>
                {client.email}
              </div>
            </div>

            <div className="flex gap-4 pt-4 border-t border-zen-muted/10">
              <div className="flex-1">
                <span className="text-xs text-zen-muted block mb-1">Active Events</span>
                <span className="font-mono">{client.eventsActive}</span>
              </div>
              <div className="flex-1">
                <span className="text-xs text-zen-muted block mb-1">Total Spend</span>
                <span className="font-mono">{client.totalSpend}</span>
              </div>
            </div>
            
          </div>
        ))}
      </div>
    </div>
  );
}
