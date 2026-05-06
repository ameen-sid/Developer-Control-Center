import { useState, useEffect, useCallback } from 'react'
import { TodoTask } from '../types/todo'
import { v4 as uuidv4 } from 'uuid'

export const useTodo = () => {
  const [tasks, setTasks] = useState<TodoTask[]>([])
  const [loading, setLoading] = useState(true)


  useEffect(() => {
    const loadTasks = async () => {
      console.log('[useTodo] window.ipc defined:', !!window.ipc)
      if (!window.ipc) return
      try {
        const storedTasks = await window.ipc.getTodos()
        console.log('[useTodo] Loaded tasks:', storedTasks?.length || 0)
        setTasks(storedTasks)
      } catch (error) {
        console.error('Failed to load tasks:', error)
      } finally {
        setLoading(false)
      }
    }
    loadTasks()
  }, [])

  useEffect(() => {
    if (!window.ipc?.onTodoUpdated) return
    const unsub = window.ipc.onTodoUpdated((updatedTask: TodoTask) => {
      setTasks(prev => prev.map(t => t.id === updatedTask.id ? updatedTask : t))
    })
    return () => unsub?.()
  }, [])

  const saveTasks = useCallback(async (newTasks: TodoTask[]) => {
    if (!window.ipc) return
    try {
      await window.ipc.saveTodos(newTasks)
      setTasks(newTasks)
    } catch (error) {
      console.error('Failed to save tasks:', error)
    }
  }, [])

  const addTask = useCallback(async (task: Omit<TodoTask, 'id' | 'createdAt' | 'updatedAt' | 'progress'>) => {
    const now = Date.now()
    const newTask: TodoTask = {
      ...task,
      id: uuidv4(),
      createdAt: now,
      updatedAt: now,
      progress: 0,
      subtasks: task.subtasks || [],
      tags: task.tags || [],
      notes: task.notes || [],
    }
    const newTasks = [...tasks, newTask]
    await saveTasks(newTasks)
    return newTask
  }, [tasks, saveTasks])

  const updateTask = useCallback(async (updatedTask: TodoTask) => {
    const now = Date.now()
    const finalTask = { ...updatedTask, updatedAt: now }
    
    // Optimistic local update
    setTasks(prev => prev.map(t => t.id === updatedTask.id ? finalTask : t))
    
    // Atomic remote update
    if (window.ipc?.updateTodo) {
      await window.ipc.updateTodo(finalTask)
    }
  }, [])

  const deleteTask = useCallback(async (taskId: string) => {
    const newTasks = tasks.filter(t => t.id !== taskId)
    await saveTasks(newTasks)
  }, [tasks, saveTasks])

  const toggleTaskStatus = useCallback(async (taskId: string) => {
    const task = tasks.find(t => t.id === taskId)
    if (!task) return

    const newStatus = task.status === 'completed' ? 'pending' : 'completed'
    const finalTask = { ...task, status: newStatus as any, updatedAt: Date.now() }
    
    await updateTask(finalTask)
  }, [tasks, updateTask])

  return {
    tasks,
    loading,
    addTask,
    updateTask,
    deleteTask,
    toggleTaskStatus,
    refreshTasks: async () => {
      if (!window.ipc) return
      const storedTasks = await window.ipc.getTodos()
      setTasks(storedTasks)
    }
  }
}
