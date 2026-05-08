'use client';

import { useEffect, useState } from 'react';
import { getGymEquipment, type GymEquipment } from '@/lib/supabase/db';

export default function EquipmentPage() {
  const [equipment, setEquipment] = useState<GymEquipment[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function load() {
      try {
        const data = await getGymEquipment();
        setEquipment(data);
      } catch (e) {
        console.error('Equipment load error:', e);
      } finally {
        setLoading(false);
      }
    }
    load();
  }, []);

  if (loading) {
    return (
      <div className="flex items-center justify-center gap-3 py-16 text-text-secondary text-sm">
        <div className="animate-spin-slow w-5 h-5 border-2 border-border-strong border-t-gym-green rounded-full" />
        Loading equipment…
      </div>
    );
  }

  if (equipment.length === 0) {
    return (
      <div className="bg-bg2 border border-border-strong rounded-xl p-8 text-center">
        <div className="text-4xl mb-3">🏗️</div>
        <div className="text-text-secondary mb-1">No equipment data found.</div>
        <div className="text-xs text-text-muted">Equipment tracking coming soon.</div>
      </div>
    );
  }

  return (
    <div className="space-y-7">
      <div className="mb-2">
        <h1 className="text-2xl font-extrabold tracking-tight font-heading text-text-main">Gym Equipment</h1>
        <p className="text-[13px] text-text-muted mt-1">{equipment.length} machines available</p>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
        {equipment.map((eq) => (
          <div key={eq.id} className="bg-bg2 border border-border-strong rounded-xl p-5">
            <div className="font-heading text-base font-bold text-text-main mb-3">{eq.machine}</div>
            <div className="flex flex-wrap gap-1.5">
              {(eq.exercises || []).map((ex, idx) => (
                <span key={idx} className="text-[11px] px-2.5 py-1 rounded-full bg-gym-green-bg border border-gym-green/25 text-gym-green">
                  {ex}
                </span>
              ))}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
