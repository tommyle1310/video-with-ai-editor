"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { 
  Zap, 
  Loader2, 
  CheckCircle, 
  AlertCircle,
  Send
} from "lucide-react";
import { ClipItem } from "@/app/editor/page";

interface AIProcessButtonProps {
  sequence: ClipItem[];
}

interface ProcessStatus {
  status: 'idle' | 'processing' | 'success' | 'error';
  message?: string;
}

export default function AIProcessButton({ sequence }: AIProcessButtonProps) {
  const [processStatus, setProcessStatus] = useState<ProcessStatus>({ status: 'idle' });

  const handleProcess = async () => {
    if (sequence.length === 0) {
      setProcessStatus({
        status: 'error',
        message: 'Please add clips to timeline first'
      });
      return;
    }

    setProcessStatus({ status: 'processing' });

    try {
      const response = await fetch('/api/ai/process', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          sequence: sequence.map((clip, index) => ({
            id: clip.id,
            name: clip.name,
            type: clip.type,
            url: clip.url,
            order: index + 1,
            duration: clip.duration || 0
          }))
        }),
      });

      if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`);
      }

      const result = await response.json();
      
      setProcessStatus({
        status: 'success',
        message: result.message || 'AI处理完成！'
      });

      // 3秒后重置状态
      setTimeout(() => {
        setProcessStatus({ status: 'idle' });
      }, 3000);

    } catch (error) {
      console.error('AI处理失败:', error);
      setProcessStatus({
        status: 'error',
        message: error instanceof Error ? error.message : '处理失败，请重试'
      });
    }
  };

  const getButtonContent = () => {
    switch (processStatus.status) {
      case 'processing':
        return (
            <>
              <Loader2 className="w-4 h-4 mr-2 animate-spin" />
              Processing...
            </>
        );
      case 'success':
        return (
            <>
              <CheckCircle className="w-4 h-4 mr-2 text-green-500" />
              Processing Complete
            </>
        );
      case 'error':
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
      case 'success':
        return 'default' as const;
      case 'error':
        return 'destructive' as const;
      default:
        return 'default' as const;
    }
  };

  return (
    <Card className="w-full max-w-md">
      <CardContent className="p-4">
        <div className="space-y-3">
          <div className="text-center">
            <h3 className="font-semibold text-lg">🤖 AI Processing</h3>
            <p className="text-sm text-muted-foreground">
              Send timeline sequence to AI for intelligent processing
            </p>
          </div>

          <div className="space-y-2">
            <Button
              onClick={handleProcess}
              disabled={processStatus.status === 'processing'}
              variant={getButtonVariant()}
              className="w-full"
              size="lg"
            >
              {getButtonContent()}
            </Button>

            {processStatus.message && (
              <div className={`
                text-sm text-center p-2 rounded-md
                ${processStatus.status === 'success' 
                  ? 'text-green-600 bg-green-50' 
                  : processStatus.status === 'error'
                    ? 'text-red-600 bg-red-50'
                    : 'text-blue-600 bg-blue-50'
                }
              `}>
                {processStatus.message}
              </div>
            )}
          </div>

          <div className="text-xs text-muted-foreground text-center">
            <p>Sequence contains {sequence.length} clips</p>
            {sequence.length > 0 && (
              <p className="mt-1">
                Estimated processing time: {Math.ceil(sequence.length * 0.5)} minutes
              </p>
            )}
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
