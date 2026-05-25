'use client';

import { usePathname } from 'next/navigation';
import { useTheme } from 'next-themes';
import { useEffect, useState } from 'react';
import { Sun, Moon, Dumbbell } from 'lucide-react';

const PAGE_META: Record<string, { title: string; sub: string }> = {
  '/dashboard': { title: 'Dashboard', sub: 'Your training overview' },
  '/workout': { title: "Today's Workout", sub: '' },
  '/progress': { title: 'Progress', sub: 'Strength, consistency, and body changes' },
  '/diet': { title: 'Diet Plan', sub: 'Personalised nutrition for your goal' },
  '/equipment': { title: 'Gym Equipment', sub: 'Available machines at your gym' },
  '/vision': { title: 'Form Analysis', sub: 'AI-powered pose detection' },
  '/profile': { title: 'Profile', sub: 'Your athlete profile' },
  '/chat': { title: 'AI Coach', sub: 'Ask anything about training, diet, and recovery' },
};

export function Topbar() {
  const pathname = usePathname();
  const { theme, setTheme } = useTheme();
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  const meta = PAGE_META[pathname] || { title: 'SPOTR', sub: '' };

  const toggleTheme = () => {
    setTheme(theme === 'dark' ? 'light' : 'dark');
  };

  return (
    <div className="flex items-center justify-between mb-5 sm:mb-7 w-full">
      {/* Mobile: show brand mark + page title */}
      <div className="flex items-center gap-3 lg:gap-0">
        {/* Brand mark — visible only on mobile */}
        <div className="lg:hidden w-8 h-8 rounded-lg flex items-center justify-center bg-gradient-to-br from-primary to-gym-blue text-white shadow-md shadow-primary/20 shrink-0">
          <Dumbbell className="w-4 h-4" />
        </div>
        <div>
          <h1 className="text-xl sm:text-2xl font-extrabold tracking-tight font-heading text-text-main leading-tight">
            {meta.title}
          </h1>
          {meta.sub && (
            <p className="text-[11px] sm:text-[13px] text-text-muted mt-0.5 leading-snug">
              {meta.sub}
            </p>
          )}
        </div>
      </div>

      {mounted && (
        <button
          onClick={toggleTheme}
          className="w-9 h-9 sm:w-10 sm:h-10 rounded-xl bg-white/[0.02] border border-border-strong flex items-center justify-center text-text-main hover:bg-black/5 dark:hover:bg-white/5 transition-all shadow-sm focus:outline-none cursor-pointer shrink-0"
          aria-label="Toggle monochrome theme"
        >
          {theme === 'dark' ? (
            <Sun className="w-4 h-4 text-white" />
          ) : (
            <Moon className="w-4 h-4 text-black" />
          )}
        </button>
      )}
    </div>
  );
}

