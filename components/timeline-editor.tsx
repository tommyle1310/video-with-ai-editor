"use client";

import { useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { ScrollArea } from "@/components/ui/scroll-area";
import { 
  Video, 
  Music, 
  Image, 
  FileText, 
  Trash2, 
  Play,
  GripVertical
} from "lucide-react";
import { ClipItem } from "@/app/editor/page";

interface TimelineEditorProps {
  clips: ClipItem[];
  onReorder: (from: number, to: number) => void;
  onSelect: (clip: ClipItem) => void;
}

export default function TimelineEditor({ clips, onReorder, onSelect }: TimelineEditorProps) {
  const [draggedIndex, setDraggedIndex] = useState<number | null>(null);
  const [dragOverIndex, setDragOverIndex] = useState<number | null>(null);

  const getClipIcon = (type: string) => {
    if (type.startsWith('video/')) return <Video className="w-4 h-4 text-blue-500" />;
    if (type.startsWith('audio/')) return <Music className="w-4 h-4 text-green-500" />;
    if (type.startsWith('image/')) return <Image className="w-4 h-4 text-purple-500" />;
    if (type.includes('text') || type.includes('json') || type.includes('md')) return <FileText className="w-4 h-4 text-orange-500" />;
    return <FileText className="w-4 h-4 text-gray-500" />;
  };

  const handleDragStart = (e: React.DragEvent, index: number) => {
    setDraggedIndex(index);
    e.dataTransfer.effectAllowed = 'move';
    e.dataTransfer.setData('text/html', e.currentTarget.outerHTML);
  };

  const handleDragOver = (e: React.DragEvent, index: number) => {
    e.preventDefault();
    e.dataTransfer.dropEffect = 'move';
    setDragOverIndex(index);
  };

  const handleDragLeave = () => {
    setDragOverIndex(null);
  };

  const handleDrop = (e: React.DragEvent, dropIndex: number) => {
    e.preventDefault();
    if (draggedIndex !== null && draggedIndex !== dropIndex) {
      onReorder(draggedIndex, dropIndex);
    }
    setDraggedIndex(null);
    setDragOverIndex(null);
  };

  const handleDragEnd = () => {
    setDraggedIndex(null);
    setDragOverIndex(null);
  };

  const removeClip = (index: number) => {
    // 这里可以添加删除逻辑，或者通过props传递删除函数
    console.log('Remove clip at index:', index);
  };

  return (
    <Card>
      <CardHeader className="pb-3">
        <CardTitle className="text-base flex items-center justify-between">
          <span>Timeline Sequence</span>
          <span className="text-sm text-muted-foreground font-normal">
            {clips.length} clips
          </span>
        </CardTitle>
      </CardHeader>
      <CardContent className="p-0">
        <ScrollArea className="h-32 px-4">
          {clips.length === 0 ? (
            <div className="text-center py-8 text-muted-foreground">
              <Play className="w-8 h-8 mx-auto mb-2 opacity-50" />
              <p className="text-sm">Timeline is empty</p>
              <p className="text-xs">Add clips from file browser</p>
            </div>
          ) : (
            <div className="flex gap-2 py-2 min-h-24">
              {clips.map((clip, index) => (
                <div
                  key={clip.id}
                  draggable
                  onDragStart={(e) => handleDragStart(e, index)}
                  onDragOver={(e) => handleDragOver(e, index)}
                  onDragLeave={handleDragLeave}
                  onDrop={(e) => handleDrop(e, index)}
                  onDragEnd={handleDragEnd}
                  className={`
                    relative flex items-center gap-2 p-3 rounded-lg border-2 border-dashed cursor-move
                    transition-all duration-200 min-w-32 max-w-48
                    ${draggedIndex === index 
                      ? 'opacity-50 scale-95' 
                      : dragOverIndex === index 
                        ? 'border-primary bg-primary/5' 
                        : 'border-muted hover:border-primary/50 hover:bg-muted/50'
                    }
                  `}
                  onClick={() => onSelect(clip)}
                >
                  {/* 拖拽手柄 */}
                  <GripVertical className="w-3 h-3 text-muted-foreground" />
                  
                  {/* 文件图标 */}
                  {getClipIcon(clip.type)}
                  
                  {/* 文件信息 */}
                  <div className="flex-1 min-w-0">
                    <div className="text-sm font-medium truncate" title={clip.name}>
                      {clip.name}
                    </div>
                    <div className="text-xs text-muted-foreground">
                      {clip.type.split('/')[0]}
                    </div>
                  </div>
                  
                  {/* 删除按钮 */}
                  <Button
                    size="sm"
                    variant="ghost"
                    onClick={(e) => {
                      e.stopPropagation();
                      removeClip(index);
                    }}
                    className="h-6 w-6 p-0 opacity-0 group-hover:opacity-100 transition-opacity"
                  >
                    <Trash2 className="w-3 h-3" />
                  </Button>
                  
                  {/* 序号 */}
                  <div className="absolute -top-1 -left-1 w-5 h-5 bg-primary text-primary-foreground text-xs rounded-full flex items-center justify-center font-bold">
                    {index + 1}
                  </div>
                </div>
              ))}
            </div>
          )}
        </ScrollArea>
      </CardContent>
    </Card>
  );
}
