import React from 'react'
import { TodoTask, SubTask } from '../../types/todo'
import { 
  CheckCircle2, 
  Circle, 
  Clock, 
  AlertCircle, 
  Tag, 
  Calendar, 
  Edit3, 
  Trash2,
  ChevronDown,
  ChevronUp,
  MoreHorizontal,
  ExternalLink
} from 'lucide-react'
import { cn } from '../../lib/utils'
import { Button } from '../ui/button'
import { useState } from 'react'

interface TodoItemProps {
  task: TodoTask
  onToggle: () => void
  onEdit: () => void
  onDelete: () => void
  onUpdate: (task: TodoTask) => void
}

export const TodoItem: React.FC<TodoItemProps> = ({ task, onToggle, onEdit, onDelete, onUpdate }) => {
  const [isExpanded, setIsExpanded] = useState(false)

  const completedSubtasks = task.subtasks.filter(s => s.completed).length
  const totalSubtasks = task.subtasks.length
  const progress = totalSubtasks > 0 ? Math.round((completedSubtasks / totalSubtasks) * 100) : 0

  const statusColors = {
    'pending': 'text-muted-foreground bg-white/5',
    'in-progress': 'text-blue-400 bg-blue-400/10',
    'completed': 'text-secondary bg-secondary/10',
    'on-hold': 'text-orange-400 bg-orange-400/10',
    'suspended': 'text-purple-400 bg-purple-400/10',
    'cancelled': 'text-destructive bg-destructive/10',
    'archived': 'text-muted-foreground/50 bg-white/5 opacity-50'
  }

  const priorityColors = {
    'low': 'text-blue-400',
    'medium': 'text-yellow-400',
    'high': 'text-orange-500',
    'urgent': 'text-destructive font-bold animate-pulse'
  }

  const toggleSubtask = (subtaskId: string) => {
    const newSubtasks = task.subtasks.map(s => 
      s.id === subtaskId ? { ...s, completed: !s.completed } : s
    )
    const newProgress = Math.round((newSubtasks.filter(s => s.completed).length / newSubtasks.length) * 100)
    onUpdate({ ...task, subtasks: newSubtasks, progress: newProgress })
  }

  return (
    <div className={cn(
      "group relative flex flex-col glass border border-white/5 rounded-2xl transition-all duration-300 hover:border-primary/30 hover:shadow-2xl hover:shadow-primary/5",
      task.status === 'completed' && "opacity-80"
    )}>
      {/* Header Info */}
      <div className="flex items-center gap-4 p-5">
        <button 
          onClick={onToggle}
          className="shrink-0 transition-transform active:scale-90"
        >
          {task.status === 'completed' ? (
            <CheckCircle2 className="w-6 h-6 text-secondary" />
          ) : (
            <Circle className="w-6 h-6 text-white/20 group-hover:text-primary/50" />
          )}
        </button>

        <div className="flex-1 min-w-0" onClick={() => setIsExpanded(!isExpanded)}>
          <div className="flex items-center gap-2 mb-1">
            <h3 className={cn(
              "text-base font-semibold truncate transition-all",
              task.status === 'completed' && "line-through text-muted-foreground"
            )}>
              {task.title}
            </h3>
            <span className={cn("text-[10px] px-2 py-0.5 rounded-full uppercase tracking-wider font-bold", statusColors[task.status])}>
              {task.status}
            </span>
            <span className={cn("text-[10px] uppercase font-bold", priorityColors[task.priority])}>
              {task.priority}
            </span>
          </div>
          <p className="text-sm text-muted-foreground truncate opacity-70">
            {task.description || "No description provided"}
          </p>
        </div>

        <div className="flex items-center gap-2">
          {totalSubtasks > 0 && (
            <div className="flex flex-col items-end mr-2">
               <span className="text-[10px] text-muted-foreground font-medium mb-1">
                {completedSubtasks}/{totalSubtasks} Subtasks
              </span>
              <div className="w-20 h-1.5 bg-white/5 rounded-full overflow-hidden border border-white/5">
                <div 
                  className="h-full bg-primary transition-all duration-500" 
                  style={{ width: `${progress}%` }}
                />
              </div>
            </div>
          )}
          <Button 
            variant="ghost" 
            size="icon" 
            onClick={(e) => {
              e.stopPropagation()
              if (window.ipc?.openSticky) window.ipc.openSticky(task.id)
            }} 
            className="h-9 w-9 rounded-xl opacity-100 transition-opacity text-primary hover:bg-primary/10"
            title="Float as Sticky Note"
          >
            <ExternalLink className="w-4 h-4" />
          </Button>
          <Button variant="ghost" size="icon" onClick={onEdit} className="h-9 w-9 rounded-xl opacity-100 transition-opacity">
            <Edit3 className="w-4 h-4" />
          </Button>
          <Button variant="ghost" size="icon" onClick={() => {
            if(confirm('Are you sure you want to delete this task?')) onDelete()
          }} className="h-9 w-9 rounded-xl opacity-100 transition-opacity text-destructive hover:bg-destructive/10">
            <Trash2 className="w-4 h-4" />
          </Button>
          <Button variant="ghost" size="icon" onClick={() => setIsExpanded(!isExpanded)} className="h-9 w-9 rounded-xl">
            {isExpanded ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
          </Button>
        </div>
      </div>

      {/* Expanded Content */}
      {isExpanded && (
        <div className="px-5 pb-5 pt-0 animate-in slide-in-from-top-2 duration-300 border-t border-white/5 mt-2">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6 pt-4">
            {/* Details */}
            <div className="space-y-4">
              {task.dueDate && (
                <div className="flex items-center gap-2 text-xs text-muted-foreground">
                  <Calendar className="w-3.5 h-3.5" />
                  <span>Due: {new Date(task.dueDate).toLocaleDateString()}</span>
                </div>
              )}
              {task.tags.length > 0 && (
                <div className="flex flex-wrap gap-2">
                  {task.tags.map(tag => (
                    <span key={tag} className="flex items-center gap-1 text-[10px] bg-white/5 border border-white/10 px-2 py-1 rounded-lg text-muted-foreground uppercase font-bold tracking-wider">
                      <Tag className="w-3 h-3" />
                      {tag}
                    </span>
                  ))}
                </div>
              )}
              {task.notes.length > 0 && (
                <div className="space-y-2">
                  <p className="text-[10px] uppercase font-bold tracking-widest text-muted-foreground/50">Notes</p>
                  <ul className="text-xs text-muted-foreground/80 space-y-1">
                    {task.notes.map((note, i) => <li key={i} className="flex gap-2"><span>•</span> {note}</li>)}
                  </ul>
                </div>
              )}
            </div>

            {/* Subtasks */}
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <p className="text-[10px] uppercase font-bold tracking-widest text-muted-foreground/50">Subtasks</p>
                <span className="text-[10px] font-mono text-primary bg-primary/10 px-2 py-0.5 rounded-full">{progress}%</span>
              </div>
              {task.subtasks.length > 0 ? (
                <div className="space-y-2">
                  {task.subtasks.map(sub => (
                    <div 
                      key={sub.id} 
                      onClick={() => toggleSubtask(sub.id)}
                      className="flex items-center gap-3 p-2 rounded-xl bg-white/5 border border-white/5 hover:border-primary/20 cursor-pointer group/sub"
                    >
                      {sub.completed ? (
                        <CheckCircle2 className="w-4 h-4 text-secondary shrink-0" />
                      ) : (
                        <Circle className="w-4 h-4 text-white/20 group-hover/sub:text-primary/50 shrink-0" />
                      )}
                      <span className={cn("text-xs truncate", sub.completed && "line-through text-muted-foreground")}>
                        {sub.title}
                      </span>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="text-xs text-muted-foreground/30 italic">No subtasks added</p>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
