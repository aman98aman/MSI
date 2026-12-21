import { NextRequest, NextResponse } from 'next/server';
import { FIREBASE_PUBLIC_CONFIG } from '@/lib/firebaseClient';

export const dynamic = 'force-dynamic';

export async function POST(req: NextRequest) {
  try {
    const body = await req.json().catch(() => ({}));
    const idToken = String(body.idToken || '').trim();

    if (!idToken) {
      return NextResponse.json(
        { success: false, message: 'Firebase ID token is required.' },
        { status: 400 }
      );
    }

    const apiKey = FIREBASE_PUBLIC_CONFIG.apiKey;
    const lookupRes = await fetch(
      `https://identitytoolkit.googleapis.com/v1/accounts:lookup?key=${encodeURIComponent(apiKey)}`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ idToken }),
        cache: 'no-store',
      }
    );

    const lookupData = await lookupRes.json().catch(() => ({}));
    if (!lookupRes.ok || !Array.isArray(lookupData.users) || lookupData.users.length === 0) {
      return NextResponse.json(
        {
          success: false,
          message: lookupData?.error?.message || 'Invalid or expired Firebase session.',
        },
        { status: 401 }
      );
    }

    const fbUser = lookupData.users[0];
    const userEmail = String(fbUser.email || '').toLowerCase().trim();
    const allowedSuperAdminEmail = (process.env.SUPER_ADMIN_EMAIL || '').toLowerCase().trim();

    if (allowedSuperAdminEmail && userEmail !== allowedSuperAdminEmail) {
      return NextResponse.json(
        {
          success: false,
          message: 'This Firebase account is not authorized for Super Admin access.',
        },
        { status: 403 }
      );
    }

    return NextResponse.json({
      success: true,
      message: 'Welcome Administrator! Firebase Super Admin clearance verified.',
      role: 'super-admin',
      redirectTo: '/super-admin',
      user: {
        id: fbUser.localId || 'super-admin-01',
        email: fbUser.email || '',
        name: fbUser.displayName || 'MSI Administrator',
        phone: fbUser.phoneNumber || '',
        stream: 'Institutional Governance & Master Administration',
        role: 'super-admin',
        redirectTo: '/super-admin',
      },
    });
  } catch (err: any) {
    return NextResponse.json(
      { success: false, message: err?.message || 'Firebase verification failed.' },
      { status: 500 }
    );
  }
}
