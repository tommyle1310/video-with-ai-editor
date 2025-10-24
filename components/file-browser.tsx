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
  Eye
} from "lucide-react";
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

export default function FileBrowser({ files, onSelect, onPreview }: FileBrowserProps) {
  const [expandedFolders, setExpandedFolders] = useState<Set<string>>(new Set());

  // 构建文件夹结构
  const buildFolderStructure = (files: FileItem[]): FolderStructure => {
    const structure: FolderStructure = {};
    
    files.forEach(file => {
      const pathParts = file.path.split('/');
      let current = structure;
      
      // 处理文件夹路径
      for (let i = 0; i < pathParts.length - 1; i++) {
        const folderName = pathParts[i];
        if (!current[folderName]) {
          current[folderName] = { files: [], subfolders: {} };
        }
        current = current[folderName].subfolders;
      }
      
      // 添加文件到最后一个文件夹
      const fileName = pathParts[pathParts.length - 1];
      const parentFolder = pathParts.length > 1 ? pathParts[pathParts.length - 2] : 'root';
      
      if (!structure[parentFolder]) {
        structure[parentFolder] = { files: [], subfolders: {} };
      }
      structure[parentFolder].files.push(file);
    });
    
    return structure;
  };

  const toggleFolder = (folderPath: string) => {
    const newExpanded = new Set(expandedFolders);
    if (newExpanded.has(folderPath)) {
      newExpanded.delete(folderPath);
    } else {
      newExpanded.add(folderPath);
    }
    setExpandedFolders(newExpanded);
  };

  const getFileIcon = (type: string) => {
    if (type.startsWith('video/')) return <Video className="w-4 h-4 text-blue-500" />;
    if (type.startsWith('audio/')) return <Music className="w-4 h-4 text-green-500" />;
    if (type.startsWith('image/')) return <Image className="w-4 h-4 text-purple-500" />;
    if (type.includes('text') || type.includes('json') || type.includes('md')) return <FileText className="w-4 h-4 text-orange-500" />;
    return <File className="w-4 h-4 text-gray-500" />;
  };

  const formatFileSize = (bytes: number) => {
    if (bytes === 0) return '0 B';
    const k = 1024;
    const sizes = ['B', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
  };

  const renderFolder = (folderName: string, folderData: { files: FileItem[]; subfolders: FolderStructure }, path: string = '') => {
    const fullPath = path ? `${path}/${folderName}` : folderName;
    const isExpanded = expandedFolders.has(fullPath);
    
    return (
      <div key={fullPath} className="ml-2">
        <div 
          className="flex items-center gap-2 p-2 hover:bg-muted rounded cursor-pointer"
          onClick={() => toggleFolder(fullPath)}
        >
          {isExpanded ? 
            <FolderOpen className="w-4 h-4 text-blue-500" /> : 
            <Folder className="w-4 h-4 text-blue-500" />
          }
          <span className="text-sm font-medium">{folderName}</span>
          <span className="text-xs text-muted-foreground">({folderData.files.length})</span>
        </div>
        
        {isExpanded && (
          <div className="ml-4">
            {/* 渲染子文件夹 */}
            {Object.entries(folderData.subfolders).map(([subFolderName, subFolderData]) =>
              renderFolder(subFolderName, subFolderData, fullPath)
            )}
            
            {/* 渲染文件 */}
            {folderData.files.map(file => (
              <div key={file.id} className="flex items-center gap-2 p-2 hover:bg-muted rounded group">
                {getFileIcon(file.type)}
                <div className="flex-1 min-w-0">
                  <div className="text-sm truncate">{file.name}</div>
                  <div className="text-xs text-muted-foreground">{formatFileSize(file.size)}</div>
                </div>
                <div className="flex gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                  <Button
                    size="sm"
                    variant="ghost"
                    onClick={() => onPreview(file)}
                    className="h-6 w-6 p-0"
                  >
                    <Eye className="w-3 h-3" />
                  </Button>
                  <Button
                    size="sm"
                    variant="ghost"
                    onClick={() => onSelect(file)}
                    className="h-6 w-6 p-0"
                  >
                    <Plus className="w-3 h-3" />
                  </Button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    );
  };

  const folderStructure = buildFolderStructure(files);

  return (
    <Card className="h-96">
      <CardHeader className="pb-3">
        <CardTitle className="text-base">File List</CardTitle>
      </CardHeader>
      <CardContent className="p-0">
        <ScrollArea className="h-80 px-4">
          {files.length === 0 ? (
            <div className="text-center py-8 text-muted-foreground">
              <File className="w-8 h-8 mx-auto mb-2 opacity-50" />
              <p className="text-sm">No files</p>
              <p className="text-xs">Please upload files first</p>
            </div>
          ) : (
            <div className="space-y-1">
              {Object.entries(folderStructure).map(([folderName, folderData]) =>
                renderFolder(folderName, folderData)
              )}
            </div>
          )}
        </ScrollArea>
      </CardContent>
    </Card>
  );
}
