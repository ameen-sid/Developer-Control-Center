import { useState, useEffect, useCallback } from 'react'
import { TodoTask } from '../types/todo'
import { v4 as uuidv4 } from 'uuid'

export const useTodo = () => {
  const [tasks, setTasks] = useState<TodoTask[]>([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    const loadTasks = async () => {
      try {
        const storedTasks = await window.ipc.getTodos()
        setTasks(storedTasks)
      } catch (error) {
        console.error('Failed to load tasks:', error)
      } finally {
        setLoading(false)
      }
    }
    loadTasks()
  }, [])

  const saveTasks = useCallback(async (newTasks: TodoTask[]) => {
    try {
      await window.ipc.saveTodos(newTasks)
      setTasks(newTasks)
    } catch (error) {
      console.error('Failed to save tasks:', error)
    }
  }, [])

  const addTask = useCallback((task: Omit<TodoTask, 'id' | 'createdAt' | 'updatedAt' | 'progress'>) => {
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
    saveTasks(newTasks)
  }, [tasks, saveTasks])

  const updateTask = useCallback((updatedTask: TodoTask) => {
    const now = Date.now()
    const newTasks = tasks.map(t => 
      t.id === updatedTask.id ? { ...updatedTask, updatedAt: now } : t
    )
    saveTasks(newTasks)
  }, [tasks, saveTasks])

  const deleteTask = useCallback((taskId: string) => {
    const newTasks = tasks.filter(t => t.id !== taskId)
    saveTasks(newTasks)
  }, [tasks, saveTasks])

  const toggleTaskStatus = useCallback((taskId: string) => {
    const newTasks = tasks.map(t => {
      if (t.id === taskId) {
        const newStatus = t.status === 'completed' ? 'pending' : 'completed'
        return { ...t, status: newStatus as any, updatedAt: Date.now() }
      }
      return t
    })
    saveTasks(newTasks)
  }, [tasks, saveTasks])

  return {
    tasks,
    loading,
    addTask,
    updateTask,
    deleteTask,
    toggleTaskStatus,
    refreshTasks: async () => {
      const storedTasks = await window.ipc.getTodos()
      setTasks(storedTasks)
    }
  }
}
