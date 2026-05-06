import React, { useState, useEffect, useMemo } from 'react'
import Head from 'next/head'
import { useRouter } from 'next/router'
import { useTodo } from '../hooks/useTodo'
import { TodoTask, SubTask } from '../types/todo'
import { 
  X, 
  Minus, 
  Pin, 
  PinOff, 
  CheckCircle2, 
  Circle, 
  Calendar, 
  Tag,
  GripHorizontal,
  Plus
} from 'lucide-react'
import { cn } from '../lib/utils'
import { Button } from '../components/ui/button'

export default function StickyPage() {
  const router = useRouter()
  const { id } = router.query
  const { tasks, updateTask, loading } = useTodo()
  const [isPinned, setIsPinned] = useState(true)

  console.log("TASKS IN STICKY PAGE",tasks)
  
  const task = useMemo(() => {
    if (!id) return null
    return tasks.find(t => t.id === id)
  }, [tasks, id])

  const toggleSubtask = (subtaskId: string) => {
    if (!task) return
    const newSubtasks = task.subtasks.map(s => 
      s.id === subtaskId ? { ...s, completed: !s.completed } : s
    )
    const completedCount = newSubtasks.filter(s => s.completed).length
    const newProgress = newSubtasks.length > 0 ? Math.round((completedCount / newSubtasks.length) * 100) : 0
    updateTask({ ...task, subtasks: newSubtasks, progress: newProgress })
  }

  const handleClose = () => {
    if (id && window.ipc?.closeSticky) window.ipc.closeSticky(id as string)
  }

  const handleMinimize = () => {
    window.ipc?.windowMinimize?.()
  }

  return (
    <div className="h-screen flex flex-col bg-surface/90 backdrop-blur-xl border border-white/10 rounded-2xl overflow-hidden shadow-2xl group">
      <Head>
        <title>{task?.title || 'Sticky Task'}</title>
      </Head>

      {/* Custom Title Bar - ALWAYS SHOW THIS */}
      <div 
        className="flex items-center justify-between px-3 py-2 bg-white/5 border-b border-white/5 select-none"
        style={{ WebkitAppRegion: 'drag' } as React.CSSProperties}
      >
        <div className="flex items-center gap-2">
          <GripHorizontal className="w-3.5 h-3.5 text-muted-foreground opacity-50" />
          <span className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground truncate max-w-[120px]">
            {task ? 'Sticky Task' : 'Loading...'}
          </span>
        </div>
        <div 
          className="flex items-center gap-1"
          style={{ WebkitAppRegion: 'no-drag' } as React.CSSProperties}
        >
          <button 
            onClick={() => setIsPinned(!isPinned)}
            className={cn("p-1 rounded-lg hover:bg-white/5 transition-colors", isPinned ? "text-primary" : "text-muted-foreground")}
          >
            {isPinned ? <Pin className="w-3 h-3" /> : <PinOff className="w-3 h-3" />}
          </button>
          <button 
            onClick={handleMinimize}
            className="p-1 rounded-lg hover:bg-white/5 transition-colors text-muted-foreground"
          >
            <Minus className="w-3 h-3" />
          </button>
          <button 
            onClick={handleClose}
            className="p-1 rounded-lg hover:bg-destructive/20 transition-colors text-destructive"
          >
            <X className="w-3 h-3" />
          </button>
        </div>
      </div>

      {/* Content Area */}
      <div className="flex-1 overflow-y-auto custom-scrollbar">
        {!router.isReady || (loading && !task) ? (
          <div className="h-full flex items-center justify-center p-4">
             <div className="animate-spin rounded-full h-4 w-4 border-2 border-primary border-t-transparent" />
          </div>
        ) : !task ? (
          <div className="h-full flex items-center justify-center p-4">
            <p className="text-muted-foreground text-[10px] uppercase tracking-widest font-bold">Task not found</p>
          </div>
        ) : (
          <div className="p-4 space-y-4 animate-in fade-in duration-500">
            <div className="space-y-1">
              <h2 className={cn(
                "text-lg font-bold leading-tight",
                task.status === 'completed' && "line-through text-muted-foreground"
              )}>
                {task.title}
              </h2>
              <div className="flex items-center gap-2">
                <span className={cn(
                  "text-[8px] px-1.5 py-0.5 rounded-full uppercase tracking-tighter font-bold",
                  task.status === 'completed' ? "bg-secondary/20 text-secondary" : "bg-primary/20 text-primary"
                )}>
                  {task.status}
                </span>
                <span className="text-[8px] uppercase font-bold text-muted-foreground/50">
                  {task.priority} Priority
                </span>
              </div>
            </div>

            {task.description && (
              <p className="text-xs text-muted-foreground leading-relaxed italic opacity-80">
                {task.description}
              </p>
            )}

            {/* Progress */}
            {task.subtasks.length > 0 && (
              <div className="space-y-1.5">
                <div className="flex justify-between text-[9px] uppercase font-bold tracking-widest text-muted-foreground/50">
                  <span>Progress</span>
                  <span>{task.progress}%</span>
                </div>
                <div className="h-1 bg-white/5 rounded-full overflow-hidden border border-white/5">
                  <div 
                    className="h-full bg-primary transition-all duration-500" 
                    style={{ width: `${task.progress}%` }}
                  />
                </div>
              </div>
            )}

            {/* Subtasks */}
            <div className="space-y-2 pt-2">
              <p className="text-[9px] uppercase font-bold tracking-widest text-muted-foreground/50">Subtasks</p>
              <div className="space-y-1.5">
                {task.subtasks.map(sub => (
                  <div 
                    key={sub.id}
                    onClick={() => toggleSubtask(sub.id)}
                    className="flex items-center gap-2.5 p-2 rounded-xl bg-white/2 border border-white/5 hover:border-primary/20 cursor-pointer transition-all group/sub"
                  >
                    {sub.completed ? (
                      <CheckCircle2 className="w-3.5 h-3.5 text-secondary shrink-0" />
                    ) : (
                      <Circle className="w-3.5 h-3.5 text-white/10 group-hover/sub:text-primary/40 shrink-0" />
                    )}
                    <span className={cn("text-[11px] truncate", sub.completed && "line-through text-muted-foreground")}>
                      {sub.title}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Footer - Only show if task exists */}
      {task && (
        <div className="px-4 py-2 bg-white/2 border-t border-white/5 flex items-center justify-between opacity-50 group-hover:opacity-100 transition-opacity">
          <div className="flex items-center gap-2">
             {task.dueDate && (
              <div className="flex items-center gap-1 text-[9px] font-bold text-muted-foreground uppercase">
                <Calendar className="w-2.5 h-2.5" />
                {new Date(task.dueDate).toLocaleDateString()}
              </div>
            )}
          </div>
          <div className="flex items-center gap-1.5">
             {task.tags.slice(0, 2).map(tag => (
               <span key={tag} className="text-[8px] bg-white/5 border border-white/10 px-1.5 py-0.5 rounded text-muted-foreground/50 uppercase font-bold">
                 {tag}
               </span>
             ))}
          </div>
        </div>
      )}
    </div>
  )
}
