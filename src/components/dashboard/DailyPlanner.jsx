import { useState, useEffect } from 'react';
import { generateDailyPlan } from '../../services/gemini';
import { getDailyPlan, saveDailyPlan } from '../../services/firestore';
import { toDateString } from '../../utils/helpers';

export default function DailyPlanner({ module, profile, uid }) {
  const [tasks, setTasks] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    if (!module || !uid) return;
    loadPlan();
    
    // Request notification permission if not granted
    if ('Notification' in window && Notification.permission === 'default') {
      Notification.requestPermission();
    }
  }, [module?.id]);

  const loadPlan = async () => {
    setLoading(true);
    setError(null);
    const today = toDateString();

    try {
      const cached = await getDailyPlan(uid, today);
      
      if (cached && cached.tasks) {
        setTasks(cached.tasks);
        setLoading(false);
        return;
      }

      // Generate new plan for today using Gemini
      const generatedTasks = await generateDailyPlan(module.title, profile);
      const formattedTasks = generatedTasks.map(t => ({
        text: t,
        completed: false
      }));

      setTasks(formattedTasks);
      await saveDailyPlan(uid, today, { tasks: formattedTasks });

      // Send a foreground notification on new plan generation
      if ('Notification' in window && Notification.permission === 'granted') {
        new Notification('NeuraPath Daily Plan Ready!', {
          body: `We curated 3 quick tasks for ${module.title}. Tap to start studying!`,
          icon: '/favicon.ico'
        });
      }

    } catch (err) {
      console.error('Failed to load daily plan:', err);
      setError('Could not generate today\'s plan.');
    } finally {
      setLoading(false);
    }
  };

  const toggleTask = async (index) => {
    const updatedTasks = [...tasks];
    updatedTasks[index].completed = !updatedTasks[index].completed;
    setTasks(updatedTasks);
    
    const today = toDateString();
    await saveDailyPlan(uid, today, { tasks: updatedTasks });
  };

  if (loading) {
    return (
      <div className="glass rounded-2xl p-5 animate-pulse mb-6 relative overflow-hidden">
        <h3 className="text-sm font-semibold mb-3">🎯 Today's AI Study Plan</h3>
        <div className="space-y-3">
          {[1,2,3].map(i => (
            <div key={i} className="flex gap-3 items-center">
              <div className="w-5 h-5 rounded border border-surface-3"></div>
              <div className="h-4 bg-surface-3 rounded w-3/4"></div>
            </div>
          ))}
        </div>
      </div>
    );
  }

  if (error || tasks.length === 0) return null;

  const completedCount = tasks.filter(t => t.completed).length;
  const progressPct = Math.round((completedCount / tasks.length) * 100);

  return (
    <div className="glass rounded-2xl p-5 mb-6 relative overflow-hidden animate-fade-in border border-primary/20">
      <div className="absolute top-0 right-0 w-32 h-32 bg-primary/10 rounded-full blur-3xl -mr-10 -mt-10 pointer-events-none"></div>
      
      <div className="flex items-center justify-between mb-4 relative z-10">
        <div>
          <h3 className="text-sm font-bold text-text flex items-center gap-2">
            <span>🎯</span> Today's AI Study Plan
          </h3>
          <p className="text-xs text-text-muted mt-0.5">Bite-sized tasks to stay on track</p>
        </div>
        <div className="flex flex-col items-end">
          <span className="text-xs font-semibold text-primary-light">{completedCount}/{tasks.length} Done</span>
          <div className="w-16 h-1.5 bg-surface-3 rounded-full mt-1 overflow-hidden">
            <div className="h-full gradient-primary transition-all duration-500 ease-out" style={{ width: `${progressPct}%` }}></div>
          </div>
        </div>
      </div>

      <div className="space-y-3 relative z-10">
        {tasks.map((task, idx) => (
          <label 
            key={idx} 
            className={`flex items-start gap-3 p-3 rounded-xl border transition-all cursor-pointer select-none ${
              task.completed 
                ? 'bg-success/5 border-success/20 text-text-muted' 
                : 'bg-surface-2 border-border hover:border-primary/30 text-text text-sm'
            }`}
          >
            <div className="relative flex items-center justify-center shrink-0 mt-0.5">
              <input 
                type="checkbox" 
                className="peer sr-only"
                checked={task.completed}
                onChange={() => toggleTask(idx)}
              />
              <div className={`w-5 h-5 rounded border-2 flex items-center justify-center transition-colors ${
                task.completed ? 'bg-success border-success' : 'border-text-muted peer-hover:border-primary-light'
              }`}>
                {task.completed && (
                  <svg className="w-3 h-3 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={3}>
                    <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
                  </svg>
                )}
              </div>
            </div>
            <span className={`text-sm transition-all ${task.completed ? 'line-through opacity-60' : 'opacity-90'}`}>
              {task.text}
            </span>
          </label>
        ))}
      </div>
      
      {progressPct === 100 && (
        <div className="mt-4 py-2 px-3 bg-success/10 border border-success/20 rounded-lg text-center animate-scale-in">
          <p className="text-xs font-medium text-success">🌟 Awesome! You've finished your daily goals.</p>
        </div>
      )}
    </div>
  );
}
