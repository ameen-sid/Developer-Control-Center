import { LayoutGrid, Wrench, Settings, ListTodo, Cpu, Zap, Globe } from 'lucide-react'
import { cn } from '../../lib/utils'
import Image from 'next/image'

export type ViewType = 'projects' | 'todo' | 'network' | 'settings' | 'resources' | 'ports' | 'tools'

interface SidebarProps {
  currentView: ViewType
  onViewChange: (view: ViewType) => void
}

export const Sidebar: React.FC<SidebarProps> = ({ currentView, onViewChange }) => {
  const navItems = [
    { id: 'projects' as ViewType, label: 'Projects', icon: LayoutGrid },
    { id: 'todo' as ViewType, label: 'Todo List', icon: ListTodo },
    { id: 'network' as ViewType, label: 'Network', icon: Globe },
    { id: 'ports' as ViewType, label: 'Port Resolver', icon: Zap },
    { id: 'resources' as ViewType, label: 'Resources', icon: Cpu },
    { id: 'tools' as ViewType, label: 'Tools', icon: Wrench },
    { id: 'settings' as ViewType, label: 'Settings', icon: Settings },
  ]

  return (
    <aside className="w-56 border-r border-border bg-surface flex flex-col h-full shrink-0">
      <div className="p-4">
        <div className="flex items-center gap-2 mb-2">
          <div className="w-6 h-6 flex items-center justify-center shrink-0">
            <Image src="/images/logo.png" priority={true} alt="Logo" width={24} height={24} />
          </div>
          <span className="font-bold tracking-tight text-md text-primary">
            Control Center
          </span>
        </div>
      </div>

      <nav className="flex-1 px-4 space-y-2 overflow-y-auto custom-scrollbar">
        {navItems.map((item) => {
          const Icon = item.icon
          const isActive = currentView === item.id

          return (
            <button
              key={item.id}
              onClick={() => onViewChange(item.id)}
              className={cn(
                "w-full flex items-center gap-3 px-4 py-2.5 text-sm font-medium transition-colors group cursor-pointer",
                isActive
                  ? "bg-white/5 border-l-2 border-primary text-foreground"
                  : "text-muted-foreground hover:bg-white/5 hover:text-foreground border-l-2 border-transparent"
              )}
            >
              <Icon className={cn("w-4 h-4", isActive ? "text-primary" : "text-muted-foreground group-hover:text-foreground")} />
              <span className="flex-1 text-left">{item.label}</span>
            </button>
          )
        })}
      </nav>
 
      <div className="p-4 border-t border-border space-y-4">
        <div className="text-[10px] font-bold tracking-widest text-muted-foreground uppercase mb-3 px-1">System Info</div>
        <div className="space-y-2.5 px-1">
          <div className="flex justify-between items-center text-xs">
            <span className="text-muted-foreground">Status</span>
            <div className="flex items-center gap-1.5 text-secondary">
              <div className="w-1.5 h-1.5 rounded-full bg-secondary" />
              <span className="text-[10px] uppercase font-bold">Online</span>
            </div>
          </div>
          <div className="flex justify-between items-center text-xs">
            <span className="text-muted-foreground">Engine</span>
            <span className="text-foreground font-mono text-[10px]">v1.1.0</span>
          </div>
        </div>
      </div>
    </aside>
  )
}
