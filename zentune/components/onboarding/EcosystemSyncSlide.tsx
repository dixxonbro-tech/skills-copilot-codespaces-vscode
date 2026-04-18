// Paste your Figma Make React/Tailwind code here for the Ecosystem Sync slide.
// Add Supabase OAuth logic to handleSync as described in your instructions.

import React from 'react';

interface EcosystemSyncSlideProps {
  onNext: () => void;
  onBack: () => void;
}

export default function EcosystemSyncSlide({ onNext, onBack }: EcosystemSyncSlideProps) {
  // TODO: Insert Supabase OAuth logic in handleSync
  const handleSync = async (provider: string) => {
    // Example: await supabase.auth.signInWithOAuth({ provider });
    console.log('Sync with', provider);
  };

  return (
    <div className="flex flex-col items-center justify-center min-h-screen bg-[#121212]">
      <div className="bg-zinc-900 rounded-xl shadow-lg p-8 w-full max-w-md">
        <h2 className="text-2xl font-bold text-white mb-4">Ecosystem Sync</h2>
        <p className="text-zinc-300 mb-6">Connect your workspace to get started.</p>
        <div className="flex flex-col gap-4">
          <button
            className="bg-emerald-500 hover:bg-emerald-600 text-white font-semibold py-2 px-4 rounded transition"
            onClick={() => handleSync('google')}
          >
            Sync with Google
          </button>
          <button
            className="bg-zinc-700 hover:bg-zinc-800 text-white font-semibold py-2 px-4 rounded transition"
            onClick={onBack}
          >
            Back
          </button>
          <button
            className="bg-zinc-700 hover:bg-zinc-800 text-white font-semibold py-2 px-4 rounded transition"
            onClick={onNext}
          >
            Next
          </button>
        </div>
      </div>
    </div>
  );
}
