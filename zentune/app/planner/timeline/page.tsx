export default function MasterTimeline() {
  // Sample pipeline data structured by phase
  const pipeline = [
    {
      id: "planning",
      title: "Planning & Budgeting",
      colorClass: "border-zen-purple/30",
      headerText: "text-zen-purple",
      bgHover: "hover:border-zen-purple/50",
      cards: [
        { id: 101, title: "Solstice Corporate Retreat", date: "June 04, 2026", task: "Drafting preliminary budget" },
        { id: 102, title: "Vanguard Tech Summit", date: "July 18, 2026", task: "Sourcing keynote speakers" }
      ]
    },
    {
      id: "locked",
      title: "Locked & Executing",
      colorClass: "border-zen-emerald/30",
      headerText: "text-zen-emerald",
      bgHover: "hover:border-zen-emerald/50",
      cards: [
        { id: 201, title: "The Montgomery Wedding", date: "August 22, 2026", task: "Catering tasting scheduled" },
        { id: 202, title: "Oasis Music Festival", date: "Sept 05, 2026", task: "Permits approved" }
      ]
    },
    {
      id: "critical",
      title: "Action Required",
      colorClass: "border-zen-alert/30",
      headerText: "text-zen-alert",
      bgHover: "hover:border-zen-alert/50",
      cards: [
        { id: 301, title: "Nova Tech Annual Gala", date: "May 12, 2026", task: "Missing Final Venue Signature" }
      ]
    }
  ];

  return (
    <div className="flex-1 p-8 h-screen overflow-y-auto bg-zen-bg text-zen-text flex flex-col">
      <header className="mb-8 border-b border-zen-muted/20 pb-4 shrink-0 flex justify-between items-end">
        <div>
          <h1 className="text-3xl font-light">Master Timeline</h1>
          <p className="text-zen-muted mt-2">Global pipeline view. Drag and drop events to update status.</p>
        </div>
        <button className="px-4 py-2 border border-zen-muted/30 hover:border-zen-text rounded-md text-sm transition-colors">
          Filter View
        </button>
      </header>
      
      {/* Kanban Board Container */}
      <div className="flex-1 overflow-x-auto pb-4">
        <div className="flex gap-6 h-full min-w-max">
          
          {pipeline.map((column) => (
            <div key={column.id} className="w-80 flex flex-col h-full">
              {/* Column Header */}
              <div className={`border-t-2 ${column.colorClass} pt-3 mb-4 flex justify-between items-center`}>
                <h3 className={`font-medium ${column.headerText}`}>{column.title}</h3>
                <span className="text-xs text-zen-muted bg-zen-card px-2 py-1 rounded-full border border-zen-muted/20">
                  {column.cards.length}
                </span>
              </div>

              {/* Drop Zone for Cards */}
              <div className="flex-1 bg-zen-card/30 rounded-xl p-3 border border-dashed border-zen-muted/10 space-y-3">
                {column.cards.map((card) => (
                  <div 
                    key={card.id} 
                    className={`bg-zen-bg p-4 rounded-lg border border-zen-muted/10 ${column.bgHover} transition-colors cursor-grab active:cursor-grabbing shadow-sm`}
                  >
                    <div className="flex justify-between items-start mb-2">
                      <h4 className="font-medium text-sm text-zen-text leading-tight">{card.title}</h4>
                    </div>
                    <p className="text-xs text-zen-muted font-mono mb-3">{card.date}</p>
                    <div className="text-xs text-zen-muted bg-zen-card p-2 rounded border border-zen-muted/10">
                      <span className="opacity-70">Current:</span> {card.task}
                    </div>
                  </div>
                ))}
                
                {/* Add New Card Button */}
                <button className="w-full py-2 border border-dashed border-zen-muted/20 rounded-lg text-zen-muted hover:text-zen-text hover:border-zen-muted/50 transition-colors text-xs flex items-center justify-center gap-1">
                  <span>+</span> Add Event
                </button>
              </div>
            </div>
          ))}

        </div>
      </div>
    </div>
  );
}
