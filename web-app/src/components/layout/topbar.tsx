'use client';

import { usePathname } from 'next/navigation';
import { useTheme } from 'next-themes';
import { useEffect, useState } from 'react';
import { Sun, Moon } from 'lucide-react';

const PAGE_META: Record<string, { title: string; sub: string }> = {
  '/dashboard': { title: 'Dashboard', sub: 'Your training overview' },
  '/workout': { title: "Today's Workout", sub: '' },
  '/progress': { title: 'Progress', sub: 'Strength, consistency, and body changes' },
  '/diet': { title: 'Diet Plan', sub: 'Personalised nutrition for your goal' },
  '/equipment': { title: 'Gym Equipment', sub: 'Available machines at your gym' },
  '/vision': { title: 'Form Analysis', sub: 'AI-powered pose detection and technique scoring' },
  '/profile': { title: 'Profile', sub: 'Your athlete profile' },
  '/chat': { title: 'AI Coach', sub: 'Ask anything about training, diet, and recovery' },
};

export function Topbar() {
  const pathname = usePathname();
  const { theme, setTheme } = useTheme();
  const [mounted, setMounted] = useState(false);

  // Avoid hydration mismatch
  useEffect(() => {
    setMounted(true);
  }, []);

  const meta = PAGE_META[pathname] || { title: 'SPOTR', sub: '' };

  const toggleTheme = () => {
    setTheme(theme === 'dark' ? 'light' : 'dark');
  };

  return (
    <div className="flex items-center justify-between mb-7 w-full">
      <div>
        <h1 className="text-2xl font-extrabold tracking-tight font-heading text-text-main">
          {meta.title}
        </h1>
        {meta.sub && (
          <p className="text-[13px] text-text-muted mt-1">
            {meta.sub}
          </p>
        )}
      </div>

      {mounted && (
        <button
          onClick={toggleTheme}
          className="w-10 h-10 rounded-xl bg-white/[0.02] border border-border-strong flex items-center justify-center text-text-main hover:bg-black/5 dark:hover:bg-white/5 transition-all shadow-sm focus:outline-none cursor-pointer"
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
