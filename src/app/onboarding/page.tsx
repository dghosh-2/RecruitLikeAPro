'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { BriefcaseIcon, GraduationCapIcon, UsersIcon } from '@/components/icons';

type JobPreference = 'fulltime' | 'intern' | 'both';

export default function OnboardingPage() {
  const router = useRouter();
  const [preference, setPreference] = useState<JobPreference | null>(null);
  const [loading, setLoading] = useState(false);

  const handleContinue = async () => {
    if (!preference) return;

    setLoading(true);
    try {
      await fetch('/api/user', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          job_type_preference: preference,
          onboarding_complete: true,
        }),
      });

      await fetch('/api/sheets/sync', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'create' }),
      });

      router.push('/dashboard');
    } catch (error) {
      console.error('Onboarding error:', error);
      setLoading(false);
    }
  };

  const options = [
    {
      value: 'fulltime' as JobPreference,
      Icon: BriefcaseIcon,
      title: 'Full-Time Roles',
      description: 'Looking for permanent positions',
    },
    {
      value: 'intern' as JobPreference,
      Icon: GraduationCapIcon,
      title: 'Internships',
      description: 'Looking for internship or co-op positions',
    },
    {
      value: 'both' as JobPreference,
      Icon: UsersIcon,
      title: 'Both',
      description: 'Open to all opportunities',
    },
  ];

  return (
    <div className="min-h-screen bg-white flex items-center justify-center p-6">
      <div className="max-w-lg w-full">
        <div className="text-center mb-10">
          <div className="w-16 h-16 rounded-2xl bg-[#1e3a5f] flex items-center justify-center mx-auto mb-6">
            <BriefcaseIcon className="w-8 h-8 text-white" />
          </div>
          <h1 className="text-3xl font-bold text-slate-900">Welcome to JobTracker</h1>
          <p className="mt-3 text-slate-600">What type of positions are you looking for?</p>
        </div>

        <div className="space-y-3">
          {options.map((option) => {
            const { Icon } = option;
            const isSelected = preference === option.value;

            return (
              <button
                key={option.value}
                onClick={() => setPreference(option.value)}
                className={`w-full p-4 rounded-xl border-2 transition-all text-left flex items-center gap-4 ${
                  isSelected
                    ? 'border-[#1e3a5f] bg-[#e8f0fe]'
                    : 'border-slate-200 hover:border-slate-300 bg-white'
                }`}
              >
                <div
                  className={`w-12 h-12 rounded-xl flex items-center justify-center ${
                    isSelected ? 'bg-[#1e3a5f]' : 'bg-slate-100'
                  }`}
                >
                  <Icon className={`w-6 h-6 ${isSelected ? 'text-white' : 'text-slate-500'}`} />
                </div>
                <div>
                  <div className={`font-semibold ${isSelected ? 'text-[#1e3a5f]' : 'text-slate-900'}`}>
                    {option.title}
                  </div>
                  <div className="text-sm text-slate-500">{option.description}</div>
                </div>
              </button>
            );
          })}
        </div>

        <button
          onClick={handleContinue}
          disabled={!preference || loading}
          className={`w-full mt-8 py-4 rounded-xl font-medium transition-all ${
            preference && !loading
              ? 'bg-[#1e3a5f] text-white hover:bg-[#2d5a8a]'
              : 'bg-slate-100 text-slate-400 cursor-not-allowed'
          }`}
        >
          {loading ? 'Setting up...' : 'Continue'}
        </button>
      </div>
    </div>
  );
}
