import React from 'react';
import { Zap, Trash2 } from 'lucide-react';
import { toast } from 'sonner';

interface SampleDataGeneratorProps {
  onGenerateSampleData: () => void;
  onClearData: () => void;
  hasData: boolean;
}

export function SampleDataGenerator({
  onGenerateSampleData,
  onClearData,
  hasData
}: SampleDataGeneratorProps) {
  return (
    <div className="bg-gradient-to-br from-purple-50 to-blue-50 border-2 border-purple-200 rounded-lg sm:rounded-xl p-3 sm:p-4">
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
        <div className="flex items-start gap-3">
          <div className="p-2 bg-purple-600 rounded-lg">
            <Zap className="w-5 h-5 text-white" />
          </div>
          <div>
            <h3 className="text-sm sm:text-base font-bold text-slate-900 mb-0.5">
              {hasData ? 'Sample Data Active' : 'Test Financial Analytics'}
            </h3>
            <p className="text-xs sm:text-sm text-slate-600">
              {hasData
                ? 'Sample transactions and financial data loaded'
                : 'Generate realistic sample data to see all charts and analytics in action'}
            </p>
          </div>
        </div>
        <div className="flex gap-2 w-full sm:w-auto">
          {!hasData ? (
            <button
              onClick={onGenerateSampleData}
              className="flex-1 sm:flex-none px-4 py-2 bg-purple-600 text-white rounded-lg text-xs sm:text-sm hover:bg-purple-700 transition-colors shadow-sm flex items-center justify-center gap-2 font-semibold"
            >
              <Zap className="w-4 h-4" />
              Generate Sample Data
            </button>
          ) : (
            <button
              onClick={onClearData}
              className="flex-1 sm:flex-none px-4 py-2 bg-white border-2 border-red-200 text-red-600 rounded-lg text-xs sm:text-sm hover:bg-red-50 transition-colors shadow-sm flex items-center justify-center gap-2 font-semibold"
            >
              <Trash2 className="w-4 h-4" />
              Clear Sample Data
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
