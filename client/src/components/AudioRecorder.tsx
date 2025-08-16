import { useState, useRef, useEffect } from "react"
import { Button } from "@/components/ui/button"
import { Progress } from "@/components/ui/progress"
import { Mic, Square, RotateCcw, Play, Pause } from "lucide-react"

interface AudioRecorderProps {
  onRecordingComplete: (blob: Blob) => void
}

export function AudioRecorder({ onRecordingComplete }: AudioRecorderProps) {
  const [isRecording, setIsRecording] = useState(false)
  const [isPaused, setIsPaused] = useState(false)
  const [recordingTime, setRecordingTime] = useState(0)
  const [audioBlob, setAudioBlob] = useState<Blob | null>(null)
  const [isPlaying, setIsPlaying] = useState(false)

  const mediaRecorderRef = useRef<MediaRecorder | null>(null)
  const audioRef = useRef<HTMLAudioElement | null>(null)
  const intervalRef = useRef<NodeJS.Timeout | null>(null)
  const chunksRef = useRef<Blob[]>([])

  const maxRecordingTime = 180 // 3 minutes in seconds

  useEffect(() => {
    return () => {
      if (intervalRef.current) {
        clearInterval(intervalRef.current)
      }
    }
  }, [])

  const startRecording = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true })
      const mediaRecorder = new MediaRecorder(stream)
      mediaRecorderRef.current = mediaRecorder
      chunksRef.current = []

      mediaRecorder.ondataavailable = (event) => {
        if (event.data.size > 0) {
          chunksRef.current.push(event.data)
        }
      }

      mediaRecorder.onstop = () => {
        const blob = new Blob(chunksRef.current, { type: "audio/wav" })
        setAudioBlob(blob)
        onRecordingComplete(blob)
        stream.getTracks().forEach((track) => track.stop())
      }

      mediaRecorder.start()
      setIsRecording(true)
      setRecordingTime(0)

      intervalRef.current = setInterval(() => {
        setRecordingTime((prev) => {
          if (prev >= maxRecordingTime) {
            stopRecording()
            return prev
          }
          return prev + 1
        })
      }, 1000)
    } catch (error) {
      console.error("Error accessing microphone:", error)
    }
  }

  const stopRecording = () => {
    if (mediaRecorderRef.current && isRecording) {
      mediaRecorderRef.current.stop()
      setIsRecording(false)
      if (intervalRef.current) {
        clearInterval(intervalRef.current)
      }
    }
  }

  const resetRecording = () => {
    setIsRecording(false)
    setIsPaused(false)
    setRecordingTime(0)
    setAudioBlob(null)
    setIsPlaying(false)
    if (intervalRef.current) {
      clearInterval(intervalRef.current)
    }
    if (audioRef.current) {
      audioRef.current.pause()
      audioRef.current.currentTime = 0
    }
  }

  const togglePlayback = () => {
    if (!audioRef.current || !audioBlob) return

    if (isPlaying) {
      audioRef.current.pause()
      setIsPlaying(false)
    } else {
      audioRef.current.play()
      setIsPlaying(true)
    }
  }

  const formatTime = (seconds: number) => {
    const mins = Math.floor(seconds / 60)
    const secs = seconds % 60
    return `${mins}:${secs.toString().padStart(2, "0")}`
  }

  const progressPercentage = (recordingTime / maxRecordingTime) * 100

  return (
    <div className="space-y-6">
      <div className="border-2 border-dashed border-border rounded-lg p-8 text-center">
        {!isRecording && !audioBlob && (
          <div className="space-y-4">
            <div className="flex items-center justify-center w-16 h-16 rounded-full bg-primary/10 mx-auto">
              <Mic className="w-8 h-8 text-primary" />
            </div>
            <Button onClick={startRecording} size="lg" className="h-12" data-testid="button-start-recording">
              <Mic className="w-5 h-5 mr-2" />
              Start Recording
            </Button>
            <p className="text-sm text-muted-foreground">Click to start recording (max 3 minutes)</p>
          </div>
        )}

        {isRecording && (
          <div className="space-y-6">
            <div className="flex items-center justify-center w-16 h-16 rounded-full bg-red-100 mx-auto animate-pulse">
              <div className="w-4 h-4 rounded-full bg-red-500" />
            </div>
            <div className="space-y-2">
              <p className="text-lg font-semibold text-red-600">Recording...</p>
              <p className="text-2xl font-mono" data-testid="recording-time">{formatTime(recordingTime)}</p>
              <Progress value={progressPercentage} className="max-w-xs mx-auto" />
            </div>
            <Button onClick={stopRecording} variant="destructive" size="lg" data-testid="button-stop-recording">
              <Square className="w-5 h-5 mr-2" />
              Stop Recording
            </Button>
          </div>
        )}

        {audioBlob && (
          <div className="space-y-4">
            <div className="flex items-center justify-center w-16 h-16 rounded-full bg-green-100 mx-auto">
              <Mic className="w-8 h-8 text-green-600" />
            </div>
            <p className="text-lg font-semibold text-green-600">Recording Complete!</p>
            <p className="text-sm text-muted-foreground" data-testid="recording-duration">Duration: {formatTime(recordingTime)}</p>

            <audio
              ref={audioRef}
              src={audioBlob ? URL.createObjectURL(audioBlob) : undefined}
              onEnded={() => setIsPlaying(false)}
              className="hidden"
            />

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
              <Button onClick={resetRecording} variant="outline" size="sm" data-testid="button-reset-recording">
                <RotateCcw className="w-4 h-4 mr-2" />
                Reset
              </Button>
            </div>
          </div>
        )}
      </div>
    </div>
  )
}