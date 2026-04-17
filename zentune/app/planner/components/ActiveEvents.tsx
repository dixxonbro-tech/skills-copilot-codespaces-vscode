export default function ActiveEvents() {
  // Sample event data reflecting the color-coded triage system
  const events = [
    {
      id: 1,
      title: "Nova Tech Annual Gala",
      date: "May 12, 2026",
      status: "critical", // Needs immediate attention
      alertText: "Missing Final Venue Signature",
      colorClass: "bg-zen-alert",
      borderClass: "border-zen-alert/30",
      textClass: "text-zen-alert",
    },
    {
      id: 2,
      title: "Solstice Corporate Retreat",
      date: "June 04, 2026",
      status: "planning", // Active budgeting/projections
      alertText: "Awaiting Client Deposit",
      colorClass: "bg-zen-purple",
      borderClass: "border-zen-purple/30",
      textClass: "text-zen-purple",
    },
    {
      id: 3,
      title: "The Montgomery Wedding",
      date: "August 22, 2026",
      status: "ontrack", // Locked in, actuals tracking
      alertText: "All milestones met",
      colorClass: "bg-zen-emerald",
      borderClass: "border-zen-emerald/30",
      textClass: "text-zen-emerald",
    },
  ];

  return (
    <div className="mt-4 space-y-6">
      {events.map((event, index) => (
        <div key={event.id} className="relative pl-6">
          {/* Vertical Timeline Line */}
          {index !== events.length - 1 && (
            <div className="absolute left-[11px] top-8 bottom-[-24px] w-px bg-zen-muted/20"></div>
          )}
          
          {/* Timeline Dot */}
          <div className={`absolute left-0 top-1.5 w-6 h-6 rounded-full border-4 border-zen-bg ${event.colorClass}`}></div>
          
          {/* Event Card */}
          <div className={`bg-zen-bg p-4 rounded-xl border ${event.borderClass} hover:bg-zen-card transition-colors cursor-pointer`}>
            <div className="flex justify-between items-start mb-1">
              <h4 className="font-medium text-zen-text">{event.title}</h4>
              <span className="text-xs text-zen-muted font-mono">{event.date}</span>
            </div>
            <p className={`text-sm ${event.textClass}`}>
              {event.alertText}
            </p>
          </div>
        </div>
      ))}
      
      <button className="w-full py-3 mt-4 border border-dashed border-zen-muted/30 rounded-xl text-zen-muted hover:text-zen-text hover:border-zen-emerald/50 transition-colors text-sm">
        + Add New Event
      </button>
    </div>
  );
}
