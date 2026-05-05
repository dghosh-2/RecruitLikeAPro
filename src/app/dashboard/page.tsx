'use client';

import { useEffect, useState, useCallback } from 'react';
import { useRouter } from 'next/navigation';
import { PlusIcon, RefreshIcon, FileSpreadsheetIcon } from '@/components/icons';
import Sidebar from '@/components/Sidebar';
import IndustryTabs from '@/components/IndustryTabs';
import CompanyCard from '@/components/CompanyCard';
import AddCompanyModal from '@/components/AddCompanyModal';
import NewJobsBanner from '@/components/NewJobsBanner';
import type { User, Industry, Company, Job } from '@/lib/supabase';

type CompanyWithIndustry = Company & { industry?: { name: string } | null };
type JobWithCompany = Job & { company: CompanyWithIndustry };

export default function DashboardPage() {
  const router = useRouter();
  const [user, setUser] = useState<User | null>(null);
  const [industries, setIndustries] = useState<Industry[]>([]);
  const [companies, setCompanies] = useState<CompanyWithIndustry[]>([]);
  const [jobs, setJobs] = useState<JobWithCompany[]>([]);
  const [selectedIndustry, setSelectedIndustry] = useState<string | null>(null);
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [scrapingCompany, setScrapingCompany] = useState<string | null>(null);
  const [showNewJobs, setShowNewJobs] = useState(true);
  const [loading, setLoading] = useState(true);
  const [scanningAll, setScanningAll] = useState(false);

  const fetchData = useCallback(async () => {
    try {
      const [userRes, industriesRes, companiesRes, jobsRes] = await Promise.all([
        fetch('/api/user'),
        fetch('/api/industries'),
        fetch('/api/companies'),
        fetch('/api/jobs'),
      ]);

      if (!userRes.ok) {
        router.push('/');
        return;
      }

      const userData = await userRes.json();
      if (!userData.onboarding_complete) {
        router.push('/onboarding');
        return;
      }

      setUser(userData);
      setIndustries(await industriesRes.json());
      setCompanies(await companiesRes.json());
      setJobs(await jobsRes.json());
    } catch (error) {
      console.error('Error fetching data:', error);
    } finally {
      setLoading(false);
    }
  }, [router]);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  const handleAddCompany = async (data: {
    name: string;
    careers_url: string;
    industry_id: string | null;
  }) => {
    const res = await fetch('/api/companies', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(data),
    });

    if (res.ok) {
      const company = await res.json();
      setCompanies((prev) => [company, ...prev]);

      if (user?.spreadsheet_id && data.industry_id) {
        await fetch('/api/sheets/sync', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ action: 'syncCompany', companyId: company.id }),
        });
      }
    }
  };

  const handleScrape = async (companyId: string) => {
    setScrapingCompany(companyId);
    try {
      const res = await fetch('/api/scrape', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ companyId }),
      });

      if (res.ok) {
        const result = await res.json();
        console.log('Scrape result:', result);
        await fetchData();
      }
    } catch (error) {
      console.error('Scrape error:', error);
    } finally {
      setScrapingCompany(null);
    }
  };

  const handleScanAll = async () => {
    setScanningAll(true);
    for (const company of filteredCompanies) {
      await handleScrape(company.id);
    }
    setScanningAll(false);
  };

  const handleDeleteCompany = async (companyId: string) => {
    const res = await fetch(`/api/companies?id=${companyId}`, { method: 'DELETE' });
    if (res.ok) {
      setCompanies((prev) => prev.filter((c) => c.id !== companyId));
      setJobs((prev) => prev.filter((j) => j.company_id !== companyId));
    }
  };

  const handleAddIndustry = async (name: string) => {
    const res = await fetch('/api/industries', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name }),
    });

    if (res.ok) {
      const industry = await res.json();
      setIndustries((prev) => [...prev, industry]);

      if (user?.spreadsheet_id) {
        await fetch('/api/sheets/sync', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ action: 'ensureTab', industryId: industry.id }),
        });
      }
    }
  };

  const handleDeleteIndustry = async (industryId: string) => {
    const res = await fetch(`/api/industries?id=${industryId}`, { method: 'DELETE' });
    if (res.ok) {
      setIndustries((prev) => prev.filter((i) => i.id !== industryId));
    }
  };

  const handleJobUpdate = async (jobId: string, updates: Partial<Job>) => {
    const res = await fetch('/api/jobs', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ id: jobId, ...updates }),
    });

    if (res.ok) {
      const updatedJob = await res.json();
      setJobs((prev) =>
        prev.map((j) => (j.id === jobId ? { ...j, ...updatedJob } : j))
      );

      const job = jobs.find((j) => j.id === jobId);
      if (job?.is_selected && user?.spreadsheet_id) {
        await fetch('/api/sheets/sync', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ action: 'updateJob', jobId, updates }),
        });
      }
    }
  };

  const handleSelectJob = async (jobId: string) => {
    if (!user?.spreadsheet_id) return;

    const res = await fetch('/api/sheets/sync', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ action: 'syncJob', jobId }),
    });

    if (res.ok) {
      setJobs((prev) =>
        prev.map((j) => (j.id === jobId ? { ...j, is_selected: true } : j))
      );
    }
  };

  const filteredCompanies = selectedIndustry
    ? companies.filter((c) => c.industry_id === selectedIndustry)
    : companies;

  const newJobs = jobs.filter((j) => j.is_new);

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
        <div className="max-w-5xl mx-auto">
          <div className="flex items-center justify-between mb-8">
            <div>
              <h1 className="text-2xl font-bold text-slate-900">Dashboard</h1>
              <p className="text-slate-500 mt-1">
                Tracking {companies.length} companies, {jobs.length} jobs
              </p>
            </div>

            <div className="flex items-center gap-3">
              {user?.spreadsheet_id && (
                <a
                  href={`https://docs.google.com/spreadsheets/d/${user.spreadsheet_id}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex items-center gap-2 px-4 py-2 rounded-xl border border-slate-200 text-slate-600 hover:bg-slate-50 transition-colors"
                >
                  <FileSpreadsheetIcon className="w-4 h-4" />
                  Open Sheet
                </a>
              )}
              <button
                onClick={handleScanAll}
                disabled={scanningAll || filteredCompanies.length === 0}
                className="flex items-center gap-2 px-4 py-2 rounded-xl border border-slate-200 text-slate-600 hover:bg-slate-50 transition-colors disabled:opacity-50"
              >
                <RefreshIcon className={`w-4 h-4 ${scanningAll ? 'animate-spin' : ''}`} />
                Scan All
              </button>
              <button
                onClick={() => setIsAddModalOpen(true)}
                className="flex items-center gap-2 px-4 py-2 rounded-xl bg-[#1e3a5f] text-white hover:bg-[#2d5a8a] transition-colors"
              >
                <PlusIcon className="w-4 h-4" />
                Add Company
              </button>
            </div>
          </div>

          {showNewJobs && newJobs.length > 0 && (
            <div className="mb-6">
              <NewJobsBanner
                jobs={newJobs}
                onViewAll={() => {
                  setSelectedIndustry(null);
                }}
                onDismiss={() => setShowNewJobs(false)}
              />
            </div>
          )}

          <div className="mb-6">
            <IndustryTabs
              industries={industries}
              selectedIndustry={selectedIndustry}
              onSelect={setSelectedIndustry}
              onAdd={handleAddIndustry}
              onDelete={handleDeleteIndustry}
            />
          </div>

          {filteredCompanies.length === 0 ? (
            <div className="text-center py-16">
              <div className="w-16 h-16 rounded-2xl bg-slate-100 flex items-center justify-center mx-auto mb-4">
                <PlusIcon className="w-8 h-8 text-slate-400" />
              </div>
              <h3 className="text-lg font-medium text-slate-900">No companies yet</h3>
              <p className="text-slate-500 mt-1">Add a company to start tracking job openings</p>
              <button
                onClick={() => setIsAddModalOpen(true)}
                className="mt-4 px-6 py-2 rounded-xl bg-[#1e3a5f] text-white hover:bg-[#2d5a8a] transition-colors"
              >
                Add Company
              </button>
            </div>
          ) : (
            <div className="grid gap-4">
              {filteredCompanies.map((company) => (
                <CompanyCard
                  key={company.id}
                  company={company}
                  jobs={jobs.filter((j) => j.company_id === company.id)}
                  onScrape={handleScrape}
                  onDelete={handleDeleteCompany}
                  onJobUpdate={handleJobUpdate}
                  onSelectJob={handleSelectJob}
                  scraping={scrapingCompany === company.id}
                />
              ))}
            </div>
          )}
        </div>
      </main>

      <AddCompanyModal
        isOpen={isAddModalOpen}
        onClose={() => setIsAddModalOpen(false)}
        onAdd={handleAddCompany}
        industries={industries}
      />
    </div>
  );
}
