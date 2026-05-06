import React, { useState, useEffect } from 'react'
import * as Dialog from '@radix-ui/react-dialog'
import { X, Plus, Trash2, CheckCircle2, Circle } from 'lucide-react'
import { TodoTask, TodoStatus, TodoPriority, SubTask } from '../../types/todo'
import { Button } from '../ui/button'
import { cn } from '../../lib/utils'
import { v4 as uuidv4 } from 'uuid'

interface TodoFormProps {
  isOpen: boolean
  onClose: () => void
  onSave: (task: Partial<TodoTask>) => void
  initialData?: TodoTask
}

export const TodoForm: React.FC<TodoFormProps> = ({ isOpen, onClose, onSave, initialData }) => {
  const [title, setTitle] = useState('')
  const [description, setDescription] = useState('')
  const [status, setStatus] = useState<TodoStatus>('pending')
  const [priority, setPriority] = useState<TodoPriority>('medium')
  const [dueDate, setDueDate] = useState<string>('')
  const [tags, setTags] = useState<string[]>([])
  const [newTag, setNewTag] = useState('')
  const [subtasks, setSubtasks] = useState<SubTask[]>([])
  const [newSubtask, setNewSubtask] = useState('')

  useEffect(() => {
    if (initialData) {
      setTitle(initialData.title)
      setDescription(initialData.description)
      setStatus(initialData.status)
      setPriority(initialData.priority)
      setDueDate(initialData.dueDate ? new Date(initialData.dueDate).toISOString().split('T')[0] : '')
      setTags(initialData.tags)
      setSubtasks(initialData.subtasks)
    } else {
      setTitle('')
      setDescription('')
      setStatus('pending')
      setPriority('medium')
      setDueDate('')
      setTags([])
      setSubtasks([])
    }
  }, [initialData, isOpen])

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault()
    if (!title.trim()) return

    onSave({
      title,
      description,
      status,
      priority,
      dueDate: dueDate ? new Date(dueDate).getTime() : undefined,
      tags,
      subtasks,
    })
  }

  const addTag = () => {
    if (newTag.trim() && !tags.includes(newTag.trim())) {
      setTags([...tags, newTag.trim()])
      setNewTag('')
    }
  }

  const removeTag = (tag: string) => {
    setTags(tags.filter(t => t !== tag))
  }

  const addSubtask = () => {
    if (newSubtask.trim()) {
      setSubtasks([...subtasks, {
        id: uuidv4(),
        title: newSubtask.trim(),
        completed: false,
        createdAt: Date.now()
      }])
      setNewSubtask('')
    }
  }

  const toggleSubtask = (id: string) => {
    setSubtasks(subtasks.map(s => s.id === id ? { ...s, completed: !s.completed } : s))
  }

  const removeSubtask = (id: string) => {
    setSubtasks(subtasks.filter(s => s.id !== id))
  }

  return (
    <Dialog.Root open={isOpen} onOpenChange={(open) => !open && onClose()}>
      <Dialog.Portal>
        <Dialog.Overlay className="fixed inset-0 bg-black/60 backdrop-blur-sm z-50 animate-in fade-in duration-300" />
        <Dialog.Content className="fixed top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[600px] max-h-[85vh] bg-surface border border-white/10 rounded-3xl shadow-2xl z-50 flex flex-col overflow-hidden animate-in zoom-in-95 fade-in duration-300">
          
          <div className="flex items-center justify-between p-6 border-b border-white/5 bg-white/2 space-y-1">
            <div>
              <Dialog.Title className="text-xl font-bold tracking-tight">
                {initialData ? 'Edit Task' : 'Create New Task'}
              </Dialog.Title>
              <Dialog.Description className="text-xs text-muted-foreground uppercase tracking-widest font-bold">
                Configure your task details and subtasks
              </Dialog.Description>
            </div>
            <Dialog.Close asChild>
              <Button variant="ghost" size="icon" className="rounded-xl h-10 w-10">
                <X className="w-5 h-5" />
              </Button>
            </Dialog.Close>
          </div>

          <form onSubmit={handleSave} className="flex-1 overflow-y-auto custom-scrollbar p-8 space-y-6">
            <div className="space-y-4">
              <div className="space-y-2">
                <label className="text-[10px] uppercase font-bold tracking-widest text-muted-foreground ml-1">Task Title</label>
                <input 
                  autoFocus
                  required
                  type="text" 
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="What needs to be done?"
                  className="w-full bg-white/5 border border-white/10 rounded-2xl p-4 text-lg font-medium focus:outline-none focus:ring-2 focus:ring-primary/50 placeholder:opacity-30"
                />
              </div>

              <div className="space-y-2">
                <label className="text-[10px] uppercase font-bold tracking-widest text-muted-foreground ml-1">Description</label>
                <textarea 
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="Add more details about this task..."
                  rows={3}
                  className="w-full bg-white/5 border border-white/10 rounded-2xl p-4 text-sm focus:outline-none focus:ring-2 focus:ring-primary/50 resize-none placeholder:opacity-30"
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <label className="text-[10px] uppercase font-bold tracking-widest text-muted-foreground ml-1">Status</label>
                  <select 
                    value={status}
                    onChange={(e) => setStatus(e.target.value as any)}
                    className="w-full bg-white/5 border border-white/10 rounded-xl px-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-primary/50"
                  >
                    <option value="pending" className='bg-white/5 text-black'>Pending</option>
                    <option value="in-progress" className='bg-white/5 text-black'>In Progress</option>
                    <option value="completed" className='bg-white/5 text-black'>Completed</option>
                    <option value="on-hold" className='bg-white/5 text-black'>On Hold</option>
                    <option value="suspended" className='bg-white/5 text-black'>Suspended</option>
                    <option value="cancelled" className='bg-white/5 text-black'>Cancelled</option>
                  </select>
                </div>
                <div className="space-y-2">
                  <label className="text-[10px] uppercase font-bold tracking-widest text-muted-foreground ml-1">Priority</label>
                  <select 
                    value={priority}
                    onChange={(e) => setPriority(e.target.value as any)}
                    className="w-full bg-white/5 border border-white/10 rounded-xl px-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-primary/50"
                  >
                    <option value="low" className='bg-white/5 text-black'>Low</option>
                    <option value="medium" className='bg-white/5 text-black'>Medium</option>
                    <option value="high" className='bg-white/5 text-black'>High</option>
                    <option value="urgent" className='bg-white/5 text-black'>Urgent</option>
                  </select>
                </div>
              </div>

              <div className="space-y-2">
                <label className="text-[10px] uppercase font-bold tracking-widest text-muted-foreground ml-1">Due Date</label>
                <input 
                  type="date" 
                  value={dueDate}
                  onChange={(e) => setDueDate(e.target.value)}
                  className="w-full bg-white/5 border border-white/10 rounded-xl px-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-primary/50 color-scheme-dark"
                />
              </div>

              {/* Tags Section */}
              <div className="space-y-3">
                <label className="text-[10px] uppercase font-bold tracking-widest text-muted-foreground ml-1">Tags / Categories</label>
                <div className="flex flex-wrap gap-2 mb-2">
                  {tags.map(tag => (
                    <span key={tag} className="flex items-center gap-1.5 bg-primary/10 text-primary px-3 py-1.5 rounded-xl text-[10px] font-bold uppercase tracking-wider border border-primary/20">
                      {tag}
                      <button type="button" onClick={() => removeTag(tag)} className="hover:text-destructive">
                        <X className="w-3 h-3" />
                      </button>
                    </span>
                  ))}
                </div>
                <div className="flex gap-2">
                  <input 
                    type="text" 
                    value={newTag}
                    onChange={(e) => setNewTag(e.target.value)}
                    onKeyDown={(e) => e.key === 'Enter' && (e.preventDefault(), addTag())}
                    placeholder="Add a tag..."
                    className="flex-1 bg-white/5 border border-white/10 rounded-xl px-4 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary/50"
                  />
                  <Button type="button" variant="outline" size="icon" onClick={addTag} className="rounded-xl border-white/10">
                    <Plus className="w-4 h-4" />
                  </Button>
                </div>
              </div>

              {/* Subtasks Section */}
              <div className="space-y-3">
                <div className="flex items-center justify-between ml-1">
                  <label className="text-[10px] uppercase font-bold tracking-widest text-muted-foreground">Subtasks</label>
                  <span className="text-[10px] font-mono opacity-40">{subtasks.length} Total</span>
                </div>
                <div className="space-y-2">
                  {subtasks.map(sub => (
                    <div key={sub.id} className="flex items-center gap-3 p-3 rounded-2xl bg-white/2 border border-white/5 group">
                      <button type="button" onClick={() => toggleSubtask(sub.id)}>
                        {sub.completed ? <CheckCircle2 className="w-4 h-4 text-secondary" /> : <Circle className="w-4 h-4 text-white/20" />}
                      </button>
                      <span className={cn("flex-1 text-xs truncate", sub.completed && "line-through text-muted-foreground")}>{sub.title}</span>
                      <button type="button" onClick={() => removeSubtask(sub.id)} className="opacity-0 group-hover:opacity-100 transition-opacity text-destructive">
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  ))}
                </div>
                <div className="flex gap-2">
                  <input 
                    type="text" 
                    value={newSubtask}
                    onChange={(e) => setNewSubtask(e.target.value)}
                    onKeyDown={(e) => e.key === 'Enter' && (e.preventDefault(), addSubtask())}
                    placeholder="Add a subtask..."
                    className="flex-1 bg-white/5 border border-white/10 rounded-xl px-4 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary/50"
                  />
                  <Button type="button" variant="outline" size="icon" onClick={addSubtask} className="rounded-xl border-white/10">
                    <Plus className="w-4 h-4" />
                  </Button>
                </div>
              </div>
            </div>
          </form>

          <div className="p-6 border-t border-white/5 bg-white/2 flex gap-3">
            <Button variant="outline" onClick={onClose} className="flex-1 rounded-xl h-11 border-white/10">Cancel</Button>
            <Button onClick={handleSave} className="flex-1 rounded-xl h-11 shadow-lg shadow-primary/20">Save Task</Button>
          </div>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  )
}
