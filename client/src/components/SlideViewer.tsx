import { useState, useRef, useEffect } from "react"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { ChevronLeft, ChevronRight, FileText, ExternalLink, Maximize, Minimize } from "lucide-react"

interface Slide {
  title: string
  bullets: string[]
  speakerNotes: string
}

interface SlideViewerProps {
  slides: Slide[]
  currentSlide: number
  onSlideChange: (index: number) => void
  onExportToGoogleSlides?: () => void
}

export function SlideViewer({ slides, currentSlide, onSlideChange, onExportToGoogleSlides }: SlideViewerProps) {
  const slide = slides[currentSlide]
  const [isFullscreen, setIsFullscreen] = useState(false)
  const containerRef = useRef<HTMLDivElement>(null)

  const toggleFullscreen = async () => {
    if (!containerRef.current) return

    try {
      if (!isFullscreen) {
        if (containerRef.current.requestFullscreen) {
          await containerRef.current.requestFullscreen()
        } else if ((containerRef.current as any).webkitRequestFullscreen) {
          await (containerRef.current as any).webkitRequestFullscreen()
        } else if ((containerRef.current as any).mozRequestFullScreen) {
          await (containerRef.current as any).mozRequestFullScreen()
        } else if ((containerRef.current as any).msRequestFullscreen) {
          await (containerRef.current as any).msRequestFullscreen()
        }
        // Don't set state here, let the event listener handle it
      } else {
        if (document.exitFullscreen) {
          await document.exitFullscreen()
        } else if ((document as any).webkitExitFullscreen) {
          await (document as any).webkitExitFullscreen()
        } else if ((document as any).mozCancelFullScreen) {
          await (document as any).mozCancelFullScreen()
        } else if ((document as any).msExitFullscreen) {
          await (document as any).msExitFullscreen()
        }
        // Don't set state here, let the event listener handle it
      }
    } catch (error) {
      console.error('Error toggling fullscreen:', error)
    }
  }

  // Listen for fullscreen changes
  const handleFullscreenChange = () => {
    const isFullscreenNow = !!(document.fullscreenElement || 
      (document as any).webkitFullscreenElement || 
      (document as any).mozFullScreenElement || 
      (document as any).msFullscreenElement)
    setIsFullscreen(isFullscreenNow)
  }

  // Add event listeners for fullscreen changes and keyboard navigation
  useEffect(() => {
    document.addEventListener('fullscreenchange', handleFullscreenChange)
    document.addEventListener('webkitfullscreenchange', handleFullscreenChange)
    document.addEventListener('mozfullscreenchange', handleFullscreenChange)
    document.addEventListener('msfullscreenchange', handleFullscreenChange)
    
    // Add keyboard navigation for fullscreen mode
    const handleKeyPress = (event: KeyboardEvent) => {
      if (isFullscreen) {
        if (event.key === 'ArrowLeft' && currentSlide > 0) {
          event.preventDefault()
          onSlideChange(currentSlide - 1)
        } else if (event.key === 'ArrowRight' && currentSlide < slides.length - 1) {
          event.preventDefault()
          onSlideChange(currentSlide + 1)
        } else if (event.key === 'Escape') {
          event.preventDefault()
          // Let the browser handle this naturally
        }
      }
    }

    document.addEventListener('keydown', handleKeyPress)
    
    return () => {
      document.removeEventListener('fullscreenchange', handleFullscreenChange)
      document.removeEventListener('webkitfullscreenchange', handleFullscreenChange)
      document.removeEventListener('mozfullscreenchange', handleFullscreenChange)
      document.removeEventListener('msfullscreenchange', handleFullscreenChange)
      document.removeEventListener('keydown', handleKeyPress)
    }
  }, [isFullscreen, currentSlide, slides.length, onSlideChange])

  if (!slide) return null

  return (
    <div 
      ref={containerRef}
      className={`flex border border-border rounded-lg overflow-hidden bg-card ${isFullscreen ? 'h-screen' : 'h-[600px]'}`}
    >
      {/* Left Sidebar - Slide Thumbnails - Only show when not in fullscreen */}
      {!isFullscreen && (
        <div className="w-64 border-r border-border bg-muted/30 flex flex-col">
        <div className="p-4 border-b border-border">
          <div className="flex items-center justify-between">
            <h3 className="font-semibold text-sm">Slides</h3>
            <Badge variant="outline" className="text-xs" data-testid="slide-count">
              {slides.length}
            </Badge>
          </div>
        </div>

        <div className="flex-1 overflow-y-auto p-2 space-y-2">
          {slides.map((slideItem, index) => (
            <button
              key={index}
              onClick={() => onSlideChange(index)}
              className={`w-full p-2 rounded-md border transition-all hover:shadow-sm ${
                index === currentSlide
                  ? "border-primary bg-primary/10 shadow-sm"
                  : "border-border bg-background hover:border-muted-foreground"
              }`}
              data-testid={`slide-thumbnail-${index}`}
            >
              {/* Slide Thumbnail */}
              <div className="aspect-video bg-background border border-border rounded text-xs p-2 mb-2">
                <div className="font-medium truncate mb-1">{slideItem.title}</div>
                <div className="space-y-0.5">
                  {slideItem.bullets.slice(0, 3).map((bullet, bulletIndex) => (
                    <div key={bulletIndex} className="flex items-start gap-1">
                      <div className="w-1 h-1 rounded-full bg-muted-foreground mt-1.5 flex-shrink-0" />
                      <span className="text-muted-foreground truncate text-xs">{bullet}</span>
                    </div>
                  ))}
                </div>
              </div>

              <div className="text-xs text-center text-muted-foreground">{index + 1}</div>
            </button>
          ))}
        </div>
        </div>
      )}

      {/* Main Content Area */}
      <div className="flex-1 flex flex-col">
        {/* Toolbar */}
        <div className="p-4 border-b border-border bg-background/50">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <div
                className={`inline-flex items-center justify-center rounded-md text-sm font-medium ring-offset-background transition-colors border border-input bg-background hover:bg-accent hover:text-accent-foreground h-9 px-3 select-none ${
                  currentSlide === 0 ? 'opacity-50' : 'cursor-pointer hover:bg-accent'
                }`}
                onPointerDown={(e) => {
                  e.preventDefault()
                  e.stopPropagation()
                  if (currentSlide > 0) {
                    console.log('Previous button clicked, moving from slide:', currentSlide, 'to:', currentSlide - 1)
                    onSlideChange(currentSlide - 1)
                  }
                }}
                style={{ userSelect: 'none', touchAction: 'manipulation' }}
                data-testid="button-previous-slide"
              >
                <ChevronLeft className="w-4 h-4" />
                {isFullscreen && <span className="ml-1 text-xs">Prev</span>}
              </div>
              <div
                className={`inline-flex items-center justify-center rounded-md text-sm font-medium ring-offset-background transition-colors border border-input bg-background hover:bg-accent hover:text-accent-foreground h-9 px-3 select-none ${
                  currentSlide === slides.length - 1 ? 'opacity-50' : 'cursor-pointer hover:bg-accent'
                }`}
                onPointerDown={(e) => {
                  e.preventDefault()
                  e.stopPropagation()
                  if (currentSlide < slides.length - 1) {
                    console.log('Next button clicked, moving from slide:', currentSlide, 'to:', currentSlide + 1)
                    onSlideChange(currentSlide + 1)
                  }
                }}
                style={{ userSelect: 'none', touchAction: 'manipulation' }}
                data-testid="button-next-slide"
              >
                <ChevronRight className="w-4 h-4" />
                {isFullscreen && <span className="ml-1 text-xs">Next</span>}
              </div>
              <Badge variant="outline" className="ml-2" data-testid="slide-indicator">
                {currentSlide + 1} / {slides.length}
              </Badge>
              <Button
                variant="outline"
                size="sm"
                onClick={toggleFullscreen}
                className="ml-2"
                data-testid="button-fullscreen"
              >
                {isFullscreen ? (
                  <><Minimize className="w-4 h-4 mr-2" />Exit Fullscreen</>
                ) : (
                  <><Maximize className="w-4 h-4 mr-2" />Fullscreen</>
                )}
              </Button>
            </div>

            {onExportToGoogleSlides && (
              <Button onClick={onExportToGoogleSlides} variant="outline" size="sm" data-testid="button-export-google-slides">
                <ExternalLink className="w-4 h-4 mr-2" />
                Export to Google Slides
              </Button>
            )}
          </div>
        </div>

        {/* Main Slide Display */}
        <div className="flex-1 p-8 overflow-auto">
          <div className="max-w-4xl mx-auto">
            <div className="aspect-video bg-white border border-border rounded-lg shadow-sm p-12 flex flex-col justify-center">
              <h1 className="text-4xl font-bold text-center mb-12 text-gray-900" data-testid={`slide-title-${currentSlide}`}>
                {slide.title}
              </h1>
              <ul className="space-y-6 text-xl">
                {slide.bullets.map((bullet, index) => (
                  <li key={index} className="flex items-start gap-4" data-testid={`slide-bullet-${currentSlide}-${index}`}>
                    <div className="w-3 h-3 rounded-full bg-blue-600 mt-2 flex-shrink-0" />
                    <span className="text-gray-800 leading-relaxed">{bullet}</span>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </div>

        {/* Speaker Notes Panel - Only show when not in fullscreen */}
        {!isFullscreen && (
          <div className="border-t border-border bg-muted/30 p-4">
            <div className="flex items-center gap-2 mb-2">
              <FileText className="w-4 h-4 text-muted-foreground" />
              <span className="text-sm font-medium">Speaker Notes</span>
            </div>
            <p className="text-sm text-muted-foreground leading-relaxed" data-testid={`speaker-notes-${currentSlide}`}>
              {slide.speakerNotes}
            </p>
          </div>
        )}
      </div>
    </div>
  )
}