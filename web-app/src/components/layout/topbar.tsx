'use client';

import { usePathname } from 'next/navigation';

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
  const meta = PAGE_META[pathname] || { title: 'GymAI', sub: '' };

  return (
    <div className="flex items-start justify-between mb-7">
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
    </div>
  );
}
