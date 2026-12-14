'use client';

import { useState } from 'react';
import { motion } from 'framer-motion';
import { User, Mail, Phone, MapPin, Shield, ArrowRight } from 'lucide-react';

export interface Phase1ProfileData {
  firstName: string;
  lastName: string;
  displayName: string;
  pronouns: string;
  role: string;
  email: string;
  phone: string;
  zipCode: string;
  acceptedPrivacy: boolean;
}

interface Phase1ProfileProps {
  onComplete: (data: Phase1ProfileData) => void;
  defaultEmail?: string;
  defaultName?: string;
}

export default function Phase1Profile({ onComplete, defaultEmail = '', defaultName = '' }: Phase1ProfileProps) {
  const nameParts = defaultName.trim().split(/\s+/).filter(Boolean);
  const [formData, setFormData] = useState({
    firstName: nameParts[0] ?? '',
    lastName: nameParts.slice(1).join(' '),
    displayName: defaultName,
    pronouns: '',
    role: 'Owner',
    email: defaultEmail,
    phone: '',
    zipCode: '',
    acceptedPrivacy: false
  });

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
    const { name, value, type } = e.target;
    const checked = (e.target as HTMLInputElement).checked;
    setFormData(prev => ({
      ...prev,
      [name]: type === 'checkbox' ? checked : value
    }));
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.acceptedPrivacy) return;
    onComplete(formData);
  };

  return (
    <div className="w-full max-w-2xl mx-auto bg-black/40 border border-white/10 rounded-2xl overflow-hidden backdrop-blur-md shadow-2xl p-8">
      <div className="mb-8">
        <h2 className="text-2xl font-bold text-white mb-2">Create Your Profile</h2>
        <p className="text-zinc-400">Let&apos;s get started with your personal information before we set up your agency.</p>
      </div>

      <form onSubmit={handleSubmit} className="space-y-6">
        <div className="grid grid-cols-2 gap-4">
          <div className="space-y-2">
            <label className="text-sm font-medium text-zinc-400">First Name *</label>
            <input required type="text" name="firstName" value={formData.firstName} onChange={handleChange} className="w-full bg-white/5 border border-white/10 rounded-lg px-4 py-2 text-zinc-200 focus:outline-none focus:border-indigo-500/50" />
          </div>
          <div className="space-y-2">
            <label className="text-sm font-medium text-zinc-400">Last Name *</label>
            <input required type="text" name="lastName" value={formData.lastName} onChange={handleChange} className="w-full bg-white/5 border border-white/10 rounded-lg px-4 py-2 text-zinc-200 focus:outline-none focus:border-indigo-500/50" />
          </div>
        </div>

        <div className="grid grid-cols-2 gap-4">
          <div className="space-y-2">
            <label className="text-sm font-medium text-zinc-400">Display Name</label>
            <input type="text" name="displayName" value={formData.displayName} onChange={handleChange} placeholder="How you appear in-app" className="w-full bg-white/5 border border-white/10 rounded-lg px-4 py-2 text-zinc-200 focus:outline-none focus:border-indigo-500/50" />
          </div>
          <div className="space-y-2">
            <label className="text-sm font-medium text-zinc-400">Pronouns</label>
            <input type="text" name="pronouns" value={formData.pronouns} onChange={handleChange} placeholder="e.g. She/Her" className="w-full bg-white/5 border border-white/10 rounded-lg px-4 py-2 text-zinc-200 focus:outline-none focus:border-indigo-500/50" />
          </div>
        </div>

        <div className="space-y-2">
          <label className="text-sm font-medium text-zinc-400">Role *</label>
          <select name="role" value={formData.role} onChange={handleChange} className="w-full bg-white/5 border border-white/10 rounded-lg px-4 py-2 text-zinc-200 focus:outline-none focus:border-indigo-500/50 appearance-none">
            <option className="bg-zinc-900" value="Owner">Owner</option>
            <option className="bg-zinc-900" value="GM">General Manager (GM)</option>
            <option className="bg-zinc-900" value="Sole Proprietor">Sole Proprietor</option>
            <option className="bg-zinc-900" value="CEO">CEO</option>
          </select>
        </div>

        <hr className="border-white/10" />

        <div className="grid grid-cols-2 gap-4">
          <div className="space-y-2">
            <label className="text-sm font-medium text-zinc-400">Email Address *</label>
            <div className="relative">
              <Mail className="absolute left-3 top-2.5 h-5 w-5 text-zinc-500" />
              <input required type="email" name="email" value={formData.email} onChange={handleChange} className="w-full bg-white/5 border border-white/10 rounded-lg pl-10 pr-4 py-2 text-zinc-200 focus:outline-none focus:border-indigo-500/50" />
            </div>
          </div>
          <div className="space-y-2">
            <label className="text-sm font-medium text-zinc-400">Phone Number (Optional)</label>
            <div className="relative">
              <Phone className="absolute left-3 top-2.5 h-5 w-5 text-zinc-500" />
              <input type="tel" name="phone" value={formData.phone} onChange={handleChange} placeholder="For notifications" className="w-full bg-white/5 border border-white/10 rounded-lg pl-10 pr-4 py-2 text-zinc-200 focus:outline-none focus:border-indigo-500/50" />
            </div>
          </div>
        </div>

        <div className="space-y-2">
          <label className="text-sm font-medium text-zinc-400">Billing Zip Code *</label>
          <div className="relative">
            <MapPin className="absolute left-3 top-2.5 h-5 w-5 text-zinc-500" />
            <input required type="text" name="zipCode" value={formData.zipCode} onChange={handleChange} className="w-full bg-white/5 border border-white/10 rounded-lg pl-10 pr-4 py-2 text-zinc-200 focus:outline-none focus:border-indigo-500/50" />
          </div>
        </div>

        <div className="pt-4 border-t border-white/10">
          <label className="flex items-start gap-3 cursor-pointer">
            <div className="mt-1">
              <input 
                required
                type="checkbox" 
                name="acceptedPrivacy" 
                checked={formData.acceptedPrivacy} 
                onChange={handleChange}
                className="w-4 h-4 rounded border-white/20 bg-black/40 text-indigo-500 focus:ring-indigo-500/50" 
              />
            </div>
            <span className="text-sm text-zinc-400">
              I agree to the <a href="#" className="text-indigo-400 hover:underline">Privacy Policy</a> and understand that upQue will securely store my information.
            </span>
          </label>
        </div>

        <div className="flex justify-end pt-4">
          <button 
            type="submit" 
            disabled={!formData.acceptedPrivacy || !formData.firstName || !formData.lastName || !formData.email || !formData.zipCode}
            className="flex items-center gap-2 bg-indigo-600 hover:bg-indigo-500 disabled:opacity-50 disabled:hover:bg-indigo-600 text-white px-6 py-2.5 rounded-lg font-medium transition-colors"
          >
            Continue to Pricing <ArrowRight className="w-4 h-4" />
          </button>
        </div>
      </form>
    </div>
  );
}
