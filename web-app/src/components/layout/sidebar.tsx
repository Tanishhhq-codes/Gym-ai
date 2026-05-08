'use client';

import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';
import { createClient } from '@/lib/supabase/client';
import type { User } from '@supabase/supabase-js';

const navGroups = [
  {
    label: 'Training',
    items: [
      { name: 'Dashboard', path: '/dashboard', icon: '📊' },
      { name: "Today's Workout", path: '/workout', icon: '💪' },
      { name: 'Progress', path: '/progress', icon: '📈' },
    ],
  },
  {
    label: 'Health',
    items: [
      { name: 'Diet Plan', path: '/diet', icon: '🥗' },
      { name: 'Equipment', path: '/equipment', icon: '🏗️' },
    ],
  },
  {
    label: 'AI Tools',
    items: [
      { name: 'Form Analysis', path: '/vision', icon: '🎥' },
      { name: 'AI Coach', path: '/chat', icon: '🤖' },
    ],
  },
  {
    label: 'Account',
    items: [
      { name: 'Profile', path: '/profile', icon: '👤' },
    ],
  },
];

export function Sidebar() {
  const pathname = usePathname();
  const router = useRouter();
  const [user, setUser] = useState<User | null>(null);

  useEffect(() => {
    const supabase = createClient();
    supabase.auth.getUser().then(({ data }) => {
      setUser(data.user);
    });

    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, session) => {
      setUser(session?.user ?? null);
    });

    return () => subscription.unsubscribe();
  }, []);

  const handleLogout = async () => {
    const supabase = createClient();
    await supabase.auth.signOut();
    router.push('/auth/login');
    router.refresh();
  };

  const displayName = user?.user_metadata?.full_name || user?.email?.split('@')[0] || 'Loading...';
  const initial = displayName.charAt(0).toUpperCase();

  return (
    <nav className="w-[240px] shrink-0 bg-bg2 border-r border-border-subtle flex flex-col py-6 fixed top-0 left-0 bottom-0 z-50 overflow-y-auto max-lg:hidden">
      <div className="px-5 pb-5 border-b border-border-subtle mb-3.5">
        <Link href="/dashboard" className="flex items-center gap-2.5 hover:opacity-80 transition-opacity">
          <div className="w-9 h-9 rounded-xl flex items-center justify-center text-lg bg-gradient-to-br from-gym-green to-[#00c853]">
            🏋️
          </div>
          <div>
            <div className="font-heading font-extrabold text-[17px] leading-tight">GymAI</div>
            <div className="text-[11px] text-text-muted mt-0.5 tracking-[0.8px] uppercase">v3.0</div>
          </div>
        </Link>
      </div>

      <div className="flex-1 flex flex-col">
        {navGroups.map((group, idx) => (
          <div key={idx} className="mb-2">
            <div className="text-[10px] tracking-[1.2px] uppercase text-text-muted px-5 pt-2 pb-1.5 font-medium">
              {group.label}
            </div>
            {group.items.map((item) => {
              const isActive = pathname === item.path || pathname.startsWith(item.path + '/');
              return (
                <Link
                  key={item.path}
                  href={item.path}
                  className={`flex items-center gap-2.5 px-5 py-2.5 cursor-pointer text-sm border-l-2 transition-all select-none
                    ${isActive 
                      ? 'text-gym-green bg-gym-green-bg border-gym-green font-medium' 
                      : 'text-text-secondary border-transparent hover:bg-white/5 hover:text-text-main'}`}
                >
                  <span className="text-base w-5 text-center">{item.icon}</span>
                  {item.name}
                </Link>
              );
            })}
          </div>
        ))}
      </div>

      <div className="mt-auto px-5 pt-3.5 border-t border-border-subtle">
        <div className="bg-bg3 border border-border-strong rounded-md p-2.5 flex items-center gap-2.5">
          <div className="w-8 h-8 rounded-full flex items-center justify-center text-xs font-bold text-black shrink-0 bg-gradient-to-br from-gym-green to-gym-blue">
            {initial}
          </div>
          <div className="text-[13px] font-medium overflow-hidden text-ellipsis whitespace-nowrap text-text-main">
            {displayName}
          </div>
          <div 
            onClick={handleLogout}
            className="ml-auto text-[11px] text-text-muted cursor-pointer shrink-0 hover:text-gym-red transition-colors"
          >
            Sign out
          </div>
        </div>
      </div>
    </nav>
  );
}
