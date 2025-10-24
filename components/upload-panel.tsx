"use client";

import { useRef } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Label } from "@/components/ui/label";
import { Upload, FolderOpen, File } from "lucide-react";

interface UploadPanelProps {
  onUpload: (files: FileList) => void;
}

export default function UploadPanel({ onUpload }: UploadPanelProps) {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const folderInputRef = useRef<HTMLInputElement>(null);

  const handleFileUpload = (event: React.ChangeEvent<HTMLInputElement>) => {
    const files = event.target.files;
    if (files && files.length > 0) {
      onUpload(files);
    }
  };

  const handleFolderUpload = (event: React.ChangeEvent<HTMLInputElement>) => {
    const files = event.target.files;
    if (files && files.length > 0) {
      onUpload(files);
    }
  };

  const triggerFileUpload = () => {
    fileInputRef.current?.click();
  };

  const triggerFolderUpload = () => {
    folderInputRef.current?.click();
  };

  return (
    <Card className="w-full">
      <CardContent className="p-6">
        <div className="space-y-4">
          <div className="text-center">
            <h3 className="text-lg font-semibold mb-2">📤 Upload Files</h3>
            <p className="text-sm text-muted-foreground mb-4">
              Select individual files or entire folders to upload
            </p>
          </div>

          <div className="flex gap-3 justify-center">
            {/* 单文件上传 */}
            <div className="flex flex-col items-center space-y-2">
              <Button
                variant="outline"
                onClick={triggerFileUpload}
                className="w-full"
              >
                <File className="w-4 h-4 mr-2" />
                Select Files
              </Button>
              <input
                ref={fileInputRef}
                type="file"
                multiple
                onChange={handleFileUpload}
                className="hidden"
                accept="video/*,audio/*,image/*,.txt,.md,.json"
              />
            </div>

            {/* 文件夹上传 */}
            <div className="flex flex-col items-center space-y-2">
              <Button
                variant="outline"
                onClick={triggerFolderUpload}
                className="w-full"
              >
                <FolderOpen className="w-4 h-4 mr-2" />
                Select Folder
              </Button>
              <input
                ref={folderInputRef}
                type="file"
                {...({ webkitdirectory: "" } as any)}
                multiple
                onChange={handleFolderUpload}
                className="hidden"
              />
            </div>
          </div>

          {/* 拖拽区域 */}
          <div className="border-2 border-dashed border-muted-foreground/25 rounded-lg p-8 text-center hover:border-muted-foreground/50 transition-colors">
            <Upload className="w-8 h-8 mx-auto mb-2 text-muted-foreground" />
            <p className="text-sm text-muted-foreground">
              Or drag files here
            </p>
            <p className="text-xs text-muted-foreground mt-1">
              Supports video, audio, image and text files
            </p>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
