"use client";

import { useState, useRef, useEffect, useCallback, useMemo } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import {
  Play,
  Pause,
  Volume2,
  VolumeX,
  Maximize,
  RotateCcw,
  RotateCw,
} from "lucide-react";
import { ClipItem } from "@/app/editor/page";
interface MasterPreviewPlayerProps {
  clips: ClipItem[];
  currentTime: number;
  onTimeChange: (time: number) => void;
  onClipChange: (clip: ClipItem, index: number) => void;
}

export default function MasterPreviewPlayer({
  clips,
  currentTime,
  onTimeChange,
  onClipChange,
}: MasterPreviewPlayerProps) {
  const [isPlaying, setIsPlaying] = useState(false);
  const [isMuted, setIsMuted] = useState(false);
  const [volume, setVolume] = useState(1);
  const [playbackRate, setPlaybackRate] = useState(1);
  const videoRef = useRef<HTMLVideoElement>(null);
  const audioRef = useRef<HTMLAudioElement>(null);
  const [currentClipIndex, setCurrentClipIndex] = useState(0);
  const [clipStartTime, setClipStartTime] = useState(0);
  const rafRef = useRef<number | null>(null);
  const lastTickRef = useRef<number | null>(null);

  // Memoize total duration and use a proper callback for current clip
  const getTotalDuration = useMemo(() => {
    return clips.reduce((total, clip) => total + (clip.duration ?? 0), 0);
  }, [clips]);

  // Determine which clip should be active at the current global time (FIX 1)
  const getCurrentClip = useCallback(() => {
    let accumulatedTime = 0;

    if (clips.length === 0) {
      return { clip: null, index: -1, startTime: 0 };
    }

    for (let i = 0; i < clips.length; i++) {
      const clipDuration = clips[i].duration ?? 0;
      if (
        currentTime >= accumulatedTime &&
        currentTime < accumulatedTime + clipDuration
      ) {
        return { clip: clips[i], index: i, startTime: accumulatedTime };
      }
      accumulatedTime += clipDuration;
    }

    // If currentTime is at the end or past the end
    if (currentTime >= accumulatedTime && accumulatedTime > 0) {
      const lastIndex = clips.length - 1;
      const lastClipDuration = clips[lastIndex].duration ?? 0;
      return {
        clip: clips[lastIndex],
        index: lastIndex,
        startTime: accumulatedTime - lastClipDuration,
      };
    }

    // Fallback to the first clip if logic failed (e.g., currentTime < 0)
    return { clip: clips[0], index: 0, startTime: 0 };
  }, [clips, currentTime]);

  const currentClip = getCurrentClip();

  // Notify parent when the active clip changes
  useEffect(() => {
    if (!currentClip.clip) return; // FIX 2: Null check

    if (currentClipIndex !== currentClip.index) {
      setCurrentClipIndex(currentClip.index);
      onClipChange(currentClip.clip, currentClip.index);
    }
    setClipStartTime(currentClip.startTime);
  }, [
    currentClip.index,
    currentClip.clip,
    currentClip.startTime,
    onClipChange,
    currentClipIndex,
  ]);

  // 2. Sync play/pause state of the media elements
  useEffect(() => {
    if (!currentClip.clip) return;

    const media = currentClip.clip.type.startsWith("video/")
      ? videoRef.current
      : audioRef.current;

    if (media) {
      if (isPlaying) {
        media.play().catch((e) => {
          // console.log("Media play failed (user interaction required):", e);
        });
      } else {
        media.pause();
      }
    }
  }, [isPlaying, currentClip.index, currentClip.clip?.url]);

  // Handle looping for extended clips
  useEffect(() => {
    if (!currentClip.clip) return;
    
    const media = currentClip.clip.type.startsWith("video/")
      ? videoRef.current
      : audioRef.current;

    if (!media) return;

    const handleTimeUpdate = () => {
      if (!isPlaying) return;
      
      const mediaDuration = media.duration && isFinite(media.duration) ? media.duration : 0;
      const clipDuration = currentClip.clip.duration ?? mediaDuration;
      
      // If clip has extended duration and media reaches its end, loop it
      if (mediaDuration > 0 && clipDuration > mediaDuration) {
        if (media.currentTime >= mediaDuration - 0.1) {
          const relative = currentTime - clipStartTime;
          if (relative < clipDuration) {
            media.currentTime = 0;
          }
        }
      }
    };

    media.addEventListener('timeupdate', handleTimeUpdate);
    return () => {
      media.removeEventListener('timeupdate', handleTimeUpdate);
    };
  }, [isPlaying, currentClip.clip, currentClip.clip?.duration, clipStartTime, currentTime]);

  // 3. Sync media element ONLY when clip changes or when manually seeking (not during playback)
  const lastSyncTimeRef = useRef<number>(0);
  
  useEffect(() => {
    if (!currentClip.clip) return;

    const media = currentClip.clip.type.startsWith("video/")
      ? videoRef.current
      : audioRef.current;

    if (media) {
      // Sync playback rate
      if (media.playbackRate !== playbackRate) {
        media.playbackRate = playbackRate;
      }
    }
  }, [playbackRate, currentClip.clip?.url]);

  // Separate effect for seeking - only when clip changes or manual seek (large time jump)
  useEffect(() => {
    if (!currentClip.clip) return;
    if (isPlaying && Math.abs(currentTime - lastSyncTimeRef.current) < 1) {
      // Don't interrupt smooth playback with small time changes
      return;
    }

    const relative = Math.max(0, currentTime - clipStartTime);
    const media = currentClip.clip.type.startsWith("video/")
      ? videoRef.current
      : audioRef.current;

    if (media && media.readyState >= 2) { // HAVE_CURRENT_DATA
      const mediaDuration =
        media.duration && isFinite(media.duration) ? media.duration : 0;

      let targetTime = relative;
      if (mediaDuration > 0 && relative >= mediaDuration) {
        targetTime = relative % mediaDuration;
      }

      // Only seek if difference is significant
      const timeDiff = Math.abs((media.currentTime || 0) - targetTime);
      if (timeDiff > 0.5) {
        media.currentTime = targetTime;
        lastSyncTimeRef.current = currentTime;
      }
    }
  }, [
    currentClipIndex,
    currentClip.clip?.url,
    clipStartTime,
  ]);

  // 4. Advance global timeline time using requestAnimationFrame while playing
  useEffect(() => {
    const total = getTotalDuration;
    if (!isPlaying) {
      if (rafRef.current) cancelAnimationFrame(rafRef.current);
      lastTickRef.current = null;
      return;
    }
    const tick = (now: number) => {
      if (lastTickRef.current == null) lastTickRef.current = now;
      const deltaSec = ((now - lastTickRef.current) / 1000) * playbackRate;
      lastTickRef.current = now;
      const next = Math.min(total, currentTime + deltaSec);
      onTimeChange(next);

      if (next >= total) {
        setIsPlaying(false);
        if (rafRef.current) cancelAnimationFrame(rafRef.current);
        rafRef.current = null;
        return;
      }
      rafRef.current = requestAnimationFrame(tick);
    };
    rafRef.current = requestAnimationFrame(tick);
    return () => {
      if (rafRef.current) cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
      lastTickRef.current = null;
    };
  }, [isPlaying, playbackRate, getTotalDuration, currentTime, onTimeChange]);

  // Play/Pause
  const togglePlayPause = () => {
    // Toggle play state and let the useEffect above sync with media elements
    if (!currentClip.clip) return; // Safety check for button clicks when no clip is present
    setIsPlaying((prev) => !prev);
  };

  // Mute/Unmute
  const toggleMute = () => {
    const media = currentClip.clip?.type.startsWith("video/")
      ? videoRef.current
      : audioRef.current;
    if (media) {
      media.muted = !isMuted;
      setIsMuted(!isMuted);
    }
  };

  // Volume change
  const handleVolumeChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const newVolume = parseFloat(e.target.value);
    setVolume(newVolume);

    const media = currentClip.clip?.type.startsWith("video/")
      ? videoRef.current
      : audioRef.current;
    if (media) {
      media.volume = newVolume;
    }
  };

  // Change playback rate
  const changePlaybackRate = () => {
    const rates = [0.5, 0.75, 1, 1.25, 1.5, 2];
    const currentIndex = rates.indexOf(playbackRate);
    const nextIndex = (currentIndex + 1) % rates.length;
    const newRate = rates[nextIndex];

    setPlaybackRate(newRate);

    const media = currentClip.clip?.type.startsWith("video/")
      ? videoRef.current
      : audioRef.current;
    if (media) {
      media.playbackRate = newRate;
    }
  };

  // Seek backward/forward
  const seekBackward = () => {
    const newTime = Math.max(0, currentTime - 10);
    onTimeChange(newTime);
    if (isPlaying) setIsPlaying(false); // Pause on manual seek for better control
  };

  const seekForward = () => {
    const newTime = Math.min(getTotalDuration, currentTime + 10);
    onTimeChange(newTime);
    if (isPlaying) setIsPlaying(false); // Pause on manual seek for better control
  };

  // Format mm:ss
  const formatTime = (time: number) => {
    const minutes = Math.floor(time / 60);
    const seconds = Math.floor(time % 60);
    return `${minutes}:${seconds.toString().padStart(2, "0")}`;
  };

  // Handle progress bar drag
  const handleSeek = (e: React.ChangeEvent<HTMLInputElement>) => {
    const newTime = parseFloat(e.target.value);
    onTimeChange(newTime);
    // Pause playback when manually seeking
    if (isPlaying) {
      setIsPlaying(false);
    }
  };

  // Render media
  const renderContent = () => {
    if (!currentClip.clip) {
      return (
        <div className="flex flex-col items-center justify-center h-64 text-muted-foreground">
          <Play className="w-12 h-12 mb-4 opacity-50" />
          <p className="text-lg font-medium">No clips to preview</p>
          <p className="text-sm">Add clips to timeline first</p>
        </div>
      );
    }

    // --- Video Clip ---
    if (currentClip.clip.type.startsWith("video/")) {
      return (
        <div className="space-y-4">
          <div className="relative">
            <video
              key={currentClip.clip.url}
              ref={videoRef}
              src={currentClip.clip.url}
              className="w-full rounded-lg"
              onPlay={() => {}}
              onPause={() => {}}
              onEnded={() => {
                // Video ended naturally - let the RAF loop handle progression
              }}
              muted={isMuted}
            />
            <div
              className="absolute inset-0 bg-black/20 rounded-lg flex items-center justify-center opacity-0 hover:opacity-100 transition-opacity"
              onClick={togglePlayPause}
            >
              <Button
                size="lg"
                variant="secondary"
                className="rounded-full w-16 h-16 pointer-events-none"
              >
                {isPlaying ? (
                  <Pause className="w-6 h-6" />
                ) : (
                  <Play className="w-6 h-6" />
                )}
              </Button>
            </div>
          </div>
        </div>
      );
    }

    // --- Audio Clip ---
    if (currentClip.clip.type.startsWith("audio/")) {
      return (
        <div className="space-y-4">
          <div className="flex items-center justify-center h-32 bg-muted rounded-lg">
            <audio
              key={currentClip.clip.url}
              ref={audioRef}
              src={currentClip.clip.url}
              onPlay={() => {}}
              onPause={() => {}}
              onEnded={() => {
                // Audio ended naturally - let the RAF loop handle progression
              }}
              muted={isMuted}
            />
            <div className="text-center">
              <Button
                size="lg"
                variant="secondary"
                onClick={togglePlayPause}
                className="rounded-full w-16 h-16 flex items-center justify-center mb-2"
              >
                {isPlaying ? (
                  <Pause className="w-8 h-8" />
                ) : (
                  <Play className="w-8 h-8" />
                )}
              </Button>
              <p className="text-sm font-medium">{currentClip.clip.name}</p>
            </div>
          </div>
        </div>
      );
    }

    // --- Image Clip ---
    if (currentClip.clip.type.startsWith("image/")) {
      return (
        <div className="space-y-4">
          <div className="relative">
            <img
              key={currentClip.clip.url}
              src={currentClip.clip.url}
              alt={currentClip.clip.name}
              className="w-full rounded-lg object-contain max-h-[400px] bg-muted"
            />
            <div
              className="absolute inset-0 bg-black/20 rounded-lg flex items-center justify-center opacity-0 hover:opacity-100 transition-opacity"
              onClick={togglePlayPause}
            >
              <Button
                size="lg"
                variant="secondary"
                className="rounded-full w-16 h-16 pointer-events-none"
              >
                {isPlaying ? (
                  <Pause className="w-6 h-6" />
                ) : (
                  <Play className="w-6 h-6" />
                )}
              </Button>
            </div>
          </div>
        </div>
      );
    }

    // --- Unsupported Clip ---
    return (
      <div className="flex flex-col items-center justify-center h-64 text-muted-foreground">
        <Play className="w-12 h-12 mb-4 opacity-50" />
        <p className="text-lg font-medium">Unsupported file type</p>
        <p className="text-sm">{currentClip.clip.type}</p>
      </div>
    );
  };

  return (
    <Card>
      <CardHeader className="pb-3">
        <CardTitle className="text-base flex items-center gap-2">
          <span>Master Preview Player</span>
          {currentClip.clip && (
            <span className="text-sm text-muted-foreground font-normal">
              - {currentClip.clip.name} ({currentClip.index + 1}/{clips.length})
            </span>
          )}
        </CardTitle>
      </CardHeader>
      <CardContent>
        {renderContent()}

        {/* Progress bar */}
        <div className="space-y-2 mt-4">
          <div className="flex items-center gap-2">
            <span className="text-xs text-muted-foreground">
              {formatTime(currentTime)}
            </span>
            <input
              type="range"
              min="0"
              max={getTotalDuration}
              step="0.1"
              value={currentTime}
              onChange={handleSeek}
              className="flex-1 h-2 bg-muted rounded-lg appearance-none cursor-pointer"
              style={{
                // Progress bar styling (assuming Tailwind CSS variables are available)
                background: `linear-gradient(to right, hsl(var(--primary)) ${
                  (currentTime / Math.max(1, getTotalDuration)) * 100
                }%, hsl(var(--muted)) ${
                  (currentTime / Math.max(1, getTotalDuration)) * 100
                }%)`,
              }}
            />
            <span className="text-xs text-muted-foreground">
              {formatTime(getTotalDuration)}
            </span>
          </div>
        </div>

        {/* Controls (UI FIXES: Added shrink-0 for consistent layout) */}
        <div className="flex items-center gap-2 mt-4">
          <Button
            variant="outline"
            size="sm"
            onClick={seekBackward}
            title="Seek backward 10s"
            className="shrink-0"
          >
            <RotateCcw className="w-4 h-4" />
          </Button>

          <Button
            variant="outline"
            size="sm"
            onClick={togglePlayPause}
            className="shrink-0"
          >
            {isPlaying ? (
              <Pause className="w-4 h-4" />
            ) : (
              <Play className="w-4 h-4" />
            )}
          </Button>

          <Button
            variant="outline"
            size="sm"
            onClick={seekForward}
            title="Seek forward 10s"
            className="shrink-0"
          >
            <RotateCw className="w-4 h-4" />
          </Button>

          <div className="flex-1" />

          {/* <Button
            variant="outline"
            size="sm"
            onClick={changePlaybackRate}
            title={`Playback rate: ${playbackRate}x`}
            className="shrink-0"
          >
            {playbackRate}x
          </Button> */}

          <Button
            variant="outline"
            size="sm"
            onClick={toggleMute}
            className="shrink-0"
          >
            {isMuted ? (
              <VolumeX className="w-4 h-4" />
            ) : (
              <Volume2 className="w-4 h-4" />
            )}
          </Button>

          {/* Volume Slider Group (FIX: Added w-24 and shrink-0) */}
          {/* <div className="flex items-center gap-2 w-24 shrink-0">
            <Volume2 className="w-4 h-4" />
            <input
              type="range"
              min="0"
              max="1"
              step="0.1"
              value={volume}
              onChange={handleVolumeChange}
              className="flex-1"
            />
          </div> */}

          <Button variant="outline" size="sm" className="shrink-0">
            <Maximize className="w-4 h-4" />
          </Button>
        </div>
      </CardContent>
    </Card>
  );
}
