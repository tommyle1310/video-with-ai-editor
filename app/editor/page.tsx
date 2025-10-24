"use client";

import { useState } from "react";
import UploadPanel from "@/components/upload-panel";
import FileBrowser from "@/components/file-browser";
import TimelineEditor from "@/components/timeline-editor";
import PreviewPlayer from "@/components/preview-player";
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

  const handleUpload = (uploadedFiles: FileList) => {
    const newFiles: FileItem[] = Array.from(uploadedFiles).map((file, index) => ({
      id: `file-${Date.now()}-${index}`,
      name: file.name,
      size: file.size,
      type: file.type,
      path: file.webkitRelativePath || file.name,
      url: URL.createObjectURL(file),
    }));
    setFiles(prev => [...prev, ...newFiles]);
  };

  const handleFileSelect = (file: FileItem) => {
    const newClip: ClipItem = {
      id: `clip-${Date.now()}-${Math.random()}`,
      name: file.name,
      type: file.type,
      url: file.url,
    };
    setClips(prev => [...prev, newClip]);
  };

  const handleReorder = (from: number, to: number) => {
    const arr = [...clips];
    const [moved] = arr.splice(from, 1);
    arr.splice(to, 0, moved);
    setClips(arr);
  };

  const handleClipSelect = (clip: ClipItem) => {
    setPreview(clip);
  };

  return (
    <div className="min-h-screen bg-background p-4 space-y-6">
      <div className="max-w-7xl mx-auto">
        <h1 className="text-3xl font-bold text-foreground mb-6">
          🎬 Video AI Editor
        </h1>
        
        {/* 顶部控制栏 */}
        <div className="flex justify-between items-center mb-6">
          <UploadPanel onUpload={handleUpload} />
          <AIProcessButton sequence={clips} />
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* 左侧：文件浏览器 */}
          <div className="lg:col-span-1">
            <h2 className="text-xl font-semibold mb-4">📁 File Browser</h2>
            <FileBrowser 
              files={files} 
              onSelect={handleFileSelect}
              onPreview={setPreview}
            />
          </div>

          {/* 中间和右侧：时间线和预览 */}
          <div className="lg:col-span-2 space-y-6">
            {/* 时间线编辑器 */}
            <div>
              <h2 className="text-xl font-semibold mb-4">🎞️ Timeline Editor</h2>
              <TimelineEditor 
                clips={clips} 
                onReorder={handleReorder}
                onSelect={handleClipSelect}
              />
            </div>

            {/* 预览播放器 */}
            <div>
              <h2 className="text-xl font-semibold mb-4">👁️ Preview Player</h2>
              <PreviewPlayer file={preview} />
            </div>
          </div>
        </div>

        {/* 底部状态栏 */}
        <div className="mt-8 p-4 bg-muted rounded-lg">
          <div className="flex justify-between items-center text-sm text-muted-foreground">
            <span>Files: {files.length}</span>
            <span>Clips: {clips.length}</span>
            <span>Preview: {preview?.name || "None"}</span>
          </div>
        </div>
      </div>
    </div>
  );
}
