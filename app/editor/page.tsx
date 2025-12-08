"use client";

import { useState } from "react";
import UploadPanel from "@/components/upload-panel";
import FileBrowser from "@/components/file-browser";
import TimelineEditor from "@/components/timeline-editor";
import PreviewPlayer from "@/components/preview-player";
import MasterPreviewPlayer from "@/components/master-preview-player";
import AIProcessButton from "@/components/ai-process-button";

export interface FileItem {
  id: string;
  name: string;
  size: number;
  type: string;
  path: string;
  url?: string;
  webkitRelativePath?: string;
}

export interface ClipItem {
  id: string;
  name: string;
  type: string;
  url?: string;
  duration?: number;
}

export default function EditorPage() {
  const [files, setFiles] = useState<FileItem[]>([]);
  const [clips, setClips] = useState<ClipItem[]>([]);
  const [preview, setPreview] = useState<ClipItem | null>(null);
  const [currentClipIndex, setCurrentClipIndex] = useState<number>(-1);
  const [timelineTime, setTimelineTime] = useState<number>(0);
  const [isPlaying, setIsPlaying] = useState<boolean>(false);

  const handleUpload = (uploadedFiles: FileList) => {
    const newFiles: FileItem[] = Array.from(uploadedFiles).map(
      (file, index) => ({
        id: `file-${Date.now()}-${index}`,
        name: file.name,
        size: file.size,
        type: file.type,
        path: file.webkitRelativePath || file.name,
        url: URL.createObjectURL(file),
      })
    );
    setFiles((prev) => [...prev, ...newFiles]);
  };

  const handleFileSelect = (file: FileItem) => {
    const newClip: ClipItem = {
      id: `clip-${Date.now()}-${Math.random()}`,
      name: file.name,
      type: file.type,
      url: file.url,
    };
    setClips((prev) => [...prev, newClip]);

    // 读取真实媒体时长后写回（视频/音频）
    if (
      (file.type || "").startsWith("video/") ||
      (file.type || "").startsWith("audio/")
    ) {
      const isVideo = (file.type || "").startsWith("video/");
      const mediaEl = document.createElement(isVideo ? "video" : "audio");
      const htmlMedia = mediaEl as HTMLMediaElement;
      htmlMedia.muted = true;
      htmlMedia.preload = "metadata";
      if (file.url) htmlMedia.src = file.url;

      const commitDuration = () => {
        const dur = Number.isFinite(htmlMedia.duration)
          ? htmlMedia.duration
          : 0;
        const realDuration = Math.max(0, Math.round(dur));
        if (realDuration > 0) {
          setClips((prev) =>
            prev.map((c) =>
              c.id === newClip.id ? { ...c, duration: realDuration } : c
            )
          );
        }
        htmlMedia.removeEventListener("loadedmetadata", commitDuration);
        htmlMedia.removeEventListener("durationchange", commitDuration);
        htmlMedia.removeEventListener("canplaythrough", commitDuration);
        htmlMedia.remove();
      };

      htmlMedia.addEventListener("loadedmetadata", commitDuration);
      htmlMedia.addEventListener("durationchange", commitDuration);
      htmlMedia.addEventListener("canplaythrough", commitDuration);
      try {
        htmlMedia.load();
      } catch {}
    }
  };

  const handleReorder = (from: number, to: number) => {
    const arr = [...clips];
    const [moved] = arr.splice(from, 1);
    arr.splice(to, 0, moved);
    setClips(arr);
  };

  const handleClipSelect = (clip: ClipItem) => {
    setPreview(clip);
    const index = clips.findIndex((c) => c.id === clip.id);
    setCurrentClipIndex(index);
  };

  const handleNextClip = () => {
    if (currentClipIndex < clips.length - 1) {
      const nextIndex = currentClipIndex + 1;
      setCurrentClipIndex(nextIndex);
      setPreview(clips[nextIndex]);
    }
  };

  const handlePreviousClip = () => {
    if (currentClipIndex > 0) {
      const prevIndex = currentClipIndex - 1;
      setCurrentClipIndex(prevIndex);
      setPreview(clips[prevIndex]);
    }
  };

  const handleRemoveClip = (index: number) => {
    const newClips = clips.filter((_, i) => i !== index);
    setClips(newClips);

    if (index === currentClipIndex) {
      if (newClips.length > 0) {
        const newIndex = Math.min(currentClipIndex, newClips.length - 1);
        setCurrentClipIndex(newIndex);
        setPreview(newClips[newIndex]);
      } else {
        setCurrentClipIndex(-1);
        setPreview(null);
      }
    } else if (index < currentClipIndex) {
      setCurrentClipIndex(currentClipIndex - 1);
    }
  };

  const handleTimeChange = (time: number) => {
    setTimelineTime(time);

    let currentTime = 0;
    for (let i = 0; i < clips.length; i++) {
      const clipDuration = clips[i].duration ?? 0;
      if (time >= currentTime && time <= currentTime + clipDuration) {
        if (i !== currentClipIndex) {
          setCurrentClipIndex(i);
          setPreview(clips[i]);
        }
        break;
      }
      currentTime += clipDuration;
    }
  };

  return (
    <div className="min-h-screen bg-background">
      <div className="max-w-7xl mx-auto p-4 space-y-6">
        <header className="text-center">
          <h1 className="text-4xl font-bold text-foreground mb-2">
            🎬 Video AI Editor
          </h1>
        </header>

        <div className="flex flex-col lg:flex-row justify-between items-start lg:items-center gap-4 mb-6">
          <div className="flex-1 flex flex-col lg:flex-row gap-4">
            <div className="flex-1">
              <UploadPanel onUpload={handleUpload} />
            </div>
            <div className="lg:w-80 h-full flex-1">
              <FileBrowser
                files={files}
                onSelect={handleFileSelect}
                onPreview={setPreview}
              />
            </div>
          </div>
          <div className="shrink-0 hidden lg:block">
            <AIProcessButton sequence={clips} />
          </div>
        </div>

        {/* Mobile FAB */}
        <div className="lg:hidden">
          <AIProcessButton sequence={clips} />
        </div>

        <div className="grid grid-cols-1 xl:grid-cols-3 gap-6">
          <div className="xl:col-span-2">
            <TimelineEditor
              clips={clips}
              onDurationChange={(index, duration) => {
                setClips((prev) =>
                  prev.map((c, i) =>
                    i === index ? { ...c, duration: duration } : c
                  )
                );
              }}
              onReorder={handleReorder}
              onSelect={handleClipSelect}
              onRemove={handleRemoveClip}
              currentTime={timelineTime}
              onTimeChange={handleTimeChange}
            />
          </div>

          <div className="xl:col-span-1 space-y-6">
            <div>
              <MasterPreviewPlayer
                clips={clips}
                currentTime={timelineTime}
                onTimeChange={handleTimeChange}
                onClipChange={handleClipSelect}
              />
            </div>

            <div>
              <PreviewPlayer
                file={preview}
                clips={clips}
                onNext={handleNextClip}
                onPrevious={handlePreviousClip}
              />
            </div>
          </div>
        </div>

        <footer className="mt-8 p-4 bg-muted/50 rounded-lg border">
          <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-2 text-sm text-muted-foreground">
            <div className="flex gap-6">
              <span>📁 Files: {files.length}</span>
              <span>🎬 Clips: {clips.length}</span>
              <span>👁️ Preview: {preview?.name || "None"}</span>
            </div>
            <div className="text-xs">
              Current clip:{" "}
              {currentClipIndex >= 0
                ? `${currentClipIndex + 1}/${clips.length}`
                : "None"}
            </div>
          </div>
        </footer>
      </div>
    </div>
  );
}
