import React, { useState } from 'react';
import { Task, TaskCategory } from '../types';
import { CheckCircle2, Circle, Plus, Trash2, Play, Target } from 'lucide-react';
import { audioService } from '../services/audioSynthesizer';

interface TaskManagerProps {
  tasks: Task[];
  activeTaskId: string | null;
  completedTasksTotal: number;
  onAddTask: (task: Omit<Task, 'id' | 'createdAt' | 'completedFish' | 'completed'>) => void;
  onToggleCompleteTask: (taskId: string) => void;
  onDeleteTask: (taskId: string) => void;
  onSelectActiveTask: (taskId: string) => void;
}

export const TaskManager: React.FC<TaskManagerProps> = ({
  tasks,
  activeTaskId,
  completedTasksTotal,
  onAddTask,
  onToggleCompleteTask,
  onDeleteTask,
  onSelectActiveTask,
}) => {
  const [newTitle, setNewTitle] = useState('');
  const [category, setCategory] = useState<TaskCategory>('Estudio');
  const [estimatedFish, setEstimatedFish] = useState(2);
  const [filter, setFilter] = useState<'all' | 'pending' | 'completed'>('all');

  const categories: TaskCategory[] = ['Estudio', 'Trabajo', 'Lectura', 'Creatividad', 'Bienestar'];

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTitle.trim()) return;
    onAddTask({
      title: newTitle.trim(),
      category,
      estimatedFish,
    });
    setNewTitle('');
    audioService.playSoftMeow('chirp');
  };

  const filteredTasks = tasks.filter((t) => {
    if (filter === 'pending') return !t.completed;
    if (filter === 'completed') return t.completed;
    return true;
  });

  const pendingCount = tasks.filter((t) => !t.completed).length;

  return (
    <div className="w-full space-y-5">
      {/* Global Completed Tasks Hero Card */}
      <div
        className="p-5 border flex flex-col sm:flex-row sm:items-center justify-between gap-4"
        style={{
          borderRadius: 'var(--radius-card)',
          backgroundColor: 'var(--accent-soft)',
          borderColor: 'var(--accent-soft-border)',
        }}
      >
        <div className="flex items-center gap-4">
          <div
            className="w-12 h-12 flex items-center justify-center shrink-0"
            style={{
              borderRadius: 'var(--radius-control)',
              backgroundColor: 'var(--accent)',
              color: 'var(--accent-contrast)',
            }}
          >
            <Target className="w-6 h-6" />
          </div>
          <div>
            <span
              className="text-xs font-bold uppercase tracking-wider block"
              style={{ color: 'var(--accent-text)' }}
            >
              Contador global de progreso
            </span>
            <h3 className="text-xl sm:text-2xl font-black mt-0.5" style={{ color: 'var(--text-primary)' }}>
              <span className="mf-timer-digits">{completedTasksTotal}</span> tareas completadas
            </h3>
            <p className="text-xs" style={{ color: 'var(--text-secondary)' }}>
              {pendingCount === 0
                ? 'Todas las tareas al día. Agrega una nueva para empezar.'
                : `${pendingCount} ${pendingCount === 1 ? 'tarea activa' : 'tareas activas'} en cola.`}
            </p>
          </div>
        </div>

        <div
          className="flex items-center gap-1 p-1 border self-start sm:self-auto"
          style={{
            backgroundColor: 'var(--bg-surface)',
            borderColor: 'var(--border-subtle)',
            borderRadius: 'var(--radius-control)',
          }}
        >
          {(
            [
              { id: 'all', label: `Todas (${tasks.length})` },
              { id: 'pending', label: `Pendientes (${pendingCount})` },
              { id: 'completed', label: 'Hechas' },
            ] as const
          ).map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => setFilter(item.id)}
              className="px-3 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap"
              style={{
                borderRadius: 'var(--radius-chip)',
                backgroundColor: filter === item.id ? 'var(--accent)' : 'transparent',
                color: filter === item.id ? 'var(--accent-contrast)' : 'var(--text-secondary)',
              }}
            >
              {item.label}
            </button>
          ))}
        </div>
      </div>

      {/* Add New Task Form */}
      <form onSubmit={handleSubmit} className="mf-surface p-4 space-y-3 shadow-xs">
        <div className="flex items-center gap-2">
          <input
            type="text"
            value={newTitle}
            onChange={(e) => setNewTitle(e.target.value)}
            placeholder="¿En qué te vas a enfocar en la próxima sesión?"
            className="flex-1 px-4 py-2.5 text-sm border focus:outline-none"
            style={{
              borderRadius: 'var(--radius-control)',
              backgroundColor: 'var(--bg-surface-muted)',
              borderColor: 'var(--border-subtle)',
              color: 'var(--text-primary)',
            }}
          />
          <button
            type="submit"
            disabled={!newTitle.trim()}
            className="mf-btn-primary px-5 py-2.5 disabled:opacity-40 font-bold text-sm flex items-center gap-1.5 whitespace-nowrap shrink-0"
          >
            <Plus className="w-4 h-4" />
            <span>Agregar</span>
          </button>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
          <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
            <span className="text-[11px] font-semibold mr-1" style={{ color: 'var(--text-muted)' }}>
              Categoría:
            </span>
            {categories.map((cat) => (
              <button
                type="button"
                key={cat}
                onClick={() => setCategory(cat)}
                className="px-2.5 py-1 text-xs font-semibold transition-colors whitespace-nowrap"
                style={{
                  borderRadius: 'var(--radius-chip)',
                  backgroundColor: category === cat ? 'var(--text-primary)' : 'var(--bg-surface-muted)',
                  color: category === cat ? 'var(--bg-surface)' : 'var(--text-secondary)',
                }}
              >
                {cat}
              </button>
            ))}
          </div>

          <div className="flex items-center gap-2 text-xs" style={{ color: 'var(--text-secondary)' }}>
            <span>Sesiones:</span>
            <div className="flex items-center gap-1">
              {[1, 2, 3, 4, 5].map((count) => (
                <button
                  type="button"
                  key={count}
                  onClick={() => setEstimatedFish(count)}
                  className="w-6 h-6 font-bold text-xs flex items-center justify-center transition-colors"
                  style={{
                    borderRadius: 'var(--radius-chip)',
                    backgroundColor: estimatedFish === count ? 'var(--streak-accent)' : 'var(--bg-surface-muted)',
                    color: estimatedFish === count ? '#FFFFFF' : 'var(--text-secondary)',
                  }}
                  title={`${count} pomodoros`}
                >
                  {count}
                </button>
              ))}
            </div>
          </div>
        </div>
      </form>

      {/* Task List */}
      <div className="space-y-2.5">
        {filteredTasks.length === 0 ? (
          <div
            className="text-center py-12 px-4 border border-dashed"
            style={{
              borderRadius: 'var(--radius-card)',
              backgroundColor: 'var(--bg-surface-muted)',
              borderColor: 'var(--border-strong)',
            }}
          >
            <p className="text-sm font-semibold" style={{ color: 'var(--text-primary)' }}>
              No hay tareas en esta vista
            </p>
            <p className="text-xs mt-1" style={{ color: 'var(--text-muted)' }}>
              Escribe un objetivo arriba para empezar a sumar sesiones de enfoque.
            </p>
          </div>
        ) : (
          filteredTasks.map((task) => {
            const isCurrent = task.id === activeTaskId;

            return (
              <div
                key={task.id}
                className="p-3.5 sm:p-4 border transition-all flex items-center justify-between gap-3"
                style={{
                  borderRadius: 'var(--radius-control)',
                  backgroundColor: task.completed
                    ? 'var(--bg-surface-muted)'
                    : isCurrent
                    ? 'var(--accent-soft)'
                    : 'var(--bg-surface)',
                  borderColor: isCurrent && !task.completed ? 'var(--accent)' : 'var(--border-subtle)',
                  opacity: task.completed ? 0.65 : 1,
                }}
              >
                <div className="flex items-center gap-3 min-w-0">
                  <button
                    type="button"
                    onClick={() => {
                      onToggleCompleteTask(task.id);
                      if (!task.completed) audioService.playChime(true);
                    }}
                    className="w-7 h-7 flex items-center justify-center transition-transform active:scale-90 shrink-0"
                    style={{
                      borderRadius: 'var(--radius-chip)',
                      color: task.completed ? 'var(--break-accent)' : 'var(--text-muted)',
                    }}
                    title={task.completed ? 'Marcar como pendiente' : 'Marcar como completada'}
                  >
                    {task.completed ? (
                      <CheckCircle2 className="w-5 h-5" />
                    ) : (
                      <Circle className="w-5 h-5" />
                    )}
                  </button>

                  <div className="min-w-0">
                    <p
                      className={`text-sm font-medium truncate ${task.completed ? 'line-through' : ''}`}
                      style={{ color: task.completed ? 'var(--text-muted)' : 'var(--text-primary)' }}
                    >
                      {task.title}
                    </p>
                    <div className="flex items-center gap-2 mt-0.5 text-[11px]" style={{ color: 'var(--text-muted)' }}>
                      <span className="font-semibold" style={{ color: 'var(--text-secondary)' }}>
                        {task.category}
                      </span>
                      <span>·</span>
                      <span className="mf-timer-digits">
                        {task.completedFish}/{task.estimatedFish} sesiones
                      </span>
                      {isCurrent && !task.completed && (
                        <>
                          <span>·</span>
                          <span className="font-bold" style={{ color: 'var(--accent-text)' }}>
                            En foco
                          </span>
                        </>
                      )}
                    </div>
                  </div>
                </div>

                <div className="flex items-center gap-1.5 shrink-0">
                  {!task.completed && !isCurrent && (
                    <button
                      type="button"
                      onClick={() => onSelectActiveTask(task.id)}
                      className="px-2.5 py-1.5 text-xs font-semibold flex items-center gap-1 transition-colors"
                      style={{
                        borderRadius: 'var(--radius-chip)',
                        backgroundColor: 'var(--accent-soft)',
                        color: 'var(--accent-text)',
                      }}
                    >
                      <Play className="w-3 h-3 fill-current" />
                      <span className="hidden sm:inline">Enfocar</span>
                    </button>
                  )}

                  <button
                    type="button"
                    onClick={() => onDeleteTask(task.id)}
                    className="p-1.5 hover:text-rose-500 hover:bg-rose-500/10 rounded-lg transition-colors"
                    style={{ color: 'var(--text-muted)' }}
                    title="Eliminar tarea"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            );
          })
        )}
      </div>
    </div>
  );
};
