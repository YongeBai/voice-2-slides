import { useState, useEffect } from "react";
import { CheckCircle, Clock, Loader2 } from "lucide-react";

export default function ProcessingView() {
  const [currentStep, setCurrentStep] = useState(0);

  const steps = [
    { id: 'upload', label: 'Audio uploaded successfully', status: 'completed' },
    { id: 'transcribe', label: 'Transcribing your audio...', status: 'processing' },
    { id: 'analyze', label: 'Analyzing content structure...', status: 'pending' },
    { id: 'generate', label: 'Generating slides and speaker notes...', status: 'pending' }
  ];

  useEffect(() => {
    const interval = setInterval(() => {
      setCurrentStep((prev) => {
        if (prev < steps.length - 1) {
          return prev + 1;
        }
        return prev;
      });
    }, 2000);

    return () => clearInterval(interval);
  }, [steps.length]);

  const getStepIcon = (step: typeof steps[0], index: number) => {
    if (index < currentStep) {
      return <CheckCircle className="w-5 h-5 text-accent" data-testid={`icon-completed-${step.id}`} />;
    } else if (index === currentStep) {
      return <Loader2 className="w-5 h-5 text-warning animate-spin" data-testid={`icon-processing-${step.id}`} />;
    } else {
      return <Clock className="w-5 h-5 text-gray-400" data-testid={`icon-pending-${step.id}`} />;
    }
  };

  const getStepStyle = (index: number) => {
    if (index < currentStep) {
      return 'bg-accent/5 border-l-4 border-accent';
    } else if (index === currentStep) {
      return 'bg-warning/5 border-l-4 border-warning';
    } else {
      return 'bg-gray-50 border-l-4 border-gray-300';
    }
  };

  return (
    <div className="max-w-2xl mx-auto px-4 sm:px-6 lg:px-8 py-20 text-center">
      <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-12">
        {/* Loading Animation */}
        <div className="mb-8">
          <div className="w-20 h-20 mx-auto mb-6">
            <div className="animate-spin rounded-full h-20 w-20 border-4 border-gray-200 border-t-primary" data-testid="loader-main"></div>
          </div>
          <h2 className="text-2xl font-bold text-secondary mb-4" data-testid="text-processing-title">
            Creating Your Presentation
          </h2>
          <p className="text-gray-600 mb-8" data-testid="text-processing-description">
            Our AI is analyzing your ideas and structuring them into professional slides.
          </p>
        </div>

        {/* Progress Steps */}
        <div className="space-y-4" data-testid="progress-steps">
          {steps.map((step, index) => (
            <div
              key={step.id}
              className={`flex items-center justify-between p-4 rounded-lg ${getStepStyle(index)}`}
              data-testid={`step-${step.id}`}
            >
              <div className="flex items-center space-x-3">
                {getStepIcon(step, index)}
                <span className={`font-medium ${
                  index <= currentStep ? 'text-secondary' : 'text-gray-500'
                }`}>
                  {step.label}
                </span>
              </div>
            </div>
          ))}
        </div>

        <div className="mt-8 p-4 bg-blue-50 rounded-lg" data-testid="info-banner">
          <p className="text-sm text-blue-700 flex items-center justify-center">
            <svg className="w-4 h-4 mr-2" fill="currentColor" viewBox="0 0 20 20">
              <path fillRule="evenodd" d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-7-4a1 1 0 11-2 0 1 1 0 012 0zM9 9a1 1 0 000 2v3a1 1 0 001 1h1a1 1 0 100-2v-3a1 1 0 00-1-1H9z" clipRule="evenodd" />
            </svg>
            This process typically takes 30-60 seconds
          </p>
        </div>
      </div>
    </div>
  );
}
