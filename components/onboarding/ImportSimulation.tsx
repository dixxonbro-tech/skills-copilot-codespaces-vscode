'use client';

import { LogoIcon } from '@/components/ui/LogoIcon';
import { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import { CheckCircle2, Loader2, Database, Calendar, Users, FileText } from 'lucide-react';
import { useRouter } from 'next/navigation';

const steps = [
  { id: 'payment', label: 'Processing payment...', icon: Loader2 },
  { id: 'workspace', label: 'Provisioning multi-tenant workspace...', icon: Database },
  { id: 'events', label: 'Importing historical events & parsing...', icon: Calendar },
  { id: 'vendors', label: 'Populating vendor & staff directory...', icon: Users },
  { id: 'templates', label: 'Generating company document templates...', icon: FileText },
  { id: 'tasks', label: 'Zynn is generating your initial task list...', icon: LogoIcon },
];

interface ImportSimulationProps {
  onComplete?: () => void;
}

export default function ImportSimulation({ onComplete }: ImportSimulationProps) {
  const [currentStepIndex, setCurrentStepIndex] = useState(0);
  const router = useRouter();

  useEffect(() => {
    const timer = setInterval(() => {
      setCurrentStepIndex((prev) => {
        if (prev < steps.length) {
          return prev + 1;
        }
        clearInterval(timer);
        return prev;
      });
    }, 1500);

    return () => clearInterval(timer);
  }, []);

  useEffect(() => {
    if (currentStepIndex === steps.length) {
      setTimeout(() => {
        if (onComplete) {
          onComplete();
        } else {
          router.push('/dashboard');
        }
      }, 1000);
    }
  }, [currentStepIndex, router, onComplete]);

  return (
    <div className="w-full max-w-xl mx-auto py-20 px-6">
      <div className="text-center mb-12">
        <div className="inline-flex items-center justify-center w-16 h-16 rounded-full bg-indigo-500/20 mb-6 relative">
            <motion.div 
              animate={{ rotate: 360 }} 
              transition={{ duration: 3, repeat: Infinity, ease: "linear" }}
              className="absolute inset-0 border-2 border-indigo-500 rounded-full border-t-transparent"
            />
            <LogoIcon className="w-8 h-8 text-indigo-400" />
        </div>
        <h2 className="text-3xl font-bold text-white mb-2">Setting up your Dashboard</h2>
        <p className="text-zinc-400">Zynn is configuring everything based on your selections.</p>
      </div>

      <div className="space-y-6">
        {steps.map((step, index) => {
          const isComplete = index < currentStepIndex;
          const isCurrent = index === currentStepIndex;
          const Icon = isComplete ? CheckCircle2 : step.icon;

          return (
            <motion.div
              key={step.id}
              initial={{ opacity: 0, x: -20 }}
              animate={{ opacity: index <= currentStepIndex ? 1 : 0.3, x: 0 }}
              className={`flex items-center p-4 rounded-xl border ${
                isCurrent 
                  ? 'bg-indigo-500/10 border-indigo-500/30' 
                  : isComplete 
                    ? 'bg-white/5 border-white/10' 
                    : 'bg-transparent border-transparent'
              }`}
            >
              <div className={`mr-4 ${
                isComplete ? 'text-emerald-400' : isCurrent ? 'text-indigo-400' : 'text-zinc-600'
              }`}>
                {isCurrent && Icon === Loader2 ? (
                   <motion.div animate={{ rotate: 360 }} transition={{ duration: 1, repeat: Infinity, ease: "linear" }}>
                     <Icon className="w-6 h-6" />
                   </motion.div>
                ) : (
                  <Icon className="w-6 h-6" />
                )}
              </div>
              <div>
                <p className={`font-medium ${
                  isComplete ? 'text-zinc-300' : isCurrent ? 'text-white' : 'text-zinc-600'
                }`}>
                  {step.label}
                </p>
              </div>
            </motion.div>
          );
        })}
      </div>
    </div>
  );
}
