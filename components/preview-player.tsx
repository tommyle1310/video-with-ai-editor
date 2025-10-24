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
  FileText
} from "lucide-react";
import { ClipItem } from "@/app/editor/page";
import { useState, useRef } from "react";

interface PreviewPlayerProps {
  file: ClipItem | null;
}

export default function PreviewPlayer({ file }: PreviewPlayerProps) {
  const [isPlaying, setIsPlaying] = useState(false);
  const [isMuted, setIsMuted] = useState(false);
  const [volume, setVolume] = useState(1);
  const videoRef = useRef<HTMLVideoElement>(null);
  const audioRef = useRef<HTMLAudioElement>(null);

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
          
          {/* 视频控制栏 */}
          <div className="flex items-center gap-4">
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
              onClick={toggleMute}
            >
              {isMuted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
            </Button>
            
            <div className="flex items-center gap-2 flex-1">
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
          
          {/* 音频控制栏 */}
          <div className="flex items-center gap-4">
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
              onClick={toggleMute}
            >
              {isMuted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
            </Button>
            
            <div className="flex items-center gap-2 flex-1">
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
