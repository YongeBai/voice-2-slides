import { useState, useRef, useCallback } from "react";
import { Upload, Mic, Play, Square, RotateCcw, ArrowRight } from "lucide-react";
import { Presentation, PresentationRecord } from "@shared/schema";

interface AudioInputProps {
  setAppState: (state: 'input' | 'processing' | 'presentation') => void;
  setPresentationData: (data: Presentation) => void;
  setPresentationRecord: (record: PresentationRecord | null) => void;
  setError: (error: string | null) => void;
}

export default function AudioInput({ setAppState, setPresentationData, setPresentationRecord, setError }: AudioInputProps) {
  const [isRecording, setIsRecording] = useState(false);
  const [recordingTime, setRecordingTime] = useState(0);
  const [audioBlob, setAudioBlob] = useState<Blob | null>(null);
  const [uploadedFile, setUploadedFile] = useState<File | null>(null);
  const [hasAudio, setHasAudio] = useState(false);

  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const recordingIntervalRef = useRef<NodeJS.Timeout | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const startRecording = useCallback(async () => {
    try {
      setError(null);
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const mediaRecorder = new MediaRecorder(stream);
      mediaRecorderRef.current = mediaRecorder;

      const audioChunks: Blob[] = [];
      mediaRecorder.ondataavailable = (event) => {
        audioChunks.push(event.data);
      };

      mediaRecorder.onstop = () => {
        const audioBlob = new Blob(audioChunks, { type: 'audio/wav' });
        setAudioBlob(audioBlob);
        setHasAudio(true);
        stream.getTracks().forEach(track => track.stop());
      };

      mediaRecorder.start();
      setIsRecording(true);
      setRecordingTime(0);

      recordingIntervalRef.current = setInterval(() => {
        setRecordingTime((prev) => {
          if (prev >= 179) { // Stop at 3 minutes (180 seconds)
            stopRecording();
            return 180;
          }
          return prev + 1;
        });
      }, 1000);
    } catch (error) {
      setError('Failed to access microphone. Please check your browser permissions.');
      console.error('Error starting recording:', error);
    }
  }, [setError]);

  const stopRecording = useCallback(() => {
    if (mediaRecorderRef.current && isRecording) {
      mediaRecorderRef.current.stop();
      setIsRecording(false);
      if (recordingIntervalRef.current) {
        clearInterval(recordingIntervalRef.current);
      }
    }
  }, [isRecording]);

  const resetRecording = useCallback(() => {
    setRecordingTime(0);
    setAudioBlob(null);
    setHasAudio(false);
    if (recordingIntervalRef.current) {
      clearInterval(recordingIntervalRef.current);
    }
  }, []);

  const handleFileUpload = useCallback((event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (file) {
      setError(null);
      const allowedTypes = ['audio/mp3', 'audio/mpeg', 'audio/wav', 'audio/m4a', 'audio/mp4'];
      if (!allowedTypes.includes(file.type)) {
        setError('Please upload a valid audio file (MP3, WAV, or M4A)');
        return;
      }
      if (file.size > 10 * 1024 * 1024) { // 10MB limit
        setError('File size must be less than 10MB');
        return;
      }
      setUploadedFile(file);
      setHasAudio(true);
      setAudioBlob(null); // Clear recorded audio if any
    }
  }, [setError]);

  const generateSlides = useCallback(async () => {
    try {
      setError(null);
      setAppState('processing');

      const formData = new FormData();
      if (uploadedFile) {
        formData.append('audio', uploadedFile);
      } else if (audioBlob) {
        formData.append('audio', audioBlob, 'recording.wav');
      } else {
        throw new Error('No audio file available');
      }

      const response = await fetch('/api/generate', {
        method: 'POST',
        body: formData,
      });

      if (!response.ok) {
        const errorData = await response.json().catch(() => ({}));
        throw new Error(errorData.message || `Server error: ${response.status}`);
      }

      const presentationData = await response.json();
      
      // Extract the presentation record info and the slides
      const { id, title, createdAt, ...slidesData } = presentationData;
      
      if (id && title && createdAt) {
        // We have a saved presentation record
        setPresentationRecord({
          id,
          title,
          createdAt,
          updatedAt: createdAt,
          slides: slidesData.slides
        });
        setPresentationData({ slides: slidesData.slides });
      } else {
        // Legacy response format - just slides
        setPresentationData(presentationData);
        setPresentationRecord(null);
      }
      
      setAppState('presentation');
    } catch (error) {
      console.error('Error generating slides:', error);
      setError(error instanceof Error ? error.message : 'Failed to generate presentation');
      setAppState('input');
    }
  }, [uploadedFile, audioBlob, setAppState, setPresentationData, setError]);

  const formatTime = (seconds: number) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
  };

  const progressPercentage = (recordingTime / 180) * 100;

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
      <div className="text-center mb-12">
        <h2 className="text-3xl font-bold text-secondary mb-4">Transform Your Ideas into Slides</h2>
        <p className="text-lg text-gray-600 max-w-2xl mx-auto">
          Upload an audio file or record directly in your browser. Our AI will create a professional 
          presentation with speaker notes in under 60 seconds.
        </p>
      </div>

      <div className="grid md:grid-cols-2 gap-8 max-w-4xl mx-auto">
        {/* File Upload Option */}
        <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-8">
          <div className="text-center mb-6">
            <div className="w-16 h-16 bg-primary/10 rounded-full flex items-center justify-center mx-auto mb-4">
              <Upload className="text-primary text-2xl" />
            </div>
            <h3 className="text-xl font-semibold text-secondary mb-2">Upload Audio File</h3>
            <p className="text-gray-600 text-sm">Support for MP3, WAV, and M4A files up to 10MB</p>
          </div>

          <div className="space-y-4">
            <div 
              className="border-2 border-dashed border-gray-300 rounded-lg p-8 text-center hover:border-primary hover:bg-primary/5 transition-colors cursor-pointer"
              onClick={() => fileInputRef.current?.click()}
              data-testid="file-upload-zone"
            >
              <input
                ref={fileInputRef}
                type="file"
                className="hidden"
                accept=".mp3,.wav,.m4a,audio/*"
                onChange={handleFileUpload}
                data-testid="input-file"
              />
              <svg className="w-12 h-12 text-gray-400 mx-auto mb-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M7 16a4 4 0 01-.88-7.903A5 5 0 1115.9 6L16 6a5 5 0 011 9.9M15 13l-3-3m0 0l-3 3m3-3v12" />
              </svg>
              <p className="text-gray-600 mb-2">Drag and drop your audio file here</p>
              <p className="text-sm text-gray-500 mb-4">or click to browse</p>
              <button className="bg-primary text-white px-6 py-2 rounded-lg hover:bg-primary-hover transition-colors font-medium">
                Choose File
              </button>
            </div>
            {uploadedFile && (
              <div className="bg-green-50 border border-green-200 rounded-lg p-4">
                <div className="flex items-center">
                  <svg className="w-5 h-5 text-green-400 mr-2" fill="currentColor" viewBox="0 0 20 20">
                    <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z" clipRule="evenodd" />
                  </svg>
                  <span className="text-green-800 text-sm font-medium">{uploadedFile.name}</span>
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Audio Recording Option */}
        <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-8">
          <div className="text-center mb-6">
            <div className="w-16 h-16 bg-accent/10 rounded-full flex items-center justify-center mx-auto mb-4">
              <Mic className="text-accent text-2xl" />
            </div>
            <h3 className="text-xl font-semibold text-secondary mb-2">Record Audio</h3>
            <p className="text-gray-600 text-sm">Record directly in your browser (max 3 minutes)</p>
          </div>

          <div className="space-y-6">
            {/* Recording Timer */}
            <div className="text-center">
              <div className="text-3xl font-bold text-secondary mb-2" data-testid="text-recording-time">
                {formatTime(recordingTime)}
              </div>
              <div className="w-full bg-gray-200 rounded-full h-2 mb-4">
                <div 
                  className="bg-accent rounded-full h-2 transition-all duration-300" 
                  style={{ width: `${progressPercentage}%` }}
                  data-testid="progress-recording"
                />
              </div>
              <p className="text-sm text-gray-500">Maximum: 3 minutes</p>
            </div>

            {/* Recording Controls */}
            <div className="flex justify-center space-x-4">
              <button
                onClick={startRecording}
                disabled={isRecording}
                className="bg-accent text-white px-6 py-3 rounded-lg hover:bg-accent/90 transition-colors font-medium flex items-center space-x-2 disabled:opacity-50 disabled:cursor-not-allowed"
                data-testid="button-record"
              >
                <Play className="w-4 h-4" />
                <span>Record</span>
              </button>
              <button
                onClick={stopRecording}
                disabled={!isRecording}
                className="bg-warning text-white px-6 py-3 rounded-lg hover:bg-warning/90 transition-colors font-medium flex items-center space-x-2 disabled:opacity-50 disabled:cursor-not-allowed"
                data-testid="button-stop"
              >
                <Square className="w-4 h-4" />
                <span>Stop</span>
              </button>
              <button
                onClick={resetRecording}
                disabled={isRecording || recordingTime === 0}
                className="bg-gray-500 text-white px-6 py-3 rounded-lg hover:bg-gray-600 transition-colors font-medium flex items-center space-x-2 disabled:opacity-50 disabled:cursor-not-allowed"
                data-testid="button-reset"
              >
                <RotateCcw className="w-4 h-4" />
                <span>Reset</span>
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Submit Section */}
      {hasAudio && (
        <div className="mt-12 text-center">
          <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6 max-w-md mx-auto">
            <div className="flex items-center justify-center space-x-3 mb-4">
              <svg className="w-6 h-6 text-accent" fill="currentColor" viewBox="0 0 20 20">
                <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z" clipRule="evenodd" />
              </svg>
              <span className="font-medium text-secondary">Audio ready for processing</span>
            </div>
            <button
              onClick={generateSlides}
              className="bg-primary text-white px-8 py-3 rounded-lg hover:bg-primary-hover transition-colors font-semibold text-lg w-full flex items-center justify-center space-x-2"
              data-testid="button-generate-slides"
            >
              <span>Generate Slides</span>
              <ArrowRight className="w-5 h-5" />
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
