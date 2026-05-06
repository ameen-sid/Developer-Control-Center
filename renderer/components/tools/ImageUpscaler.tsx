import React, { useState, useRef, useEffect } from 'react'
import { Upload, Download, RefreshCw, Maximize, Trash2, MoveHorizontal } from 'lucide-react'
import { Button } from '../ui/button' // Adjust this import path to match your project structure
import Upscaler from 'upscaler'
import esrganThick from '@upscalerjs/esrgan-thick/4x'

export const ImageUpscaler: React.FC = () => {
  const [selectedImage, setSelectedImage] = useState<string | null>(null)
  const [resultImage, setResultImage] = useState<string | null>(null)
  const [isProcessing, setIsProcessing] = useState(false)
  const [progress, setProgress] = useState(0)
  const [error, setError] = useState<string | null>(null)

  // State for the Before/After slider (0 to 100 percentage)
  const [sliderPosition, setSliderPosition] = useState<number>(50)

  const fileInputRef = useRef<HTMLInputElement>(null)
  const upscalerRef = useRef<any>(null)

  // Cleanup object URLs on unmount to prevent memory leaks
  useEffect(() => {
    return () => {
      if (selectedImage) URL.revokeObjectURL(selectedImage)
      if (resultImage) URL.revokeObjectURL(resultImage)
    }
  }, [selectedImage, resultImage])

  const handleImageSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (!file) return

    if (selectedImage) URL.revokeObjectURL(selectedImage)
    if (resultImage) URL.revokeObjectURL(resultImage)

    setSelectedImage(URL.createObjectURL(file))
    setResultImage(null)
    setError(null)
    setProgress(0)
    setSliderPosition(50) // Reset slider to middle
  }

  const handleUpscale = async () => {
    if (!selectedImage) return

    setIsProcessing(true)
    setError(null)
    setProgress(0)

    try {
      // Initialize Upscaler with the high-quality ESRGAN model
      if (!upscalerRef.current) {
        upscalerRef.current = new Upscaler({
          model: esrganThick
        })
      }

      const result = await upscalerRef.current.upscale(selectedImage, {
        patchSize: 64, // Lower this to 32 if you experience memory crashes on weaker devices
        padding: 2,
        progress: (amount: number) => setProgress(Math.round(amount * 100))
      })

      setResultImage(result)
    } catch (err: any) {
      console.error('Error upscaling image:', err)
      setError(err.message || 'Failed to upscale image. This tool requires a capable GPU/CPU.')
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

  const handleDownload = () => {
    if (!resultImage) return
    const a = document.createElement('a')
    a.href = resultImage
    a.download = 'upscaled-enhanced-image.png'
    document.body.appendChild(a)
    a.click()
    document.body.removeChild(a)
  }

  return (
    <div className="flex flex-col h-full animate-in fade-in duration-300">
      {/* Header Section */}
      <div className="mb-6">
        <h2 className="text-2xl font-bold text-foreground flex items-center gap-2">
          <Maximize className="w-6 h-6 text-primary" />
          AI Image Enhancer
        </h2>
        <p className="text-muted-foreground mt-1 text-sm">
          Upscale and enhance your images locally using ESRGAN models. Drag the slider to compare.
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6 flex-1 min-h-0">

        {/* Left Panel: Source Image */}
        <div className="flex flex-col gap-3">
          <div className="flex items-center justify-between">
            <h3 className="font-semibold text-sm uppercase tracking-wider text-muted-foreground">Original</h3>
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
                {selectedImage ? 'Change Image' : 'Select'}
              </Button>
            </div>
          </div>

          <div className="flex-1 border-2 border-dashed border-white/10 rounded-xl bg-black/20 flex flex-col items-center justify-center relative overflow-hidden min-h-[300px]">
            {selectedImage ? (
              <img
                src={selectedImage}
                alt="Source"
                className="w-full h-full object-contain p-2"
              />
            ) : (
              <div className="text-center p-6 text-muted-foreground flex flex-col items-center">
                <Maximize className="w-12 h-12 mb-3 opacity-20" />
                <p>No image selected</p>
              </div>
            )}
          </div>
        </div>

        {/* Right Panel: Result & Comparison */}
        <div className="flex flex-col gap-3">
          <div className="flex items-center justify-between">
            <h3 className="font-semibold text-sm uppercase tracking-wider text-muted-foreground">
              {resultImage ? "Before / After" : "Upscaled (4x)"}
            </h3>
            <div className="flex gap-2">
              {!resultImage && (
                <Button
                  variant="default"
                  size="sm"
                  onClick={handleUpscale}
                  disabled={!selectedImage || isProcessing}
                  className="shadow-lg shadow-primary/20"
                >
                  {isProcessing ? (
                    <>
                      <RefreshCw className="w-4 h-4 mr-2 animate-spin" />
                      Upscaling {progress > 0 ? `${progress}%` : ''}
                    </>
                  ) : (
                    'Enhance Quality'
                  )}
                </Button>
              )}
              {resultImage && (
                <Button
                  variant="outline"
                  size="sm"
                  onClick={handleClear}
                >
                  <Trash2 className="w-4 h-4 text-destructive" />
                </Button>
              )}
            </div>
          </div>

          <div className="flex-1 border-2 border-white/5 rounded-xl bg-black/40 flex flex-col items-center justify-center relative overflow-hidden min-h-[300px]">
            {resultImage ? (
              <div className="relative w-full h-full flex items-center justify-center overflow-hidden group">

                {/* 1. Original Image (Background) */}
                <img
                  src={selectedImage!}
                  alt="Original Before"
                  className="absolute w-full h-full object-contain p-2 pointer-events-none opacity-50"
                />

                {/* 2. Upscaled Image (Foreground, Clipped via Slider) */}
                <img
                  src={resultImage}
                  alt="Upscaled After"
                  className="absolute w-full h-full object-contain p-2 pointer-events-none"
                  style={{ clipPath: `polygon(0 0, ${sliderPosition}% 0, ${sliderPosition}% 100%, 0 100%)` }}
                />

                {/* 3. Visual Slider Line & Handle */}
                <div
                  className="absolute top-0 bottom-0 w-[2px] bg-white cursor-ew-resize flex items-center justify-center z-20 pointer-events-none"
                  style={{ left: `calc(${sliderPosition}% - 1px)` }}
                >
                  <div className="w-8 h-8 bg-white rounded-full flex items-center justify-center shadow-[0_0_15px_rgba(0,0,0,0.5)]">
                    <MoveHorizontal className="w-4 h-4 text-black" />
                  </div>
                </div>

                {/* 4. Invisible Range Input (Handles Dragging) */}
                <input
                  type="range"
                  min="0"
                  max="100"
                  value={sliderPosition}
                  onChange={(e) => setSliderPosition(Number(e.target.value))}
                  className="absolute inset-0 w-full h-full opacity-0 cursor-ew-resize z-30 m-0"
                />

                {/* 5. Download Button Overlay */}
                <div className="absolute bottom-4 right-4 z-40 pointer-events-auto">
                  <Button
                    size="sm"
                    onClick={handleDownload}
                    className="shadow-lg backdrop-blur-md bg-primary/90 hover:bg-primary"
                  >
                    <Download className="w-4 h-4 mr-2" />
                    Download
                  </Button>
                </div>
              </div>
            ) : isProcessing ? (
              <div className="text-center flex flex-col items-center gap-3 w-full px-12">
                <RefreshCw className="w-8 h-8 text-primary animate-spin" />
                <div className="text-sm text-primary animate-pulse font-medium">Enhancing Pixels...</div>
                <div className="w-full h-2 bg-white/10 rounded-full mt-2 overflow-hidden">
                  <div
                    className="h-full bg-primary transition-all duration-300 ease-out"
                    style={{ width: `${progress}%` }}
                  />
                </div>
                <p className="text-xs text-muted-foreground mt-2">This may take a moment depending on your hardware.</p>
              </div>
            ) : error ? (
              <div className="text-center p-6 text-destructive flex flex-col items-center">
                <p className="font-bold">Error Processing Image</p>
                <p className="text-sm mt-2 max-w-xs">{error}</p>
              </div>
            ) : (
              <div className="text-center p-6 text-muted-foreground flex flex-col items-center opacity-50">
                <p>Enhanced result will appear here</p>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  )
}