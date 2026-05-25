'use client';

import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';
import { createClient } from '@/lib/supabase/client';
import type { User } from '@supabase/supabase-js';
import { 
  LayoutDashboard, 
  Dumbbell, 
  TrendingUp, 
  Apple, 
  Cpu, 
  Video, 
  Bot, 
  UserCircle 
} from 'lucide-react';

const navGroups = [
  {
    label: 'Training',
    items: [
      { name: 'Dashboard', path: '/dashboard', icon: LayoutDashboard },
      { name: "Today's Workout", path: '/workout', icon: Dumbbell },
      { name: 'Progress', path: '/progress', icon: TrendingUp },
    ],
  },
  {
    label: 'Health',
    items: [
      { name: 'Diet Plan', path: '/diet', icon: Apple },
      { name: 'Equipment', path: '/equipment', icon: Cpu },
    ],
  },
  {
    label: 'AI Tools',
    items: [
      { name: 'Form Analysis', path: '/vision', icon: Video },
      { name: 'AI Coach', path: '/chat', icon: Bot },
    ],
  },
  {
    label: 'Account',
    items: [
      { name: 'Profile', path: '/profile', icon: UserCircle },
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
    <nav className="w-[240px] shrink-0 bg-background/50 backdrop-blur-xl border-r border-border flex flex-col py-6 fixed top-0 left-0 bottom-0 z-50 overflow-y-auto max-lg:hidden">
      <div className="px-5 pb-5 border-b border-border mb-4">
        <Link href="/dashboard" className="flex items-center gap-2.5 hover:opacity-80 transition-opacity">
          <div className="w-9 h-9 rounded-xl flex items-center justify-center text-lg bg-gradient-to-br from-primary to-gym-blue text-white shadow-lg shadow-primary/20">
            <Dumbbell className="w-4.5 h-4.5" />
          </div>
          <div>
            <div className="font-heading font-extrabold text-[17px] leading-tight text-text-main tracking-tight">SPOTR</div>
            <div className="text-[9px] text-text-muted mt-0.5 tracking-[1px] font-bold uppercase">v3.0</div>
          </div>
        </Link>
      </div>

      <div className="flex-1 flex flex-col gap-3">
        {navGroups.map((group, idx) => (
          <div key={idx} className="mb-2">
            <div className="text-[10px] tracking-[1.5px] uppercase text-text-muted px-5 pt-2 pb-2 font-bold font-heading">
              {group.label}
            </div>
            {group.items.map((item) => {
              const isActive = pathname === item.path || pathname.startsWith(item.path + '/');
              return (
                <Link
                  key={item.path}
                  href={item.path}
                  className={`flex items-center gap-3 px-5 py-2.5 cursor-pointer text-[13px] border-l-2 transition-all select-none
                    ${isActive 
                      ? 'text-primary bg-primary/5 border-primary font-medium' 
                      : 'text-text-secondary border-transparent hover:bg-muted/40 hover:text-text-main'}`}
                >
                  <item.icon className="w-4.5 h-4.5" />
                  <span>{item.name}</span>
                </Link>
              );
            })}
          </div>
        ))}
      </div>

      <div className="mt-auto px-4 pt-4 border-t border-border">
        <div className="bg-card border border-border rounded-xl p-3 flex items-center gap-2.5">
          <div className="w-8 h-8 rounded-full flex items-center justify-center text-xs font-bold text-white shrink-0 bg-gradient-to-br from-primary to-gym-blue shadow-inner">
            {initial}
          </div>
          <div className="text-[13px] font-medium overflow-hidden text-ellipsis whitespace-nowrap text-text-main flex-1">
            {displayName}
          </div>
          <button 
            onClick={handleLogout}
            className="text-[11px] text-text-secondary hover:text-gym-red transition-colors font-medium cursor-pointer"
          >
            Sign out
          </button>
        </div>
      </div>
    </nav>
  );
}
