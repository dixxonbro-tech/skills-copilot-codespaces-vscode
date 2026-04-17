export default function PrintableReports() {
  return (
    <div className="flex-1 p-8 h-screen overflow-y-auto bg-white text-black">
      <header className="mb-8 border-b border-gray-300 pb-4 flex justify-between items-end">
        <div>
          <h1 className="text-3xl font-bold font-serif tracking-tight">Export & Print</h1>
          <p className="text-gray-600 mt-2">High-contrast, printer-friendly document generation.</p>
        </div>
        <button className="px-4 py-2 border-2 border-black font-bold hover:bg-black hover:text-white transition-colors">
          Export to PDF
        </button>
      </header>
      
      <div className="border border-gray-200 p-8 shadow-sm">
        <h2 className="text-xl font-bold border-b border-black pb-2 mb-4">Q2 Event Summary</h2>
        <p className="text-gray-800">Print-optimized data tables will render here without background colors.</p>
      </div>
    </div>
  );
}
