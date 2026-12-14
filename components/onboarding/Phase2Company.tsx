'use client';

import { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Building, Users, Briefcase, Globe, ArrowRight, ExternalLink } from 'lucide-react';
import { useRouter } from 'next/navigation';

export interface Phase2CompanyData {
  companyName: string;
  companySize: string;
  industry: string;
  isExistingCompany: string;
  hasWebsite: string;
  domainLink: string;
  buyDomain: string;
  freeAlias: string;
}

interface Phase2CompanyProps {
  onComplete: (data: Phase2CompanyData) => void;
}

export default function Phase2Company({ onComplete }: Phase2CompanyProps) {
  const router = useRouter();
  const [formData, setFormData] = useState({
    companyName: '',
    companySize: '1-5',
    industry: 'Event Coordinator',
    isExistingCompany: 'no',
    hasWebsite: 'no',
    domainLink: '',
    buyDomain: 'no',
    freeAlias: ''
  });

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
    const { name, value } = e.target;
    setFormData(prev => ({ ...prev, [name]: value }));
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onComplete(formData);
  };

  return (
    <div className="w-full max-w-2xl mx-auto bg-black/40 border border-white/10 rounded-2xl backdrop-blur-md shadow-2xl p-4 sm:p-8">
      <div className="mb-8 border-b border-white/10 pb-6">
        <h2 className="text-2xl font-bold text-white mb-2 flex items-center gap-3">
          <Building className="w-6 h-6 text-indigo-400" />
          Agency Setup
        </h2>
        <p className="text-zinc-400">Payment successful! Now let&apos;s set up your global agency profile.</p>
      </div>

      <form onSubmit={handleSubmit} className="space-y-8">
        {/* Basic Info */}
        <div className="space-y-4">
          <h3 className="text-lg font-medium text-white flex items-center gap-2">
            <Briefcase className="w-4 h-4 text-zinc-400" /> Basic Details
          </h3>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="space-y-2">
              <label className="text-sm font-medium text-zinc-400">Company Name *</label>
              <input required type="text" name="companyName" value={formData.companyName} onChange={handleChange} className="w-full bg-white/5 border border-white/10 rounded-lg px-4 py-2 text-zinc-200 focus:outline-none focus:border-indigo-500/50" />
            </div>
            <div className="space-y-2">
              <label className="text-sm font-medium text-zinc-400">Industry Classification *</label>
              <select required name="industry" value={formData.industry} onChange={handleChange} className="w-full bg-white/5 border border-white/10 rounded-lg px-4 py-2 text-zinc-200 focus:outline-none focus:border-indigo-500/50 appearance-none">
                <option className="bg-zinc-900" value="Event Coordinator">Event Coordinator/Planner</option>
                <option className="bg-zinc-900" value="DJ/Audio">DJ / Audio Services</option>
                <option className="bg-zinc-900" value="Photography">Photography / Videography</option>
                <option className="bg-zinc-900" value="Catering">Catering / Venue</option>
              </select>
            </div>
          </div>
          <div className="space-y-2">
            <label className="text-sm font-medium text-zinc-400">Company Size (Including yourself)</label>
            <select name="companySize" value={formData.companySize} onChange={handleChange} className="w-full bg-white/5 border border-white/10 rounded-lg px-4 py-2 text-zinc-200 focus:outline-none focus:border-indigo-500/50 appearance-none">
              <option className="bg-zinc-900" value="1">1 (Solo)</option>
              <option className="bg-zinc-900" value="2-5">2-5 Staff</option>
              <option className="bg-zinc-900" value="6-15">6-15 Staff</option>
              <option className="bg-zinc-900" value="16+">16+ Staff</option>
            </select>
          </div>
        </div>

        {/* Domain Logic Tree */}
        <div className="space-y-4 pt-4 border-t border-white/10">
          <h3 className="text-lg font-medium text-white flex items-center gap-2">
            <Globe className="w-4 h-4 text-zinc-400" /> Web Presence
          </h3>

          <div className="space-y-3">
            <label className="text-sm font-medium text-zinc-400">Is this an existing company?</label>
            <div className="flex flex-col sm:flex-row gap-3 sm:gap-4">
              <label className="flex items-center gap-2 cursor-pointer">
                <input type="radio" name="isExistingCompany" value="yes" checked={formData.isExistingCompany === 'yes'} onChange={handleChange} className="text-indigo-500 focus:ring-indigo-500/50 bg-black border-white/20" />
                <span className="text-zinc-300">Yes</span>
              </label>
              <label className="flex items-center gap-2 cursor-pointer">
                <input type="radio" name="isExistingCompany" value="no" checked={formData.isExistingCompany === 'no'} onChange={handleChange} className="text-indigo-500 focus:ring-indigo-500/50 bg-black border-white/20" />
                <span className="text-zinc-300">No, it&apos;s brand new</span>
              </label>
            </div>
          </div>

          <AnimatePresence mode="wait">
            {formData.isExistingCompany === 'yes' && (
              <motion.div initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: 'auto' }} exit={{ opacity: 0, height: 0 }} className="space-y-4">
                <div className="space-y-3">
                  <label className="text-sm font-medium text-zinc-400">Do you have a website/domain?</label>
                  <div className="flex gap-4">
                    <label className="flex items-center gap-2 cursor-pointer">
                      <input type="radio" name="hasWebsite" value="yes" checked={formData.hasWebsite === 'yes'} onChange={handleChange} className="text-indigo-500" />
                      <span className="text-zinc-300">Yes</span>
                    </label>
                    <label className="flex items-center gap-2 cursor-pointer">
                      <input type="radio" name="hasWebsite" value="no" checked={formData.hasWebsite === 'no'} onChange={handleChange} className="text-indigo-500" />
                      <span className="text-zinc-300">No</span>
                    </label>
                  </div>
                </div>

                {formData.hasWebsite === 'yes' && (
                  <div className="space-y-2">
                    <label className="text-sm font-medium text-zinc-400">Domain / Site Link</label>
                    <input type="url" name="domainLink" placeholder="https://www.yourdomain.com" value={formData.domainLink} onChange={handleChange} className="w-full bg-white/5 border border-white/10 rounded-lg px-4 py-2 text-zinc-200 focus:outline-none focus:border-indigo-500/50" />
                  </div>
                )}
              </motion.div>
            )}

            {(formData.isExistingCompany === 'no' || (formData.isExistingCompany === 'yes' && formData.hasWebsite === 'no')) && (
              <motion.div initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: 'auto' }} exit={{ opacity: 0, height: 0 }} className="space-y-4 bg-white/5 p-4 rounded-xl border border-white/10">
                <div className="space-y-3">
                  <label className="text-sm font-medium text-zinc-400">Would you like to purchase a custom domain through a trusted partner?</label>
                  <div className="flex flex-col sm:flex-row gap-3 sm:gap-4">
                    <label className="flex items-center gap-2 cursor-pointer">
                      <input type="radio" name="buyDomain" value="yes" checked={formData.buyDomain === 'yes'} onChange={handleChange} className="text-indigo-500" />
                      <span className="text-zinc-300">Yes, show recommendations</span>
                    </label>
                    <label className="flex items-center gap-2 cursor-pointer">
                      <input type="radio" name="buyDomain" value="no" checked={formData.buyDomain === 'no'} onChange={handleChange} className="text-indigo-500" />
                      <span className="text-zinc-300">No, I&apos;ll use a free upQue alias</span>
                    </label>
                  </div>
                </div>

                {formData.buyDomain === 'yes' ? (
                  <div className="bg-black/40 p-4 rounded-lg border border-white/5 space-y-2">
                    <p className="text-sm text-zinc-400 mb-2">Recommended Domain Registrars:</p>
                    <a href="#" className="flex items-center justify-between p-3 rounded-lg bg-white/5 hover:bg-white/10 transition-colors text-zinc-300 hover:text-white group">
                      <span>Google Domains / Squarespace</span>
                      <ExternalLink className="w-4 h-4 opacity-50 group-hover:opacity-100" />
                    </a>
                    <a href="#" className="flex items-center justify-between p-3 rounded-lg bg-white/5 hover:bg-white/10 transition-colors text-zinc-300 hover:text-white group">
                      <span>Namecheap</span>
                      <ExternalLink className="w-4 h-4 opacity-50 group-hover:opacity-100" />
                    </a>
                    <a href="#" className="flex items-center justify-between p-3 rounded-lg bg-white/5 hover:bg-white/10 transition-colors text-zinc-300 hover:text-white group">
                      <span>GoDaddy</span>
                      <ExternalLink className="w-4 h-4 opacity-50 group-hover:opacity-100" />
                    </a>
                  </div>
                ) : (
                  <div className="space-y-2">
                    <label className="text-sm font-medium text-zinc-400">Choose your free upQue alias</label>
                    <div className="flex">
                      <input type="text" name="freeAlias" placeholder="yourcompany" value={formData.freeAlias} onChange={handleChange} className="flex-1 bg-black/40 border border-white/10 rounded-l-lg px-4 py-2 text-zinc-200 focus:outline-none focus:border-indigo-500/50 text-right" />
                      <div className="bg-white/10 border border-l-0 border-white/10 rounded-r-lg px-4 py-2 text-zinc-400 flex items-center">
                        .upque.com
                      </div>
                    </div>
                    <p className="text-xs text-zinc-500 mt-1">You can always upgrade to a custom domain later.</p>
                  </div>
                )}
              </motion.div>
            )}
          </AnimatePresence>
        </div>

        <div className="flex justify-end pt-4 border-t border-white/10">
          <button 
            type="submit" 
            disabled={!formData.companyName}
            className="flex items-center gap-2 bg-indigo-600 hover:bg-indigo-500 disabled:opacity-50 disabled:hover:bg-indigo-600 text-white px-6 py-2.5 rounded-lg font-medium transition-colors shadow-lg shadow-indigo-500/20"
          >
            Complete Setup <ArrowRight className="w-4 h-4" />
          </button>
        </div>
      </form>
    </div>
  );
}
