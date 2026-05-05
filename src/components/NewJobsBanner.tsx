'use client';

import { SparklesIcon, ChevronRightIcon, XIcon } from '@/components/icons';
import type { Job, Company } from '@/lib/supabase';

type JobWithCompany = Job & { company: Company };

type NewJobsBannerProps = {
  jobs: JobWithCompany[];
  onViewAll: () => void;
  onDismiss: () => void;
};

export default function NewJobsBanner({ jobs, onViewAll, onDismiss }: NewJobsBannerProps) {
  if (jobs.length === 0) return null;

  const companyCounts = jobs.reduce((acc, job) => {
    acc[job.company.name] = (acc[job.company.name] || 0) + 1;
    return acc;
  }, {} as Record<string, number>);

  const topCompanies = Object.entries(companyCounts)
    .sort((a, b) => b[1] - a[1])
    .slice(0, 3);

  return (
    <div className="bg-gradient-to-r from-green-500 to-emerald-600 rounded-xl p-4 text-white animate-fadeIn">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-lg bg-white/20 flex items-center justify-center">
            <SparklesIcon className="w-5 h-5" />
          </div>
          <div>
            <h3 className="font-semibold">
              {jobs.length} new job{jobs.length !== 1 ? 's' : ''} found!
            </h3>
            <p className="text-sm text-white/80">
              {topCompanies.map(([name, count], i) => (
                <span key={name}>
                  {name} ({count}){i < topCompanies.length - 1 ? ', ' : ''}
                </span>
              ))}
              {Object.keys(companyCounts).length > 3 && ' and more...'}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={onViewAll}
            className="flex items-center gap-1 px-4 py-2 rounded-lg bg-white/20 hover:bg-white/30 transition-colors text-sm font-medium"
          >
            View all
            <ChevronRightIcon className="w-4 h-4" />
          </button>
          <button
            onClick={onDismiss}
            className="p-2 rounded-lg hover:bg-white/20 transition-colors"
          >
            <XIcon className="w-4 h-4" />
          </button>
        </div>
      </div>
    </div>
  );
}
