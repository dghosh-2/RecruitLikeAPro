'use client';

import { useEffect, useState, useCallback } from 'react';
import { useRouter } from 'next/navigation';
import { BriefcaseIcon, GraduationCapIcon, UsersIcon, FileSpreadsheetIcon, RefreshIcon, ExternalLinkIcon } from '@/components/icons';
import Sidebar from '@/components/Sidebar';
import type { User } from '@/lib/supabase';

type JobPreference = 'fulltime' | 'intern' | 'both';

export default function SettingsPage() {
  const router = useRouter();
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [syncing, setSyncing] = useState(false);

  const fetchUser = useCallback(async () => {
    const res = await fetch('/api/user');
    if (!res.ok) {
      router.push('/');
      return;
    }
    const data = await res.json();
    setUser(data);
    setLoading(false);
  }, [router]);

  useEffect(() => {
    fetchUser();
  }, [fetchUser]);

  const handlePreferenceChange = async (preference: JobPreference) => {
    if (!user) return;
    setSaving(true);

    await fetch('/api/user', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ job_type_preference: preference }),
    });

    setUser({ ...user, job_type_preference: preference });
    setSaving(false);
  };

  const handleCreateSheet = async () => {
    setSyncing(true);
    const res = await fetch('/api/sheets/sync', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ action: 'create' }),
    });

    if (res.ok) {
      const data = await res.json();
      setUser((prev) => prev ? { ...prev, spreadsheet_id: data.spreadsheetId } : null);
    }
    setSyncing(false);
  };

  const options = [
    {
      value: 'fulltime' as JobPreference,
      Icon: BriefcaseIcon,
      title: 'Full-Time Only',
      description: 'Show only permanent positions',
    },
    {
      value: 'intern' as JobPreference,
      Icon: GraduationCapIcon,
      title: 'Internships Only',
      description: 'Show only internship/co-op positions',
    },
    {
      value: 'both' as JobPreference,
      Icon: UsersIcon,
      title: 'Both',
      description: 'Show all job types',
    },
  ];

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center">
        <div className="animate-pulse-soft text-slate-500">Loading...</div>
      </div>
    );
  }

  return (
    <div className="flex min-h-screen">
      <Sidebar />

      <main className="flex-1 p-8">
        <div className="max-w-2xl mx-auto">
          <h1 className="text-2xl font-bold text-slate-900 mb-8">Settings</h1>

          <section className="bg-white rounded-xl border border-slate-200 p-6 mb-6">
            <h2 className="text-lg font-semibold text-slate-900 mb-4">Job Preferences</h2>
            <p className="text-slate-500 mb-4">
              Choose what type of positions you want to track
            </p>

            <div className="space-y-3">
              {options.map((option) => {
                const { Icon } = option;
                const isSelected = user?.job_type_preference === option.value;

                return (
                  <button
                    key={option.value}
                    onClick={() => handlePreferenceChange(option.value)}
                    disabled={saving}
                    className={`w-full p-4 rounded-xl border-2 transition-all text-left flex items-center gap-4 ${
                      isSelected
                        ? 'border-[#1e3a5f] bg-[#e8f0fe]'
                        : 'border-slate-200 hover:border-slate-300 bg-white'
                    }`}
                  >
                    <div
                      className={`w-10 h-10 rounded-lg flex items-center justify-center ${
                        isSelected ? 'bg-[#1e3a5f]' : 'bg-slate-100'
                      }`}
                    >
                      <Icon className={`w-5 h-5 ${isSelected ? 'text-white' : 'text-slate-500'}`} />
                    </div>
                    <div>
                      <div className={`font-medium ${isSelected ? 'text-[#1e3a5f]' : 'text-slate-900'}`}>
                        {option.title}
                      </div>
                      <div className="text-sm text-slate-500">{option.description}</div>
                    </div>
                  </button>
                );
              })}
            </div>
          </section>

          <section className="bg-white rounded-xl border border-slate-200 p-6">
            <h2 className="text-lg font-semibold text-slate-900 mb-4">Google Sheets</h2>
            <p className="text-slate-500 mb-4">
              Sync your job tracking data with Google Sheets
            </p>

            {user?.spreadsheet_id ? (
              <div className="flex items-center gap-4">
                <div className="flex-1 p-4 rounded-xl bg-green-50 border border-green-200">
                  <div className="flex items-center gap-2 text-green-700 font-medium">
                    <FileSpreadsheetIcon className="w-5 h-5" />
                    Spreadsheet connected
                  </div>
                  <p className="text-sm text-green-600 mt-1">
                    Your jobs are syncing to Google Sheets
                  </p>
                </div>
                <a
                  href={`https://docs.google.com/spreadsheets/d/${user.spreadsheet_id}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex items-center gap-2 px-4 py-3 rounded-xl bg-[#1e3a5f] text-white hover:bg-[#2d5a8a] transition-colors"
                >
                  <ExternalLinkIcon className="w-4 h-4" />
                  Open
                </a>
              </div>
            ) : (
              <button
                onClick={handleCreateSheet}
                disabled={syncing}
                className="flex items-center gap-2 px-6 py-3 rounded-xl bg-[#1e3a5f] text-white hover:bg-[#2d5a8a] transition-colors disabled:opacity-50"
              >
                {syncing ? (
                  <RefreshIcon className="w-4 h-4 animate-spin" />
                ) : (
                  <FileSpreadsheetIcon className="w-4 h-4" />
                )}
                {syncing ? 'Creating...' : 'Create Spreadsheet'}
              </button>
            )}
          </section>

          <section className="mt-6 p-4 rounded-xl bg-slate-50 border border-slate-200">
            <h3 className="text-sm font-medium text-slate-700">Account</h3>
            <p className="text-sm text-slate-500 mt-1">{user?.email}</p>
          </section>
        </div>
      </main>
    </div>
  );
}
