'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { BriefcaseIcon, LayoutDashboardIcon, SettingsIcon, LogOutIcon, SparklesIcon } from '@/components/icons';
import { signOut } from 'next-auth/react';

export default function Sidebar() {
  const pathname = usePathname();

  const navItems = [
    { href: '/dashboard', Icon: LayoutDashboardIcon, label: 'Dashboard' },
    { href: '/settings', Icon: SettingsIcon, label: 'Settings' },
  ];

  return (
    <aside className="w-64 bg-white border-r border-slate-200 flex flex-col h-screen sticky top-0">
      <div className="p-6 border-b border-slate-100">
        <Link href="/dashboard" className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-[#1e3a5f] flex items-center justify-center">
            <BriefcaseIcon className="w-5 h-5 text-white" />
          </div>
          <span className="font-bold text-xl text-slate-900">JobTracker</span>
        </Link>
      </div>

      <nav className="flex-1 p-4">
        <ul className="space-y-1">
          {navItems.map((item) => {
            const { Icon } = item;
            const isActive = pathname === item.href;

            return (
              <li key={item.href}>
                <Link
                  href={item.href}
                  className={`flex items-center gap-3 px-4 py-3 rounded-xl transition-colors ${
                    isActive
                      ? 'bg-[#e8f0fe] text-[#1e3a5f] font-medium'
                      : 'text-slate-600 hover:bg-slate-50'
                  }`}
                >
                  <Icon className="w-5 h-5" />
                  {item.label}
                </Link>
              </li>
            );
          })}
        </ul>
      </nav>

      <div className="p-4 border-t border-slate-100">
        <div className="p-4 rounded-xl bg-gradient-to-br from-[#1e3a5f] to-[#2d5a8a] text-white mb-4">
          <div className="flex items-center gap-2 mb-2">
            <SparklesIcon className="w-4 h-4" />
            <span className="text-sm font-medium">AI-Powered</span>
          </div>
          <p className="text-xs text-white/80">
            Smart scraping adapts to any career page format
          </p>
        </div>

        <button
          onClick={() => signOut({ callbackUrl: '/' })}
          className="w-full flex items-center gap-3 px-4 py-3 rounded-xl text-slate-600 hover:bg-slate-50 transition-colors"
        >
          <LogOutIcon className="w-5 h-5" />
          Sign Out
        </button>
      </div>
    </aside>
  );
}
