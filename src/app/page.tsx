import { auth, signIn } from '@/lib/auth';
import { redirect } from 'next/navigation';
import { BriefcaseIcon, BarChart3Icon, FileSpreadsheetIcon, ZapIcon, GoogleIcon } from '@/components/icons';

export default async function Home() {
  const session = await auth();

  if (session) {
    redirect('/dashboard');
  }

  return (
    <div className="min-h-screen bg-white">
      <nav className="border-b border-slate-100">
        <div className="mx-auto max-w-6xl px-6 py-4 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-lg bg-[#1e3a5f] flex items-center justify-center">
              <BriefcaseIcon className="w-4 h-4 text-white" />
            </div>
            <span className="font-semibold text-lg text-slate-900">JobTracker</span>
          </div>
          <form
            action={async () => {
              'use server';
              await signIn('google');
            }}
          >
            <button
              type="submit"
              className="px-4 py-2 text-sm font-medium text-[#1e3a5f] hover:bg-slate-50 rounded-lg transition-colors"
            >
              Sign In
            </button>
          </form>
        </div>
      </nav>

      <main className="mx-auto max-w-6xl px-6 py-20">
        <div className="text-center max-w-3xl mx-auto">
          <h1 className="text-5xl font-bold text-slate-900 tracking-tight">
            Never miss a job opening
            <span className="text-[#1e3a5f]"> again</span>
          </h1>
          <p className="mt-6 text-xl text-slate-600 leading-relaxed">
            Track career pages from your target companies. Get notified when new positions open up.
            Manage your applications in one place.
          </p>
          <form
            action={async () => {
              'use server';
              await signIn('google');
            }}
            className="mt-10"
          >
            <button
              type="submit"
              className="inline-flex items-center gap-2 px-8 py-4 bg-[#1e3a5f] text-white font-medium rounded-xl hover:bg-[#2d5a8a] transition-colors shadow-lg shadow-[#1e3a5f]/20"
            >
              <GoogleIcon className="w-5 h-5" />
              Continue with Google
            </button>
          </form>
        </div>

        <div className="mt-24 grid md:grid-cols-3 gap-8">
          <div className="p-6 rounded-2xl bg-slate-50 border border-slate-100">
            <div className="w-12 h-12 rounded-xl bg-[#e8f0fe] flex items-center justify-center mb-4">
              <ZapIcon className="w-6 h-6 text-[#1e3a5f]" />
            </div>
            <h3 className="text-lg font-semibold text-slate-900">Smart Scraping</h3>
            <p className="mt-2 text-slate-600">
              AI-powered scraper handles any career page format. Pagination, dynamic content, subpages - all covered.
            </p>
          </div>

          <div className="p-6 rounded-2xl bg-slate-50 border border-slate-100">
            <div className="w-12 h-12 rounded-xl bg-[#e8f0fe] flex items-center justify-center mb-4">
              <BarChart3Icon className="w-6 h-6 text-[#1e3a5f]" />
            </div>
            <h3 className="text-lg font-semibold text-slate-900">Industry Segments</h3>
            <p className="mt-2 text-slate-600">
              Organize companies by industry. Track tech, finance, healthcare - whatever you're targeting.
            </p>
          </div>

          <div className="p-6 rounded-2xl bg-slate-50 border border-slate-100">
            <div className="w-12 h-12 rounded-xl bg-[#e8f0fe] flex items-center justify-center mb-4">
              <FileSpreadsheetIcon className="w-6 h-6 text-[#1e3a5f]" />
            </div>
            <h3 className="text-lg font-semibold text-slate-900">Google Sheets Sync</h3>
            <p className="mt-2 text-slate-600">
              Two-way sync with Google Sheets. Update from the app or the spreadsheet - both stay in sync.
            </p>
          </div>
        </div>
      </main>
    </div>
  );
}
