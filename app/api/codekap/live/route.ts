import { NextRequest, NextResponse } from 'next/server';
import {
  createCodeKapLiveStream,
  getCodeKapLiveCredentials,
  startCodeKapBroadcast,
  endCodeKapBroadcast,
  getCodeKapLiveStatus,
  authorizeCodeKapPlayback,
} from '@/lib/codekapStream';
import {
  saveLiveSessionAsync,
  getLiveSessionsAsync,
  getLiveSessionByIdAsync,
  endLiveSessionAsync,
  addChatMessageToSessionAsync,
  deleteChatMessageFromSessionAsync,
  heartbeatViewerInSessionAsync,
  removeViewerFromSessionAsync,
  isStudentEligibleForLiveSessionAsync,
  LiveClassSessionRecord,
} from '@/lib/liveSessionStore';

export const dynamic = 'force-dynamic';

const globalFrameStore = globalThis as unknown as {
  __CODEKAP_LIVE_FRAMES__?: Record<string, string>;
};
if (!globalFrameStore.__CODEKAP_LIVE_FRAMES__) {
  globalFrameStore.__CODEKAP_LIVE_FRAMES__ = {};
}

export async function GET(req: NextRequest) {
  try {
    const { searchParams } = new URL(req.url);
    const action = searchParams.get('action') || 'list';
    const streamId = searchParams.get('streamId') || '';

    if (action === 'status' && streamId) {
      const session = await getLiveSessionByIdAsync(streamId);
      let codekapStatus: any = null;
      try {
        codekapStatus = await getCodeKapLiveStatus(streamId);
      } catch {}

      if (!session && !codekapStatus) {
        return NextResponse.json({ success: false, message: 'Live session not found' }, { status: 404 });
      }

      const now = Date.now();
      const activeViewers = (session?.activeViewers || []).filter((v) => now - v.lastSeen < 30000);

      return NextResponse.json({
        success: true,
        session: session
          ? { ...session, activeViewers }
          : {
              streamId,
              title: codekapStatus?.title || 'Live Class',
              status: codekapStatus?.status || 'LIVE',
              chatMessages: [],
              activeViewers,
            },
        latestFrame: globalFrameStore.__CODEKAP_LIVE_FRAMES__?.[streamId] || null,
        codekapStatus,
      });
    }

    if (action === 'authorize' && streamId) {
      const userId = searchParams.get('userId') || 'msi-student';
      const userName = searchParams.get('userName') || 'MSI Student';
      const phone = searchParams.get('phone') || '';
      const stream = searchParams.get('stream') || '';
      const role = searchParams.get('role') || 'student';

      const session = await getLiveSessionByIdAsync(streamId);

      if (role === 'student' && session) {
        const eligible = await isStudentEligibleForLiveSessionAsync(session, {
          studentId: userId,
          phone,
          stream,
        });
        if (!eligible) {
          return NextResponse.json(
            {
              success: false,
              eligible: false,
              message: `This live class is restricted to students registered in ${session.courseTitle || session.targetBatch}.`,
            },
            { status: 403 }
          );
        }
      }

      const auth = await authorizeCodeKapPlayback(streamId, {
        userId,
        userName,
      });

      return NextResponse.json({
        success: true,
        eligible: true,
        playback: auth,
        session,
      });
    }

    // Default: list live sessions
    const role = searchParams.get('role') || '';
    const studentId = searchParams.get('studentId') || '';
    const phone = searchParams.get('phone') || '';
    const stream = searchParams.get('stream') || '';
    const teacherId = searchParams.get('teacherId') || '';

    const allSessions = await getLiveSessionsAsync(false);
    const liveSessions = allSessions.filter((s) => s.status === 'LIVE');
    const endedSessions = allSessions.filter((s) => s.status === 'ENDED').slice(0, 15);

    if (role === 'student') {
      const eligibleLive: LiveClassSessionRecord[] = [];
      for (const s of liveSessions) {
        const ok = await isStudentEligibleForLiveSessionAsync(s, {
          studentId,
          phone,
          stream,
        });
        if (ok) eligibleLive.push(s);
      }

      return NextResponse.json({
        success: true,
        liveSessions: eligibleLive,
        endedSessions,
        activeSession: eligibleLive[0] || null,
      });
    }

    if (role === 'teacher' && teacherId) {
      const myLive = liveSessions.filter(
        (s) => s.teacherId === teacherId || s.teacherEmail === teacherId
      );
      return NextResponse.json({
        success: true,
        liveSessions: myLive,
        allLiveSessions: liveSessions,
        endedSessions,
        activeSession: myLive[0] || null,
      });
    }

    return NextResponse.json({
      success: true,
      liveSessions,
      endedSessions,
      activeSession: liveSessions[0] || null,
    });
  } catch (err: any) {
    console.error('[CodeKap Live GET Error]', err);
    return NextResponse.json(
      { success: false, message: err?.message || 'Failed to fetch live sessions' },
      { status: 500 }
    );
  }
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json().catch(() => ({}));
    const action = body.action;

    if (action === 'create-and-start') {
      const title = (body.title || body.streamTitle || 'MSI Live Masterclass').trim();
      const description = (body.description || '').trim();
      const courseId = (body.courseId || 'all').trim();
      const courseTitle = (body.courseTitle || 'All Enrolled Batches').trim();
      const targetBatch = (body.targetBatch || 'All Enrolled Batches').trim();
      const teacherId = (body.teacherId || 'fac-msi-01').trim();
      const teacherName = (body.teacherName || 'MSI Faculty').trim();
      const teacherEmail = (body.teacherEmail || '').trim();

      // 1. Create live stream on CodeKap
      const created = await createCodeKapLiveStream({
        title,
        description: description || `Live class by ${teacherName} for ${courseTitle}`,
        recordingEnabled: true,
      });

      const streamId = created.id;

      // 2. Get publishing credentials (WHIP + OBS RTMP)
      const credentials = await getCodeKapLiveCredentials(streamId);

      // 3. Start broadcast on CodeKap
      try {
        await startCodeKapBroadcast(streamId);
      } catch (startErr) {
        console.warn('[CodeKap Start Warning]', startErr);
      }

      // 4. Persist session in MongoDB Atlas
      const session: LiveClassSessionRecord = {
        streamId,
        organizationId: created.organizationId,
        title,
        description: description || `Live class by ${teacherName}`,
        courseId,
        courseTitle,
        targetBatch,
        teacherId,
        teacherName,
        teacherEmail,
        status: 'LIVE',
        startedAt: new Date().toISOString(),
        streamKey: credentials.streamKey || created.streamKey,
        rtmpIngestUrl: credentials.rtmpIngestUrl || created.rtmpIngestUrl,
        recordingEnabled: true,
        chatMessages: [],
        activeViewers: [],
      };

      await saveLiveSessionAsync(session);

      return NextResponse.json({
        success: true,
        message: 'Live class started on CodeKap Stream!',
        session,
        credentials,
      });
    }

    if (action === 'push-frame') {
      const streamId = body.streamId;
      if (streamId && body.frame && globalFrameStore.__CODEKAP_LIVE_FRAMES__) {
        globalFrameStore.__CODEKAP_LIVE_FRAMES__[streamId] = body.frame;
      }
      return NextResponse.json({ success: true });
    }

    if (action === 'end') {
      const streamId = body.streamId;
      if (!streamId) {
        return NextResponse.json({ success: false, message: 'streamId is required' }, { status: 400 });
      }
      if (globalFrameStore.__CODEKAP_LIVE_FRAMES__) {
        delete globalFrameStore.__CODEKAP_LIVE_FRAMES__[streamId];
      }

      try {
        await endCodeKapBroadcast(streamId);
      } catch (endErr) {
        console.warn('[CodeKap End Warning]', endErr);
      }

      const ended = await endLiveSessionAsync(streamId);
      return NextResponse.json({
        success: true,
        message: 'Live class ended successfully.',
        session: ended,
      });
    }

    if (action === 'authorize') {
      const streamId = body.streamId;
      if (!streamId) {
        return NextResponse.json({ success: false, message: 'streamId is required' }, { status: 400 });
      }
      const session = await getLiveSessionByIdAsync(streamId);
      if (body.role === 'student' && session) {
        const eligible = await isStudentEligibleForLiveSessionAsync(session, {
          studentId: body.userId,
          phone: body.phone,
          stream: body.stream,
        });
        if (!eligible) {
          return NextResponse.json(
            {
              success: false,
              eligible: false,
              message: `You are not registered in ${session.courseTitle || session.targetBatch}.`,
            },
            { status: 403 }
          );
        }
      }

      const playback = await authorizeCodeKapPlayback(streamId, {
        userId: body.userId || 'msi-student',
        userName: body.userName || 'MSI Student',
      });

      return NextResponse.json({
        success: true,
        eligible: true,
        playback,
        session,
      });
    }

    if (action === 'heartbeat') {
      const streamId = body.streamId;
      if (!streamId) return NextResponse.json({ success: true, activeViewers: [] });

      const activeViewers = await heartbeatViewerInSessionAsync(streamId, {
        id: body.id || 'msi-student',
        name: body.name || 'MSI Student',
        batch: body.batch || 'Law Cohort',
        joinedAt: body.joinedAt || Date.now(),
        lastSeen: Date.now(),
      });
      return NextResponse.json({ success: true, activeViewers, viewerCount: activeViewers.length });
    }

    if (action === 'leave') {
      const streamId = body.streamId;
      if (!streamId) return NextResponse.json({ success: true });
      const activeViewers = await removeViewerFromSessionAsync(streamId, body.id || 'msi-student');
      return NextResponse.json({ success: true, activeViewers });
    }

    if (action === 'send-chat') {
      const streamId = body.streamId;
      if (!streamId || !body.text) {
        return NextResponse.json({ success: false, message: 'streamId and text required' }, { status: 400 });
      }
      const msg = {
        id: 'msg-' + Date.now() + '-' + Math.random().toString(36).slice(2, 6),
        sender: body.sender || 'MSI Student',
        text: String(body.text).trim().slice(0, 500),
        time: new Date().toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' }),
        isTeacher: Boolean(body.isTeacher),
        timestamp: Date.now(),
        studentId: body.studentId,
      };
      const chatMessages = await addChatMessageToSessionAsync(streamId, msg);
      return NextResponse.json({ success: true, message: msg, chatMessages });
    }

    if (action === 'delete-chat') {
      const streamId = body.streamId;
      const msgId = body.id;
      if (!streamId || !msgId) {
        return NextResponse.json({ success: false, message: 'streamId and id required' }, { status: 400 });
      }
      const chatMessages = await deleteChatMessageFromSessionAsync(streamId, msgId);
      return NextResponse.json({ success: true, chatMessages });
    }

    return NextResponse.json({ success: false, message: 'Unknown action' }, { status: 400 });
  } catch (err: any) {
    console.error('[CodeKap Live POST Error]', err);
    return NextResponse.json(
      { success: false, message: err?.message || 'CodeKap Live API error' },
      { status: 500 }
    );
  }
}
