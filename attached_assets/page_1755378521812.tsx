"use client"

import type React from "react"

import { useState, useRef } from "react"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Progress } from "@/components/ui/progress"
import { Badge } from "@/components/ui/badge"
import { Separator } from "@/components/ui/separator"
import { Mic, Upload, Download, RotateCcw, FileText, Clock, Sparkles } from "lucide-react"
import { AudioRecorder } from "@/components/audio-recorder"
import { SlideViewer } from "@/components/slide-viewer"
import { ProcessingAnimation } from "@/components/processing-animation"

type Step = "input" | "processing" | "output"

interface Slide {
  id: number
  title: string
  bullets: string[]
  speakerNotes: string
}

export default function VoiceToSlideGenerator() {
  const [currentStep, setCurrentStep] = useState<Step>("input")
  const [audioFile, setAudioFile] = useState<File | null>(null)
  const [recordedBlob, setRecordedBlob] = useState<Blob | null>(null)
  const [processingProgress, setProcessingProgress] = useState(0)
  const [processingStage, setProcessingStage] = useState("")
  const [slides, setSlides] = useState<Slide[]>([])
  const [currentSlide, setCurrentSlide] = useState(0)
  const fileInputRef = useRef<HTMLInputElement>(null)

  const handleFileUpload = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0]
    if (file) {
      setAudioFile(file)
      setRecordedBlob(null)
    }
  }

  const handleRecordingComplete = (blob: Blob) => {
    setRecordedBlob(blob)
    setAudioFile(null)
  }

  const handleGenerate = async () => {
    setCurrentStep("processing")
    setProcessingProgress(0)

    // Simulate processing stages
    const stages = [
      { text: "Transcribing your audio...", progress: 25 },
      { text: "Analyzing content structure...", progress: 50 },
      { text: "Generating slides...", progress: 75 },
      { text: "Creating speaker notes...", progress: 100 },
    ]

    for (const stage of stages) {
      setProcessingStage(stage.text)
      await new Promise((resolve) => setTimeout(resolve, 1500))
      setProcessingProgress(stage.progress)
    }

    // Mock generated slides
    const mockSlides: Slide[] = [
      {
        id: 1,
        title: "Introduction",
        bullets: ["Welcome to our presentation", "Overview of key topics", "What you'll learn today"],
        speakerNotes:
          "Start with a warm welcome and briefly outline what the audience can expect to learn from this presentation.",
      },
      {
        id: 2,
        title: "Problem Statement",
        bullets: ["Current challenges in the market", "Pain points for users", "Opportunity for improvement"],
        speakerNotes:
          "Clearly articulate the problem you're solving. Use specific examples and data to make the problem tangible for your audience.",
      },
      {
        id: 3,
        title: "Our Solution",
        bullets: [
          "Innovative approach to solving the problem",
          "Key features and benefits",
          "Unique value proposition",
        ],
        speakerNotes:
          "Present your solution with confidence. Highlight what makes your approach different and better than existing alternatives.",
      },
      {
        id: 4,
        title: "Market Opportunity",
        bullets: ["Market size and growth potential", "Target audience analysis", "Competitive landscape"],
        speakerNotes:
          "Use concrete numbers and research to demonstrate the market opportunity. Show that you understand your competition and target market.",
      },
      {
        id: 5,
        title: "Next Steps",
        bullets: ["Implementation timeline", "Key milestones", "Call to action"],
        speakerNotes:
          "End with clear next steps and a compelling call to action. Make it easy for your audience to know how to engage with you further.",
      },
    ]

    setSlides(mockSlides)
    setCurrentSlide(0)
    setCurrentStep("output")
  }

  const handleReset = () => {
    setCurrentStep("input")
    setAudioFile(null)
    setRecordedBlob(null)
    setProcessingProgress(0)
    setProcessingStage("")
    setSlides([])
    setCurrentSlide(0)
    if (fileInputRef.current) {
      fileInputRef.current.value = ""
    }
  }

  const handleExportPDF = () => {
    // Mock PDF export
    console.log("Exporting to PDF...")
  }

  const handleExportToGoogleSlides = async () => {
    try {
      // Create a Google Slides presentation via Google Apps Script or API
      const presentationData = {
        title: "Voice-to-Slide Generated Presentation",
        slides: slides.map((slide) => ({
          title: slide.title,
          content: slide.bullets,
          notes: slide.speakerNotes,
        })),
      }

      // Mock Google Slides export - in real implementation, this would call Google Slides API
      console.log("[v0] Exporting to Google Slides:", presentationData)

      // Simulate API call
      await new Promise((resolve) => setTimeout(resolve, 1000))

      // In a real implementation, you would:
      // 1. Use Google Slides API to create a new presentation
      // 2. Add slides with the generated content
      // 3. Open the created presentation in a new tab

      alert("Export to Google Slides would open in a new tab (demo mode)")
    } catch (error) {
      console.error("Failed to export to Google Slides:", error)
      alert("Failed to export to Google Slides. Please try again.")
    }
  }

  return (
    <div className="min-h-screen bg-background">
      {/* Header */}
      <header className="border-b border-border bg-card/50 backdrop-blur-sm">
        <div className="container mx-auto px-4 py-6">
          <div className="flex items-center gap-3">
            <div className="flex items-center justify-center w-10 h-10 rounded-lg bg-primary text-primary-foreground">
              <Sparkles className="w-5 h-5" />
            </div>
            <div>
              <h1 className="text-2xl font-bold text-foreground">Voice-to-Slide Generator</h1>
              <p className="text-sm text-muted-foreground">Transform your spoken ideas into polished presentations</p>
            </div>
          </div>
        </div>
      </header>

      {/* Progress Steps */}
      <div className="container mx-auto px-4 py-8">
        <div className="flex items-center justify-center gap-4 mb-12">
          {[
            { step: "input", label: "Input Audio", icon: Mic },
            { step: "processing", label: "Generating", icon: Sparkles },
            { step: "output", label: "View & Export", icon: FileText },
          ].map(({ step, label, icon: Icon }, index) => (
            <div key={step} className="flex items-center gap-4">
              <div className="flex flex-col items-center gap-2">
                <div
                  className={`flex items-center justify-center w-12 h-12 rounded-full border-2 transition-colors ${
                    currentStep === step
                      ? "bg-primary border-primary text-primary-foreground"
                      : index < ["input", "processing", "output"].indexOf(currentStep)
                        ? "bg-primary/10 border-primary text-primary"
                        : "bg-muted border-border text-muted-foreground"
                  }`}
                >
                  <Icon className="w-5 h-5" />
                </div>
                <span
                  className={`text-sm font-medium ${currentStep === step ? "text-primary" : "text-muted-foreground"}`}
                >
                  {label}
                </span>
              </div>
              {index < 2 && (
                <div
                  className={`w-16 h-0.5 ${
                    index < ["input", "processing", "output"].indexOf(currentStep) ? "bg-primary" : "bg-border"
                  }`}
                />
              )}
            </div>
          ))}
        </div>

        {/* Step Content */}
        <div className="max-w-4xl mx-auto">
          {currentStep === "input" && (
            <Card className="border-border">
              <CardHeader className="text-center">
                <CardTitle className="text-2xl">Share Your Ideas</CardTitle>
                <CardDescription className="text-lg">
                  Upload an audio file or record directly in your browser (up to 3 minutes)
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-8">
                {/* File Upload */}
                <div className="space-y-4">
                  <h3 className="text-lg font-semibold flex items-center gap-2">
                    <Upload className="w-5 h-5" />
                    Upload Audio File
                  </h3>
                  <div className="border-2 border-dashed border-border rounded-lg p-8 text-center hover:border-primary/50 transition-colors">
                    <input
                      ref={fileInputRef}
                      type="file"
                      accept=".mp3,.wav,.m4a"
                      onChange={handleFileUpload}
                      className="hidden"
                    />
                    <Button variant="outline" onClick={() => fileInputRef.current?.click()} className="mb-4">
                      <Upload className="w-4 h-4 mr-2" />
                      Choose File
                    </Button>
                    <p className="text-sm text-muted-foreground">Supported formats: MP3, WAV, M4A (max 10MB)</p>
                    {audioFile && (
                      <div className="mt-4 p-3 bg-muted rounded-lg">
                        <p className="text-sm font-medium">{audioFile.name}</p>
                        <p className="text-xs text-muted-foreground">{(audioFile.size / 1024 / 1024).toFixed(2)} MB</p>
                      </div>
                    )}
                  </div>
                </div>

                <div className="flex items-center gap-4">
                  <Separator className="flex-1" />
                  <span className="text-sm text-muted-foreground">OR</span>
                  <Separator className="flex-1" />
                </div>

                {/* Audio Recorder */}
                <div className="space-y-4">
                  <h3 className="text-lg font-semibold flex items-center gap-2">
                    <Mic className="w-5 h-5" />
                    Record Audio
                  </h3>
                  <AudioRecorder onRecordingComplete={handleRecordingComplete} />
                  {recordedBlob && (
                    <div className="p-3 bg-muted rounded-lg">
                      <p className="text-sm font-medium">Recording completed</p>
                      <p className="text-xs text-muted-foreground">{(recordedBlob.size / 1024 / 1024).toFixed(2)} MB</p>
                    </div>
                  )}
                </div>

                {/* Generate Button */}
                <div className="pt-6">
                  <Button
                    onClick={handleGenerate}
                    disabled={!audioFile && !recordedBlob}
                    className="w-full h-12 text-lg"
                    size="lg"
                  >
                    <Sparkles className="w-5 h-5 mr-2" />
                    Generate Presentation
                  </Button>
                </div>
              </CardContent>
            </Card>
          )}

          {currentStep === "processing" && (
            <Card className="border-border">
              <CardContent className="py-12">
                <div className="text-center space-y-8">
                  <ProcessingAnimation />
                  <div className="space-y-4">
                    <h3 className="text-2xl font-semibold">Creating Your Presentation</h3>
                    <p className="text-lg text-muted-foreground">{processingStage}</p>
                    <div className="max-w-md mx-auto space-y-2">
                      <Progress value={processingProgress} className="h-2" />
                      <p className="text-sm text-muted-foreground">{processingProgress}% complete</p>
                    </div>
                  </div>
                </div>
              </CardContent>
            </Card>
          )}

          {currentStep === "output" && slides.length > 0 && (
            <div className="space-y-6">
              {/* Controls */}
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-4">
                  <Badge variant="secondary" className="text-sm">
                    {slides.length} slides generated
                  </Badge>
                  <div className="flex items-center gap-2 text-sm text-muted-foreground">
                    <Clock className="w-4 h-4" />
                    Ready to present
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <Button variant="outline" onClick={handleReset}>
                    <RotateCcw className="w-4 h-4 mr-2" />
                    Start Over
                  </Button>
                  <Button onClick={handleExportPDF}>
                    <Download className="w-4 h-4 mr-2" />
                    Export PDF
                  </Button>
                  {/* Added Google Slides export button */}
                  <Button onClick={handleExportToGoogleSlides}>
                    <Download className="w-4 h-4 mr-2" />
                    Export to Google Slides
                  </Button>
                </div>
              </div>

              {/* Slide Viewer */}
              <SlideViewer
                slides={slides}
                currentSlide={currentSlide}
                onSlideChange={setCurrentSlide}
                onExportToGoogleSlides={handleExportToGoogleSlides}
              />
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
