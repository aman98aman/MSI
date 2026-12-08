import { NextRequest, NextResponse } from 'next/server';
import fs from 'fs';
import path from 'path';
import os from 'os';
import { GridFSBucket } from 'mongodb';
import { getDb, isMongoConfigured } from '@/lib/mongodb';
import { uploadBufferToCodeKapVod } from '@/lib/codekapStream';

export const dynamic = 'force-dynamic';

const UPLOADS_DIR = path.join(process.cwd(), 'public', 'uploads', 'videos');
const CHUNKS_DIR = path.join(os.tmpdir(), 'msi-video-chunks');

function safeMkdir(dir: string) {
  try {
    if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });
  } catch (_) {}
}

export async function POST(req: NextRequest) {
  try {
    const formData = await req.formData();

    const chunkIndexStr = formData.get('chunkIndex') as string | null;
    const totalChunksStr = formData.get('totalChunks') as string | null;
    const uploadId = formData.get('uploadId') as string | null;
    const fileNameParam = (formData.get('fileName') as string | null) || 'recorded-lecture.webm';
    const contentTypeParam = (formData.get('contentType') as string | null) || 'video/webm';

    const file = formData.get('file') as File | null;
    if (!file) {
      return NextResponse.json(
        { success: false, message: 'No video data received.' },
        { status: 400 }
      );
    }

    const chunkBuffer = Buffer.from(await file.arrayBuffer());

    if (chunkIndexStr !== null && totalChunksStr !== null && uploadId) {
      const chunkIndex = parseInt(chunkIndexStr, 10);
      const totalChunks = parseInt(totalChunksStr, 10);

      const sessionDir = path.join(CHUNKS_DIR, uploadId.replace(/[^a-zA-Z0-9_-]/g, ''));
      safeMkdir(sessionDir);

      fs.writeFileSync(path.join(sessionDir, `chunk_${chunkIndex}`), chunkBuffer);

      const existingChunks = fs.readdirSync(sessionDir);
      if (existingChunks.length < totalChunks) {
        return NextResponse.json({
          success: true,
          chunkReceived: chunkIndex,
          totalReceived: existingChunks.length,
          totalChunks,
          done: false,
        });
      }

      const assembledBuffers: Buffer[] = [];
      for (let i = 0; i < totalChunks; i++) {
        const cPath = path.join(sessionDir, `chunk_${i}`);
        if (!fs.existsSync(cPath)) {
          return NextResponse.json(
            { success: false, message: `Missing chunk ${i} during assembly.` },
            { status: 400 }
          );
        }
        assembledBuffers.push(fs.readFileSync(cPath));
      }

      const completeBuffer = Buffer.concat(assembledBuffers);

      try {
        for (let i = 0; i < totalChunks; i++) {
          try { fs.unlinkSync(path.join(sessionDir, `chunk_${i}`)); } catch (_) {}
        }
        try { fs.rmdirSync(sessionDir); } catch (_) {}
      } catch (_) {}

      return await persistVideoBuffer(completeBuffer, fileNameParam, file.type || contentTypeParam);
    }

    return await persistVideoBuffer(
      chunkBuffer,
      file.name || fileNameParam,
      file.type || contentTypeParam
    );
  } catch (error: any) {
    console.error('[Upload Video Error]:', error);
    return NextResponse.json(
      { success: false, message: error?.message || 'Failed to upload video.' },
      { status: 500 }
    );
  }
}

async function persistVideoBuffer(buffer: Buffer, fileName: string, mimeType: string) {
  const MAX_SIZE = 200 * 1024 * 1024; // 200MB
  if (buffer.length > MAX_SIZE) {
    return NextResponse.json(
      { success: false, message: 'Video size exceeds 200MB limit.' },
      { status: 400 }
    );
  }

  const safeBaseName = fileName.replace(/[^a-zA-Z0-9._-]/g, '_');
  const uniqueFileName = `${Date.now()}-${safeBaseName}`;
  const resolvedMime =
    mimeType && mimeType.startsWith('video/')
      ? mimeType
      : uniqueFileName.endsWith('.mp4')
      ? 'video/mp4'
      : 'video/webm';

  // 1. Upload directly to CodeKap VOD Server
  let codekapVideoId: string | undefined = undefined;
  let codekapStatus: string | undefined = undefined;
  try {
    const ckRes = await uploadBufferToCodeKapVod(buffer, {
      title: safeBaseName.replace(/\.[^.]+$/, ''),
      filename: uniqueFileName,
      mimeType: resolvedMime,
    });
    codekapVideoId = ckRes.videoId;
    codekapStatus = ckRes.status;
  } catch (ckErr: any) {
    console.warn('[Upload Video] CodeKap VOD upload warning:', ckErr?.message || ckErr);
  }

  // 2. Also keep GridFS + disk backup so playback works immediately even while CodeKap finishes transcoding
  let gridFsFileId: string | undefined = undefined;

  if (isMongoConfigured()) {
    try {
      const db = await getDb();
      if (db) {
        const bucket = new GridFSBucket(db, { bucketName: 'lms_videos' });
        await new Promise<void>((resolve, reject) => {
          const uploadStream = bucket.openUploadStream(uniqueFileName, {
            metadata: {
              originalName: fileName,
              fileSize: buffer.length,
              contentType: resolvedMime,
              codekapVideoId,
              uploadedAt: new Date().toISOString(),
            },
          });
          gridFsFileId = uploadStream.id.toString();
          uploadStream.on('finish', () => resolve());
          uploadStream.on('error', (err: any) => reject(err));
          uploadStream.end(buffer);
        });
      }
    } catch (gridErr) {
      console.warn('[Upload Video] GridFS warning:', gridErr);
    }
  }

  try {
    safeMkdir(UPLOADS_DIR);
    fs.writeFileSync(path.join(UPLOADS_DIR, uniqueFileName), buffer);
  } catch (_) {}

  const fallbackPath = gridFsFileId
    ? `/api/lms/video-access?id=${encodeURIComponent(gridFsFileId)}&file=${encodeURIComponent(uniqueFileName)}`
    : `/api/lms/video-access?file=${encodeURIComponent(uniqueFileName)}`;

  const videoUrl = codekapVideoId
    ? `codekap://vod/${codekapVideoId}?fallback=${encodeURIComponent(fallbackPath)}`
    : fallbackPath;

  return NextResponse.json({
    success: true,
    message: codekapVideoId
      ? 'Recorded video lecture uploaded to CodeKap VOD server!'
      : 'Recorded video lecture uploaded successfully.',
    videoUrl,
    codekapVideoId,
    codekapStatus,
    gridFsFileId,
    fileName: uniqueFileName,
    fileSize: buffer.length,
    done: true,
  });
}
