'use client';

import { useState } from 'react';
import { ExternalLinkIcon, CheckIcon, SparklesIcon, BriefcaseIcon, GraduationCapIcon, HelpCircleIcon } from '@/components/icons';
import type { Job } from '@/lib/supabase';

type JobListProps = {
  jobs: Job[];
  onUpdate: (jobId: string, updates: Partial<Job>) => Promise<void>;
  onSelect: (jobId: string) => Promise<void>;
};

const STATUS_OPTIONS = [
  { value: 'not_applied', label: 'Not Applied', color: 'bg-slate-100 text-slate-600' },
  { value: 'applied', label: 'Applied', color: 'bg-blue-100 text-blue-700' },
  { value: 'interviewing', label: 'Interviewing', color: 'bg-yellow-100 text-yellow-700' },
  { value: 'rejected', label: 'Rejected', color: 'bg-red-100 text-red-700' },
  { value: 'offer', label: 'Offer', color: 'bg-green-100 text-green-700' },
  { value: 'accepted', label: 'Accepted', color: 'bg-emerald-100 text-emerald-700' },
  { value: 'declined', label: 'Declined', color: 'bg-slate-100 text-slate-600' },
];

const TYPE_ICONS = {
  fulltime: BriefcaseIcon,
  intern: GraduationCapIcon,
  unknown: HelpCircleIcon,
};

export default function JobList({ jobs, onUpdate, onSelect }: JobListProps) {
  const [editingNotes, setEditingNotes] = useState<string | null>(null);
  const [notesValue, setNotesValue] = useState('');

  const handleStatusChange = async (jobId: string, status: string) => {
    await onUpdate(jobId, { application_status: status as Job['application_status'] });
  };

  const handleMarkSeen = async (jobId: string) => {
    await onUpdate(jobId, { is_new: false });
  };

  const handleNotesBlur = async (jobId: string) => {
    await onUpdate(jobId, { notes: notesValue });
    setEditingNotes(null);
  };

  return (
    <div className="divide-y divide-slate-100 max-h-96 overflow-y-auto scrollbar-thin">
      {jobs.map((job) => {
        const TypeIcon = TYPE_ICONS[job.job_type];
        const statusOption = STATUS_OPTIONS.find((s) => s.value === job.application_status);

        return (
          <div
            key={job.id}
            className={`p-4 hover:bg-slate-50 transition-colors ${job.is_new ? 'bg-green-50/50' : ''}`}
          >
            <div className="flex items-start justify-between gap-4">
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-2">
                  {job.is_new && (
                    <span className="flex items-center gap-1 text-xs px-2 py-0.5 rounded-full bg-green-100 text-green-700 font-medium">
                      <SparklesIcon className="w-3 h-3" />
                      New
                    </span>
                  )}
                  <TypeIcon className="w-4 h-4 text-slate-400 flex-shrink-0" />
                  <h4 className="font-medium text-slate-900 truncate">{job.title}</h4>
                </div>

                {job.url && (
                  <a
                    href={job.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 mt-1 text-xs text-[#1e3a5f] hover:underline"
                  >
                    <ExternalLinkIcon className="w-3 h-3" />
                    View posting
                  </a>
                )}

                <div className="mt-2 flex flex-wrap items-center gap-2">
                  <select
                    value={job.application_status}
                    onChange={(e) => handleStatusChange(job.id, e.target.value)}
                    className={`text-xs px-2 py-1 rounded-lg border-0 cursor-pointer ${statusOption?.color}`}
                  >
                    {STATUS_OPTIONS.map((opt) => (
                      <option key={opt.value} value={opt.value}>
                        {opt.label}
                      </option>
                    ))}
                  </select>

                  {job.is_new && (
                    <button
                      onClick={() => handleMarkSeen(job.id)}
                      className="text-xs px-2 py-1 rounded-lg bg-slate-100 text-slate-600 hover:bg-slate-200 transition-colors"
                    >
                      Mark as seen
                    </button>
                  )}

                  {!job.is_selected && (
                    <button
                      onClick={() => onSelect(job.id)}
                      className="text-xs px-2 py-1 rounded-lg bg-[#e8f0fe] text-[#1e3a5f] hover:bg-[#d4e4fc] transition-colors flex items-center gap-1"
                    >
                      <CheckIcon className="w-3 h-3" />
                      Add to Sheet
                    </button>
                  )}

                  {job.is_selected && (
                    <span className="text-xs px-2 py-1 rounded-lg bg-green-100 text-green-700 flex items-center gap-1">
                      <CheckIcon className="w-3 h-3" />
                      In Sheet
                    </span>
                  )}
                </div>

                {editingNotes === job.id ? (
                  <textarea
                    value={notesValue}
                    onChange={(e) => setNotesValue(e.target.value)}
                    onBlur={() => handleNotesBlur(job.id)}
                    autoFocus
                    placeholder="Add notes..."
                    className="mt-2 w-full text-sm p-2 rounded-lg border border-slate-200 focus:border-[#1e3a5f] outline-none resize-none"
                    rows={2}
                  />
                ) : (
                  <button
                    onClick={() => {
                      setEditingNotes(job.id);
                      setNotesValue(job.notes || '');
                    }}
                    className="mt-2 text-xs text-slate-500 hover:text-slate-700"
                  >
                    {job.notes || 'Add notes...'}
                  </button>
                )}
              </div>
            </div>
          </div>
        );
      })}
    </div>
  );
}
