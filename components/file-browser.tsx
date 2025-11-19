"use client";

import { useState } from "react";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import {
  File,
  Folder,
  FolderOpen,
  Video,
  Music,
  Image,
  FileText,
  Plus,
  Eye,
} from "lucide-react";

import {
  ContextMenu,
  ContextMenuContent,
  ContextMenuItem,
  ContextMenuTrigger,
} from "@/components/ui/context-menu";

import { FileItem } from "@/app/editor/page";

interface FileBrowserProps {
  files: FileItem[];
  onSelect: (file: FileItem) => void;
  onPreview: (file: FileItem | null) => void;
}

interface FolderStructure {
  [key: string]: {
    files: FileItem[];
    subfolders: FolderStructure;
  };
}

export default function FileBrowser({
  files,
  onSelect,
  onPreview,
}: FileBrowserProps) {
  const [expandedFolders, setExpandedFolders] = useState<Set<string>>(
    new Set()
  );

  // ✅ FIXED ***correct*** folder structure builder
  const buildFolderStructure = (files: FileItem[]): FolderStructure => {
    const root: FolderStructure = {};

    files.forEach((file) => {
      const parts = file.path.split("/");
      let cursor = root;

      // folders
      for (let i = 0; i < parts.length - 1; i++) {
        const folder = parts[i];
        if (!cursor[folder]) cursor[folder] = { files: [], subfolders: {} };
        cursor = cursor[folder].subfolders;
      }

      // file
      const folder = parts[parts.length - 2] || "root";
      if (!cursor[folder]) cursor[folder] = { files: [], subfolders: {} };
      cursor[folder].files.push(file);
    });

    return root;
  };

  const folderTree = buildFolderStructure(files);

  const toggleFolder = (path: string) => {
    const newSet = new Set(expandedFolders);
    newSet.has(path) ? newSet.delete(path) : newSet.add(path);
    setExpandedFolders(newSet);
  };

  const getFileIcon = (type: string) => {
    if (type.startsWith("video/"))
      return <Video className="w-4 h-4 text-blue-500" />;
    if (type.startsWith("audio/"))
      return <Music className="w-4 h-4 text-green-500" />;
    if (type.startsWith("image/"))
      return <Image className="w-4 h-4 text-purple-500" />;
    if (type.includes("text") || type.includes("json") || type.includes("md"))
      return <FileText className="w-4 h-4 text-orange-500" />;
    return <File className="w-4 h-4 text-gray-500" />;
  };

  const formatFileSize = (bytes: number) => {
    if (bytes === 0) return "0 B";
    const k = 1024;
    const sizes = ["B", "KB", "MB", "GB"];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return `${(bytes / Math.pow(k, i)).toFixed(2)} ${sizes[i]}`;
  };

  const renderFolder = (
    folderName: string,
    folderData: { files: FileItem[]; subfolders: FolderStructure },
    path = ""
  ) => {
    const fullPath = path ? `${path}/${folderName}` : folderName;
    const isOpen = expandedFolders.has(fullPath);

    return (
      <div key={fullPath} className="ml-1">
        {/* FOLDER HEADER */}
        <ContextMenu>
          <ContextMenuTrigger asChild>
            <div
              className="flex items-center gap-2 p-2 cursor-pointer hover:bg-muted rounded select-none"
              onClick={() => toggleFolder(fullPath)}
            >
              {isOpen ? (
                <FolderOpen className="w-4 h-4 text-blue-500" />
              ) : (
                <Folder className="w-4 h-4 text-blue-500" />
              )}
              <span className="text-sm font-medium">{folderName}</span>
              <span className="text-xs text-muted-foreground">
                ({folderData.files.length})
              </span>
            </div>
          </ContextMenuTrigger>

          <ContextMenuContent className="w-48">
            <ContextMenuItem
              onClick={() =>
                onPreview({
                  id: fullPath,
                  name: folderName,
                  size: 0,
                  type: "folder",
                  path: fullPath,
                })
              }
            >
              Preview Folder
            </ContextMenuItem>

            <ContextMenuItem
              onClick={() =>
                onSelect({
                  id: fullPath,
                  name: folderName,
                  size: 0,
                  type: "folder",
                  path: fullPath,
                })
              }
            >
              Add Folder to Timeline
            </ContextMenuItem>

            <ContextMenuItem className="text-red-500">
              Delete Folder
            </ContextMenuItem>
          </ContextMenuContent>
        </ContextMenu>

        {/* CHILDREN */}
        {isOpen && (
          <div className="ml-4 space-y-1">
            {/* files */}
            {folderData.files.map((file) => (
              <ContextMenu key={file.id}>
                <ContextMenuTrigger asChild>
                  <div className="flex items-center gap-2 p-2 hover:bg-muted rounded group select-none">
                    {getFileIcon(file.type)}
                    <div className="flex-1 min-w-0">
                      <div className="text-sm truncate">{file.name}</div>
                      <div className="text-xs text-muted-foreground">
                        {formatFileSize(file.size)}
                      </div>
                    </div>

                    <div className="opacity-0 group-hover:opacity-100 flex gap-1">
                      <Button
                        size="sm"
                        variant="ghost"
                        className="h-6 w-6 p-0"
                        onClick={() => onPreview(file)}
                      >
                        <Eye className="w-3 h-3" />
                      </Button>

                      <Button
                        size="sm"
                        variant="ghost"
                        className="h-6 w-6 p-0"
                        onClick={() => onSelect(file)}
                      >
                        <Plus className="w-3 h-3" />
                      </Button>
                    </div>
                  </div>
                </ContextMenuTrigger>

                <ContextMenuContent className="w-48">
                  <ContextMenuItem onClick={() => onPreview(file)}>
                    Preview File
                  </ContextMenuItem>
                  <ContextMenuItem onClick={() => onSelect(file)}>
                    Add to Timeline
                  </ContextMenuItem>
                  <ContextMenuItem className="text-red-500">
                    Delete File
                  </ContextMenuItem>
                </ContextMenuContent>
              </ContextMenu>
            ))}

            {/* subfolders */}
            {Object.entries(folderData.subfolders).map(([subName, subData]) =>
              renderFolder(subName, subData, fullPath)
            )}
          </div>
        )}
      </div>
    );
  };

  return (
    <Card className="h-full max-h-[600px] flex flex-col">
      <CardHeader className="pb-3">
        <CardTitle className="text-base">File List</CardTitle>
      </CardHeader>

      <CardContent className="p-0 flex-1 overflow-hidden">
        <ScrollArea className="h-full px-4">
          {files.length === 0 ? (
            <div className="text-center py-8 text-muted-foreground">
              <File className="w-8 h-8 mx-auto mb-2 opacity-50" />
              <p className="text-sm">No files</p>
              <p className="text-xs">Please upload files first</p>
            </div>
          ) : (
            <div className="space-y-1 pb-4">
              {Object.entries(folderTree).map(([folderName, data]) =>
                renderFolder(folderName, data)
              )}
            </div>
          )}
        </ScrollArea>
      </CardContent>
    </Card>
  );
}
