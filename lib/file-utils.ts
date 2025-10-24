// 文件工具函数
export interface FileMetadata {
  name: string;
  size: number;
  type: string;
  lastModified: number;
  path: string;
}

export interface ProcessedFile extends FileMetadata {
  id: string;
  url: string;
  duration?: number;
  thumbnail?: string;
}

/**
 * 格式化文件大小
 */
export function formatFileSize(bytes: number): string {
  if (bytes === 0) return '0 B';
  
  const k = 1024;
  const sizes = ['B', 'KB', 'MB', 'GB', 'TB'];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  
  return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
}

/**
 * 获取文件类型图标
 */
export function getFileTypeIcon(type: string): string {
  if (type.startsWith('video/')) return '🎬';
  if (type.startsWith('audio/')) return '🎵';
  if (type.startsWith('image/')) return '🖼️';
  if (type.includes('text') || type.includes('json') || type.includes('md')) return '📄';
  return '📁';
}

/**
 * 检查文件类型是否支持
 */
export function isSupportedFileType(type: string): boolean {
  const supportedTypes = [
    'video/',
    'audio/',
    'image/',
    'text/',
    'application/json',
    'application/pdf'
  ];
  
  return supportedTypes.some(supportedType => type.startsWith(supportedType));
}

/**
 * 从文件创建对象URL
 */
export function createFileUrl(file: File): string {
  return URL.createObjectURL(file);
}

/**
 * 清理对象URL
 */
export function revokeFileUrl(url: string): void {
  URL.revokeObjectURL(url);
}

/**
 * 处理文件列表，提取元数据
 */
export function processFileList(files: FileList): ProcessedFile[] {
  return Array.from(files).map((file, index) => ({
    id: `file-${Date.now()}-${index}`,
    name: file.name,
    size: file.size,
    type: file.type,
    lastModified: file.lastModified,
    path: file.webkitRelativePath || file.name,
    url: createFileUrl(file)
  }));
}

/**
 * 按类型分组文件
 */
export function groupFilesByType(files: ProcessedFile[]): Record<string, ProcessedFile[]> {
  return files.reduce((groups, file) => {
    const type = file.type.split('/')[0];
    if (!groups[type]) {
      groups[type] = [];
    }
    groups[type].push(file);
    return groups;
  }, {} as Record<string, ProcessedFile[]>);
}

/**
 * 按文件夹结构组织文件
 */
export function organizeFilesByFolder(files: ProcessedFile[]): Record<string, ProcessedFile[]> {
  return files.reduce((folders, file) => {
    const folderPath = file.path.includes('/') 
      ? file.path.substring(0, file.path.lastIndexOf('/'))
      : 'root';
    
    if (!folders[folderPath]) {
      folders[folderPath] = [];
    }
    folders[folderPath].push(file);
    return folders;
  }, {} as Record<string, ProcessedFile[]>);
}

/**
 * 验证文件大小限制
 */
export function validateFileSize(file: File, maxSizeMB: number = 100): boolean {
  const maxSizeBytes = maxSizeMB * 1024 * 1024;
  return file.size <= maxSizeBytes;
}

/**
 * 获取文件扩展名
 */
export function getFileExtension(filename: string): string {
  return filename.split('.').pop()?.toLowerCase() || '';
}

/**
 * 检查是否为媒体文件
 */
export function isMediaFile(type: string): boolean {
  return type.startsWith('video/') || type.startsWith('audio/') || type.startsWith('image/');
}

/**
 * 检查是否为视频文件
 */
export function isVideoFile(type: string): boolean {
  return type.startsWith('video/');
}

/**
 * 检查是否为音频文件
 */
export function isAudioFile(type: string): boolean {
  return type.startsWith('audio/');
}

/**
 * 检查是否为图片文件
 */
export function isImageFile(type: string): boolean {
  return type.startsWith('image/');
}

/**
 * 检查是否为文本文件
 */
export function isTextFile(type: string): boolean {
  return type.startsWith('text/') || 
         type.includes('json') || 
         type.includes('xml') || 
         type.includes('csv') ||
         type.includes('markdown');
}
