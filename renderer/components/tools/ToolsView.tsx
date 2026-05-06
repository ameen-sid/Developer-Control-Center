import React, { useState } from 'react'
import { ImageBackgroundRemover } from '../tools/ImageBackgroundRemover'
import { ImageUpscaler } from '../tools/ImageUpscaler'
import { ModelViewer } from './ModelViewer'

export type ToolType = 'bg-remover' | 'upscaler' | 'model-viewer'

export const ToolsView: React.FC = () => {
  const [activeTool, setActiveTool] = useState<ToolType>('bg-remover')

  const renderTool = () => {
    switch (activeTool) {
      case 'bg-remover':
        return <ImageBackgroundRemover />
      case 'upscaler':
        return <ImageUpscaler />
      case 'model-viewer':
        return <ModelViewer/>
      default:
        return null
    }
  }

  return (
    <div className="flex flex-col h-full bg-background rounded-xl border border-white/5 overflow-hidden">
      {/* Tool Navigation */}
      <div className="flex border-b border-border p-2 gap-2 bg-surface">
        <button
          onClick={() => setActiveTool('bg-remover')}
          className={`px-4 py-2 rounded-lg text-sm font-medium transition-all ${
            activeTool === 'bg-remover'
              ? 'bg-primary/10 text-primary border border-primary/20 shadow-sm'
              : 'text-muted-foreground hover:bg-white/5 hover:text-foreground border border-transparent'
          }`}
        >
          Background Remover
        </button>
        <button
          onClick={() => setActiveTool('upscaler')}
          className={`px-4 py-2 rounded-lg text-sm font-medium transition-all ${
            activeTool === 'upscaler'
              ? 'bg-primary/10 text-primary border border-primary/20 shadow-sm'
              : 'text-muted-foreground hover:bg-white/5 hover:text-foreground border border-transparent'
          }`}
        >
          Image Upscaler
        </button>
        <button
          onClick={() => setActiveTool('model-viewer')}
          className={`px-4 py-2 rounded-lg text-sm font-medium transition-all ${
            activeTool === 'model-viewer'
              ? 'bg-primary/10 text-primary border border-primary/20 shadow-sm'
              : 'text-muted-foreground hover:bg-white/5 hover:text-foreground border border-transparent'
          }`}
        >
          Model Viewer
        </button>
      </div>

      {/* Tool Content */}
      <div className="flex-1 overflow-auto p-4 bg-background/50">
        {renderTool()}
      </div>
    </div>
  )
}
