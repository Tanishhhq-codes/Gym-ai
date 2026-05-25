'use client';

import { useEffect, useState } from 'react';
import { toast } from 'sonner';
import { Plus, Edit2, Trash2, Save, X, Cpu, Dumbbell } from 'lucide-react';
import { 
  getGymEquipment, 
  addGymEquipment, 
  updateGymEquipment, 
  deleteGymEquipment, 
  type GymEquipment 
} from '@/lib/supabase/db';

export default function EquipmentPage() {
  const [equipment, setEquipment] = useState<GymEquipment[]>([]);
  const [loading, setLoading] = useState(true);
  
  // Create Form State
  const [isAdding, setIsAdding] = useState(false);
  const [newMachine, setNewMachine] = useState('');
  const [newExercises, setNewExercises] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Edit Form State
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editMachine, setEditMachine] = useState('');
  const [editExercises, setEditExercises] = useState('');

  useEffect(() => {
    async function load() {
      try {
        const data = await getGymEquipment();
        setEquipment(data);
      } catch (e: any) {
        console.error('Equipment load error:', e);
        toast.error('Failed to load gym equipment.');
      } finally {
        setLoading(false);
      }
    }
    load();
  }, []);

  const handleAdd = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newMachine.trim()) return;

    setIsSubmitting(true);
    // Split exercises by comma and trim each string
    const exercisesArr = newExercises
      .split(',')
      .map((ex) => ex.trim())
      .filter((ex) => ex.length > 0);

    try {
      const newEq = await addGymEquipment(newMachine.trim(), exercisesArr);
      if (newEq) {
        setEquipment((prev) => [...prev, newEq]);
        setNewMachine('');
        setNewExercises('');
        setIsAdding(false);
        toast.success('Machine added successfully!');
      }
    } catch (err: any) {
      console.error(err);
      toast.error('Failed to add machine: ' + err.message);
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleStartEdit = (eq: GymEquipment) => {
    setEditingId(eq.id);
    setEditMachine(eq.machine);
    setEditExercises((eq.exercises || []).join(', '));
  };

  const handleCancelEdit = () => {
    setEditingId(null);
    setEditMachine('');
    setEditExercises('');
  };

  const handleUpdate = async (id: string) => {
    if (!editMachine.trim()) return;

    setIsSubmitting(true);
    const exercisesArr = editExercises
      .split(',')
      .map((ex) => ex.trim())
      .filter((ex) => ex.length > 0);

    try {
      const updated = await updateGymEquipment(id, editMachine.trim(), exercisesArr);
      if (updated) {
        setEquipment((prev) =>
          prev.map((eq) => (eq.id === id ? updated : eq))
        );
        handleCancelEdit();
        toast.success('Machine details updated!');
      }
    } catch (err: any) {
      console.error(err);
      toast.error('Failed to update machine: ' + err.message);
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleDelete = async (id: string) => {
    if (!confirm('Are you sure you want to delete this equipment?')) return;

    try {
      await deleteGymEquipment(id);
      setEquipment((prev) => prev.filter((eq) => eq.id !== id));
      toast.success('Machine removed.');
    } catch (err: any) {
      console.error(err);
      toast.error('Failed to delete machine: ' + err.message);
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center gap-3 py-16 text-text-secondary text-sm">
        <div className="animate-spin w-5 h-5 border-2 border-border-strong border-t-gym-green rounded-full" />
        Loading equipment…
      </div>
    );
  }

  return (
    <div className="space-y-7 max-w-4xl mx-auto">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold tracking-tight font-heading text-text-main">Gym Equipment</h1>
          <p className="text-[13px] text-text-muted mt-1">
            {equipment.length} {equipment.length === 1 ? 'machine' : 'machines'} configured at your gym
          </p>
        </div>

        {!isAdding && (
          <button
            onClick={() => setIsAdding(true)}
            className="flex items-center justify-center gap-1.5 px-4 py-2.5 bg-gym-green hover:bg-gym-green/90 text-black font-heading font-bold text-xs rounded-xl shadow-lg transition-all cursor-pointer"
          >
            <Plus className="w-4 h-4" /> Add Machine
          </button>
        )}
      </div>

      {/* Add Form */}
      {isAdding && (
        <form 
          onSubmit={handleAdd} 
          className="bg-bg2 border border-border-strong rounded-2xl p-5 sm:p-6 space-y-4 animate-fade-up shadow-md"
        >
          <div className="flex items-center justify-between pb-2 border-b border-border-strong">
            <h3 className="font-heading text-sm font-bold text-text-main">Add New Equipment</h3>
            <button 
              type="button" 
              onClick={() => setIsAdding(false)} 
              className="text-text-muted hover:text-text-main cursor-pointer"
            >
              <X className="w-4.5 h-4.5" />
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="text-xs text-text-secondary font-medium mb-1.5 block">Machine Name</label>
              <input
                type="text"
                placeholder="e.g. Cable Pulley, Smith Machine"
                value={newMachine}
                onChange={(e) => setNewMachine(e.target.value)}
                required
                className="w-full h-10 bg-bg3 border border-border-strong rounded-lg text-xs px-3 focus:outline-none focus:border-gym-green transition-colors"
              />
            </div>
            <div>
              <label className="text-xs text-text-secondary font-medium mb-1.5 block">
                Associated Exercises (comma-separated)
              </label>
              <input
                type="text"
                placeholder="e.g. Lat Pulldown, Tricep Pushdown, Cable Row"
                value={newExercises}
                onChange={(e) => setNewExercises(e.target.value)}
                className="w-full h-10 bg-bg3 border border-border-strong rounded-lg text-xs px-3 focus:outline-none focus:border-gym-green transition-colors"
              />
            </div>
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={() => setIsAdding(false)}
              className="px-4 py-2 border border-border-strong rounded-xl text-xs text-text-secondary hover:text-text-main hover:bg-bg3 transition-all cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isSubmitting}
              className="px-5 py-2 bg-gym-green text-black font-bold text-xs rounded-xl hover:bg-gym-green/90 transition-all cursor-pointer disabled:opacity-50"
            >
              {isSubmitting ? 'Saving...' : 'Save Machine'}
            </button>
          </div>
        </form>
      )}

      {equipment.length === 0 ? (
        <div className="bg-bg2 border border-border-strong rounded-xl p-8 text-center max-w-lg mx-auto">
          <div className="text-4xl mb-3"><Cpu className="w-12 h-12 mx-auto text-text-muted opacity-40" /></div>
          <div className="text-text-secondary font-medium mb-1">No equipment data configured yet.</div>
          <div className="text-xs text-text-muted mb-4">Add the machines available in your local gym to help the AI Coach customize your routines.</div>
          <button
            onClick={() => setIsAdding(true)}
            className="inline-flex items-center gap-1.5 px-4 py-2 bg-gym-green text-black font-heading font-bold text-xs rounded-xl shadow-lg transition-all cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" /> Configure First Machine
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {equipment.map((eq) => {
            const isEditing = editingId === eq.id;
            
            return (
              <div 
                key={eq.id} 
                className={`bg-bg2 border rounded-2xl p-5 flex flex-col justify-between transition-all shadow-sm ${
                  isEditing ? 'border-gym-green/60 ring-1 ring-gym-green/20 scale-[1.01]' : 'border-border-strong hover:border-text-muted/40'
                }`}
              >
                {isEditing ? (
                  <div className="space-y-3.5 w-full">
                    <div>
                      <label className="text-[10px] text-text-muted font-bold uppercase tracking-wider block mb-1">Machine Name</label>
                      <input
                        type="text"
                        value={editMachine}
                        onChange={(e) => setEditMachine(e.target.value)}
                        className="w-full h-9 bg-bg3 border border-border-strong rounded-lg text-xs px-2.5 focus:outline-none focus:border-gym-green"
                      />
                    </div>
                    <div>
                      <label className="text-[10px] text-text-muted font-bold uppercase tracking-wider block mb-1">Exercises</label>
                      <textarea
                        value={editExercises}
                        onChange={(e) => setEditExercises(e.target.value)}
                        rows={2}
                        className="w-full bg-bg3 border border-border-strong rounded-lg text-xs p-2.5 focus:outline-none focus:border-gym-green resize-none"
                      />
                    </div>
                    <div className="flex justify-end gap-1.5 pt-1">
                      <button
                        onClick={handleCancelEdit}
                        className="p-2 border border-border-strong rounded-lg text-text-secondary hover:text-text-main cursor-pointer"
                        title="Cancel"
                      >
                        <X className="w-3.5 h-3.5" />
                      </button>
                      <button
                        onClick={() => handleUpdate(eq.id)}
                        disabled={isSubmitting}
                        className="p-2 bg-gym-green text-black rounded-lg hover:bg-gym-green/95 cursor-pointer disabled:opacity-50"
                        title="Save Changes"
                      >
                        <Save className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                ) : (
                  <div className="flex flex-col h-full justify-between">
                    <div>
                      <div className="flex items-start justify-between gap-3 mb-3">
                        <div className="font-heading text-sm font-bold text-text-main flex items-center gap-1.5">
                          <Dumbbell className="w-4 h-4 text-gym-green shrink-0" />
                          {eq.machine}
                        </div>
                        <div className="flex gap-1">
                          <button
                            onClick={() => handleStartEdit(eq)}
                            className="p-1.5 text-text-muted hover:text-text-main transition-colors cursor-pointer"
                            title="Edit"
                          >
                            <Edit2 className="w-3.5 h-3.5" />
                          </button>
                          <button
                            onClick={() => handleDelete(eq.id)}
                            className="p-1.5 text-text-muted hover:text-gym-red transition-colors cursor-pointer"
                            title="Delete"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>

                      <div className="flex flex-wrap gap-1.5">
                        {(eq.exercises || []).length > 0 ? (
                          (eq.exercises || []).map((ex, idx) => (
                            <span 
                              key={idx} 
                              className="text-[10px] px-2.5 py-1 rounded-full bg-gym-green-bg border border-gym-green/20 text-gym-green font-medium"
                            >
                              {ex}
                            </span>
                          ))
                        ) : (
                          <span className="text-[10px] text-text-muted italic">No associated exercises</span>
                        )}
                      </div>
                    </div>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
