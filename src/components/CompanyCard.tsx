'use client';

import { useState } from 'react';
import { Building2Icon, ExternalLinkIcon, RefreshIcon, TrashIcon, ChevronDownIcon, ChevronUpIcon, ClockIcon } from '@/components/icons';
import { formatTimeAgo } from '@/lib/utils';
import type { Company, Job } from '@/lib/supabase';
import JobList from './JobList';

type CompanyWithJobs = Company & {
  industry?: { name: string } | null;
  jobs?: Job[];
};

type CompanyCardProps = {
  company: CompanyWithJobs;
  jobs: Job[];
  onScrape: (companyId: string) => Promise<void>;
  onDelete: (companyId: string) => Promise<void>;
  onJobUpdate: (jobId: string, updates: Partial<Job>) => Promise<void>;
  onSelectJob: (jobId: string) => Promise<void>;
  scraping: boolean;
};

export default function CompanyCard({
  company,
  jobs,
  onScrape,
  onDelete,
  onJobUpdate,
  onSelectJob,
  scraping,
}: CompanyCardProps) {
  const [expanded, setExpanded] = useState(false);
  const [deleting, setDeleting] = useState(false);

  const newJobsCount = jobs.filter((j) => j.is_new).length;

  const handleDelete = async () => {
    if (!confirm(`Delete ${company.name} and all its jobs?`)) return;
    setDeleting(true);
    await onDelete(company.id);
  };

  return (
    <div className="bg-white rounded-xl border border-slate-200 overflow-hidden">
      <div className="p-4">
        <div className="flex items-start justify-between">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-lg bg-[#e8f0fe] flex items-center justify-center">
              <Building2Icon className="w-5 h-5 text-[#1e3a5f]" />
            </div>
            <div>
              <h3 className="font-semibold text-slate-900">{company.name}</h3>
              <div className="flex items-center gap-2 mt-0.5">
                {company.industry && (
                  <span className="text-xs px-2 py-0.5 rounded-full bg-slate-100 text-slate-600">
                    {company.industry.name}
                  </span>
                )}
                {newJobsCount > 0 && (
                  <span className="text-xs px-2 py-0.5 rounded-full bg-green-100 text-green-700 font-medium">
                    {newJobsCount} new
                  </span>
                )}
              </div>
            </div>
          </div>

          <div className="flex items-center gap-1">
            <a
              href={company.careers_url}
              target="_blank"
              rel="noopener noreferrer"
              className="p-2 rounded-lg hover:bg-slate-100 transition-colors"
              title="Open careers page"
            >
              <ExternalLinkIcon className="w-4 h-4 text-slate-500" />
            </a>
            <button
              onClick={() => onScrape(company.id)}
              disabled={scraping}
              className="p-2 rounded-lg hover:bg-slate-100 transition-colors disabled:opacity-50"
              title="Scan for jobs"
            >
              <RefreshIcon className={`w-4 h-4 text-slate-500 ${scraping ? 'animate-spin' : ''}`} />
            </button>
            <button
              onClick={handleDelete}
              disabled={deleting}
              className="p-2 rounded-lg hover:bg-red-50 transition-colors"
              title="Delete company"
            >
              <TrashIcon className="w-4 h-4 text-slate-500 hover:text-red-500" />
            </button>
          </div>
        </div>

        {company.last_scanned_at && (
          <div className="mt-3 flex items-center gap-1 text-xs text-slate-500">
            <ClockIcon className="w-3 h-3" />
            Scanned {formatTimeAgo(company.last_scanned_at)}
          </div>
        )}

        {jobs.length > 0 && (
          <button
            onClick={() => setExpanded(!expanded)}
            className="mt-3 flex items-center gap-1 text-sm text-[#1e3a5f] font-medium hover:underline"
          >
            {expanded ? (
              <>
                <ChevronUpIcon className="w-4 h-4" />
                Hide {jobs.length} jobs
              </>
            ) : (
              <>
                <ChevronDownIcon className="w-4 h-4" />
                Show {jobs.length} jobs
              </>
            )}
          </button>
        )}
      </div>

      {expanded && jobs.length > 0 && (
        <div className="border-t border-slate-100">
          <JobList jobs={jobs} onUpdate={onJobUpdate} onSelect={onSelectJob} />
        </div>
      )}
    </div>
  );
}
