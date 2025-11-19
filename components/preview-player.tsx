"use client";

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { 
  Play, 
  Pause, 
  Volume2, 
  VolumeX, 
  Maximize,
  File,
  Image as ImageIcon,
  Video as VideoIcon,
  Music,
  FileText,
  SkipBack,
  SkipForward,
  RotateCcw,
  RotateCw
} from "lucide-react";
import { ClipItem } from "@/app/editor/page";
import { useState, useRef, useEffect } from "react";

interface PreviewPlayerProps {
  file: ClipItem | null;
  clips: ClipItem[];
  onNext: () => void;
  onPrevious: () => void;
}

export default function PreviewPlayer({ file, clips, onNext, onPrevious }: PreviewPlayerProps) {
  const [isPlaying, setIsPlaying] = useState(false);
  const [isMuted, setIsMuted] = useState(false);
  const [volume, setVolume] = useState(1);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [playbackRate, setPlaybackRate] = useState(1);
  const videoRef = useRef<HTMLVideoElement>(null);
  const audioRef = useRef<HTMLAudioElement>(null);

  // Update playback time and duration from media element
  useEffect(() => {
    // Reset state when switching files
    setIsPlaying(false);
    setCurrentTime(0);
    setDuration(0);

    const updateTime = () => {
      if (videoRef.current) {
        setCurrentTime(videoRef.current.currentTime);
        setDuration(videoRef.current.duration || 0);
      } else if (audioRef.current) {
        setCurrentTime(audioRef.current.currentTime);
        setDuration(audioRef.current.duration || 0);
      }
    };

    const handleEnded = () => {
      setIsPlaying(false);
      // Auto play next item if available
      if (clips.length > 1) {
        onNext();
      }
    };

    const video = videoRef.current;
    const audio = audioRef.current;

    if (video) {
      video.addEventListener('timeupdate', updateTime);
      video.addEventListener('loadedmetadata', updateTime);
      video.addEventListener('ended', handleEnded);
    }
    if (audio) {
      audio.addEventListener('timeupdate', updateTime);
      audio.addEventListener('loadedmetadata', updateTime);
      audio.addEventListener('ended', handleEnded);
    }

    return () => {
      if (video) {
        video.removeEventListener('timeupdate', updateTime);
        video.removeEventListener('loadedmetadata', updateTime);
        video.removeEventListener('ended', handleEnded);
      }
      if (audio) {
        audio.removeEventListener('timeupdate', updateTime);
        audio.removeEventListener('loadedmetadata', updateTime);
        audio.removeEventListener('ended', handleEnded);
      }
    };
  }, [file, clips.length, onNext]);

  const formatTime = (time: number) => {
    const minutes = Math.floor(time / 60);
    const seconds = Math.floor(time % 60);
    return `${minutes}:${seconds.toString().padStart(2, '0')}`;
  };

  const handleSeek = (e: React.ChangeEvent<HTMLInputElement>) => {
    const newTime = parseFloat(e.target.value);
    setCurrentTime(newTime);
    
    if (videoRef.current) {
      videoRef.current.currentTime = newTime;
    } else if (audioRef.current) {
      audioRef.current.currentTime = newTime;
    }
  };

  const seekBackward = () => {
    const newTime = Math.max(0, currentTime - 10);
    setCurrentTime(newTime);
    
    if (videoRef.current) {
      videoRef.current.currentTime = newTime;
    } else if (audioRef.current) {
      audioRef.current.currentTime = newTime;
    }
  };

  const seekForward = () => {
    const newTime = Math.min(duration, currentTime + 10);
    setCurrentTime(newTime);
    
    if (videoRef.current) {
      videoRef.current.currentTime = newTime;
    } else if (audioRef.current) {
      audioRef.current.currentTime = newTime;
    }
  };

  const changePlaybackRate = () => {
    const rates = [0.5, 0.75, 1, 1.25, 1.5, 2];
    const currentIndex = rates.indexOf(playbackRate);
    const nextIndex = (currentIndex + 1) % rates.length;
    const newRate = rates[nextIndex];
    
    setPlaybackRate(newRate);
    
    if (videoRef.current) {
      videoRef.current.playbackRate = newRate;
    } else if (audioRef.current) {
      audioRef.current.playbackRate = newRate;
    }
  };

  const togglePlayPause = () => {
    if (file?.type.startsWith('video/') && videoRef.current) {
      if (isPlaying) {
        videoRef.current.pause();
      } else {
        videoRef.current.play();
      }
      setIsPlaying(!isPlaying);
    } else if (file?.type.startsWith('audio/') && audioRef.current) {
      if (isPlaying) {
        audioRef.current.pause();
      } else {
        audioRef.current.play();
      }
      setIsPlaying(!isPlaying);
    }
  };

  const toggleMute = () => {
    if (file?.type.startsWith('video/') && videoRef.current) {
      videoRef.current.muted = !isMuted;
      setIsMuted(!isMuted);
    } else if (file?.type.startsWith('audio/') && audioRef.current) {
      audioRef.current.muted = !isMuted;
      setIsMuted(!isMuted);
    }
  };

  const handleVolumeChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const newVolume = parseFloat(e.target.value);
    setVolume(newVolume);
    
    if (file?.type.startsWith('video/') && videoRef.current) {
      videoRef.current.volume = newVolume;
    } else if (file?.type.startsWith('audio/') && audioRef.current) {
      audioRef.current.volume = newVolume;
    }
  };

  const getFileIcon = (type: string) => {
    if (type.startsWith('video/')) return <VideoIcon className="w-8 h-8 text-blue-500" />;
    if (type.startsWith('audio/')) return <Music className="w-8 h-8 text-green-500" />;
    if (type.startsWith('image/')) return <ImageIcon className="w-8 h-8 text-purple-500" />;
    if (type.includes('text') || type.includes('json') || type.includes('md')) return <FileText className="w-8 h-8 text-orange-500" />;
    return <File className="w-8 h-8 text-gray-500" />;
  };

  const renderContent = () => {
    if (!file) {
      return (
        <div className="flex flex-col items-center justify-center h-64 text-muted-foreground">
          <Play className="w-12 h-12 mb-4 opacity-50" />
          <p className="text-lg font-medium">Select a file to preview</p>
          <p className="text-sm">Choose a file from the file browser or timeline</p>
        </div>
      );
    }

    if (file.type.startsWith('video/')) {
      return (
        <div className="space-y-4">
          <div className="relative">
            <video
              ref={videoRef}
              src={file.url}
              className="w-full rounded-lg"
              onPlay={() => setIsPlaying(true)}
              onPause={() => setIsPlaying(false)}
              onEnded={() => setIsPlaying(false)}
            />
            <div className="absolute inset-0 bg-black/20 rounded-lg flex items-center justify-center opacity-0 hover:opacity-100 transition-opacity">
              <Button
                size="lg"
                variant="secondary"
                onClick={togglePlayPause}
                className="rounded-full w-16 h-16"
              >
                {isPlaying ? <Pause className="w-6 h-6" /> : <Play className="w-6 h-6" />}
              </Button>
            </div>
          </div>
          
          {/* Progress bar */}
          <div className="space-y-2">
            <div className="flex items-center gap-2">
              <span className="text-xs text-muted-foreground">{formatTime(currentTime)}</span>
              <input
                type="range"
                min="0"
                max={duration || 0}
                step="0.1"
                value={currentTime}
                onChange={handleSeek}
                className="flex-1 h-2 bg-muted rounded-lg appearance-none cursor-pointer"
                style={{
                  background: `linear-gradient(to right, hsl(var(--primary)) ${(duration ? (currentTime / duration) : 0) * 100}%, hsl(var(--muted)) ${(duration ? (currentTime / duration) : 0) * 100}%)`
                }}
              />
              <span className="text-xs text-muted-foreground">{formatTime(duration)}</span>
            </div>
          </div>

          {/* Video controls */}
          <div className="flex items-center gap-2">
            {/* Previous/Next clip */}
            <Button
              variant="outline"
              size="sm"
              onClick={onPrevious}
              disabled={clips.length <= 1}
              title="Previous video"
            >
              <SkipBack className="w-4 h-4" />
            </Button>
            
            <Button
              variant="outline"
              size="sm"
              onClick={seekBackward}
              title="Seek backward 10s"
            >
              <RotateCcw className="w-4 h-4" />
            </Button>
            
            <Button
              variant="outline"
              size="sm"
              onClick={togglePlayPause}
            >
              {isPlaying ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4" />}
            </Button>
            
            <Button
              variant="outline"
              size="sm"
              onClick={seekForward}
              title="Seek forward 10s"
            >
              <RotateCw className="w-4 h-4" />
            </Button>
            
            <Button
              variant="outline"
              size="sm"
              onClick={onNext}
              disabled={clips.length <= 1}
              title="Next video"
            >
              <SkipForward className="w-4 h-4" />
            </Button>
            
            <div className="flex-1" />
            
            <Button
              variant="outline"
              size="sm"
              onClick={changePlaybackRate}
              title={`Playback rate: ${playbackRate}x`}
            >
              {playbackRate}x
            </Button>
            
            <Button
              variant="outline"
              size="sm"
              onClick={toggleMute}
            >
              {isMuted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
            </Button>
            
            <div className="flex items-center gap-2 w-24">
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
            </div>
            
            <Button variant="outline" size="sm">
              <Maximize className="w-4 h-4" />
            </Button>
          </div>
        </div>
      );
    }

    if (file.type.startsWith('audio/')) {
      return (
        <div className="space-y-4">
          <div className="flex items-center justify-center h-32 bg-muted rounded-lg">
            <audio
              ref={audioRef}
              src={file.url}
              onPlay={() => setIsPlaying(true)}
              onPause={() => setIsPlaying(false)}
              onEnded={() => setIsPlaying(false)}
            />
            <div className="text-center">
              {getFileIcon(file.type)}
              <p className="text-sm font-medium mt-2">{file.name}</p>
            </div>
          </div>
          
          {/* Progress bar */}
          <div className="space-y-2">
            <div className="flex items-center gap-2">
              <span className="text-xs text-muted-foreground">{formatTime(currentTime)}</span>
              <input
                type="range"
                min="0"
                max={duration || 0}
                step="0.1"
                value={currentTime}
                onChange={handleSeek}
                className="flex-1 h-2 bg-muted rounded-lg appearance-none cursor-pointer"
                style={{
                  background: `linear-gradient(to right, hsl(var(--primary)) ${(duration ? (currentTime / duration) : 0) * 100}%, hsl(var(--muted)) ${(duration ? (currentTime / duration) : 0) * 100}%)`
                }}
              />
              <span className="text-xs text-muted-foreground">{formatTime(duration)}</span>
            </div>
          </div>

          {/* Audio controls */}
          <div className="flex items-center gap-2">
            <Button
              variant="outline"
              size="sm"
              onClick={onPrevious}
              disabled={clips.length <= 1}
              title="Previous audio"
            >
              <SkipBack className="w-4 h-4" />
            </Button>
            
            <Button
              variant="outline"
              size="sm"
              onClick={seekBackward}
              title="Seek backward 10s"
            >
              <RotateCcw className="w-4 h-4" />
            </Button>
            
            <Button
              variant="outline"
              size="sm"
              onClick={togglePlayPause}
            >
              {isPlaying ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4" />}
            </Button>
            
            <Button
              variant="outline"
              size="sm"
              onClick={seekForward}
              title="Seek forward 10s"
            >
              <RotateCw className="w-4 h-4" />
            </Button>
            
            <Button
              variant="outline"
              size="sm"
              onClick={onNext}
              disabled={clips.length <= 1}
              title="Next audio"
            >
              <SkipForward className="w-4 h-4" />
            </Button>
            
            <div className="flex-1" />
            
            <Button
              variant="outline"
              size="sm"
              onClick={changePlaybackRate}
              title={`Playback rate: ${playbackRate}x`}
            >
              {playbackRate}x
            </Button>
            
            <Button
              variant="outline"
              size="sm"
              onClick={toggleMute}
            >
              {isMuted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
            </Button>
            
            <div className="flex items-center gap-2 w-24">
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
            </div>
          </div>
        </div>
      );
    }

    if (file.type.startsWith('image/')) {
      return (
        <div className="space-y-4">
          <div className="relative">
            <img
              src={file.url}
              alt={file.name}
              className="w-full rounded-lg"
            />
            <div className="absolute top-2 right-2">
              <Button variant="secondary" size="sm">
                <Maximize className="w-4 h-4" />
              </Button>
            </div>
          </div>
        </div>
      );
    }

    // Text file preview
    return (
      <div className="space-y-4">
        <div className="bg-muted rounded-lg p-4 h-64 overflow-auto">
          <div className="flex items-center gap-2 mb-2">
            {getFileIcon(file.type)}
            <span className="font-medium">{file.name}</span>
          </div>
          <div className="text-sm text-muted-foreground">
            <p>Text file preview</p>
            <p className="mt-2">File type: {file.type}</p>
            <p>File size: Unknown</p>
          </div>
        </div>
      </div>
    );
  };

  return (
    <Card>
      <CardHeader className="pb-3">
        <CardTitle className="text-base flex items-center gap-2">
          {file && getFileIcon(file.type)}
          <span>Preview Player</span>
          {file && (
            <span className="text-sm text-muted-foreground font-normal">
              - {file.name}
            </span>
          )}
        </CardTitle>
      </CardHeader>
      <CardContent>
        {renderContent()}
      </CardContent>
    </Card>
  );
}
