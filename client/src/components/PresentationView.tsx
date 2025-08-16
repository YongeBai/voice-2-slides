import { useState } from "react";
import { Presentation, Slide, PresentationRecord } from "@shared/schema";
import { ChevronLeft, ChevronRight, Download, RotateCcw, MessageSquare, Grid3x3, ExternalLink } from "lucide-react";
import jsPDF from "jspdf";
import html2canvas from "html2canvas";

interface PresentationViewProps {
  presentationData: Presentation;
  presentationRecord?: PresentationRecord | null;
  onStartOver: () => void;
}

export default function PresentationView({ presentationData, presentationRecord, onStartOver }: PresentationViewProps) {
  const [currentSlideIndex, setCurrentSlideIndex] = useState(0);
  const [isGeneratingPDF, setIsGeneratingPDF] = useState(false);
  const [isExportingToGoogleSlides, setIsExportingToGoogleSlides] = useState(false);

  const slides = presentationData.slides;
  const currentSlide = slides[currentSlideIndex];

  const nextSlide = () => {
    if (currentSlideIndex < slides.length - 1) {
      setCurrentSlideIndex(currentSlideIndex + 1);
    }
  };

  const previousSlide = () => {
    if (currentSlideIndex > 0) {
      setCurrentSlideIndex(currentSlideIndex - 1);
    }
  };

  const goToSlide = (index: number) => {
    if (index >= 0 && index < slides.length) {
      setCurrentSlideIndex(index);
    }
  };

  const downloadPDF = async () => {
    try {
      setIsGeneratingPDF(true);
      
      const pdf = new jsPDF('p', 'mm', 'a4');
      const pageWidth = pdf.internal.pageSize.getWidth();
      const pageHeight = pdf.internal.pageSize.getHeight();
      
      for (let i = 0; i < slides.length; i++) {
        const slide = slides[i];
        
        if (i > 0) {
          pdf.addPage();
        }
        
        // Add slide title
        pdf.setFontSize(24);
        pdf.setFont("helvetica", "bold");
        const titleLines = pdf.splitTextToSize(slide.title, pageWidth - 40);
        pdf.text(titleLines, 20, 30);
        
        // Add bullets
        pdf.setFontSize(14);
        pdf.setFont("helvetica", "normal");
        let yPosition = 50;
        
        slide.bullets.forEach((bullet) => {
          const bulletLines = pdf.splitTextToSize(`• ${bullet}`, pageWidth - 50);
          pdf.text(bulletLines, 25, yPosition);
          yPosition += bulletLines.length * 7 + 5;
        });
        
        // Add speaker notes section
        yPosition += 20;
        pdf.setFontSize(12);
        pdf.setFont("helvetica", "bold");
        pdf.text("Speaker Notes:", 20, yPosition);
        
        yPosition += 10;
        pdf.setFont("helvetica", "normal");
        const notesLines = pdf.splitTextToSize(slide.speakerNotes, pageWidth - 40);
        
        // Check if we need a new page for notes
        if (yPosition + notesLines.length * 5 > pageHeight - 20) {
          pdf.addPage();
          yPosition = 20;
        }
        
        pdf.text(notesLines, 20, yPosition);
      }
      
      pdf.save('presentation.pdf');
    } catch (error) {
      console.error('Error generating PDF:', error);
    } finally {
      setIsGeneratingPDF(false);
    }
  };

  const exportToGoogleSlides = async () => {
    try {
      setIsExportingToGoogleSlides(true);
      
      if (!presentationRecord?.id) {
        alert('Please save the presentation first before exporting to Google Slides');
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
          presentationId: presentationRecord.id,
        }),
      });
      
      if (!response.ok) {
        const errorData = await response.json().catch(() => ({}));
        throw new Error(errorData.message || 'Failed to create Google Slides presentation');
      }
      
      const { url } = await response.json();
      
      // Open the Google Slides presentation in a new tab
      window.open(url, '_blank');
      
    } catch (error) {
      console.error('Error exporting to Google Slides:', error);
      
      // If authentication error, clear stored token and retry
      if (error instanceof Error && error.message.includes('authentication')) {
        localStorage.removeItem('google_access_token');
        alert('Authentication expired. Please try again.');
        window.location.href = '/auth/google';
      } else {
        alert(`Failed to export to Google Slides: ${error instanceof Error ? error.message : 'Unknown error'}`);
      }
    } finally {
      setIsExportingToGoogleSlides(false);
    }
  };

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      {/* Presentation Header */}
      <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6 mb-6">
        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center space-y-4 sm:space-y-0">
          <div>
            <h2 className="text-2xl font-bold text-secondary mb-2" data-testid="text-presentation-title">
              Your Presentation is Ready!
            </h2>
            <p className="text-gray-600" data-testid="text-presentation-description">
              Navigate through your slides using the controls below
            </p>
          </div>
          <div className="flex space-x-3">
            <button
              onClick={downloadPDF}
              disabled={isGeneratingPDF}
              className="bg-accent text-white px-6 py-2 rounded-lg hover:bg-accent/90 transition-colors font-medium flex items-center space-x-2 disabled:opacity-50 disabled:cursor-not-allowed"
              data-testid="button-download-pdf"
            >
              <Download className="w-4 h-4" />
              <span>{isGeneratingPDF ? 'Generating...' : 'Download PDF'}</span>
            </button>
            <button
              onClick={exportToGoogleSlides}
              disabled={isExportingToGoogleSlides}
              className="bg-blue-500 text-white px-6 py-2 rounded-lg hover:bg-blue-600 transition-colors font-medium flex items-center space-x-2 disabled:opacity-50 disabled:cursor-not-allowed"
              data-testid="button-export-google-slides"
            >
              <ExternalLink className="w-4 h-4" />
              <span>{isExportingToGoogleSlides ? 'Exporting...' : 'Export to Google Slides'}</span>
            </button>
            <button
              onClick={onStartOver}
              className="bg-gray-500 text-white px-6 py-2 rounded-lg hover:bg-gray-600 transition-colors font-medium flex items-center space-x-2"
              data-testid="button-new-presentation"
            >
              <RotateCcw className="w-4 h-4" />
              <span>New Presentation</span>
            </button>
          </div>
        </div>
      </div>

      <div className="grid lg:grid-cols-3 gap-6">
        {/* Main Slide Display */}
        <div className="lg:col-span-2">
          <div className="bg-white rounded-xl shadow-sm border border-gray-200 overflow-hidden">
            {/* Slide Navigation Header */}
            <div className="bg-gray-50 border-b border-gray-200 px-6 py-4">
              <div className="flex justify-between items-center">
                <span className="text-sm text-gray-600 font-medium" data-testid="text-slide-counter">
                  Slide {currentSlideIndex + 1} of {slides.length}
                </span>
                <div className="flex space-x-2">
                  <button
                    onClick={previousSlide}
                    disabled={currentSlideIndex === 0}
                    className="p-2 rounded-lg hover:bg-gray-200 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                    data-testid="button-previous-slide"
                  >
                    <ChevronLeft className="w-5 h-5 text-gray-600" />
                  </button>
                  <button
                    onClick={nextSlide}
                    disabled={currentSlideIndex === slides.length - 1}
                    className="p-2 rounded-lg hover:bg-gray-200 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                    data-testid="button-next-slide"
                  >
                    <ChevronRight className="w-5 h-5 text-gray-600" />
                  </button>
                </div>
              </div>
            </div>

            {/* Slide Content */}
            <div className="p-12" id="slide-content" data-testid="slide-content">
              <h1 className="text-4xl font-bold text-secondary mb-8" data-testid="text-slide-title">
                {currentSlide?.title}
              </h1>
              <div className="space-y-4" data-testid="list-slide-bullets">
                {currentSlide?.bullets.map((bullet, index) => (
                  <div key={index} className="flex items-start space-x-3">
                    <div className="w-2 h-2 bg-primary rounded-full mt-3 flex-shrink-0"></div>
                    <p className="text-lg text-gray-700 leading-relaxed" data-testid={`text-bullet-${index}`}>
                      {bullet}
                    </p>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>

        {/* Speaker Notes & Slide Thumbnails */}
        <div className="space-y-6">
          {/* Speaker Notes */}
          <div className="bg-white rounded-xl shadow-sm border border-gray-200">
            <div className="border-b border-gray-200 px-6 py-4">
              <h3 className="font-semibold text-secondary flex items-center space-x-2">
                <MessageSquare className="w-5 h-5 text-primary" />
                <span>Speaker Notes</span>
              </h3>
            </div>
            <div className="p-6">
              <div 
                className="prose prose-sm max-w-none text-gray-700 leading-relaxed" 
                data-testid="text-speaker-notes"
              >
                <p>{currentSlide?.speakerNotes}</p>
              </div>
            </div>
          </div>

          {/* Slide Thumbnails */}
          <div className="bg-white rounded-xl shadow-sm border border-gray-200">
            <div className="border-b border-gray-200 px-6 py-4">
              <h3 className="font-semibold text-secondary flex items-center space-x-2">
                <Grid3x3 className="w-5 h-5 text-primary" />
                <span>Slide Overview</span>
              </h3>
            </div>
            <div className="p-4">
              <div className="space-y-3" data-testid="slide-thumbnails">
                {slides.map((slide, index) => (
                  <div
                    key={index}
                    onClick={() => goToSlide(index)}
                    className={`flex items-center space-x-3 p-3 rounded-lg cursor-pointer transition-colors ${
                      index === currentSlideIndex
                        ? 'bg-primary/5 border border-primary'
                        : 'hover:bg-gray-50'
                    }`}
                    data-testid={`thumbnail-slide-${index}`}
                  >
                    <div 
                      className={`w-8 h-6 rounded flex items-center justify-center flex-shrink-0 ${
                        index === currentSlideIndex
                          ? 'bg-primary/20'
                          : 'bg-gray-200'
                      }`}
                    >
                      <span 
                        className={`text-xs font-medium ${
                          index === currentSlideIndex ? 'text-primary' : 'text-gray-500'
                        }`}
                      >
                        {index + 1}
                      </span>
                    </div>
                    <div className="min-w-0 flex-1">
                      <p 
                        className="text-sm font-medium text-secondary truncate" 
                        data-testid={`text-thumbnail-title-${index}`}
                      >
                        {slide.title}
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Mobile Navigation */}
      <div className="lg:hidden fixed bottom-6 left-1/2 transform -translate-x-1/2 bg-white rounded-full shadow-lg border border-gray-200 px-6 py-3">
        <div className="flex items-center space-x-6">
          <button
            onClick={previousSlide}
            disabled={currentSlideIndex === 0}
            className="p-2 rounded-full hover:bg-gray-100 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
            data-testid="button-mobile-previous"
          >
            <ChevronLeft className="w-5 h-5 text-gray-600" />
          </button>
          <span className="text-sm font-medium text-secondary" data-testid="text-mobile-counter">
            {currentSlideIndex + 1} / {slides.length}
          </span>
          <button
            onClick={nextSlide}
            disabled={currentSlideIndex === slides.length - 1}
            className="p-2 rounded-full hover:bg-gray-100 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
            data-testid="button-mobile-next"
          >
            <ChevronRight className="w-5 h-5 text-gray-600" />
          </button>
        </div>
      </div>
    </div>
  );
}
