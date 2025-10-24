import { NextRequest, NextResponse } from 'next/server';

interface ProcessRequest {
  sequence: Array<{
    id: string;
    name: string;
    type: string;
    url?: string;
    order: number;
    duration?: number;
  }>;
}

interface ProcessResponse {
  success: boolean;
  message: string;
  data?: {
    processedFiles: string[];
    totalDuration: number;
    outputUrl?: string;
  };
  error?: string;
}

export async function POST(request: NextRequest): Promise<NextResponse<ProcessResponse>> {
  try {
    const body: ProcessRequest = await request.json();
    
    // 验证请求数据
    if (!body.sequence || !Array.isArray(body.sequence)) {
      return NextResponse.json({
        success: false,
        message: 'Invalid request data',
        error: 'Missing or invalid sequence data'
      }, { status: 400 });
    }

    if (body.sequence.length === 0) {
      return NextResponse.json({
        success: false,
        message: 'Timeline sequence cannot be empty',
        error: 'Empty sequence'
      }, { status: 400 });
    }

    // 模拟AI处理过程
    console.log('🤖 AI处理开始:', {
      timestamp: new Date().toISOString(),
      sequenceLength: body.sequence.length,
      totalDuration: body.sequence.reduce((total, clip) => total + (clip.duration || 0), 0)
    });

    // 模拟处理时间（根据片段数量）
    const processingTime = Math.min(body.sequence.length * 1000, 5000);
    await new Promise(resolve => setTimeout(resolve, processingTime));

    // 模拟处理结果
    const processedFiles = body.sequence.map(clip => ({
      id: clip.id,
      name: clip.name,
      status: 'processed',
      processedAt: new Date().toISOString()
    }));

    const totalDuration = body.sequence.reduce((total, clip) => total + (clip.duration || 0), 0);

    // 模拟生成输出文件URL
    const outputUrl = `https://example.com/processed-video-${Date.now()}.mp4`;

    console.log('✅ AI处理完成:', {
      timestamp: new Date().toISOString(),
      processedFiles: processedFiles.length,
      totalDuration,
      outputUrl
    });

    return NextResponse.json({
      success: true,
      message: `Successfully processed ${body.sequence.length} clips, total duration ${formatDuration(totalDuration)}`,
      data: {
        processedFiles: processedFiles.map(f => f.id),
        totalDuration,
        outputUrl
      }
    });

  } catch (error) {
    console.error('❌ AI处理失败:', error);
    
    return NextResponse.json({
      success: false,
      message: 'AI processing failed, please try again',
      error: error instanceof Error ? error.message : 'Unknown error'
    }, { status: 500 });
  }
}

// 辅助函数：格式化时长
function formatDuration(seconds: number): string {
  const hours = Math.floor(seconds / 3600);
  const minutes = Math.floor((seconds % 3600) / 60);
  const secs = Math.floor(seconds % 60);
  
  if (hours > 0) {
    return `${hours}:${minutes.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
  }
  
  return `${minutes}:${secs.toString().padStart(2, '0')}`;
}

// 处理OPTIONS请求（CORS）
export async function OPTIONS() {
  return new NextResponse(null, {
    status: 200,
    headers: {
      'Access-Control-Allow-Origin': '*',
      'Access-Control-Allow-Methods': 'POST, OPTIONS',
      'Access-Control-Allow-Headers': 'Content-Type',
    },
  });
}
