import React, { useState, useMemo } from 'react'
import { useTodo } from '../../hooks/useTodo'
import { TodoTask, TodoStatus, TodoPriority, TodoProject } from '../../types/todo'
import { TodoForm } from './TodoForm'
import { TodoItem } from './TodoItem'
import { Button } from '../ui/button'
import { ScrollArea } from '../ui/scroll-area'
import { 
  PlusCircle, 
  Search, 
  CheckCircle2, 
  Clock, 
  AlertCircle,
  Archive,
  Folder,
  FolderPlus,
  Trash2,
  Check,
  Briefcase,
  ListTodo,
  Sparkles
} from 'lucide-react'
import { cn } from '../../lib/utils'

const COLOR_PRESETS = [
  { value: '#3b82f6', label: 'Blue', colorClass: 'bg-blue-500' },
  { value: '#8b5cf6', label: 'Purple', colorClass: 'bg-purple-500' },
  { value: '#10b981', label: 'Emerald', colorClass: 'bg-emerald-500' },
  { value: '#f59e0b', label: 'Amber', colorClass: 'bg-amber-500' },
  { value: '#ef4444', label: 'Rose', colorClass: 'bg-rose-500' },
  { value: '#06b6d4', label: 'Cyan', colorClass: 'bg-cyan-500' },
]

export const TodoView: React.FC = () => {
  const { 
    tasks, 
    projects, 
    activeProjectId, 
    setActiveProjectId, 
    addProject, 
    deleteProject, 
    loading, 
    addTask, 
    updateTask, 
    deleteTask, 
    toggleTaskStatus 
  } = useTodo()

  const [searchQuery, setSearchQuery] = useState('')
  const [statusFilter, setStatusFilter] = useState<TodoStatus | 'all'>('all')
  const [priorityFilter, setPriorityFilter] = useState<TodoPriority | 'all'>('all')
  const [showTaskForm, setShowTaskForm] = useState(false)
  const [editingTask, setEditingTask] = useState<TodoTask | undefined>(undefined)

  // Project creation state
  const [showProjectForm, setShowProjectForm] = useState(false)
  const [newProjectName, setNewProjectName] = useState('')
  const [newProjectDesc, setNewProjectDesc] = useState('')
  const [newProjectColor, setNewProjectColor] = useState('#3b82f6')

  // Filter tasks to only show those belonging to the active project
  const activeTasks = useMemo(() => {
    return tasks.filter(task => task.projectId === activeProjectId)
  }, [tasks, activeProjectId])

  const filteredTasks = useMemo(() => {
    return activeTasks.filter(task => {
      const matchesSearch = task.title.toLowerCase().includes(searchQuery.toLowerCase()) || 
                           task.description.toLowerCase().includes(searchQuery.toLowerCase())
      const matchesStatus = statusFilter === 'all' || task.status === statusFilter
      const matchesPriority = priorityFilter === 'all' || task.priority === priorityFilter
      return matchesSearch && matchesStatus && matchesPriority
    }).sort((a, b) => b.updatedAt - a.updatedAt)
  }, [activeTasks, searchQuery, statusFilter, priorityFilter])

  const stats = useMemo(() => {
    const total = activeTasks.length
    const completed = activeTasks.filter(t => t.status === 'completed').length
    const pending = activeTasks.filter(t => t.status === 'pending' || t.status === 'in-progress').length
    const highPriority = activeTasks.filter(t => t.priority === 'high' || t.priority === 'urgent').length
    return { total, completed, pending, highPriority }
  }, [activeTasks])

  const handleEditTask = (task: TodoTask) => {
    setEditingTask(task)
    setShowTaskForm(true)
  }

  const handleCloseTaskForm = () => {
    setShowTaskForm(false)
    setEditingTask(undefined)
  }

  const handleCreateProject = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!newProjectName.trim()) return

    await addProject(newProjectName.trim(), newProjectDesc.trim(), newProjectColor)
    setNewProjectName('')
    setNewProjectDesc('')
    setNewProjectColor('#3b82f6')
    setShowProjectForm(false)
  }

  const handleDeleteProject = async (projectId: string, e: React.MouseEvent) => {
    e.stopPropagation()
    if (confirm('Are you sure you want to delete this project? This will permanently delete all tasks in it.')) {
      await deleteProject(projectId)
    }
  }

  const activeProject = useMemo(() => {
    return projects.find(p => p.id === activeProjectId)
  }, [projects, activeProjectId])

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center h-64 text-center">
        <div className="animate-spin rounded-full h-8 w-8 border-t-2 border-b-2 border-primary"></div>
        <p className="text-sm text-muted-foreground mt-4">Loading workspaces...</p>
      </div>
    )
  }

  // 1. Empty state if no projects exist
  if (projects.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[60vh] max-w-xl mx-auto text-center px-4 animate-in fade-in duration-500">
        <div className="p-8 rounded-full bg-primary/10 border border-primary/20 shadow-2xl shadow-primary/10 mb-6 animate-pulse">
          <FolderPlus className="w-16 h-16 text-primary" />
        </div>
        <h2 className="text-3xl font-bold tracking-tight text-white">Create Your First Todo Project</h2>
        <p className="text-muted-foreground mt-3 leading-relaxed">
          Before adding tasks, create a project to categorize your workspace. Each project contains its own separate todo lists, statistics, and subtasks.
        </p>

        <form onSubmit={handleCreateProject} className="w-full bg-white/5 border border-white/10 rounded-3xl p-6 mt-8 space-y-4 text-left shadow-2xl backdrop-blur-md">
          <div className="space-y-2">
            <label className="text-[10px] uppercase font-bold tracking-widest text-muted-foreground ml-1">Project Name</label>
            <input 
              required
              type="text" 
              placeholder="e.g. Backend API Refactor"
              value={newProjectName}
              onChange={(e) => setNewProjectName(e.target.value)}
              className="w-full bg-white/5 border border-white/10 rounded-2xl p-4 text-sm font-medium focus:outline-none focus:ring-2 focus:ring-primary/50 placeholder:opacity-30 text-white"
            />
          </div>

          <div className="space-y-2">
            <label className="text-[10px] uppercase font-bold tracking-widest text-muted-foreground ml-1">Description</label>
            <textarea 
              placeholder="Optional description of what this project focuses on..."
              value={newProjectDesc}
              onChange={(e) => setNewProjectDesc(e.target.value)}
              rows={2}
              className="w-full bg-white/5 border border-white/10 rounded-2xl p-4 text-sm focus:outline-none focus:ring-2 focus:ring-primary/50 resize-none placeholder:opacity-30 text-white"
            />
          </div>

          <div className="space-y-2">
            <label className="text-[10px] uppercase font-bold tracking-widest text-muted-foreground ml-1">Theme Color</label>
            <div className="flex gap-3 pt-1">
              {COLOR_PRESETS.map((preset) => (
                <button
                  key={preset.value}
                  type="button"
                  onClick={() => setNewProjectColor(preset.value)}
                  className={cn(
                    "w-8 h-8 rounded-full transition-transform active:scale-90 flex items-center justify-center border border-white/10",
                    preset.colorClass,
                    newProjectColor === preset.value && "scale-110 ring-2 ring-white/50"
                  )}
                >
                  {newProjectColor === preset.value && <Check className="w-4 h-4 text-white" />}
                </button>
              ))}
            </div>
          </div>

          <Button type="submit" className="w-full rounded-2xl h-12 shadow-xl shadow-primary/20 text-sm font-bold mt-2">
            Create Project & Get Started
          </Button>
        </form>
      </div>
    )
  }

  // 2. Normal View: Horizontal visual deck at the top, full width content below
  return (
    <div className="flex flex-col h-full gap-6 animate-in fade-in duration-500">
      
      {/* SECTION 1: Horizontal Workspace Deck */}
      <div className="flex flex-col gap-3 shrink-0">
        <div className="flex items-center justify-between px-1">
          <div className="flex items-center gap-2">
            <Briefcase className="w-5 h-5 text-primary" />
            <h2 className="text-sm font-black uppercase tracking-widest text-white/80">Active Workspaces</h2>
          </div>
          <Button 
            variant="ghost" 
            size="sm" 
            onClick={() => setShowProjectForm(!showProjectForm)} 
            className="h-8 px-3 rounded-xl bg-white/5 hover:bg-primary/20 border border-white/5 text-primary text-xs font-bold gap-1.5 transition-all"
          >
            <PlusCircle className="w-3.5 h-3.5" />
            NEW PROJECT
          </Button>
        </div>

        {/* Add Project inline modal/form */}
        {showProjectForm && (
          <div className="bg-white/5 border border-white/10 rounded-2xl p-5 mb-2 animate-in slide-in-from-top duration-300 shadow-2xl backdrop-blur-md max-w-xl">
            <form onSubmit={handleCreateProject} className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-1">
                  <label className="text-[9px] uppercase font-bold tracking-widest text-muted-foreground ml-0.5">Project Name</label>
                  <input 
                    required
                    type="text" 
                    placeholder="e.g. API Integration"
                    value={newProjectName}
                    onChange={(e) => setNewProjectName(e.target.value)}
                    className="w-full bg-white/5 border border-white/10 rounded-xl px-3 py-2 text-xs font-semibold focus:outline-none focus:ring-2 focus:ring-primary/50 text-white"
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-[9px] uppercase font-bold tracking-widest text-muted-foreground ml-0.5">Description</label>
                  <input 
                    type="text" 
                    placeholder="Brief description..."
                    value={newProjectDesc}
                    onChange={(e) => setNewProjectDesc(e.target.value)}
                    className="w-full bg-white/5 border border-white/10 rounded-xl px-3 py-2 text-xs focus:outline-none focus:ring-2 focus:ring-primary/50 text-white"
                  />
                </div>
              </div>
              <div className="flex items-center justify-between pt-2 border-t border-white/5">
                <div className="flex gap-2">
                  {COLOR_PRESETS.map((preset) => (
                    <button
                      key={preset.value}
                      type="button"
                      onClick={() => setNewProjectColor(preset.value)}
                      className={cn(
                        "w-5 h-5 rounded-full transition-transform active:scale-95 border border-white/10",
                        preset.colorClass,
                        newProjectColor === preset.value && "scale-110 ring-2 ring-white/50"
                      )}
                    />
                  ))}
                </div>
                <div className="flex gap-2">
                  <Button 
                    type="button" 
                    variant="ghost" 
                    onClick={() => setShowProjectForm(false)} 
                    className="h-8 px-3 rounded-lg text-[10px] uppercase font-black"
                  >
                    Cancel
                  </Button>
                  <Button 
                    type="submit" 
                    className="h-8 px-4 rounded-lg text-[10px] uppercase font-black shadow-lg shadow-primary/20"
                  >
                    Create
                  </Button>
                </div>
              </div>
            </form>
          </div>
        )}

        {/* Horizontal Scrollable Deck */}
        <div className="w-full overflow-x-auto pb-2 custom-scrollbar">
          <div className="flex gap-4 p-1 min-w-max">
            {projects.map((proj) => {
              const projTasks = tasks.filter(t => t.projectId === proj.id)
              const completedCount = projTasks.filter(t => t.status === 'completed').length
              const isSelected = activeProjectId === proj.id
              const percent = projTasks.length > 0 ? Math.round((completedCount / projTasks.length) * 100) : 0
              
              // SVG values for progress circle
              const radius = 16
              const circumference = 2 * Math.PI * radius
              const offset = circumference - (percent / 100) * circumference

              return (
                <div
                  key={proj.id}
                  onClick={() => setActiveProjectId(proj.id)}
                  className={cn(
                    "group/proj flex items-center p-4 rounded-2xl border cursor-pointer transition-all duration-300 relative overflow-hidden w-64 shadow-md",
                    isSelected 
                      ? "bg-white/5 border-primary/50 shadow-xl shadow-primary/5 -translate-y-0.5" 
                      : "bg-white/2 border-white/5 hover:border-white/20 hover:bg-white/4"
                  )}
                  style={{
                    boxShadow: isSelected ? `0 10px 25px -5px ${proj.color}15, 0 8px 10px -6px ${proj.color}10` : undefined
                  }}
                >
                  {/* Color strip accent on active */}
                  {isSelected && (
                    <div 
                      className="absolute top-0 left-0 right-0 h-[2px]" 
                      style={{ backgroundColor: proj.color || '#3b82f6' }}
                    />
                  )}

                  {/* Left Column: Progress Circle */}
                  <div className="relative w-10 h-10 flex items-center justify-center shrink-0 mr-3">
                    <svg className="w-10 h-10 transform -rotate-90">
                      {/* Background circle */}
                      <circle 
                        cx="20" 
                        cy="20" 
                        r={radius} 
                        className="stroke-white/5" 
                        strokeWidth="2.5"
                        fill="transparent"
                      />
                      {/* Foreground circle */}
                      <circle 
                        cx="20" 
                        cy="20" 
                        r={radius} 
                        stroke={proj.color || '#3b82f6'}
                        strokeWidth="2.5"
                        fill="transparent"
                        strokeDasharray={circumference}
                        strokeDashoffset={offset}
                        className="transition-all duration-500 ease-out"
                        strokeLinecap="round"
                      />
                    </svg>
                    <span className="absolute text-[8px] font-mono font-black text-white/90">{percent}%</span>
                  </div>

                  {/* Middle Column: Text */}
                  <div className="flex-grow min-w-0 mr-2">
                    <h3 className="text-xs font-black truncate text-white">{proj.name}</h3>
                    <p className="text-[9px] text-white/30 truncate mt-0.5 font-mono">
                      {projTasks.length} Tasks • {completedCount} Done
                    </p>
                  </div>

                  {/* Delete button (displays on hover) */}
                  <button
                    onClick={(e) => handleDeleteProject(proj.id, e)}
                    className="opacity-0 group-hover/proj:opacity-100 transition-opacity text-destructive p-1.5 rounded-lg hover:bg-destructive/10 shrink-0 ml-1"
                    title="Delete Workspace"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              )
            })}
          </div>
        </div>
      </div>

      {/* SECTION 2: Tasks & Stats for Active Workspace */}
      <div className="flex-1 flex flex-col gap-6 min-h-0">
        
        {/* Stats Row */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          <StatCard 
            label="Total Tasks" 
            value={stats.total} 
            icon={<ListTodo className="w-4 h-4" style={{ color: activeProject?.color || '#3b82f6' }} />} 
            color="bg-white/2 border-white/5"
          />
          <StatCard 
            label="Completed" 
            value={stats.completed} 
            icon={<CheckCircle2 className="w-4 h-4 text-emerald-400" />} 
            color="bg-emerald-500/5 border-emerald-500/10"
          />
          <StatCard 
            label="Pending" 
            value={stats.pending} 
            icon={<Clock className="w-4 h-4 text-orange-400" />} 
            color="bg-orange-500/5 border-orange-500/10"
          />
          <StatCard 
            label="High / Urgent" 
            value={stats.highPriority} 
            icon={<AlertCircle className="w-4 h-4 text-rose-500" />} 
            color="bg-rose-500/5 border-rose-500/10"
          />
        </div>

        {/* Filter / Action Bar */}
        <div className="flex flex-wrap items-center justify-between gap-4 glass p-4 rounded-2xl border border-white/5 shadow-xl shrink-0">
          <div className="flex items-center gap-3 flex-1 min-w-[300px]">
            <div className="relative flex-1">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground opacity-50" />
              <input 
                type="text" 
                placeholder="Search project tasks..." 
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full bg-white/5 border border-white/10 rounded-xl py-2 pl-10 pr-4 text-sm focus:outline-none focus:ring-2 focus:ring-primary/50 transition-all text-white placeholder:opacity-40"
              />
            </div>
            <select 
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value as any)}
              className="bg-white/5 border border-white/10 rounded-xl px-3 py-2 text-xs font-bold focus:outline-none focus:ring-2 focus:ring-primary/50 text-white"
            >
              <option value="all" className='bg-background text-white'>ALL STATUS</option>
              <option value="pending" className='bg-background text-white'>PENDING</option>
              <option value="in-progress" className='bg-background text-white'>IN PROGRESS</option>
              <option value="completed" className='bg-background text-white'>COMPLETED</option>
              <option value="on-hold" className='bg-background text-white'>ON HOLD</option>
              <option value="archived" className='bg-background text-white'>ARCHIVED</option>
            </select>
            <select 
              value={priorityFilter}
              onChange={(e) => setPriorityFilter(e.target.value as any)}
              className="bg-white/5 border border-white/10 rounded-xl px-3 py-2 text-xs font-bold focus:outline-none focus:ring-2 focus:ring-primary/50 text-white"
            >
              <option value="all" className='bg-background text-white'>ALL PRIORITY</option>
              <option value="low" className='bg-background text-white'>LOW</option>
              <option value="medium" className='bg-background text-white'>MEDIUM</option>
              <option value="high" className='bg-background text-white'>HIGH</option>
              <option value="urgent" className='bg-background text-white'>URGENT</option>
            </select>
          </div>
          <Button onClick={() => setShowTaskForm(true)} className="rounded-xl gap-2 px-6 h-11 shadow-lg shadow-primary/20 text-xs font-bold">
            <PlusCircle className="w-4 h-4" />
            ADD TASK
          </Button>
        </div>

        {/* Task List container */}
        <ScrollArea className="flex-grow min-h-0 pr-4">
          {filteredTasks.length === 0 ? (
            <div className="flex flex-col items-center justify-center h-64 text-center">
              <div className="p-6 rounded-full bg-white/5 border border-white/10 mb-4 opacity-50">
                <Archive className="w-10 h-10 text-muted-foreground/30" />
              </div>
              <p className="text-muted-foreground font-medium">No tasks found in this project</p>
              <p className="text-xs text-muted-foreground/50 mt-1">Add a task or adjust your search filters</p>
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-4 pb-12">
              {filteredTasks.map(task => (
                <TodoItem 
                  key={task.id} 
                  task={task} 
                  onToggle={() => toggleTaskStatus(task.id)}
                  onEdit={() => handleEditTask(task)}
                  onDelete={() => deleteTask(task.id)}
                  onUpdate={(t) => updateTask(t)}
                />
              ))}
            </div>
          )}
        </ScrollArea>
      </div>

      <TodoForm 
        isOpen={showTaskForm} 
        onClose={handleCloseTaskForm} 
        onSave={(taskData) => {
          if (editingTask) {
            updateTask({ ...editingTask, ...taskData } as TodoTask)
          } else {
            addTask(taskData as any)
          }
          handleCloseTaskForm()
        }}
        initialData={editingTask}
      />
    </div>
  )
}

interface StatCardProps {
  label: string
  value: number
  icon: React.ReactNode
  color: string
}

const StatCard: React.FC<StatCardProps> = ({ label, value, icon, color }) => (
  <div className={cn("p-4 rounded-2xl border flex items-center justify-between shadow-sm bg-white/2", color)}>
    <div>
      <p className="text-[9px] font-black uppercase tracking-widest text-muted-foreground mb-1">{label}</p>
      <p className="text-2xl font-black text-white">{value}</p>
    </div>
    <div className="p-2.5 rounded-xl bg-white/5 border border-white/10">
      {icon}
    </div>
  </div>
)
