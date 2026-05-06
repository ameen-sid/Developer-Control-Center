import React, { useState, useRef } from 'react'
import { Upload, Download, RefreshCw, Image as ImageIcon, Trash2 } from 'lucide-react'
import { Button } from '../ui/button'
import { removeBackground } from '@imgly/background-removal'

export const ImageBackgroundRemover: React.FC = () => {
  const [selectedImage, setSelectedImage] = useState<string | null>(null)
  const [resultImage, setResultImage] = useState<string | null>(null)
  const [isProcessing, setIsProcessing] = useState(false)
  const [progress, setProgress] = useState(0)
  const [error, setError] = useState<string | null>(null)
  
  const fileInputRef = useRef<HTMLInputElement>(null)

  const handleImageSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (!file) return

    if (selectedImage) URL.revokeObjectURL(selectedImage)
    if (resultImage) URL.revokeObjectURL(resultImage)

    setSelectedImage(URL.createObjectURL(file))
    setResultImage(null)
    setError(null)
    setProgress(0)
  }

  const handleRemoveBackground = async () => {
    if (!selectedImage) return

    setIsProcessing(true)
    setError(null)
    setProgress(0)

    try {
      // Create an absolute URL for the assets based on the current window location
      // This helps Nextron find the local assets when running fully offline
      let publicPath = window.location.origin + '/imgly/'
      if (window.location.protocol === 'file:') {
        // If it's pure file protocol (older nextron / electron), fallback to relative
        publicPath = './imgly/'
      }

      const config = {
        publicPath,
        progress: (key: string, current: number, total: number) => {
          if (total > 0) {
            setProgress(Math.round((current / total) * 100))
          }
        }
      }

      const blob = await removeBackground(selectedImage, config)
      const url = URL.createObjectURL(blob)
      setResultImage(url)
    } catch (err: any) {
      console.error('Error removing background:', err)
      setError(err.message || 'Failed to remove background. Ensure assets are accessible.')
      
      // Fallback: Try without publicPath in case local loading failed (uses CDN, but allows it to work if online)
      try {
        console.log("Retrying without local publicPath...")
        const blob = await removeBackground(selectedImage)
        const url = URL.createObjectURL(blob)
        setResultImage(url)
        setError(null)
      } catch (fallbackErr: any) {
        setError('Failed completely: ' + (fallbackErr.message || fallbackErr))
      }
    } finally {
      setIsProcessing(false)
    }
  }

  const handleClear = () => {
    if (selectedImage) URL.revokeObjectURL(selectedImage)
    if (resultImage) URL.revokeObjectURL(resultImage)
    setSelectedImage(null)
    setResultImage(null)
    setError(null)
    setProgress(0)
    if (fileInputRef.current) fileInputRef.current.value = ''
  }

  return (
    <div className="flex flex-col h-full animate-in fade-in duration-300">
      <div className="mb-6">
        <h2 className="text-2xl font-bold text-foreground flex items-center gap-2">
          <ImageIcon className="w-6 h-6 text-primary" />
          Image Background Remover
        </h2>
        <p className="text-muted-foreground mt-1 text-sm">
          Remove backgrounds locally using AI. Your images never leave your machine.
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6 flex-1 min-h-0">
        {/* Source Image Panel */}
        <div className="flex flex-col gap-3">
          <div className="flex items-center justify-between">
            <h3 className="font-semibold text-sm uppercase tracking-wider text-muted-foreground">Original Image</h3>
            <div className="flex gap-2">
              <input
                type="file"
                ref={fileInputRef}
                className="hidden"
                accept="image/png, image/jpeg, image/webp"
                onChange={handleImageSelect}
              />
              <Button 
                variant="outline" 
                size="sm" 
                onClick={() => fileInputRef.current?.click()}
                disabled={isProcessing}
              >
                <Upload className="w-4 h-4 mr-2" />
                Select Image
              </Button>
            </div>
          </div>
          
          <div className="flex-1 border-2 border-dashed border-white/10 rounded-xl bg-black/20 flex flex-col items-center justify-center relative overflow-hidden group">
            {selectedImage ? (
              <img 
                src={selectedImage} 
                alt="Source" 
                className="w-full h-full object-contain p-2"
              />
            ) : (
              <div className="text-center p-6 text-muted-foreground flex flex-col items-center">
                <ImageIcon className="w-12 h-12 mb-3 opacity-20" />
                <p>No image selected</p>
                <p className="text-xs opacity-50 mt-1">PNG, JPG or WebP</p>
              </div>
            )}
          </div>
        </div>

        {/* Result Image Panel */}
        <div className="flex flex-col gap-3">
          <div className="flex items-center justify-between">
            <h3 className="font-semibold text-sm uppercase tracking-wider text-muted-foreground">Result</h3>
            <div className="flex gap-2">
              <Button 
                variant="default" 
                size="sm" 
                onClick={handleRemoveBackground}
                disabled={!selectedImage || isProcessing || !!resultImage}
                className="shadow-lg shadow-primary/20"
              >
                {isProcessing ? (
                  <>
                    <RefreshCw className="w-4 h-4 mr-2 animate-spin" />
                    Processing {progress > 0 ? `${progress}%` : ''}
                  </>
                ) : (
                  'Remove Background'
                )}
              </Button>
              {resultImage && (
                <Button 
                  variant="outline" 
                  size="sm" 
                  onClick={handleClear}
                >
                  <Trash2 className="w-4 h-4" />
                </Button>
              )}
            </div>
          </div>

          <div className="flex-1 border-2 border-white/5 rounded-xl bg-black/40 flex flex-col items-center justify-center relative overflow-hidden checkerboard-bg">
            {resultImage ? (
              <>
                <img 
                  src={resultImage} 
                  alt="Result" 
                  className="w-full h-full object-contain p-2 relative z-10"
                />
                <div className="absolute bottom-4 right-4 z-20">
                  <Button 
                    size="sm" 
                    onClick={() => {
                      const a = document.createElement('a')
                      a.href = resultImage
                      a.download = 'removed-bg.png'
                      a.click()
                    }}
                  >
                    <Download className="w-4 h-4 mr-2" />
                    Download PNG
                  </Button>
                </div>
              </>
            ) : isProcessing ? (
              <div className="text-center flex flex-col items-center gap-3">
                <RefreshCw className="w-8 h-8 text-primary animate-spin" />
                <div className="text-sm text-primary animate-pulse">Running AI Model...</div>
                {progress > 0 && <div className="text-xs text-muted-foreground">{progress}% Model Loaded</div>}
              </div>
            ) : error ? (
              <div className="text-center p-6 text-destructive flex flex-col items-center">
                <p className="font-bold">Error</p>
                <p className="text-xs mt-1 max-w-xs">{error}</p>
              </div>
            ) : (
              <div className="text-center p-6 text-muted-foreground flex flex-col items-center opacity-50">
                <p>Result will appear here</p>
              </div>
            )}
          </div>
        </div>
      </div>

      <style dangerouslySetInnerHTML={{__html: `
        .checkerboard-bg {
          background-image: linear-gradient(45deg, rgba(255,255,255,0.05) 25%, transparent 25%), 
                            linear-gradient(-45deg, rgba(255,255,255,0.05) 25%, transparent 25%), 
                            linear-gradient(45deg, transparent 75%, rgba(255,255,255,0.05) 75%), 
                            linear-gradient(-45deg, transparent 75%, rgba(255,255,255,0.05) 75%);
          background-size: 20px 20px;
          background-position: 0 0, 0 10px, 10px -10px, -10px 0px;
        }
      `}} />
    </div>
  )
}
