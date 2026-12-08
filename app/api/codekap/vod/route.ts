import { NextRequest, NextResponse } from 'next/server';
import {
  listCodeKapVideos,
  authorizeCodeKapVodPlayback,
  deleteCodeKapVideo,
  getCodeKapVideo,
} from '@/lib/codekapStream';

export const dynamic = 'force-dynamic';

export async function GET(req: NextRequest) {
  try {
    const { searchParams } = new URL(req.url);
    const action = searchParams.get('action') || 'list';
    const videoId = searchParams.get('videoId') || '';

    if (action === 'authorize' && videoId) {
      const userId = searchParams.get('userId') || 'msi-student';
      const userName = searchParams.get('userName') || 'MSI Student';
      const playback = await authorizeCodeKapVodPlayback(videoId, { userId, userName });
      return NextResponse.json({ success: true, playback });
    }

    if (action === 'status' && videoId) {
      const video = await getCodeKapVideo(videoId);
      return NextResponse.json({ success: true, video });
    }

    const videos = await listCodeKapVideos();
    return NextResponse.json({ success: true, videos, count: videos.length });
  } catch (err: any) {
    console.error('[CodeKap VOD GET Error]', err);
    return NextResponse.json(
      { success: false, message: err?.message || 'CodeKap VOD API error' },
      { status: 500 }
    );
  }
}

export async function DELETE(req: NextRequest) {
  try {
    const { searchParams } = new URL(req.url);
    const videoId = searchParams.get('videoId');
    if (!videoId) {
      return NextResponse.json({ success: false, message: 'videoId is required' }, { status: 400 });
    }
    await deleteCodeKapVideo(videoId);
    return NextResponse.json({ success: true, message: 'Video deleted from CodeKap VOD' });
  } catch (err: any) {
    console.error('[CodeKap VOD DELETE Error]', err);
    return NextResponse.json(
      { success: false, message: err?.message || 'Failed to delete CodeKap video' },
      { status: 500 }
    );
  }
}
