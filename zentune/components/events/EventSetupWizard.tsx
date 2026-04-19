'use client';

import React, { useState } from "react";
import { X, CheckCircle, ArrowRight, ArrowLeft, Calendar, Users, MapPin, DollarSign, FileText, Sparkles, Briefcase, Mail, Phone, Info } from "lucide-react";
import { toDateString } from "@/lib/date-utils";
import { motion, AnimatePresence } from "framer-motion";

interface EventSetupWizardProps {
  isOpen: boolean;
  onClose: () => void;
  importedEvents: any[];
  onComplete: () => void;
}

export function EventSetupWizard({ isOpen, onClose, importedEvents, onComplete }: EventSetupWizardProps) {
  const [currentEventIndex, setCurrentEventIndex] = useState(0);
  const [eventData, setEventData] = useState(
    importedEvents.map(event => ({
      ...event,
      eventType: detectEventType(event.name),
      budget: '',
      guestCount: '',
      specialRequirements: '',
      phase: 'Planning',
      progress: '0%',
      image: getDefaultEventImage(detectEventType(event.name)),
      clientName: event.clientName || '',
      clientEmail: event.clientEmail || '',
      clientPhone: event.clientPhone || '',
      location: event.location || '',
      description: event.description || '',
      time: event.time || '18:00',
    }))
  );
  const [currentStep, setCurrentStep] = useState(0);

  if (!isOpen || importedEvents.length === 0) return null;

  const currentEvent = eventData[currentEventIndex];
  const totalEvents = importedEvents.length;
  const steps = ['Event Details', 'Client Info', 'Budget & Logistics', 'Review'];

  function detectEventType(eventName: string): string {
    const name = eventName.toLowerCase();
    if (name.includes('wedding')) return 'Wedding';
    if (name.includes('corporate') || name.includes('summit') || name.includes('conference')) return 'Corporate';
    if (name.includes('gala') || name.includes('charity') || name.includes('fundraiser')) return 'Gala';
    if (name.includes('festival') || name.includes('concert') || name.includes('music')) return 'Festival';
    if (name.includes('birthday') || name.includes('quinceañera') || name.includes('anniversary')) return 'Private Event';
    return 'Other';
  }

  function getDefaultEventImage(eventType: string): string {
    const images: Record<string, string> = {
      'Wedding': 'https://images.unsplash.com/photo-1519741497674-611481863552?w=400&h=300&fit=crop',
      'Corporate': 'https://images.unsplash.com/photo-1540575467063-178a50c2df87?w=400&h=300&fit=crop',
      'Gala': 'https://images.unsplash.com/photo-1511795409834-ef04bbd61622?w=400&h=300&fit=crop',
      'Festival': 'https://images.unsplash.com/photo-1533174072545-7a4b6ad7a6c3?w=400&h=300&fit=crop',
      'Private Event': 'https://images.unsplash.com/photo-1464366400600-7168b8af9bc3?w=400&h=300&fit=crop',
      'Other': 'https://images.unsplash.com/photo-1492684223066-81342ee5ff30?w=400&h=300&fit=crop',
    };
    return images[eventType] || images['Other'];
  }

  const updateCurrentEvent = (field: string, value: any) => {
    const newEventData = [...eventData];
    newEventData[currentEventIndex] = {
      ...newEventData[currentEventIndex],
      [field]: value,
    };
    setEventData(newEventData);
  };

  const handleNextStep = () => {
    if (currentStep < steps.length - 1) {
      setCurrentStep(currentStep + 1);
    }
  };

  const handlePrevStep = () => {
    if (currentStep > 0) {
      setCurrentStep(currentStep - 1);
    }
  };

  const handleFinishSetup = () => {
    onComplete();
    onClose();
  };

  const renderStepContent = () => {
    switch (currentStep) {
      case 0:
        return (
          <div className="space-y-5">
            <div className="space-y-1">
              <label className="text-xs font-medium text-zinc-400 ml-1">Event Name</label>
              <div className="relative">
                <FileText className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-zinc-500" />
                <input
                  type="text"
                  value={currentEvent.name}
                  onChange={(e) => updateCurrentEvent('name', e.target.value)}
                  className="w-full bg-white/5 border border-white/10 rounded-xl pl-10 pr-4 py-3 text-sm text-white focus:outline-none focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500 transition-all"
                  placeholder="The Grand Gala 2026"
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-1">
                <label className="text-xs font-medium text-zinc-400 ml-1">Event Type</label>
                <div className="relative">
                  <Sparkles className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-zinc-500" />
                  <select
                    value={currentEvent.eventType}
                    onChange={(e) => updateCurrentEvent('eventType', e.target.value)}
                    className="w-full bg-white/5 border border-white/10 rounded-xl pl-10 pr-4 py-3 text-sm text-white focus:outline-none focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500 transition-all appearance-none"
                  >
                    <option value="Wedding">Wedding</option>
                    <option value="Corporate">Corporate Event</option>
                    <option value="Gala">Gala</option>
                    <option value="Festival">Festival</option>
                    <option value="Private Event">Private Event</option>
                    <option value="Other">Other</option>
                  </select>
                </div>
              </div>

              <div className="space-y-1">
                <label className="text-xs font-medium text-zinc-400 ml-1">Event Date</label>
                <div className="relative">
                  <Calendar className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-zinc-500" />
                  <input
                    type="date"
                    value={currentEvent.date ? new Date(currentEvent.date).toISOString().split('T')[0] : ''}
                    onChange={(e) => updateCurrentEvent('date', e.target.value)}
                    className="w-full bg-white/5 border border-white/10 rounded-xl pl-10 pr-4 py-3 text-sm text-white focus:outline-none focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500 transition-all"
                  />
                </div>
              </div>
            </div>

            <div className="space-y-1">
              <label className="text-xs font-medium text-zinc-400 ml-1">Venue Location</label>
              <div className="relative">
                <MapPin className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-zinc-500" />
                <input
                  type="text"
                  value={currentEvent.location}
                  onChange={(e) => updateCurrentEvent('location', e.target.value)}
                  placeholder="Enter venue address..."
                  className="w-full bg-white/5 border border-white/10 rounded-xl pl-10 pr-4 py-3 text-sm text-white focus:outline-none focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500 transition-all"
                />
              </div>
            </div>
          </div>
        );

      case 1:
        return (
          <div className="space-y-5">
            <div className="space-y-1">
              <label className="text-xs font-medium text-zinc-400 ml-1">Client Name</label>
              <div className="relative">
                <Users className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-zinc-500" />
                <input
                  type="text"
                  value={currentEvent.clientName}
                  onChange={(e) => updateCurrentEvent('clientName', e.target.value)}
                  placeholder="Jane Doe"
                  className="w-full bg-white/5 border border-white/10 rounded-xl pl-10 pr-4 py-3 text-sm text-white focus:outline-none focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500 transition-all"
                />
              </div>
            </div>

            <div className="space-y-1">
              <label className="text-xs font-medium text-zinc-400 ml-1">Client Email</label>
              <div className="relative">
                <Mail className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-zinc-500" />
                <input
                  type="email"
                  value={currentEvent.clientEmail}
                  onChange={(e) => updateCurrentEvent('clientEmail', e.target.value)}
                  placeholder="jane@example.com"
                  className="w-full bg-white/5 border border-white/10 rounded-xl pl-10 pr-4 py-3 text-sm text-white focus:outline-none focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500 transition-all"
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-1">
                <label className="text-xs font-medium text-zinc-400 ml-1">Client Phone</label>
                <div className="relative">
                  <Phone className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-zinc-500" />
                  <input
                    type="tel"
                    value={currentEvent.clientPhone}
                    onChange={(e) => updateCurrentEvent('clientPhone', e.target.value)}
                    placeholder="(555) 000-0000"
                    className="w-full bg-white/5 border border-white/10 rounded-xl pl-10 pr-4 py-3 text-sm text-white focus:outline-none focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500 transition-all"
                  />
                </div>
              </div>
              <div className="space-y-1">
                <label className="text-xs font-medium text-zinc-400 ml-1">Company</label>
                <div className="relative">
                  <Briefcase className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-zinc-500" />
                  <input
                    type="text"
                    value={currentEvent.clientCompany || ''}
                    onChange={(e) => updateCurrentEvent('clientCompany', e.target.value)}
                    placeholder="Acme Corp"
                    className="w-full bg-white/5 border border-white/10 rounded-xl pl-10 pr-4 py-3 text-sm text-white focus:outline-none focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500 transition-all"
                  />
                </div>
              </div>
            </div>
          </div>
        );

      case 2:
        return (
          <div className="space-y-5">
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-1">
                <label className="text-xs font-medium text-zinc-400 ml-1">Estimated Budget</label>
                <div className="relative">
                  <DollarSign className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-zinc-500" />
                  <input
                    type="number"
                    value={currentEvent.budget}
                    onChange={(e) => updateCurrentEvent('budget', e.target.value)}
                    placeholder="50000"
                    className="w-full bg-white/5 border border-white/10 rounded-xl pl-10 pr-4 py-3 text-sm text-white focus:outline-none focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500 transition-all"
                  />
                </div>
              </div>
              <div className="space-y-1">
                <label className="text-xs font-medium text-zinc-400 ml-1">Guest Count</label>
                <div className="relative">
                  <Users className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-zinc-500" />
                  <input
                    type="number"
                    value={currentEvent.guestCount}
                    onChange={(e) => updateCurrentEvent('guestCount', e.target.value)}
                    placeholder="150"
                    className="w-full bg-white/5 border border-white/10 rounded-xl pl-10 pr-4 py-3 text-sm text-white focus:outline-none focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500 transition-all"
                  />
                </div>
              </div>
            </div>

            <div className="space-y-1">
              <label className="text-xs font-medium text-zinc-400 ml-1">Special Requirements</label>
              <textarea
                value={currentEvent.specialRequirements}
                onChange={(e) => updateCurrentEvent('specialRequirements', e.target.value)}
                rows={4}
                placeholder="Any dietary restrictions, accessibility needs, special requests..."
                className="w-full bg-white/5 border border-white/10 rounded-xl px-4 py-3 text-sm text-white focus:outline-none focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500 transition-all"
              />
            </div>
          </div>
        );

      case 3:
        return (
          <div className="space-y-6">
            <div className="p-4 bg-emerald-500/10 border border-emerald-500/20 rounded-xl flex items-start gap-3">
              <CheckCircle className="w-5 h-5 text-emerald-500 mt-0.5" />
              <div>
                <p className="text-sm font-medium text-emerald-400">Ready to Finalize</p>
                <p className="text-xs text-emerald-500/80">Review all details before creating the event record.</p>
              </div>
            </div>

            <div className="space-y-4 bg-white/5 border border-white/10 rounded-2xl p-6">
              <div className="flex justify-between items-start">
                <div>
                  <h4 className="text-xl font-bold text-white">{currentEvent.name}</h4>
                  <p className="text-sm text-indigo-400">{currentEvent.eventType} • {currentEvent.phase}</p>
                </div>
                <div className="text-right">
                  <p className="text-sm text-zinc-400">{toDateString(currentEvent.date)}</p>
                  <p className="text-sm text-zinc-400">{currentEvent.time}</p>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-6 pt-4 border-t border-white/5">
                <div>
                  <label className="text-[10px] uppercase tracking-wider font-bold text-zinc-500">Client</label>
                  <p className="text-sm text-zinc-200">{currentEvent.clientName}</p>
                  <p className="text-xs text-zinc-400">{currentEvent.clientEmail}</p>
                </div>
                <div>
                  <label className="text-[10px] uppercase tracking-wider font-bold text-zinc-500">Location</label>
                  <p className="text-sm text-zinc-200">{currentEvent.location || 'Not specified'}</p>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-6 pt-4 border-t border-white/5">
                <div>
                  <label className="text-[10px] uppercase tracking-wider font-bold text-zinc-500">Budget</label>
                  <p className="text-sm text-zinc-200">${parseInt(currentEvent.budget || '0').toLocaleString()}</p>
                </div>
                <div>
                  <label className="text-[10px] uppercase tracking-wider font-bold text-zinc-500">Guests</label>
                  <p className="text-sm text-zinc-200">{currentEvent.guestCount || '0'} expected</p>
                </div>
              </div>
            </div>
          </div>
        );

      default:
        return null;
    }
  };

  return (
    <div className="fixed inset-0 bg-black/80 backdrop-blur-xl flex items-center justify-center z-[110] p-4">
      <motion.div 
        initial={{ opacity: 0, scale: 0.95, y: 20 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        className="bg-[#0A0A0A] border border-white/10 rounded-[2rem] shadow-2xl w-full max-w-2xl overflow-hidden flex flex-col"
      >
        {/* Header */}
        <div className="px-8 py-6 border-b border-white/5 bg-gradient-to-br from-white/[0.02] to-transparent">
          <div className="flex items-center justify-between mb-6">
            <div className="flex items-center gap-4">
              <div className="w-12 h-12 bg-indigo-500/10 rounded-2xl flex items-center justify-center border border-indigo-500/20">
                <Sparkles className="w-6 h-6 text-indigo-400" />
              </div>
              <div>
                <h2 className="text-2xl font-bold text-white tracking-tight">Create New Event</h2>
                <div className="flex items-center gap-2 mt-0.5">
                  <span className="text-xs text-zinc-500 font-medium">Wizard Mode</span>
                  <div className="w-1 h-1 bg-zinc-700 rounded-full" />
                  <span className="text-xs text-indigo-400 font-bold">{steps[currentStep]}</span>
                </div>
              </div>
            </div>
            <button 
              onClick={onClose}
              className="w-10 h-10 bg-white/5 hover:bg-white/10 border border-white/10 rounded-xl flex items-center justify-center transition-all"
            >
              <X className="w-5 h-5 text-zinc-400" />
            </button>
          </div>

          {/* Progress Tabs */}
          <div className="flex gap-2">
            {steps.map((step, index) => (
              <div key={step} className="flex-1 space-y-2">
                <div className={`h-1.5 rounded-full transition-all duration-500 ${
                  index <= currentStep ? 'bg-indigo-500 shadow-[0_0_10px_rgba(99,102,241,0.5)]' : 'bg-white/5'
                }`} />
                <span className={`text-[10px] font-bold uppercase tracking-widest block text-center transition-colors ${
                  index === currentStep ? 'text-indigo-400' : 'text-zinc-600'
                }`}>
                  {step.split(' ')[0]}
                </span>
              </div>
            ))}
          </div>
        </div>

        {/* Content */}
        <div className="flex-1 overflow-y-auto px-8 py-8 min-h-[400px]">
          <AnimatePresence mode="wait">
            <motion.div
              key={currentStep}
              initial={{ opacity: 0, x: 10 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -10 }}
              transition={{ duration: 0.2 }}
            >
              {renderStepContent()}
            </motion.div>
          </AnimatePresence>
        </div>

        {/* Footer */}
        <div className="px-8 py-6 border-t border-white/5 bg-white/[0.01] flex items-center justify-between">
          <button
            onClick={handlePrevStep}
            disabled={currentStep === 0}
            className={`flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-bold transition-all ${
              currentStep === 0 ? 'opacity-0 pointer-events-none' : 'text-zinc-400 hover:text-white hover:bg-white/5'
            }`}
          >
            <ArrowLeft className="w-4 h-4" />
            Back
          </button>

          <div className="flex gap-3">
            {currentStep < steps.length - 1 ? (
              <button
                onClick={handleNextStep}
                className="flex items-center gap-2 px-6 py-3 bg-indigo-600 hover:bg-indigo-500 text-white rounded-xl text-sm font-bold transition-all shadow-xl shadow-indigo-500/20"
              >
                Continue
                <ArrowRight className="w-4 h-4" />
              </button>
            ) : (
              <button
                onClick={handleFinishSetup}
                className="flex items-center gap-2 px-8 py-3 bg-emerald-600 hover:bg-emerald-500 text-white rounded-xl text-sm font-bold transition-all shadow-xl shadow-emerald-500/20"
              >
                <CheckCircle className="w-5 h-5" />
                Finish Setup
              </button>
            )}
          </div>
        </div>
      </motion.div>
    </div>
  );
}