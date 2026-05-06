import React, { useState, useMemo } from 'react'
import { useTodo } from '../../hooks/useTodo'
import { TodoTask, TodoStatus, TodoPriority } from '../../types/todo'
import { TodoForm } from './TodoForm'
import { TodoItem } from './TodoItem'
import { Button } from '../ui/button'
import { ScrollArea } from '../ui/scroll-area'
import { 
  PlusCircle, 
  Search, 
  Filter, 
  SortAsc, 
  CheckCircle2, 
  Clock, 
  AlertCircle,
  Archive,
  MoreVertical
} from 'lucide-react'
import { cn } from '../../lib/utils'

export const TodoView: React.FC = () => {
  const { tasks, addTask, updateTask, deleteTask, toggleTaskStatus } = useTodo()
  const [searchQuery, setSearchQuery] = useState('')
  const [statusFilter, setStatusFilter] = useState<TodoStatus | 'all'>('all')
  const [priorityFilter, setPriorityFilter] = useState<TodoPriority | 'all'>('all')
  const [showForm, setShowForm] = useState(false)
  const [editingTask, setEditingTask] = useState<TodoTask | undefined>(undefined)

  const filteredTasks = useMemo(() => {
    return tasks.filter(task => {
      const matchesSearch = task.title.toLowerCase().includes(searchQuery.toLowerCase()) || 
                           task.description.toLowerCase().includes(searchQuery.toLowerCase())
      const matchesStatus = statusFilter === 'all' || task.status === statusFilter
      const matchesPriority = priorityFilter === 'all' || task.priority === priorityFilter
      return matchesSearch && matchesStatus && matchesPriority
    }).sort((a, b) => b.updatedAt - a.updatedAt)
  }, [tasks, searchQuery, statusFilter, priorityFilter])

  const stats = useMemo(() => {
    const total = tasks.length
    const completed = tasks.filter(t => t.status === 'completed').length
    const pending = tasks.filter(t => t.status === 'pending' || t.status === 'in-progress').length
    const highPriority = tasks.filter(t => t.priority === 'high' || t.priority === 'urgent').length
    return { total, completed, pending, highPriority }
  }, [tasks])

  const handleEdit = (task: TodoTask) => {
    setEditingTask(task)
    setShowForm(true)
  }

  const handleCloseForm = () => {
    setShowForm(false)
    setEditingTask(undefined)
  }

  return (
    <div className="flex flex-col h-full gap-6 animate-in fade-in duration-500">
      {/* Stats Header */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <StatCard 
          label="Total Tasks" 
          value={stats.total} 
          icon={<MoreVertical className="w-4 h-4 text-primary" />} 
          color="bg-primary/10 border-primary/20"
        />
        <StatCard 
          label="Completed" 
          value={stats.completed} 
          icon={<CheckCircle2 className="w-4 h-4 text-secondary" />} 
          color="bg-secondary/10 border-secondary/20"
        />
        <StatCard 
          label="Pending" 
          value={stats.pending} 
          icon={<Clock className="w-4 h-4 text-orange-500" />} 
          color="bg-orange-500/10 border-orange-500/20"
        />
        <StatCard 
          label="High Priority" 
          value={stats.highPriority} 
          icon={<AlertCircle className="w-4 h-4 text-destructive" />} 
          color="bg-destructive/10 border-destructive/20"
        />
      </div>

      {/* Action Bar */}
      <div className="flex flex-wrap items-center justify-between gap-4 glass p-4 rounded-2xl border border-white/5 shadow-xl">
        <div className="flex items-center gap-3 flex-1 min-w-[300px]">
          <div className="relative flex-1">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
            <input 
              type="text" 
              placeholder="Search tasks..." 
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full bg-white/5 border border-white/10 rounded-xl py-2 pl-10 pr-4 text-sm focus:outline-none focus:ring-2 focus:ring-primary/50 transition-all"
            />
          </div>
          <select 
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value as any)}
            className="bg-white/5 border border-white/10 rounded-xl px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary/50"
          >
            <option value="all" className='bg-white/5 text-black'>All Status</option>
            <option value="pending" className='bg-white/5 text-black'>Pending</option>
            <option value="in-progress" className='bg-white/5 text-black'>In Progress</option>
            <option value="completed" className='bg-white/5 text-black'>Completed</option>
            <option value="on-hold" className='bg-white/5 text-black'>On Hold</option>
            <option value="archived" className='bg-white/5 text-black'>Archived</option>
          </select>
          <select 
            value={priorityFilter}
            onChange={(e) => setPriorityFilter(e.target.value as any)}
            className="bg-white/5 border border-white/10 rounded-xl px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary/50"
          >
            <option value="all" className='bg-white/5 text-black'>All Priority</option>
            <option value="low" className='bg-white/5 text-black'>Low</option>
            <option value="medium" className='bg-white/5 text-black'>Medium</option>
            <option value="high" className='bg-white/5 text-black'>High</option>
            <option value="urgent" className='bg-white/5 text-black'>Urgent</option>
          </select>
        </div>
        <Button onClick={() => setShowForm(true)} className="rounded-xl gap-2 px-6 h-11 shadow-lg shadow-primary/20">
          <PlusCircle className="w-4 h-4" />
          Add Task
        </Button>
      </div>

      {/* Task List */}
      <ScrollArea className="flex-1 pr-4">
        {filteredTasks.length === 0 ? (
          <div className="flex flex-col items-center justify-center h-64 text-center">
            <div className="p-6 rounded-full bg-white/5 border border-white/10 mb-4">
              <Archive className="w-10 h-10 text-muted-foreground/30" />
            </div>
            <p className="text-muted-foreground font-medium">No tasks found</p>
            <p className="text-xs text-muted-foreground/50 mt-1">Try adjusting your filters or search query</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-4 pb-8">
            {filteredTasks.map(task => (
              <TodoItem 
                key={task.id} 
                task={task} 
                onToggle={() => toggleTaskStatus(task.id)}
                onEdit={() => handleEdit(task)}
                onDelete={() => deleteTask(task.id)}
                onUpdate={(t) => updateTask(t)}
              />
            ))}
          </div>
        )}
      </ScrollArea>

      <TodoForm 
        isOpen={showForm} 
        onClose={handleCloseForm} 
        onSave={(taskData) => {
          if (editingTask) {
            updateTask({ ...editingTask, ...taskData })
          } else {
            addTask(taskData as any)
          }
          handleCloseForm()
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
  <div className={cn("p-4 rounded-2xl border flex items-center justify-between shadow-sm", color)}>
    <div>
      <p className="text-[10px] font-bold uppercase tracking-widest text-muted-foreground mb-1">{label}</p>
      <p className="text-2xl font-bold text-foreground">{value}</p>
    </div>
    <div className="p-2 rounded-xl bg-white/5 border border-white/10">
      {icon}
    </div>
  </div>
)
