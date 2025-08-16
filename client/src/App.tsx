import { useState } from "react";
import { QueryClientProvider } from "@tanstack/react-query";
import { queryClient } from "./lib/queryClient";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import AudioInput from "./components/AudioInput.tsx";
import ProcessingView from "./components/ProcessingView.tsx";
import PresentationView from "./components/PresentationView.tsx";
import SavedPresentations from "./components/SavedPresentations.tsx";
import { Presentation, PresentationRecord } from "@shared/schema";
import { Mic, Clock, Presentation as PresentationIcon, Archive, Plus } from "lucide-react";

type AppState = 'input' | 'processing' | 'presentation' | 'saved';

function App() {
  const [appState, setAppState] = useState<AppState>('input');
  const [presentationData, setPresentationData] = useState<Presentation | null>(null);
  const [currentPresentationRecord, setCurrentPresentationRecord] = useState<PresentationRecord | null>(null);
  const [error, setError] = useState<string | null>(null);

  const resetApp = () => {
    setAppState('input');
    setPresentationData(null);
    setCurrentPresentationRecord(null);
    setError(null);
  };

  const setPresentationRecord = (record: PresentationRecord | null) => {
    setCurrentPresentationRecord(record);
  };

  const viewSavedPresentation = (record: PresentationRecord) => {
    setCurrentPresentationRecord(record);
    setPresentationData({ slides: Array.isArray(record.slides) ? record.slides : [] });
    setAppState('presentation');
  };

  const progressSteps = [
    { id: 'input', label: 'Input', icon: Mic },
    { id: 'processing', label: 'Processing', icon: Clock },
    { id: 'presentation', label: 'Presentation', icon: PresentationIcon }
  ];

  return (
    <QueryClientProvider client={queryClient}>
      <TooltipProvider>
        <div className="min-h-screen flex flex-col bg-gray-50">
          {/* Header */}
          <header className="bg-white shadow-sm border-b border-gray-200">
            <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">
              <div className="flex justify-between items-center h-16">
                <div className="flex items-center space-x-3">
                  <div className="w-8 h-8 bg-primary rounded-lg flex items-center justify-center">
                    <Mic className="text-white text-sm" />
                  </div>
                  <h1 className="text-xl font-semibold text-secondary">Voice-to-Slide Generator</h1>
                </div>
                
                {/* Navigation buttons */}
                <div className="flex space-x-2">
                  <button
                    onClick={() => setAppState('input')}
                    className={`px-4 py-2 rounded-lg font-medium flex items-center space-x-2 transition-colors ${
                      appState === 'input' || appState === 'processing'
                        ? 'bg-primary text-white'
                        : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
                    }`}
                    data-testid="button-new-presentation"
                  >
                    <Plus className="w-4 h-4" />
                    <span>New</span>
                  </button>
                  <button
                    onClick={() => setAppState('saved')}
                    className={`px-4 py-2 rounded-lg font-medium flex items-center space-x-2 transition-colors ${
                      appState === 'saved'
                        ? 'bg-primary text-white'
                        : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
                    }`}
                    data-testid="button-saved-presentations"
                  >
                    <Archive className="w-4 h-4" />
                    <span>Saved</span>
                  </button>
                </div>
                
                {/* Progress indicator */}
                <div className="hidden sm:flex items-center space-x-4">
                  {progressSteps.map((step, index) => {
                    const Icon = step.icon;
                    const isActive = appState === step.id;
                    const isPast = progressSteps.findIndex(s => s.id === appState) > index;
                    
                    return (
                      <div key={step.id} className="flex items-center space-x-2">
                        <div className={`w-8 h-8 rounded-full flex items-center justify-center text-sm font-medium ${
                          isActive || isPast 
                            ? 'bg-primary text-white' 
                            : 'bg-gray-300 text-gray-500'
                        }`}>
                          {index + 1}
                        </div>
                        <span className={`text-sm font-medium ${
                          isActive || isPast ? 'text-secondary' : 'text-gray-500'
                        }`}>
                          {step.label}
                        </span>
                        {index < progressSteps.length - 1 && (
                          <div className="w-8 h-0.5 bg-gray-300 ml-4"></div>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>
          </header>

          {/* Main Content */}
          <main className="flex-1">
            {error && (
              <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-4">
                <div className="bg-red-50 border border-red-200 rounded-lg p-4">
                  <div className="flex">
                    <div className="flex-shrink-0">
                      <svg className="h-5 w-5 text-red-400" viewBox="0 0 20 20" fill="currentColor">
                        <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zM8.707 7.293a1 1 0 00-1.414 1.414L8.586 10l-1.293 1.293a1 1 0 101.414 1.414L10 11.414l1.293 1.293a1 1 0 001.414-1.414L11.414 10l1.293-1.293a1 1 0 00-1.414-1.414L10 8.586 8.707 7.293z" clipRule="evenodd" />
                      </svg>
                    </div>
                    <div className="ml-3">
                      <h3 className="text-sm font-medium text-red-800">Error</h3>
                      <div className="mt-2 text-sm text-red-700">
                        <p>{error}</p>
                      </div>
                      <div className="mt-4">
                        <button
                          onClick={resetApp}
                          className="bg-red-100 text-red-800 px-3 py-1 rounded text-sm hover:bg-red-200 transition-colors"
                          data-testid="button-retry"
                        >
                          Try Again
                        </button>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            )}

            {appState === 'input' && (
              <AudioInput 
                setAppState={setAppState} 
                setPresentationData={setPresentationData}
                setPresentationRecord={setPresentationRecord}
                setError={setError}
              />
            )}
            
            {appState === 'processing' && <ProcessingView />}
            
            {appState === 'presentation' && presentationData && (
              <PresentationView 
                presentationData={presentationData} 
                presentationRecord={currentPresentationRecord}
                onStartOver={resetApp}
              />
            )}
            
            {appState === 'saved' && (
              <SavedPresentations
                onViewPresentation={viewSavedPresentation}
              />
            )}
          </main>

          {/* Footer */}
          <footer className="bg-white border-t border-gray-200 py-8">
            <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">
              <div className="flex flex-col sm:flex-row justify-between items-center space-y-4 sm:space-y-0">
                <div className="flex items-center space-x-4 text-sm text-gray-500">
                  <span>© 2024 Voice-to-Slide Generator</span>
                  <span className="hidden sm:inline">•</span>
                  <a href="#" className="hover:text-primary transition-colors">Privacy Policy</a>
                  <span>•</span>
                  <a href="#" className="hover:text-primary transition-colors">Terms of Service</a>
                </div>
                <div className="text-sm text-gray-500 flex items-center">
                  <svg className="w-4 h-4 text-accent mr-1" fill="currentColor" viewBox="0 0 20 20">
                    <path fillRule="evenodd" d="M2.166 4.999A11.954 11.954 0 0010 1.944 11.954 11.954 0 0017.834 5c.11.65.166 1.32.166 2.001 0 5.225-3.34 9.67-8 11.317C5.34 16.67 2 12.225 2 7c0-.682.057-1.35.166-2.001zm11.541 3.708a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z" clipRule="evenodd" />
                  </svg>
                  Audio files are automatically deleted after 24 hours
                </div>
              </div>
            </div>
          </footer>
        </div>
        <Toaster />
      </TooltipProvider>
    </QueryClientProvider>
  );
}

export default App;
