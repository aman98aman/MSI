import { NextRequest, NextResponse } from 'next/server';
import fs from 'fs';
import path from 'path';
import { GridFSBucket, ObjectId } from 'mongodb';
import { getDb, isMongoConfigured } from '@/lib/mongodb';

export const dynamic = 'force-dynamic';

const UPLOADS_DIR = path.join(process.cwd(), 'public', 'uploads', 'videos');

export async function GET(req: NextRequest) {
  try {
    const { searchParams } = new URL(req.url);
    const id = searchParams.get('id');
    const file = searchParams.get('file');

    if (!id && !file) {
      return NextResponse.json({ success: false, message: 'Video ID or filename required' }, { status: 400 });
    }

    let videoBuffer: Buffer | null = null;
    let contentType = 'video/webm';

    if (file && file.toLowerCase().endsWith('.mp4')) {
      contentType = 'video/mp4';
    }

    // 1. Try MongoDB GridFS first
    if (isMongoConfigured()) {
      try {
        const db = await getDb();
        if (db) {
          const bucket = new GridFSBucket(db, { bucketName: 'lms_videos' });
          let downloadStream: any = null;

          if (id) {
            try {
              const fileDoc = await db.collection('lms_videos.files').findOne({ _id: new ObjectId(id) });
              if (fileDoc?.metadata?.contentType) contentType = fileDoc.metadata.contentType;
              downloadStream = bucket.openDownloadStream(new ObjectId(id));
            } catch (_) {}
          }

          if (!downloadStream && file) {
            const fileDoc = await db.collection('lms_videos.files').findOne({ filename: file });
            if (fileDoc) {
              if (fileDoc?.metadata?.contentType) contentType = fileDoc.metadata.contentType;
              downloadStream = bucket.openDownloadStream(fileDoc._id);
            }
          }

          if (downloadStream) {
            const chunks: Buffer[] = [];
            videoBuffer = await new Promise<Buffer>((resolve, reject) => {
              downloadStream.on('data', (chunk: Buffer) => chunks.push(chunk));
              downloadStream.on('end', () => resolve(Buffer.concat(chunks)));
              downloadStream.on('error', (err: any) => reject(err));
            });
          }
        }
      } catch (err) {
        console.warn('[Video Access] GridFS error:', err);
      }
    }

    // 2. Fallback to local disk
    if (!videoBuffer && file) {
      const safeName = path.basename(file);
      const fullPath = path.join(UPLOADS_DIR, safeName);
      if (fs.existsSync(fullPath)) {
        videoBuffer = fs.readFileSync(fullPath);
      }
    }

    if (!videoBuffer || videoBuffer.length === 0) {
      return NextResponse.json({ success: false, message: 'Video not found' }, { status: 404 });
    }

    const totalSize = videoBuffer.length;
    const range = req.headers.get('range');

    if (range) {
      const parts = range.replace(/bytes=/, '').split('-');
      const start = parseInt(parts[0], 10);
      const end = parts[1] ? parseInt(parts[1], 10) : totalSize - 1;
      const chunkSize = end - start + 1;
      const slice = videoBuffer.subarray(start, end + 1);

      return new NextResponse(new Uint8Array(slice), {
        status: 206,
        headers: {
          'Content-Range': `bytes ${start}-${end}/${totalSize}`,
          'Accept-Ranges': 'bytes',
          'Content-Length': chunkSize.toString(),
          'Content-Type': contentType,
          'Cache-Control': 'public, max-age=3600',
        },
      });
    }

    return new NextResponse(new Uint8Array(videoBuffer), {
      status: 200,
      headers: {
        'Content-Type': contentType,
        'Content-Length': totalSize.toString(),
        'Accept-Ranges': 'bytes',
        'Cache-Control': 'public, max-age=3600',
      },
    });
  } catch (err: any) {
    console.error('[Video Access Error]:', err);
    return NextResponse.json({ success: false, message: 'Failed to stream video' }, { status: 500 });
  }
}
