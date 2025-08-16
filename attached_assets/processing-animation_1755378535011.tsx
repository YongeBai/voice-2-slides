"use client"

import { Sparkles, Mic, FileText, Brain } from "lucide-react"

export function ProcessingAnimation() {
  return (
    <div className="flex items-center justify-center space-x-8">
      {[
        { icon: Mic, delay: "0s" },
        { icon: Brain, delay: "0.5s" },
        { icon: Sparkles, delay: "1s" },
        { icon: FileText, delay: "1.5s" },
      ].map(({ icon: Icon, delay }, index) => (
        <div key={index} className="flex flex-col items-center space-y-2" style={{ animationDelay: delay }}>
          <div className="w-12 h-12 rounded-full bg-primary/10 flex items-center justify-center animate-pulse">
            <Icon className="w-6 h-6 text-primary" />
          </div>
          <div className="w-8 h-1 bg-primary/20 rounded-full overflow-hidden">
            <div
              className="h-full bg-primary rounded-full animate-pulse"
              style={{
                animation: `pulse 2s ease-in-out infinite`,
                animationDelay: delay,
              }}
            />
          </div>
        </div>
      ))}
    </div>
  )
}
