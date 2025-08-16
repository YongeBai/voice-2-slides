import { useState, useRef } from "react";
import { Route, Link, useLocation } from "wouter";
import { QueryClientProvider } from "@tanstack/react-query";
import { queryClient } from "./lib/queryClient";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import { Mic, Upload, Download, RotateCcw, FileText, Clock, Sparkles, Save, Home } from "lucide-react";
import { AudioRecorder } from "@/components/AudioRecorder";
import { SlideViewer } from "@/components/SlideViewer";
import { ProcessingAnimation } from "@/components/ProcessingAnimation";
import SavedPresentations from "./components/SavedPresentations.tsx";
import { PresentationRecord } from "@shared/schema";
import { useToast } from "@/hooks/use-toast";

type Step = "input" | "processing" | "output";

interface Slide {
  title: string;
  bullets: string[];
  speakerNotes: string;
}

function VoiceToSlideGenerator() {
  const [currentStep, setCurrentStep] = useState<Step>("input");
  const [audioFile, setAudioFile] = useState<File | null>(null);
  const [recordedBlob, setRecordedBlob] = useState<Blob | null>(null);
  const [processingProgress, setProcessingProgress] = useState(0);
  const [processingStage, setProcessingStage] = useState("");
  const [slides, setSlides] = useState<Slide[]>([]);
  const [currentSlide, setCurrentSlide] = useState(0);
  const [savedPresentation, setSavedPresentation] = useState<PresentationRecord | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const { toast } = useToast();

  const handleFileUpload = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (file) {
      setAudioFile(file);
      setRecordedBlob(null);
    }
  };

  const handleRecordingComplete = (blob: Blob) => {
    setRecordedBlob(blob);
    setAudioFile(null);
  };

  const handleGenerate = async () => {
    setCurrentStep("processing");
    setProcessingProgress(0);

    try {
      // Create form data
      const formData = new FormData();
      const audioToProcess = audioFile || recordedBlob;
      
      if (!audioToProcess) {
        throw new Error('No audio file provided');
      }

      if (audioToProcess instanceof File) {
        formData.append('audio', audioToProcess);
      } else {
        // Convert blob to file
        const audioFile = new File([audioToProcess], 'recording.wav', { type: 'audio/wav' });
        formData.append('audio', audioFile);
      }

      // Simulate processing stages with real API call
      const stages = [
        { text: "Uploading your audio...", progress: 25 },
        { text: "Transcribing with AI...", progress: 50 },
        { text: "Analyzing content structure...", progress: 75 },
        { text: "Generating slides...", progress: 100 },
      ];

      let stageIndex = 0;
      const updateStage = () => {
        if (stageIndex < stages.length) {
          const stage = stages[stageIndex];
          setProcessingStage(stage.text);
          setProcessingProgress(stage.progress);
          stageIndex++;
          setTimeout(updateStage, 1000);
        }
      };
      updateStage();

      // Make API call to generate presentation
      const response = await fetch('/api/generate', {
        method: 'POST',
        body: formData,
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.message || 'Failed to generate presentation');
      }

      const result = await response.json();
      setSlides(result.slides);
      setSavedPresentation(result);
      setCurrentSlide(0);
      setCurrentStep("output");
      
      toast({
        title: "Success!",
        description: "Your presentation has been generated successfully.",
      });
    } catch (error) {
      console.error('Error generating presentation:', error);
      toast({
        title: "Error",
        description: error instanceof Error ? error.message : 'Failed to generate presentation',
        variant: "destructive",
      });
      setCurrentStep("input");
    }
  };

  const handleReset = () => {
    setCurrentStep("input");
    setAudioFile(null);
    setRecordedBlob(null);
    setProcessingProgress(0);
    setProcessingStage("");
    setSlides([]);
    setCurrentSlide(0);
    setSavedPresentation(null);
    if (fileInputRef.current) {
      fileInputRef.current.value = "";
    }
  };

  const handleExportPDF = async () => {
    try {
      const { jsPDF } = await import('jspdf');
      const html2canvas = (await import('html2canvas')).default;
      
      const pdf = new jsPDF('l', 'mm', 'a4');
      const pageWidth = pdf.internal.pageSize.getWidth();
      const pageHeight = pdf.internal.pageSize.getHeight();
      
      for (let i = 0; i < slides.length; i++) {
        const slide = slides[i];
        
        // Create a temporary slide element
        const slideElement = document.createElement('div');
        slideElement.style.width = '1056px';
        slideElement.style.height = '594px';
        slideElement.style.background = 'white';
        slideElement.style.padding = '60px';
        slideElement.style.fontFamily = 'Arial, sans-serif';
        slideElement.innerHTML = `
          <h1 style="font-size: 48px; font-weight: bold; text-align: center; margin-bottom: 60px; color: #1a1a1a;">${slide.title}</h1>
          <ul style="font-size: 24px; line-height: 1.8; color: #333;">
            ${slide.bullets.map(bullet => `<li style="margin-bottom: 20px; list-style: none; position: relative; padding-left: 30px;"><span style="position: absolute; left: 0; top: 0; color: #3b82f6; font-weight: bold;">•</span>${bullet}</li>`).join('')}
          </ul>
        `;
        
        document.body.appendChild(slideElement);
        
        const canvas = await html2canvas(slideElement, {
          scale: 2,
          useCORS: true,
          allowTaint: true
        });
        
        document.body.removeChild(slideElement);
        
        if (i > 0) pdf.addPage();
        
        const imgData = canvas.toDataURL('image/png');
        pdf.addImage(imgData, 'PNG', 0, 0, pageWidth, pageHeight);
      }
      
      const fileName = savedPresentation?.title || 'presentation';
      pdf.save(`${fileName}.pdf`);
      
      toast({
        title: "Success!",
        description: "PDF exported successfully.",
      });
    } catch (error) {
      console.error('Error exporting PDF:', error);
      toast({
        title: "Error",
        description: "Failed to export PDF. Please try again.",
        variant: "destructive",
      });
    }
  };

  const handleExportToGoogleSlides = async () => {
    try {
      if (!savedPresentation) {
        toast({
          title: "Error",
          description: "Please save the presentation first before exporting to Google Slides",
          variant: "destructive",
        });
        return;
      }

      // Check if we have an access token from URL (after OAuth)
      const urlParams = new URLSearchParams(window.location.search);
      let accessToken = urlParams.get('access_token');
      
      if (!accessToken) {
        // Check localStorage for previously stored token
        accessToken = localStorage.getItem('google_access_token');
      }
      
      if (!accessToken) {
        // Redirect to Google OAuth
        window.location.href = '/auth/google';
        return;
      }
      
      // Store token for future use
      localStorage.setItem('google_access_token', accessToken);
      
      // Remove token from URL for cleaner appearance
      if (urlParams.has('access_token')) {
        const newUrl = window.location.protocol + '//' + window.location.host + window.location.pathname;
        window.history.replaceState({}, document.title, newUrl);
      }
      
      // Call API to create Google Slides presentation
      const response = await fetch('/api/create-google-slides', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          accessToken: accessToken,
          presentationId: savedPresentation.id,
        }),
      });
      
      if (!response.ok) {
        const errorData = await response.json().catch(() => ({}));
        throw new Error(errorData.message || 'Failed to create Google Slides presentation');
      }
      
      const { url } = await response.json();
      
      // Open the Google Slides presentation in a new tab
      window.open(url, '_blank');
      
      toast({
        title: "Success!",
        description: "Google Slides presentation created successfully.",
      });
      
    } catch (error) {
      console.error('Error exporting to Google Slides:', error);
      
      // If authentication error, clear stored token and retry
      if (error instanceof Error && error.message.includes('authentication')) {
        localStorage.removeItem('google_access_token');
        toast({
          title: "Authentication Expired",
          description: "Please try again to re-authenticate.",
          variant: "destructive",
        });
        window.location.href = '/auth/google';
      } else {
        toast({
          title: "Error",
          description: `Failed to export to Google Slides: ${error instanceof Error ? error.message : 'Unknown error'}`,
          variant: "destructive",
        });
      }
    }
  };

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
                  data-testid={`step-${step}`}
                >
                  <Icon className="w-5 h-5" />
                </div>
                <span
                  className={`text-sm font-medium ${
                    currentStep === step ? "text-primary" : "text-muted-foreground"
                  }`}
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
                      data-testid="file-input"
                    />
                    <Button variant="outline" onClick={() => fileInputRef.current?.click()} className="mb-4" data-testid="button-choose-file">
                      <Upload className="w-4 h-4 mr-2" />
                      Choose File
                    </Button>
                    <p className="text-sm text-muted-foreground">Supported formats: MP3, WAV, M4A (max 10MB)</p>
                    {audioFile && (
                      <div className="mt-4 p-3 bg-muted rounded-lg" data-testid="uploaded-file-info">
                        <p className="text-sm font-medium" data-testid="file-name">{audioFile.name}</p>
                        <p className="text-xs text-muted-foreground" data-testid="file-size">{(audioFile.size / 1024 / 1024).toFixed(2)} MB</p>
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
                </div>

                {/* Generate Button */}
                <div className="pt-6">
                  <Button
                    onClick={handleGenerate}
                    disabled={!audioFile && !recordedBlob}
                    className="w-full h-12 text-lg"
                    size="lg"
                    data-testid="button-generate"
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
                    <p className="text-lg text-muted-foreground" data-testid="processing-stage">{processingStage}</p>
                    <div className="max-w-md mx-auto space-y-2">
                      <Progress value={processingProgress} className="h-2" data-testid="processing-progress" />
                      <p className="text-sm text-muted-foreground" data-testid="processing-percentage">{processingProgress}% complete</p>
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
                  <Badge variant="secondary" className="text-sm" data-testid="slides-count">
                    {slides.length} slides generated
                  </Badge>
                  <div className="flex items-center gap-2 text-sm text-muted-foreground">
                    <Clock className="w-4 h-4" />
                    Ready to present
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <Button variant="outline" onClick={handleReset} data-testid="button-start-over">
                    <RotateCcw className="w-4 h-4 mr-2" />
                    Start Over
                  </Button>
                  <Button onClick={handleExportPDF} data-testid="button-export-pdf">
                    <Download className="w-4 h-4 mr-2" />
                    Export PDF
                  </Button>
                  <Button onClick={handleExportToGoogleSlides} data-testid="button-export-google-slides">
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
  );
}

function App() {
  const [location] = useLocation();

  const handleViewPresentation = (presentation: PresentationRecord) => {
    // This will be handled by the SavedPresentations component directly
  };

  return (
    <QueryClientProvider client={queryClient}>
      <TooltipProvider>
        <div className="min-h-screen bg-background">
          {/* Navigation */}
          <nav className="border-b border-border bg-card">
            <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
              <div className="flex justify-between h-16">
                <div className="flex items-center">
                  <div className="flex items-center space-x-4">
                    <div className="flex items-center space-x-2">
                      <Mic className="h-8 w-8 text-primary" />
                      <span className="text-xl font-bold text-foreground">Voice-to-Slide</span>
                    </div>
                    <div className="hidden md:flex space-x-4">
                      <Link 
                        href="/" 
                        className={`px-3 py-2 rounded-md text-sm font-medium transition-colors ${
                          location === "/" 
                            ? "bg-primary text-primary-foreground" 
                            : "text-muted-foreground hover:text-foreground"
                        }`}
                        data-testid="nav-home"
                      >
                        <Home className="inline w-4 h-4 mr-2" />
                        Home
                      </Link>
                      <Link 
                        href="/saved" 
                        className={`px-3 py-2 rounded-md text-sm font-medium transition-colors ${
                          location === "/saved" 
                            ? "bg-primary text-primary-foreground" 
                            : "text-muted-foreground hover:text-foreground"
                        }`}
                        data-testid="nav-saved"
                      >
                        <Save className="inline w-4 h-4 mr-2" />
                        Saved Presentations
                      </Link>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </nav>

          {/* Main Content */}
          <main>
            <Route path="/" component={VoiceToSlideGenerator} />
            <Route path="/saved" component={() => (
              <SavedPresentations onViewPresentation={handleViewPresentation} />
            )} />
          </main>
          
          <Toaster />
        </div>
      </TooltipProvider>
    </QueryClientProvider>
  );
}

export default App;