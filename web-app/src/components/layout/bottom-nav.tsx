'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useState } from 'react';
import {
  LayoutDashboard,
  Dumbbell,
  Bot,
  Apple,
  MoreHorizontal,
  TrendingUp,
  Cpu,
  Video,
  UserCircle,
  X,
} from 'lucide-react';

const PRIMARY_NAV = [
  { name: 'Home', path: '/dashboard', icon: LayoutDashboard },
  { name: 'Workout', path: '/workout', icon: Dumbbell },
  { name: 'Coach', path: '/chat', icon: Bot },
  { name: 'Diet', path: '/diet', icon: Apple },
];

const MORE_NAV = [
  { name: 'Form Analysis', path: '/vision', icon: Video },
  { name: 'Progress', path: '/progress', icon: TrendingUp },
  { name: 'Equipment', path: '/equipment', icon: Cpu },
  { name: 'Profile', path: '/profile', icon: UserCircle },
];

export function BottomNav() {
  const pathname = usePathname();
  const [moreOpen, setMoreOpen] = useState(false);

  const isMoreActive = MORE_NAV.some(
    (item) => pathname === item.path || pathname.startsWith(item.path + '/')
  );

  return (
    <>
      {/* Backdrop */}
      {moreOpen && (
        <div
          className="lg:hidden fixed inset-0 z-40 bg-black/60 backdrop-blur-sm"
          onClick={() => setMoreOpen(false)}
        />
      )}

      {/* More Drawer — slides up from above the bottom bar */}
      <div
        className={`lg:hidden fixed left-0 right-0 z-50 bg-background/95 backdrop-blur-xl border-t border-border rounded-t-2xl shadow-2xl transition-transform duration-300 ease-out ${
          moreOpen ? 'translate-y-0' : 'translate-y-full'
        }`}
        style={{ bottom: 64 }}
      >
        <div className="flex items-center justify-between px-5 pt-4 pb-3 border-b border-border/50">
          <span className="text-[11px] font-bold uppercase tracking-[1.5px] text-text-muted">More Pages</span>
          <button
            onClick={() => setMoreOpen(false)}
            className="w-7 h-7 rounded-full bg-muted flex items-center justify-center text-text-secondary hover:text-text-main transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
        <div className="grid grid-cols-4 gap-2 px-4 py-5">
          {MORE_NAV.map((item) => {
            const isActive = pathname === item.path || pathname.startsWith(item.path + '/');
            return (
              <Link
                key={item.path}
                href={item.path}
                onClick={() => setMoreOpen(false)}
                className={`flex flex-col items-center gap-2 py-4 rounded-2xl transition-all active:scale-95 ${
                  isActive
                    ? 'bg-primary/10 text-primary border border-primary/20'
                    : 'text-text-secondary hover:bg-muted hover:text-text-main border border-transparent'
                }`}
              >
                <item.icon className="w-6 h-6" />
                <span className="text-[10px] font-bold text-center leading-tight px-1">{item.name}</span>
              </Link>
            );
          })}
        </div>
      </div>

      {/* Bottom Nav Bar */}
      <nav className="lg:hidden fixed bottom-0 left-0 right-0 z-50 bg-background/90 backdrop-blur-xl border-t border-border safe-area-pb">
        <div className="flex items-stretch h-16">
          {PRIMARY_NAV.map((item) => {
            const isActive = pathname === item.path || pathname.startsWith(item.path + '/');
            return (
              <Link
                key={item.path}
                href={item.path}
                className={`flex-1 flex flex-col items-center justify-center gap-1 transition-colors active:scale-95 relative ${
                  isActive ? 'text-primary' : 'text-text-muted hover:text-text-secondary'
                }`}
              >
                <item.icon className={`w-5 h-5 transition-transform ${isActive ? 'scale-110' : ''}`} />
                <span className={`text-[9px] font-bold uppercase tracking-[0.6px] ${isActive ? 'text-primary' : 'text-text-muted'}`}>
                  {item.name}
                </span>
                {isActive && (
                  <span className="absolute bottom-0 w-8 h-0.5 bg-primary rounded-full" />
                )}
              </Link>
            );
          })}

          {/* More button */}
          <button
            onClick={() => setMoreOpen((prev) => !prev)}
            className={`flex-1 flex flex-col items-center justify-center gap-1 transition-colors active:scale-95 relative ${
              isMoreActive || moreOpen ? 'text-primary' : 'text-text-muted hover:text-text-secondary'
            }`}
          >
            <MoreHorizontal
              className={`w-5 h-5 transition-all duration-200 ${moreOpen ? 'rotate-90 scale-110 text-primary' : ''}`}
            />
            <span className={`text-[9px] font-bold uppercase tracking-[0.6px] ${isMoreActive || moreOpen ? 'text-primary' : 'text-text-muted'}`}>
              More
            </span>
            {isMoreActive && !moreOpen && (
              <span className="absolute bottom-0 w-8 h-0.5 bg-primary rounded-full" />
            )}
          </button>
        </div>
      </nav>
    </>
  );
}
