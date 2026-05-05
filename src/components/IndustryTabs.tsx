'use client';

import { useState } from 'react';
import { PlusIcon, XIcon, FolderOpenIcon } from '@/components/icons';
import type { Industry } from '@/lib/supabase';

type IndustryTabsProps = {
  industries: Industry[];
  selectedIndustry: string | null;
  onSelect: (industryId: string | null) => void;
  onAdd: (name: string) => Promise<void>;
  onDelete: (industryId: string) => Promise<void>;
};

export default function IndustryTabs({
  industries,
  selectedIndustry,
  onSelect,
  onAdd,
  onDelete,
}: IndustryTabsProps) {
  const [isAdding, setIsAdding] = useState(false);
  const [newName, setNewName] = useState('');

  const handleAdd = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newName.trim()) return;

    await onAdd(newName.trim());
    setNewName('');
    setIsAdding(false);
  };

  const handleDelete = async (e: React.MouseEvent, industryId: string) => {
    e.stopPropagation();
    if (!confirm('Delete this industry? Companies will be moved to "All".')) return;
    await onDelete(industryId);
    if (selectedIndustry === industryId) {
      onSelect(null);
    }
  };

  return (
    <div className="flex items-center gap-2 overflow-x-auto pb-2 scrollbar-thin">
      <button
        onClick={() => onSelect(null)}
        className={`flex items-center gap-2 px-4 py-2 rounded-lg font-medium text-sm whitespace-nowrap transition-colors ${
          selectedIndustry === null
            ? 'bg-[#1e3a5f] text-white'
            : 'bg-white border border-slate-200 text-slate-600 hover:bg-slate-50'
        }`}
      >
        <FolderOpenIcon className="w-4 h-4" />
        All
      </button>

      {industries.map((industry) => (
        <button
          key={industry.id}
          onClick={() => onSelect(industry.id)}
          className={`group flex items-center gap-2 px-4 py-2 rounded-lg font-medium text-sm whitespace-nowrap transition-colors ${
            selectedIndustry === industry.id
              ? 'bg-[#1e3a5f] text-white'
              : 'bg-white border border-slate-200 text-slate-600 hover:bg-slate-50'
          }`}
        >
          {industry.name}
          <button
            onClick={(e) => handleDelete(e, industry.id)}
            className={`p-0.5 rounded opacity-0 group-hover:opacity-100 transition-opacity ${
              selectedIndustry === industry.id
                ? 'hover:bg-white/20'
                : 'hover:bg-slate-200'
            }`}
          >
            <XIcon className="w-3 h-3" />
          </button>
        </button>
      ))}

      {isAdding ? (
        <form onSubmit={handleAdd} className="flex items-center gap-2">
          <input
            type="text"
            value={newName}
            onChange={(e) => setNewName(e.target.value)}
            placeholder="Industry name"
            autoFocus
            className="px-3 py-2 text-sm rounded-lg border border-slate-200 focus:border-[#1e3a5f] outline-none w-32"
          />
          <button
            type="submit"
            className="p-2 rounded-lg bg-[#1e3a5f] text-white hover:bg-[#2d5a8a]"
          >
            <PlusIcon className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={() => {
              setIsAdding(false);
              setNewName('');
            }}
            className="p-2 rounded-lg border border-slate-200 text-slate-500 hover:bg-slate-50"
          >
            <XIcon className="w-4 h-4" />
          </button>
        </form>
      ) : (
        <button
          onClick={() => setIsAdding(true)}
          className="flex items-center gap-2 px-4 py-2 rounded-lg border border-dashed border-slate-300 text-slate-500 hover:border-[#1e3a5f] hover:text-[#1e3a5f] text-sm transition-colors"
        >
          <PlusIcon className="w-4 h-4" />
          Add Industry
        </button>
      )}
    </div>
  );
}
