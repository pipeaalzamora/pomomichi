import React, { useState } from 'react';
import { Task, TaskCategory } from '../types';
import { CheckCircle2, Circle, Plus, Trash2, Play, Flame, Filter, Calendar } from 'lucide-react';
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
    <div className="w-full">
      {/* Global Completed Tasks Progress Hero Card */}
      <div className="p-5 rounded-3xl bg-gradient-to-r from-pink-500/10 via-orange-500/10 to-amber-500/10 border border-pink-200/60 dark:border-pink-900/40 mb-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-center gap-4">
          <div className="w-12 h-12 rounded-2xl bg-pink-500 text-white flex items-center justify-center font-bold text-xl shadow-md shadow-pink-500/20 shrink-0">
            🎯
          </div>
          <div>
            <span className="text-xs font-bold text-pink-600 dark:text-pink-400 uppercase tracking-wider block">
              Contador Global de Progreso
            </span>
            <h3 className="text-xl sm:text-2xl font-black text-slate-900 dark:text-white mt-0.5">
              <span className="font-mono tabular-nums">{completedTasksTotal}</span> tareas completadas
            </h3>
            <p className="text-xs text-slate-600 dark:text-slate-400">
              {pendingCount === 0
                ? '¡Todas las tareas al día! Agrega una nueva para continuar enfocándote.'
                : `Tienes ${pendingCount} tareas activas en cola.`}
            </p>
          </div>
        </div>

        {/* Quick Filter tabs */}
        <div className="flex items-center gap-1 p-1 bg-white/80 dark:bg-slate-900/80 rounded-xl border border-slate-200/80 dark:border-slate-800 self-start sm:self-auto">
          <button
            onClick={() => setFilter('all')}
            className={`px-3 py-1.5 text-xs font-semibold rounded-lg transition-colors whitespace-nowrap ${
              filter === 'all'
                ? 'bg-pink-500 text-white shadow-xs'
                : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
            }`}
          >
            Todas ({tasks.length})
          </button>
          <button
            onClick={() => setFilter('pending')}
            className={`px-3 py-1.5 text-xs font-semibold rounded-lg transition-colors whitespace-nowrap ${
              filter === 'pending'
                ? 'bg-pink-500 text-white shadow-xs'
                : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
            }`}
          >
            Pendientes ({pendingCount})
          </button>
          <button
            onClick={() => setFilter('completed')}
            className={`px-3 py-1.5 text-xs font-semibold rounded-lg transition-colors whitespace-nowrap ${
              filter === 'completed'
                ? 'bg-pink-500 text-white shadow-xs'
                : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
            }`}
          >
            Completadas
          </button>
        </div>
      </div>

      {/* Add New Task Form */}
      <form
        onSubmit={handleSubmit}
        className="p-4 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-xs mb-6 space-y-3"
      >
        <div className="flex items-center gap-2">
          <input
            type="text"
            value={newTitle}
            onChange={(e) => setNewTitle(e.target.value)}
            placeholder="¿En qué te gustaría enfocarte hoy con tu michi?..."
            className="flex-1 px-4 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700 text-sm text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-pink-400"
          />
          <button
            type="submit"
            disabled={!newTitle.trim()}
            className="px-5 py-2.5 rounded-xl bg-pink-500 hover:bg-pink-600 disabled:opacity-40 text-white font-bold text-sm flex items-center gap-2 transition-all shadow-sm shadow-pink-500/20 whitespace-nowrap shrink-0"
          >
            <Plus className="w-4 h-4" />
            <span>Agregar</span>
          </button>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
          {/* Category Chips */}
          <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
            <span className="text-[11px] font-semibold text-slate-400 dark:text-slate-500 mr-1">
              Categoría:
            </span>
            {categories.map((cat) => (
              <button
                type="button"
                key={cat}
                onClick={() => setCategory(cat)}
                className={`px-2.5 py-1 text-xs font-semibold rounded-lg transition-colors whitespace-nowrap ${
                  category === cat
                    ? 'bg-slate-900 text-white dark:bg-white dark:text-slate-900'
                    : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400 hover:bg-slate-200'
                }`}
              >
                {cat}
              </button>
            ))}
          </div>

          {/* Estimated Pomodoros selector */}
          <div className="flex items-center gap-2 text-xs text-slate-600 dark:text-slate-400">
            <span>Estimado:</span>
            <div className="flex items-center gap-1">
              {[1, 2, 3, 4, 5].map((count) => (
                <button
                  type="button"
                  key={count}
                  onClick={() => setEstimatedFish(count)}
                  className={`w-6 h-6 rounded-md font-bold text-xs flex items-center justify-center transition-all ${
                    estimatedFish === count
                      ? 'bg-amber-400 text-amber-950 font-black shadow-xs'
                      : 'bg-slate-100 dark:bg-slate-800 text-slate-500 hover:bg-slate-200'
                  }`}
                  title={`${count} pomodoros`}
                >
                  {count}
                </button>
              ))}
              <span className="ml-0.5 text-sm" title="Pescaditos de enfoque">
                🐟
              </span>
            </div>
          </div>
        </div>
      </form>

      {/* Task List */}
      <div className="space-y-2.5">
        {filteredTasks.length === 0 ? (
          <div className="text-center py-12 px-4 rounded-3xl bg-slate-50/50 dark:bg-slate-900/30 border border-dashed border-slate-200 dark:border-slate-800">
            <span className="text-4xl block mb-2">🐾</span>
            <p className="text-sm font-semibold text-slate-700 dark:text-slate-300">
              No hay tareas en esta categoría
            </p>
            <p className="text-xs text-slate-400 mt-1">
              ¡Escribe un objetivo arriba para empezar a acumular sesiones de enfoque!
            </p>
          </div>
        ) : (
          filteredTasks.map((task) => {
            const isCurrent = task.id === activeTaskId;

            return (
              <div
                key={task.id}
                className={`p-3.5 sm:p-4 rounded-2xl border transition-all flex items-center justify-between gap-3 ${
                  task.completed
                    ? 'bg-slate-50/60 dark:bg-slate-900/40 border-slate-200 dark:border-slate-800/80 opacity-60'
                    : isCurrent
                    ? 'bg-pink-50/70 dark:bg-pink-950/20 border-pink-300 dark:border-pink-800/60 shadow-xs ring-1 ring-pink-400/30'
                    : 'bg-white dark:bg-slate-900 border-slate-200/80 dark:border-slate-800 hover:border-slate-300 dark:hover:border-slate-700'
                }`}
              >
                {/* Complete checkbox & details */}
                <div className="flex items-center gap-3 min-w-0">
                  <button
                    onClick={() => {
                      onToggleCompleteTask(task.id);
                      if (!task.completed) {
                        audioService.playChime(true);
                      }
                    }}
                    className={`w-7 h-7 rounded-xl flex items-center justify-center transition-transform active:scale-90 shrink-0 ${
                      task.completed
                        ? 'bg-emerald-500 text-white'
                        : 'border border-slate-300 dark:border-slate-600 text-slate-400 hover:border-emerald-500 hover:text-emerald-500'
                    }`}
                    title={task.completed ? 'Marcar como pendiente' : 'Marcar como completada'}
                  >
                    {task.completed ? (
                      <CheckCircle2 className="w-4 h-4 fill-current text-emerald-500 bg-white rounded-full" />
                    ) : (
                      <Circle className="w-4 h-4" />
                    )}
                  </button>

                  <div className="min-w-0">
                    <p
                      className={`text-sm font-medium truncate ${
                        task.completed
                          ? 'line-through text-slate-400 dark:text-slate-500'
                          : 'text-slate-800 dark:text-slate-100'
                      }`}
                    >
                      {task.title}
                    </p>

                    <div className="flex items-center gap-2 mt-1 text-[11px] text-slate-400 dark:text-slate-500">
                      <span className="font-semibold text-slate-600 dark:text-slate-400">
                        {task.category}
                      </span>
                      <span>·</span>
                      <span className="font-mono tabular-nums">
                        {task.completedFish} / {task.estimatedFish} 🐟
                      </span>
                      {isCurrent && (
                        <>
                          <span>·</span>
                          <span className="text-pink-600 dark:text-pink-400 font-bold">
                            En el temporizador
                          </span>
                        </>
                      )}
                    </div>
                  </div>
                </div>

                {/* Actions */}
                <div className="flex items-center gap-1 shrink-0">
                  {!task.completed && !isCurrent && (
                    <button
                      onClick={() => onSelectActiveTask(task.id)}
                      className="px-2.5 py-1.5 rounded-lg bg-pink-50 dark:bg-pink-950/40 hover:bg-pink-100 dark:hover:bg-pink-900/60 text-pink-600 dark:text-pink-400 text-xs font-semibold flex items-center gap-1 transition-colors"
                      title="Poner esta tarea en el temporizador"
                    >
                      <Play className="w-3 h-3 fill-current" />
                      <span className="hidden sm:inline">Enfocar</span>
                    </button>
                  )}

                  <button
                    onClick={() => onDeleteTask(task.id)}
                    className="p-1.5 text-slate-400 hover:text-rose-500 hover:bg-rose-50 dark:hover:bg-rose-950/40 rounded-lg transition-colors"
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
