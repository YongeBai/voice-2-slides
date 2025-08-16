import { useState, useRef, useCallback } from "react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Progress } from "@/components/ui/progress";
import { Mic, Upload, Square, RotateCcw, Play, Pause, AlertCircle } from "lucide-react";
import { useToast } from "@/hooks/use-toast";

interface AudioInputModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onAudioReady: (audioData: File | Blob) => void;
}

export function AudioInputModal({ open, onOpenChange, onAudioReady }: AudioInputModalProps) {
  const [dragActive, setDragActive] = useState(false);
  const [isRecording, setIsRecording] = useState(false);
  const [recordingTime, setRecordingTime] = useState(0);
  const [audioBlob, setAudioBlob] = useState<Blob | null>(null);
  const [audioFile, setAudioFile] = useState<File | null>(null);
  const [isPlaying, setIsPlaying] = useState(false);
  
  const fileInputRef = useRef<HTMLInputElement>(null);
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const intervalRef = useRef<NodeJS.Timeout | null>(null);
  const chunksRef = useRef<Blob[]>([]);
  const { toast } = useToast();

  const maxRecordingTime = 180; // 3 minutes
  const minRequiredTime = 10; // 10 seconds minimum

  const handleDrag = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (e.type === "dragenter" || e.type === "dragover") {
      setDragActive(true);
    } else if (e.type === "dragleave") {
      setDragActive(false);
    }
  }, []);

  const handleDrop = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setDragActive(false);

    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      handleFileSelection(e.dataTransfer.files[0]);
    }
  }, []);

  const handleFileSelection = (file: File) => {
    const allowedTypes = ['audio/mp3', 'audio/mpeg', 'audio/wav', 'audio/m4a', 'audio/mp4'];
    
    if (!allowedTypes.includes(file.type)) {
      toast({
        title: "Invalid file type",
        description: "Please upload an MP3, WAV, or M4A file.",
        variant: "destructive",
      });
      return;
    }

    if (file.size > 10 * 1024 * 1024) {
      toast({
        title: "File too large",
        description: "Please upload a file smaller than 10MB.",
        variant: "destructive",
      });
      return;
    }

    setAudioFile(file);
    setAudioBlob(null);
    setRecordingTime(0);
  };

  const handleFileUpload = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (file) {
      handleFileSelection(file);
    }
  };

  const startRecording = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const mediaRecorder = new MediaRecorder(stream);
      mediaRecorderRef.current = mediaRecorder;
      chunksRef.current = [];

      mediaRecorder.ondataavailable = (event) => {
        if (event.data.size > 0) {
          chunksRef.current.push(event.data);
        }
      };

      mediaRecorder.onstop = () => {
        const blob = new Blob(chunksRef.current, { type: "audio/wav" });
        setAudioBlob(blob);
        setAudioFile(null);
        stream.getTracks().forEach((track) => track.stop());
      };

      mediaRecorder.start();
      setIsRecording(true);
      setRecordingTime(0);

      intervalRef.current = setInterval(() => {
        setRecordingTime((prev) => {
          if (prev >= maxRecordingTime) {
            stopRecording();
            return prev;
          }
          return prev + 1;
        });
      }, 1000);
    } catch (error) {
      console.error("Error accessing microphone:", error);
      toast({
        title: "Microphone access denied",
        description: "Please allow microphone access to record audio.",
        variant: "destructive",
      });
    }
  };

  const stopRecording = () => {
    if (mediaRecorderRef.current && isRecording) {
      mediaRecorderRef.current.stop();
      setIsRecording(false);
      if (intervalRef.current) {
        clearInterval(intervalRef.current);
      }
    }
  };

  const resetAudio = () => {
    setAudioFile(null);
    setAudioBlob(null);
    setRecordingTime(0);
    setIsRecording(false);
    setIsPlaying(false);
    if (intervalRef.current) {
      clearInterval(intervalRef.current);
    }
    if (audioRef.current) {
      audioRef.current.pause();
      audioRef.current.currentTime = 0;
    }
    if (fileInputRef.current) {
      fileInputRef.current.value = "";
    }
  };

  const togglePlayback = () => {
    if (!audioRef.current) return;

    if (isPlaying) {
      audioRef.current.pause();
      setIsPlaying(false);
    } else {
      audioRef.current.play();
      setIsPlaying(true);
    }
  };

  const handleNext = () => {
    const audioData = audioFile || audioBlob;
    if (!audioData) return;

    // Check minimum duration for recordings
    if (audioBlob && recordingTime < minRequiredTime) {
      toast({
        title: "Recording too short",
        description: `Please record at least ${minRequiredTime} seconds of audio.`,
        variant: "destructive",
      });
      return;
    }

    onAudioReady(audioData);
    onOpenChange(false);
    resetAudio();
  };

  const formatTime = (seconds: number) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins}:${secs.toString().padStart(2, "0")}`;
  };

  const progressPercentage = (recordingTime / maxRecordingTime) * 100;
  const hasValidAudio = audioFile || (audioBlob && recordingTime >= minRequiredTime);

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-2xl">
        <DialogHeader>
          <DialogTitle className="text-2xl font-semibold text-center">Add Your Audio</DialogTitle>
        </DialogHeader>
        
        <div className="space-y-6">
          {!isRecording && !audioFile && !audioBlob && (
            <div
              className={`border-2 border-dashed rounded-lg p-12 text-center transition-colors ${
                dragActive 
                  ? "border-primary bg-primary/5" 
                  : "border-border hover:border-primary/50"
              }`}
              onDragEnter={handleDrag}
              onDragLeave={handleDrag}
              onDragOver={handleDrag}
              onDrop={handleDrop}
              data-testid="audio-input-area"
            >
              <div className="flex flex-col items-center space-y-4">
                <div className="flex items-center justify-center w-16 h-16 rounded-lg bg-muted">
                  <Upload className="w-8 h-8 text-muted-foreground" />
                </div>
                
                <div className="space-y-2">
                  <p className="text-lg font-medium">Click to upload, or drag and drop</p>
                  <p className="text-sm text-muted-foreground">Audio files up to 10MB each</p>
                </div>
                
                <input
                  ref={fileInputRef}
                  type="file"
                  accept=".mp3,.wav,.m4a"
                  onChange={handleFileUpload}
                  className="hidden"
                  data-testid="file-input"
                />
                <Button 
                  variant="outline" 
                  onClick={() => fileInputRef.current?.click()}
                  data-testid="button-choose-file"
                >
                  Choose File
                </Button>
                
                <div className="flex items-center gap-4 w-full">
                  <div className="flex-1 h-px bg-border"></div>
                  <span className="text-sm text-muted-foreground">or</span>
                  <div className="flex-1 h-px bg-border"></div>
                </div>
                
                <Button 
                  onClick={startRecording}
                  className="bg-red-600 hover:bg-red-700 text-white"
                  data-testid="button-start-recording"
                >
                  <Mic className="w-4 h-4 mr-2" />
                  Record audio
                </Button>
              </div>
            </div>
          )}

          {isRecording && (
            <div className="text-center space-y-6">
              <div className="flex items-center justify-center w-16 h-16 rounded-full bg-red-100 mx-auto animate-pulse">
                <div className="w-4 h-4 rounded-full bg-red-500" />
              </div>
              
              <div className="space-y-4">
                <p className="text-lg font-semibold text-red-600">Recording...</p>
                <p className="text-3xl font-mono font-bold" data-testid="recording-time">
                  {formatTime(recordingTime)}
                </p>
                <Progress value={progressPercentage} className="max-w-xs mx-auto h-2" />
                <p className="text-sm text-muted-foreground">
                  Maximum {formatTime(maxRecordingTime)}
                </p>
              </div>
              
              <div className="flex justify-center gap-2">
                <Button onClick={stopRecording} variant="destructive" data-testid="button-stop-recording">
                  <Square className="w-4 h-4 mr-2" />
                  Stop Recording
                </Button>
              </div>
            </div>
          )}

          {(audioFile || audioBlob) && !isRecording && (
            <div className="text-center space-y-6">
              <div className="flex items-center justify-center w-16 h-16 rounded-full bg-green-100 mx-auto">
                <Mic className="w-8 h-8 text-green-600" />
              </div>
              
              <div className="space-y-2">
                <p className="text-lg font-semibold text-green-600">
                  {audioFile ? "File uploaded!" : "Recording complete!"}
                </p>
                <p className="text-sm text-muted-foreground" data-testid="audio-info">
                  {audioFile 
                    ? `${audioFile.name} (${(audioFile.size / 1024 / 1024).toFixed(2)} MB)`
                    : `Duration: ${formatTime(recordingTime)}`
                  }
                </p>
              </div>

              {(audioFile || audioBlob) && (
                <audio
                  ref={audioRef}
                  src={audioFile ? URL.createObjectURL(audioFile) : audioBlob ? URL.createObjectURL(audioBlob) : undefined}
                  onEnded={() => setIsPlaying(false)}
                  className="hidden"
                />
              )}

              <div className="flex items-center justify-center gap-2">
                <Button onClick={togglePlayback} variant="outline" size="sm" data-testid="button-toggle-playback">
                  {isPlaying ? (
                    <>
                      <Pause className="w-4 h-4 mr-2" />
                      Pause
                    </>
                  ) : (
                    <>
                      <Play className="w-4 h-4 mr-2" />
                      Play
                    </>
                  )}
                </Button>
                <Button onClick={resetAudio} variant="outline" size="sm" data-testid="button-reset">
                  <RotateCcw className="w-4 h-4 mr-2" />
                  Reset
                </Button>
              </div>
            </div>
          )}

          {/* Bottom section with requirements and Next button */}
          <div className="flex items-center justify-between pt-4 border-t">
            <div className="flex items-center gap-2 text-sm text-muted-foreground">
              {audioBlob && recordingTime < minRequiredTime && (
                <>
                  <AlertCircle className="w-4 h-4 text-destructive" />
                  <span className="text-destructive">
                    {minRequiredTime - recordingTime} more seconds required
                  </span>
                </>
              )}
              {!audioFile && !audioBlob && (
                <>
                  <AlertCircle className="w-4 h-4" />
                  <span>{minRequiredTime} seconds of audio required</span>
                </>
              )}
              {hasValidAudio && (
                <span className="text-green-600">Ready to generate</span>
              )}
            </div>
            
            <Button 
              onClick={handleNext}
              disabled={!hasValidAudio}
              data-testid="button-next"
            >
              Next
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}