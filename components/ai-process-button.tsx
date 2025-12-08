"use client";

import { useState, useRef } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Textarea } from "@/components/ui/textarea";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  Zap,
  Loader2,
  CheckCircle,
  AlertCircle,
  Send,
  AtSign,
  Hash,
} from "lucide-react";
import { ClipItem } from "@/app/editor/page";

interface AIProcessButtonProps {
  sequence: ClipItem[];
}

interface ProcessStatus {
  status: "idle" | "processing" | "success" | "error";
  message?: string;
}

export default function AIProcessButton({ sequence }: AIProcessButtonProps) {
  const [processStatus, setProcessStatus] = useState<ProcessStatus>({
    status: "idle",
  });
  const [prompt, setPrompt] = useState<string>("");
  const [showPrompt, setShowPrompt] = useState<boolean>(false);
  const [dialogOpen, setDialogOpen] = useState<boolean>(false);
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  const handlePromptChange = (e: React.ChangeEvent<HTMLTextAreaElement>) => {
    const value = e.target.value;
    setPrompt(value);

    // 处理@和#符号的自动完成
    const cursorPos = e.target.selectionStart;
    const textBeforeCursor = value.substring(0, cursorPos);
    const lastAt = textBeforeCursor.lastIndexOf("@");
    const lastHash = textBeforeCursor.lastIndexOf("#");

    if (lastAt > lastHash && lastAt > -1) {
      // 处理@符号，显示片段列表
      const searchTerm = textBeforeCursor.substring(lastAt + 1);
      // 这里可以添加片段搜索逻辑
    } else if (lastHash > lastAt && lastHash > -1) {
      // 处理#符号，显示标签建议
      const searchTerm = textBeforeCursor.substring(lastHash + 1);
      // 这里可以添加标签搜索逻辑
    }
  };

  const insertClipReference = (clip: ClipItem) => {
    if (textareaRef.current) {
      const textarea = textareaRef.current;
      const cursorPos = textarea.selectionStart;
      const textBefore = prompt.substring(0, cursorPos);
      const textAfter = prompt.substring(cursorPos);

      // 找到最后一个@符号
      const lastAt = textBefore.lastIndexOf("@");
      if (lastAt > -1) {
        const newText =
          textBefore.substring(0, lastAt) + `@${clip.name}` + textAfter;
        setPrompt(newText);

        // 设置光标位置
        setTimeout(() => {
          textarea.focus();
          textarea.setSelectionRange(
            lastAt + clip.name.length + 1,
            lastAt + clip.name.length + 1
          );
        }, 0);
      }
    }
  };

  const handleProcess = async () => {
    if (sequence.length === 0) {
      setProcessStatus({
        status: "error",
        message: "Please add clips to timeline first",
      });
      return;
    }

    setProcessStatus({ status: "processing" });

    try {
      const response = await fetch("/api/ai/process", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          sequence: sequence.map((clip, index) => ({
            id: clip.id,
            name: clip.name,
            type: clip.type,
            url: clip.url,
            order: index + 1,
            duration: clip.duration || 0,
          })),
          prompt: prompt.trim() || "Process this video sequence with AI",
        }),
      });

      if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`);
      }

      const result = await response.json();

      setProcessStatus({
        status: "success",
        message: result.message || "AI处理完成！",
      });

      // 3秒后重置状态
      setTimeout(() => {
        setProcessStatus({ status: "idle" });
        setShowPrompt(false);
        setPrompt("");
        setDialogOpen(false);
      }, 3000);
    } catch (error) {
      console.error("AI处理失败:", error);
      setProcessStatus({
        status: "error",
        message: error instanceof Error ? error.message : "处理失败，请重试",
      });
    }
  };

  const getButtonContent = () => {
    switch (processStatus.status) {
      case "processing":
        return (
          <>
            <Loader2 className="w-4 h-4 mr-2 animate-spin" />
            Processing...
          </>
        );
      case "success":
        return (
          <>
            <CheckCircle className="w-4 h-4 mr-2 text-green-500" />
            Processing Complete
          </>
        );
      case "error":
        return (
          <>
            <AlertCircle className="w-4 h-4 mr-2 text-red-500" />
            Processing Failed
          </>
        );
      default:
        return (
          <>
            <Zap className="w-4 h-4 mr-2" />
            AI Process
          </>
        );
    }
  };

  const getButtonVariant = () => {
    switch (processStatus.status) {
      case "success":
        return "default" as const;
      case "error":
        return "destructive" as const;
      default:
        return "default" as const;
    }
  };

  const renderContent = () => (
    <>
      <CardContent className="p-4">
        <div className="space-y-3">
          <div className="text-center">
            <h3 className="font-semibold text-lg">AI Processing</h3>
            <p className="text-sm text-muted-foreground">
              Send timeline sequence to AI for intelligent processing
            </p>
          </div>

          {showPrompt && (
            <div className="space-y-3">
              <div>
                <label className="text-sm font-medium mb-2 block">
                  AI Prompt (Optional)
                </label>
                <Textarea
                  ref={textareaRef}
                  value={prompt}
                  onChange={handlePromptChange}
                  placeholder="Describe what you want the AI to do with your video sequence... Use @ to reference clips, # for tags"
                  className="min-h-20"
                />
                <div className="flex items-center gap-2 mt-2 text-xs text-muted-foreground">
                  <div className="flex items-center gap-1">
                    <AtSign className="w-3 h-3" />
                    <span>@clip_name to reference clips</span>
                  </div>
                  <div className="flex items-center gap-1">
                    <Hash className="w-3 h-3" />
                    <span>#tag for categories</span>
                  </div>
                </div>
              </div>

              {/* 片段引用建议 */}
              {prompt.includes("@") && sequence.length > 0 && (
                <div className="bg-muted/50 rounded-lg p-2">
                  <p className="text-xs font-medium mb-2">Available clips:</p>
                  <div className="flex flex-wrap gap-1">
                    {sequence.map((clip) => (
                      <button
                        key={clip.id}
                        onClick={() => insertClipReference(clip)}
                        className="text-xs bg-primary/10 hover:bg-primary/20 px-2 py-1 rounded transition-colors"
                      >
                        {clip.name}
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}

          <div className="space-y-2">
            <Button
              onClick={showPrompt ? handleProcess : () => setShowPrompt(true)}
              disabled={processStatus.status === "processing"}
              variant={getButtonVariant()}
              className="w-full"
              size="lg"
            >
              {showPrompt ? (
                <>
                  <Send className="w-4 h-4 mr-2" />
                  Process with AI
                </>
              ) : (
                getButtonContent()
              )}
            </Button>

            {showPrompt && (
              <Button
                onClick={() => {
                  setShowPrompt(false);
                  setDialogOpen(false);
                }}
                variant="outline"
                className="w-full"
                size="sm"
              >
                Cancel
              </Button>
            )}

            {processStatus.message && (
              <div
                className={`
                text-sm text-center p-2 rounded-md
                ${
                  processStatus.status === "success"
                    ? "text-green-600 bg-green-50"
                    : processStatus.status === "error"
                    ? "text-red-600 bg-red-50"
                    : "text-blue-600 bg-blue-50"
                }
              `}
              >
                {processStatus.message}
              </div>
            )}
          </div>

          <div className="text-xs text-muted-foreground text-center">
            <p>Sequence contains {sequence.length} clips</p>
            {sequence.length > 0 && (
              <p className="mt-1">
                Estimated processing time: {Math.ceil(sequence.length * 0.5)}{" "}
                minutes
              </p>
            )}
          </div>
        </div>
      </CardContent>
    </>
  );

  return (
    <>
      {/* Desktop Card View */}
      <Card className="w-full max-w-md flex-1 h-[380px] hidden lg:block">
        {renderContent()}
      </Card>

      {/* Mobile FAB */}
      <div className="lg:hidden">
        <Button
          onClick={() => setDialogOpen(true)}
          size="lg"
          className="fixed bottom-6 right-6 h-14 w-14 rounded-full shadow-lg z-50"
        >
          <Zap className="w-6 h-6" />
        </Button>

        <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
          <DialogContent className="sm:max-w-md">
            <DialogHeader>
              <DialogTitle>AI Processing</DialogTitle>
            </DialogHeader>
            <Card className="border-0 shadow-none">{renderContent()}</Card>
          </DialogContent>
        </Dialog>
      </div>
    </>
  );
}
