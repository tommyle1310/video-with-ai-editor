// 时间线工具函数
export interface TimelineClip {
  id: string;
  name: string;
  type: string;
  url?: string;
  duration?: number;
  startTime?: number;
  endTime?: number;
  order: number;
}

export interface TimelineSequence {
  clips: TimelineClip[];
  totalDuration: number;
  fps: number;
}

/**
 * 创建新的时间线片段
 */
export function createTimelineClip(
  id: string,
  name: string,
  type: string,
  url?: string,
  duration?: number
): TimelineClip {
  return {
    id,
    name,
    type,
    url,
    duration: duration || 0,
    startTime: 0,
    endTime: duration || 0,
    order: 0
  };
}

/**
 * 重新排序时间线片段
 */
export function reorderTimelineClips(
  clips: TimelineClip[],
  fromIndex: number,
  toIndex: number
): TimelineClip[] {
  const newClips = [...clips];
  const [movedClip] = newClips.splice(fromIndex, 1);
  newClips.splice(toIndex, 0, movedClip);
  
  // 更新order属性
  return newClips.map((clip, index) => ({
    ...clip,
    order: index
  }));
}

/**
 * 计算时间线总时长
 */
export function calculateTotalDuration(clips: TimelineClip[]): number {
  return clips.reduce((total, clip) => total + (clip.duration || 0), 0);
}

/**
 * 更新时间线片段的开始和结束时间
 */
export function updateClipTiming(clips: TimelineClip[]): TimelineClip[] {
  let currentTime = 0;
  
  return clips.map(clip => {
    const updatedClip = {
      ...clip,
      startTime: currentTime,
      endTime: currentTime + (clip.duration || 0)
    };
    
    currentTime += clip.duration || 0;
    return updatedClip;
  });
}

/**
 * 在指定位置插入片段
 */
export function insertClipAtPosition(
  clips: TimelineClip[],
  newClip: TimelineClip,
  position: number
): TimelineClip[] {
  const newClips = [...clips];
  newClips.splice(position, 0, newClip);
  
  return updateClipTiming(newClips.map((clip, index) => ({
    ...clip,
    order: index
  })));
}

/**
 * 从时间线中移除片段
 */
export function removeClipFromTimeline(
  clips: TimelineClip[],
  clipId: string
): TimelineClip[] {
  const newClips = clips.filter(clip => clip.id !== clipId);
  
  return updateClipTiming(newClips.map((clip, index) => ({
    ...clip,
    order: index
  })));
}

/**
 * 分割时间线片段
 */
export function splitClip(
  clips: TimelineClip[],
  clipId: string,
  splitTime: number
): TimelineClip[] {
  const clipIndex = clips.findIndex(clip => clip.id === clipId);
  if (clipIndex === -1) return clips;
  
  const originalClip = clips[clipIndex];
  const clipDuration = originalClip.duration || 0;
  
  if (splitTime <= 0 || splitTime >= clipDuration) {
    return clips;
  }
  
  const firstPart: TimelineClip = {
    ...originalClip,
    id: `${originalClip.id}-part1`,
    duration: splitTime,
    endTime: originalClip.startTime! + splitTime
  };
  
  const secondPart: TimelineClip = {
    ...originalClip,
    id: `${originalClip.id}-part2`,
    duration: clipDuration - splitTime,
    startTime: originalClip.startTime! + splitTime,
    endTime: originalClip.endTime!
  };
  
  const newClips = [...clips];
  newClips.splice(clipIndex, 1, firstPart, secondPart);
  
  return updateClipTiming(newClips.map((clip, index) => ({
    ...clip,
    order: index
  })));
}

/**
 * 合并相邻的时间线片段
 */
export function mergeAdjacentClips(
  clips: TimelineClip[],
  clipId1: string,
  clipId2: string
): TimelineClip[] {
  const index1 = clips.findIndex(clip => clip.id === clipId1);
  const index2 = clips.findIndex(clip => clip.id === clipId2);
  
  if (index1 === -1 || index2 === -1 || Math.abs(index1 - index2) !== 1) {
    return clips;
  }
  
  const clip1 = clips[index1];
  const clip2 = clips[index2];
  
  const mergedClip: TimelineClip = {
    id: `${clip1.id}-merged`,
    name: `${clip1.name} + ${clip2.name}`,
    type: clip1.type,
    url: clip1.url,
    duration: (clip1.duration || 0) + (clip2.duration || 0),
    startTime: clip1.startTime,
    endTime: clip2.endTime,
    order: Math.min(clip1.order, clip2.order)
  };
  
  const newClips = [...clips];
  newClips.splice(Math.min(index1, index2), 2, mergedClip);
  
  return updateClipTiming(newClips.map((clip, index) => ({
    ...clip,
    order: index
  })));
}

/**
 * 格式化时间显示
 */
export function formatTime(seconds: number): string {
  const hours = Math.floor(seconds / 3600);
  const minutes = Math.floor((seconds % 3600) / 60);
  const secs = Math.floor(seconds % 60);
  
  if (hours > 0) {
    return `${hours.toString().padStart(2, '0')}:${minutes.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
  }
  
  return `${minutes.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
}

/**
 * 将时间字符串转换为秒数
 */
export function parseTimeToSeconds(timeString: string): number {
  const parts = timeString.split(':').map(Number);
  
  if (parts.length === 3) {
    // HH:MM:SS
    return parts[0] * 3600 + parts[1] * 60 + parts[2];
  } else if (parts.length === 2) {
    // MM:SS
    return parts[0] * 60 + parts[1];
  } else {
    // SS
    return parts[0];
  }
}

/**
 * 验证时间线序列
 */
export function validateTimelineSequence(sequence: TimelineSequence): {
  isValid: boolean;
  errors: string[];
} {
  const errors: string[] = [];
  
  if (sequence.clips.length === 0) {
    errors.push('时间线不能为空');
  }
  
  sequence.clips.forEach((clip, index) => {
    if (!clip.id) {
      errors.push(`片段 ${index + 1} 缺少ID`);
    }
    
    if (!clip.name) {
      errors.push(`片段 ${index + 1} 缺少名称`);
    }
    
    if (clip.duration && clip.duration <= 0) {
      errors.push(`片段 ${index + 1} 时长必须大于0`);
    }
    
    if (clip.startTime && clip.endTime && clip.startTime >= clip.endTime) {
      errors.push(`片段 ${index + 1} 开始时间必须小于结束时间`);
    }
  });
  
  return {
    isValid: errors.length === 0,
    errors
  };
}

/**
 * 导出时间线为JSON
 */
export function exportTimelineToJSON(sequence: TimelineSequence): string {
  return JSON.stringify(sequence, null, 2);
}

/**
 * 从JSON导入时间线
 */
export function importTimelineFromJSON(jsonString: string): TimelineSequence | null {
  try {
    const parsed = JSON.parse(jsonString);
    
    // 验证导入的数据结构
    if (!parsed.clips || !Array.isArray(parsed.clips)) {
      throw new Error('Invalid timeline format');
    }
    
    return {
      clips: parsed.clips,
      totalDuration: parsed.totalDuration || calculateTotalDuration(parsed.clips),
      fps: parsed.fps || 30
    };
  } catch (error) {
    console.error('Failed to import timeline:', error);
    return null;
  }
}
