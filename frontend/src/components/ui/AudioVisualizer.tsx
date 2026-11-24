import React from 'react';

export interface AudioVisualizerProps {
  state: 'idle' | 'speaking' | 'listening' | 'processing';
  label?: string;
}

export const AudioVisualizer: React.FC<AudioVisualizerProps> = ({ state, label }) => {
  const isSpeaking = state === 'speaking';
  const isListening = state === 'listening';
  const isProcessing = state === 'processing';

  return (
    <div className="flex flex-col items-center justify-center gap-3">
      <div className="flex items-center justify-center gap-1.5 h-16 w-48 rounded-2xl bg-slate-900/5 px-4">
        {/* 5 Equalizer Bars */}
        <div
          className={`w-2 rounded-full transition-all duration-300 ${
            isSpeaking
              ? 'bg-primary h-12 animate-audio-bar-1'
              : isListening
              ? 'bg-accent h-10 animate-audio-bar-2'
              : isProcessing
              ? 'bg-amber-500 h-6 animate-pulse'
              : 'bg-muted-foreground/30 h-3'
          }`}
        />
        <div
          className={`w-2 rounded-full transition-all duration-300 ${
            isSpeaking
              ? 'bg-primary h-14 animate-audio-bar-2'
              : isListening
              ? 'bg-accent h-12 animate-audio-bar-3'
              : isProcessing
              ? 'bg-amber-500 h-8 animate-pulse'
              : 'bg-muted-foreground/30 h-4'
          }`}
        />
        <div
          className={`w-2 rounded-full transition-all duration-300 ${
            isSpeaking
              ? 'bg-primary h-16 animate-audio-bar-3'
              : isListening
              ? 'bg-accent h-14 animate-audio-bar-4'
              : isProcessing
              ? 'bg-amber-500 h-10 animate-pulse'
              : 'bg-muted-foreground/30 h-5'
          }`}
        />
        <div
          className={`w-2 rounded-full transition-all duration-300 ${
            isSpeaking
              ? 'bg-primary h-12 animate-audio-bar-4'
              : isListening
              ? 'bg-accent h-10 animate-audio-bar-1'
              : isProcessing
              ? 'bg-amber-500 h-8 animate-pulse'
              : 'bg-muted-foreground/30 h-4'
          }`}
        />
        <div
          className={`w-2 rounded-full transition-all duration-300 ${
            isSpeaking
              ? 'bg-primary h-10 animate-audio-bar-5'
              : isListening
              ? 'bg-accent h-8 animate-audio-bar-2'
              : isProcessing
              ? 'bg-amber-500 h-6 animate-pulse'
              : 'bg-muted-foreground/30 h-3'
          }`}
        />
      </div>

      {label && (
        <span className="text-xs font-medium text-muted-foreground uppercase tracking-wider">
          {label}
        </span>
      )}
    </div>
  );
};
