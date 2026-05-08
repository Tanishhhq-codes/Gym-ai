export function getSplitLabel(split: string) {
  const MAP: Record<string, string> = {
    push: 'Push Day',
    pull: 'Pull Day',
    legs: 'Leg Day',
    upper: 'Upper Body',
    lower: 'Lower Body',
    full_body: 'Full Body',
    rest: 'Rest Day',
  };
  return MAP[split] || (split ? split.replace(/_/g, ' ') : 'Workout');
}

export function getSplitCls(split: string) {
  const MAP: Record<string, string> = {
    push: 'bg-gym-amber-bg text-gym-amber border-gym-amber/25',
    upper: 'bg-gym-amber-bg text-gym-amber border-gym-amber/25',
    pull: 'bg-gym-blue-bg text-gym-blue border-gym-blue/25',
    legs: 'bg-gym-red-bg text-gym-red border-gym-red/25',
    lower: 'bg-gym-red-bg text-gym-red border-gym-red/25',
    full_body: 'bg-gym-amber-bg text-gym-amber border-gym-amber/25',
    rest: 'bg-white/10 text-text-secondary border-white/20',
  };
  return MAP[split] || 'bg-white/10 text-text-secondary border-white/20';
}

export function capitalize(str: string) {
  if (!str) return '';
  return str
    .replace(/_/g, ' ')
    .replace(/\b\w/g, (c) => c.toUpperCase());
}

export function formatDate(date?: Date) {
  return (date || new Date()).toLocaleDateString('en-IN', {
    weekday: 'long',
    month: 'long',
    day: 'numeric',
  });
}

export function clamp(val: number, min: number, max: number) {
  return Math.min(Math.max(val, min), max);
}
