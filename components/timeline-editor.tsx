"use client";

import React, { useState, useEffect, useRef } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { ScrollArea } from "@/components/ui/scroll-area";
import {
  ContextMenu,
  ContextMenuContent,
  ContextMenuItem,
  ContextMenuTrigger,
} from "@/components/ui/context-menu";
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Slider } from "@/components/ui/slider";
import { Video, Music, Image, FileText, Clock, Play } from "lucide-react";

export interface ClipItem {
  id: string;
  name: string;
  type: string;
  url?: string;
  duration?: number;
}

interface TimelineEditorProps {
  clips: ClipItem[];
  onReorder?: (from: number, to: number) => void;
  onSelect?: (clip: ClipItem) => void;
  onRemove?: (index: number) => void;
  onDurationChange?: (index: number, duration: number) => void; // new
  currentTime?: number;
  onTimeChange?: (time: number) => void;
}

export default function TimelineEditor({
  clips,
  onReorder,
  onDurationChange,
  onSelect,
  onRemove,
  currentTime = 0,
  onTimeChange,
}: TimelineEditorProps) {
  const [draggedIndex, setDraggedIndex] = useState<number | null>(null);
  const [dragOverIndex, setDragOverIndex] = useState<number | null>(null);
  const [thumbnails, setThumbnails] = useState<{ [key: string]: string }>({});
  const [zoomLevel, setZoomLevel] = useState(1);
  const [isDragging, setIsDragging] = useState(false);
  const videoRefs = useRef<{ [key: string]: HTMLVideoElement }>({});
  const timelineRef = useRef<HTMLDivElement>(null);
  const [openDialog, setOpenDialog] = useState(false);
  const [currentClipIndex, setCurrentClipIndex] = useState<number | null>(null);
  const [tempDuration, setTempDuration] = useState<number>(0);
  // At the top of TimelineEditor
  const [holdingClips, setHoldingClips] = useState<{
    [clipId: string]: boolean;
  }>({});
  const [touchDragIndex, setTouchDragIndex] = useState<number | null>(null);
  const [touchDragOverIndex, setTouchDragOverIndex] = useState<number | null>(
    null
  );

  const [localClips, setLocalClips] = useState(clips);

  useEffect(() => {
    setLocalClips(clips);
  }, [clips]);

  const adjustClipDuration = (index: number, newDuration: number) => {
    setLocalClips((prev) =>
      prev.map((clip, i) =>
        i === index ? { ...clip, duration: Math.max(1, newDuration) } : clip
      )
    );
  };

  // Generate a thumbnail image for a video element
  const generateThumbnail = (
    videoElement: HTMLVideoElement,
    clipId: string
  ) => {
    const canvas = document.createElement("canvas");
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    canvas.width = 120;
    canvas.height = 68;

    ctx.drawImage(videoElement, 0, 0, canvas.width, canvas.height);
    const thumbnail = canvas.toDataURL("image/jpeg", 0.8);
    setThumbnails((prev) => ({ ...prev, [clipId]: thumbnail }));
  };

  // Generate thumbnails for videos and images
  useEffect(() => {
    localClips.forEach((clip) => {
      if (clip.type.startsWith("video/") && clip.url && !thumbnails[clip.id]) {
        const video = document.createElement("video");
        video.src = clip.url;
        video.crossOrigin = "anonymous";
        video.currentTime = 1; // grab frame at ~1s

        video.addEventListener("loadeddata", () => {
          generateThumbnail(video, clip.id);
        });

        videoRefs.current[clip.id] = video;
      } else if (
        clip.type.startsWith("image/") &&
        clip.url &&
        !thumbnails[clip.id]
      ) {
        // For images, load and create thumbnail
        const img = document.createElement("img");
        img.crossOrigin = "anonymous";
        img.onload = () => {
          const canvas = document.createElement("canvas");
          const ctx = canvas.getContext("2d");
          if (!ctx) return;

          canvas.width = 120;
          canvas.height = 68;

          // Calculate aspect ratio fit
          const scale = Math.min(
            canvas.width / img.width,
            canvas.height / img.height
          );
          const x = (canvas.width - img.width * scale) / 2;
          const y = (canvas.height - img.height * scale) / 2;

          ctx.drawImage(img, x, y, img.width * scale, img.height * scale);
          const thumbnail = canvas.toDataURL("image/jpeg", 0.8);
          setThumbnails((prev) => ({ ...prev, [clip.id]: thumbnail }));
        };
        img.src = clip.url;
      }
    });
  }, [localClips, thumbnails]);

  const formatTime = (seconds: number) => {
    const minutes = Math.floor(seconds / 60);
    const secs = Math.floor(seconds % 60);
    return `${minutes}:${secs.toString().padStart(2, "0")}`;
  };

  const getClipDuration = (clip: ClipItem) => {
    // Return actual duration if set, otherwise default based on type
    if (clip.duration !== undefined && clip.duration > 0) {
      return clip.duration;
    }
    if (clip.type.startsWith("image/")) return 5;
    return 1;
  };

  const getTotalDuration = () => {
    return localClips.reduce((total, clip) => total + getClipDuration(clip), 0);
  };

  const getClipProportionalWidth = (clip: ClipItem) => {
    const duration = getClipDuration(clip);
    const pxPerSecond = 4;
    return duration * pxPerSecond * zoomLevel;
  };

  const getTimelinePixelWidth = () => {
    const totalDuration = getTotalDuration();
    const pxPerSecond = 4;
    return totalDuration * pxPerSecond * zoomLevel;
  };

  const getPlayheadPosition = () => {
    const pxPerSecond = 4;
    return currentTime * pxPerSecond * zoomLevel;
  };

  const getClipIcon = (type: string) => {
    if (type.startsWith("video/"))
      return <Video className="w-4 h-4 text-blue-500" />;
    if (type.startsWith("audio/"))
      return <Music className="w-4 h-4 text-green-500" />;
    if (type.startsWith("image/"))
      return <Image className="w-4 h-4 text-purple-500" />;
    if (type.includes("text") || type.includes("json") || type.includes("md"))
      return <FileText className="w-4 h-4 text-orange-500" />;
    return <FileText className="w-4 h-4 text-gray-500" />;
  };

  const handleDragStart = (e: React.DragEvent, index: number) => {
    setDraggedIndex(index);
    e.dataTransfer.effectAllowed = "move";
    e.dataTransfer.setData("text/html", e.currentTarget.outerHTML);
  };

  const handleDragOver = (e: React.DragEvent, index: number) => {
    e.preventDefault();
    e.dataTransfer.dropEffect = "move";
    setDragOverIndex(index);
  };

  const handleDragLeave = () => setDragOverIndex(null);

  const handleDrop = (e: React.DragEvent, dropIndex: number) => {
    e.preventDefault();
    if (draggedIndex !== null && draggedIndex !== dropIndex) {
      const reordered = [...localClips];
      const [removed] = reordered.splice(draggedIndex, 1);
      reordered.splice(dropIndex, 0, removed);
      setLocalClips(reordered);
      onReorder && onReorder(draggedIndex, dropIndex);
    }
    setDraggedIndex(null);
    setDragOverIndex(null);
  };

  const handleDragEnd = () => {
    setDraggedIndex(null);
    setDragOverIndex(null);
  };

  const handlePlayheadClick = (e: React.MouseEvent) => {
    if (!timelineRef.current || !onTimeChange) return;
    const rect = timelineRef.current.getBoundingClientRect();
    const x = e.clientX - rect.left + (timelineRef.current.scrollLeft || 0);
    const totalWidth = localClips.reduce(
      (total, clip) => total + getClipProportionalWidth(clip),
      0
    );
    const timeRatio = Math.max(0, Math.min(1, x / totalWidth));
    const newTime = timeRatio * getTotalDuration();
    onTimeChange(newTime);
  };

  const handlePlayheadMouseDown = (e: React.MouseEvent) => {
    e.preventDefault();
    setIsDragging(true);

    const handleMouseMove = (e: MouseEvent) => {
      if (timelineRef.current && onTimeChange) {
        const rect = timelineRef.current.getBoundingClientRect();
        const x = e.clientX - rect.left + (timelineRef.current.scrollLeft || 0);
        const totalWidth = localClips.reduce(
          (total, clip) => total + getClipProportionalWidth(clip),
          0
        );
        const timeRatio = Math.max(0, Math.min(1, x / totalWidth));
        const newTime = timeRatio * getTotalDuration();
        onTimeChange(newTime);
      }
    };

    const handleMouseUp = () => {
      setIsDragging(false);
      document.removeEventListener("mousemove", handleMouseMove);
      document.removeEventListener("mouseup", handleMouseUp);
    };

    document.addEventListener("mousemove", handleMouseMove);
    document.addEventListener("mouseup", handleMouseUp);
  };

  const CLIP_OFFSET_PX = "44px";

  return (
    <>
      <Card className="h-full max-h-[500px] flex flex-col">
        <CardHeader className="pb-3 shrink-0">
          <div className="flex items-center justify-between">
            <CardTitle className="text-base">Timeline Sequence</CardTitle>
            <div className="flex items-center gap-4">
              <span className="text-sm text-muted-foreground">
                {localClips.length} clips
              </span>
              <div className="flex items-center gap-2">
                <span className="text-xs text-muted-foreground">Zoom:</span>
                <input
                  type="range"
                  min="0.1"
                  max="3"
                  step="0.1"
                  value={zoomLevel}
                  onChange={(e) => setZoomLevel(parseFloat(e.target.value))}
                  className="w-20"
                />
                <span className="text-xs text-muted-foreground w-8">
                  {zoomLevel.toFixed(1)}x
                </span>
              </div>
            </div>
          </div>
        </CardHeader>

        <CardContent className="p-0 flex-1 overflow-hidden">
          <ScrollArea className="h-full px-4 overflow-x-auto">
            {localClips.length === 0 ? (
              <div className="text-center py-8 text-muted-foreground min-w-full">
                <Play className="w-8 h-8 mx-auto mb-2 opacity-50" />
                <p className="text-sm">Timeline is empty</p>
                <p className="text-xs">Add clips from file browser</p>
              </div>
            ) : (
              <div className="space-y-4 min-w-max">
                {/* Time ruler */}
                <div
                  className="relative"
                  ref={timelineRef}
                  onClick={handlePlayheadClick}
                >
                  <div className="flex items-center gap-2 px-2 py-1 bg-muted/50 rounded">
                    <Clock className="w-4 h-4 text-muted-foreground" />
                    <div
                      className="flex text-xs text-muted-foreground relative select-none"
                      style={{ width: `${getTimelinePixelWidth()}px` }}
                    >
                      {Array.from(
                        { length: Math.ceil(getTotalDuration() / 10) + 1 },
                        (_, i) => {
                          const time = i * 10;
                          const pxPerSecond = 4;
                          const position = time * pxPerSecond * zoomLevel;
                          return (
                            <div
                              key={i}
                              className="absolute"
                              style={{ left: `${position}px` }}
                            >
                              <div className="flex flex-col items-center">
                                <span
                                  className="font-mono"
                                  style={{
                                    fontSize: `${Math.max(
                                      10,
                                      12 * zoomLevel
                                    )}px`,
                                  }}
                                >
                                  {formatTime(time)}
                                </span>
                                <div className="w-px h-2 bg-muted-foreground/30"></div>
                              </div>
                            </div>
                          );
                        }
                      )}
                    </div>
                  </div>

                  {onTimeChange && (
                    <div
                      className="absolute top-0 bottom-0 w-0.5 bg-red-500 cursor-col-resize z-10 hover:bg-red-600"
                      style={{ left: `${getPlayheadPosition()}px` }}
                      onMouseDown={handlePlayheadMouseDown}
                    >
                      <div className="absolute -top-1 -left-1 w-2 h-2 bg-red-500 rounded-full hover:bg-red-600"></div>
                    </div>
                  )}
                </div>

                {/* Thumbnails */}
                <div
                  className="flex py-1"
                  style={{
                    marginLeft: CLIP_OFFSET_PX,
                    width: `${localClips.reduce(
                      (total, clip) => total + getClipProportionalWidth(clip),
                      0
                    )}px`,
                  }}
                >
                  {localClips.map((clip, index) => (
                    <div
                      key={`thumb-${clip.id}`}
                      className="shrink-0 h-18 border rounded"
                      style={{
                        width: `${getClipProportionalWidth(clip)}px`,
                        marginLeft: index > 0 ? "2px" : "0",
                      }}
                    >
                      {thumbnails[clip.id] ? (
                        <img
                          src={thumbnails[clip.id]}
                          alt={clip.name}
                          className="w-full h-full object-cover rounded"
                        />
                      ) : (
                        <div className="w-full h-full bg-muted rounded flex items-center justify-center">
                          {getClipIcon(clip.type)}
                        </div>
                      )}
                    </div>
                  ))}
                </div>

                {/* Clips with ContextMenu */}
                <div
                  className="flex py-2 min-h-24"
                  style={{
                    marginLeft: CLIP_OFFSET_PX,
                    width: `${localClips.reduce(
                      (total, clip) => total + getClipProportionalWidth(clip),
                      0
                    )}px`,
                  }}
                >
                  {localClips.map((clip, index) => {
                    const isHolding = !!holdingClips[clip.id];

                    return (
                      <ContextMenu
                        key={clip.id}
                        onOpenChange={(open) => {
                          if (!open) {
                            setHoldingClips((prev) => ({
                              ...prev,
                              [clip.id]: false,
                            }));
                          }
                        }}
                      >
                        <ContextMenuTrigger asChild>
                          <div
                            data-clip-index={index}
                            className={`shrink-0 h-18 border rounded flex items-center justify-center relative transition-all ${
                              dragOverIndex === index ||
                              touchDragOverIndex === index
                                ? "opacity-50 scale-95"
                                : ""
                            } ${
                              isHolding || touchDragIndex === index
                                ? "bg-gray-300/50"
                                : ""
                            } ${
                              touchDragIndex === index ? "shadow-lg z-20" : ""
                            }`}
                            style={{
                              width: `${getClipProportionalWidth(clip)}px`,
                              marginLeft: index > 0 ? "2px" : "0",
                            }}
                            draggable={
                              !holdingClips[clip.id] && touchDragIndex === null
                            }
                            onDragStart={(e) => handleDragStart(e, index)}
                            onDragOver={(e) => handleDragOver(e, index)}
                            onDragLeave={handleDragLeave}
                            onDrop={(e) => handleDrop(e, index)}
                            onDragEnd={handleDragEnd}
                            onContextMenu={(e) => {
                              if ("ontouchstart" in window) e.preventDefault(); // only block on touch devices
                            }}
                            onTouchStart={(e) => {
                              const el = e.currentTarget;
                              const touch = e.touches[0];
                              el.dataset.startX = touch.clientX.toString();
                              el.dataset.startY = touch.clientY.toString();
                              el.dataset.hasMoved = "false";
                              setHoldingClips((prev) => ({
                                ...prev,
                                [clip.id]: true,
                              }));

                              const timer = setTimeout(() => {
                                // Long press detected - start drag mode
                                if (el.dataset.hasMoved === "false") {
                                  setTouchDragIndex(index);
                                  el.style.opacity = "0.5";
                                  // Trigger haptic feedback if available
                                  if (navigator.vibrate) {
                                    navigator.vibrate(50);
                                  }
                                }
                              }, 500);
                              (el as any)._longPressTimer = timer;
                            }}
                            onTouchMove={(e) => {
                              const el = e.currentTarget;
                              const touch = e.touches[0];
                              const startX = parseFloat(
                                el.dataset.startX || "0"
                              );
                              const startY = parseFloat(
                                el.dataset.startY || "0"
                              );
                              const deltaX = Math.abs(touch.clientX - startX);
                              const deltaY = Math.abs(touch.clientY - startY);

                              // Detect if user has moved their finger
                              if (deltaX > 10 || deltaY > 10) {
                                el.dataset.hasMoved = "true";
                              }

                              // If in drag mode
                              if (touchDragIndex === index) {
                                e.preventDefault();

                                // Find which clip is under the touch point
                                const elements = document.elementsFromPoint(
                                  touch.clientX,
                                  touch.clientY
                                );

                                // Find the clip element
                                for (const element of elements) {
                                  const clipEl =
                                    element.closest("[data-clip-index]");
                                  if (clipEl) {
                                    const overIndex = parseInt(
                                      clipEl.getAttribute("data-clip-index") ||
                                        "-1"
                                    );
                                    if (
                                      overIndex !== -1 &&
                                      overIndex !== touchDragIndex
                                    ) {
                                      setTouchDragOverIndex(overIndex);
                                    }
                                    break;
                                  }
                                }
                              } else if (deltaX > 10) {
                                // Cancel long press if moved before timer
                                clearTimeout((el as any)._longPressTimer);
                                setHoldingClips((prev) => ({
                                  ...prev,
                                  [clip.id]: false,
                                }));
                              }
                            }}
                            onTouchEnd={(e) => {
                              const el = e.currentTarget;
                              clearTimeout((el as any)._longPressTimer);

                              // If was in drag mode, perform the drop
                              if (
                                touchDragIndex === index &&
                                touchDragOverIndex !== null
                              ) {
                                const reordered = [...localClips];
                                const [removed] = reordered.splice(
                                  touchDragIndex,
                                  1
                                );
                                reordered.splice(
                                  touchDragOverIndex,
                                  0,
                                  removed
                                );
                                setLocalClips(reordered);
                                onReorder &&
                                  onReorder(touchDragIndex, touchDragOverIndex);

                                // Haptic feedback for successful drop
                                if (navigator.vibrate) {
                                  navigator.vibrate([30, 10, 30]);
                                }
                              } else if (
                                el.dataset.hasMoved === "false" &&
                                touchDragIndex !== index
                              ) {
                                // Short tap - open context menu
                                el.dispatchEvent(
                                  new MouseEvent("contextmenu", {
                                    bubbles: true,
                                  })
                                );
                              }

                              // Reset states
                              el.style.opacity = "1";
                              setTouchDragIndex(null);
                              setTouchDragOverIndex(null);
                              setHoldingClips((prev) => ({
                                ...prev,
                                [clip.id]: false,
                              }));
                            }}
                          >
                            <div className="w-full h-full flex items-center justify-center px-1 text-sm truncate">
                              {clip.name}
                            </div>
                          </div>
                        </ContextMenuTrigger>

                        <ContextMenuContent>
                          <ContextMenuItem
                            onClick={() => {
                              onRemove && onRemove(index);
                              setLocalClips((prev) =>
                                prev.filter((_, i) => i !== index)
                              );
                            }}
                          >
                            Delete
                          </ContextMenuItem>
                          <ContextMenuItem
                            onSelect={() => {
                              setCurrentClipIndex(index);
                              setTempDuration(getClipDuration(clip));
                              setOpenDialog(true);
                            }}
                          >
                            Adjust Duration
                          </ContextMenuItem>
                        </ContextMenuContent>
                      </ContextMenu>
                    );
                  })}
                </div>
              </div>
            )}
          </ScrollArea>
        </CardContent>
      </Card>

      <Dialog open={openDialog} onOpenChange={setOpenDialog}>
        <DialogContent className="max-w-sm">
          <DialogHeader>
            <DialogTitle>Adjust Duration</DialogTitle>
          </DialogHeader>
          <div className="flex flex-col gap-4 py-4">
            <Input
              type="number"
              value={tempDuration}
              min={1}
              max={60}
              onChange={(e) => setTempDuration(Number(e.target.value))}
            />
            <Slider
              value={[tempDuration]}
              min={1}
              max={60}
              step={1}
              onValueChange={(val) => setTempDuration(val[0])}
            />
          </div>
          <DialogFooter>
            <Button
              onClick={() => {
                if (currentClipIndex !== null) {
                  adjustClipDuration(currentClipIndex, tempDuration);
                  onDurationChange &&
                    onDurationChange(currentClipIndex, tempDuration); // notify parent
                }
                setOpenDialog(false);
              }}
            >
              Save
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}
