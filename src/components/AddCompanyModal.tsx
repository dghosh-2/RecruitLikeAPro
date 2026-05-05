'use client';

import { useState } from 'react';
import { XIcon, Building2Icon, LinkIcon, FolderOpenIcon } from '@/components/icons';
import type { Industry } from '@/lib/supabase';

type AddCompanyModalProps = {
  isOpen: boolean;
  onClose: () => void;
  onAdd: (company: { name: string; careers_url: string; industry_id: string | null }) => Promise<void>;
  industries: Industry[];
};

export default function AddCompanyModal({ isOpen, onClose, onAdd, industries }: AddCompanyModalProps) {
  const [name, setName] = useState('');
  const [careersUrl, setCareersUrl] = useState('');
  const [industryId, setIndustryId] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  if (!isOpen) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    if (!name.trim()) {
      setError('Company name is required');
      return;
    }

    if (!careersUrl.trim()) {
      setError('Careers URL is required');
      return;
    }

    try {
      new URL(careersUrl);
    } catch {
      setError('Please enter a valid URL');
      return;
    }

    setLoading(true);
    try {
      await onAdd({
        name: name.trim(),
        careers_url: careersUrl.trim(),
        industry_id: industryId,
      });
      setName('');
      setCareersUrl('');
      setIndustryId(null);
      onClose();
    } catch {
      setError('Failed to add company');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center">
      <div className="absolute inset-0 bg-black/50" onClick={onClose} />
      <div className="relative bg-white rounded-2xl shadow-xl w-full max-w-md mx-4 animate-fadeIn">
        <div className="flex items-center justify-between p-6 border-b border-slate-100">
          <h2 className="text-xl font-semibold text-slate-900">Add Company</h2>
          <button
            onClick={onClose}
            className="p-2 rounded-lg hover:bg-slate-100 transition-colors"
          >
            <XIcon className="w-5 h-5 text-slate-500" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-4">
          {error && (
            <div className="p-3 rounded-lg bg-red-50 text-red-600 text-sm">{error}</div>
          )}

          <div>
            <label className="block text-sm font-medium text-slate-700 mb-2">
              <span className="flex items-center gap-2">
                <Building2Icon className="w-4 h-4" />
                Company Name
              </span>
            </label>
            <input
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="e.g., Google"
              className="w-full px-4 py-3 rounded-xl border border-slate-200 focus:border-[#1e3a5f] focus:ring-2 focus:ring-[#1e3a5f]/10 outline-none transition-all"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-slate-700 mb-2">
              <span className="flex items-center gap-2">
                <LinkIcon className="w-4 h-4" />
                Careers Page URL
              </span>
            </label>
            <input
              type="url"
              value={careersUrl}
              onChange={(e) => setCareersUrl(e.target.value)}
              placeholder="https://careers.google.com/jobs"
              className="w-full px-4 py-3 rounded-xl border border-slate-200 focus:border-[#1e3a5f] focus:ring-2 focus:ring-[#1e3a5f]/10 outline-none transition-all"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-slate-700 mb-2">
              <span className="flex items-center gap-2">
                <FolderOpenIcon className="w-4 h-4" />
                Industry (Optional)
              </span>
            </label>
            <select
              value={industryId || ''}
              onChange={(e) => setIndustryId(e.target.value || null)}
              className="w-full px-4 py-3 rounded-xl border border-slate-200 focus:border-[#1e3a5f] focus:ring-2 focus:ring-[#1e3a5f]/10 outline-none transition-all"
            >
              <option value="">No industry</option>
              {industries.map((industry) => (
                <option key={industry.id} value={industry.id}>
                  {industry.name}
                </option>
              ))}
            </select>
          </div>

          <div className="flex gap-3 pt-4">
            <button
              type="button"
              onClick={onClose}
              className="flex-1 py-3 rounded-xl border border-slate-200 text-slate-600 font-medium hover:bg-slate-50 transition-colors"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={loading}
              className="flex-1 py-3 rounded-xl bg-[#1e3a5f] text-white font-medium hover:bg-[#2d5a8a] transition-colors disabled:opacity-50"
            >
              {loading ? 'Adding...' : 'Add Company'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
