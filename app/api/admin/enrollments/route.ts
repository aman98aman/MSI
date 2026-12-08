import { NextRequest, NextResponse } from 'next/server';
import {
  getEnrollmentsAsync,
  addEnrollmentAsync,
  readEnrollmentsFromDisk,
  addOrUpdateEnrollmentOnDisk,
  deleteEnrollmentsForCourseOnDisk,
  deleteEnrollmentsForStudentOnDisk,
} from '@/lib/enrollmentStore';

export const dynamic = 'force-dynamic';

export async function GET(req: NextRequest) {
  try {
    const { searchParams } = new URL(req.url);
    const phone = searchParams.get('phone');
    const studentId = searchParams.get('studentId');
    const teacherId = searchParams.get('teacherId');
    const courseId = searchParams.get('courseId');

    const all = await getEnrollmentsAsync();
    let filtered = all;

    if (phone) {
      const cleanPhone = phone.replace(/\D/g, '').slice(-10);
      filtered = filtered.filter(
        (e) => (e.studentPhone || '').replace(/\D/g, '').slice(-10) === cleanPhone
      );
    } else if (studentId) {
      const cleanId = studentId.trim().toLowerCase();
      filtered = filtered.filter(
        (e) => (e.studentId || '').trim().toLowerCase() === cleanId
      );
    }

    if (teacherId) {
      const cleanTeacher = teacherId.trim().toLowerCase();
      filtered = filtered.filter(
        (e) =>
          (e.assignedByTeacherId && e.assignedByTeacherId.trim().toLowerCase() === cleanTeacher) ||
          (e.assignedByName && e.assignedByName.toLowerCase().includes(cleanTeacher))
      );
    }

    if (courseId) {
      const cleanCourse = courseId.trim().toLowerCase();
      filtered = filtered.filter((e) => e.courseId.trim().toLowerCase() === cleanCourse);
    }

    return NextResponse.json({
      success: true,
      enrollments: filtered,
      count: filtered.length,
      totalCount: all.length,
    });
  } catch (error: any) {
    return NextResponse.json(
      { success: false, message: error?.message || 'Failed to read enrollments' },
      { status: 500 }
    );
  }
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const {
      studentPhone,
      studentName,
      studentId,
      courseId,
      courseTitle,
      assignedBy,
      assignedByName,
      assignedByTeacherId,
      assignedNote,
    } = body;

    if (!studentPhone && !studentId) {
      return NextResponse.json(
        { success: false, message: 'Student mobile number or ID is required.' },
        { status: 400 }
      );
    }

    if (!courseId) {
      return NextResponse.json(
        { success: false, message: 'Course ID is required.' },
        { status: 400 }
      );
    }

    const cleanPhone = (studentPhone || '').replace(/\D/g, '').slice(-10) || '0000000000';

    const newEnr = {
      id: `enr-${Date.now().toString().slice(-6)}-${Math.random().toString(36).substring(2, 6)}`,
      studentPhone: cleanPhone,
      studentName: studentName || 'Registered Student',
      studentId: studentId || `msi-stu-${cleanPhone.slice(-4)}`,
      courseId,
      courseTitle: courseTitle || 'MSI Course',
      enrolledAt: new Date().toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' }),
      progressPercentage: 0,
      completedLectureIds: [],
      assignedBy: assignedBy || 'super-admin',
      assignedByName: assignedByName || (assignedBy === 'teacher' ? 'Faculty Mentor' : 'MSI Super Admin'),
      assignedByTeacherId,
      assignedNote,
      certificateIssued: false,
    };

    const allEnrollments = await addEnrollmentAsync(newEnr as any);

    return NextResponse.json({
      success: true,
      message: `Course successfully assigned to student ${newEnr.studentName || cleanPhone}.`,
      enrollment: newEnr,
      allEnrollments,
    });
  } catch (error: any) {
    return NextResponse.json(
      { success: false, message: error?.message || 'Failed to save enrollment' },
      { status: 500 }
    );
  }
}

import { getDb, isMongoConfigured } from '@/lib/mongodb';

export async function PATCH(req: NextRequest) {
  try {
    const body = await req.json();
    const { studentId, studentPhone, courseId, certificateIssued } = body;
    if (!courseId || (!studentId && !studentPhone)) {
      return NextResponse.json(
        { success: false, message: 'courseId and studentId or studentPhone required.' },
        { status: 400 }
      );
    }

    const cleanPhone = (studentPhone || '').replace(/\D/g, '').slice(-10);
    const issued = Boolean(certificateIssued);

    if (isMongoConfigured()) {
      const db = await getDb();
      if (db) {
        const orFilter: any[] = [];
        if (studentId) orFilter.push({ studentId });
        if (cleanPhone.length >= 10) orFilter.push({ studentPhone: cleanPhone });

        const existing = await db.collection('enrollments').findOne({
          courseId,
          $or: orFilter,
        });

        if (existing) {
          await db.collection('enrollments').updateOne(
            { _id: existing._id },
            { $set: { certificateIssued: issued } }
          );
        } else {
          await db.collection('enrollments').insertOne({
            id: `enr-${Date.now().toString().slice(-6)}`,
            studentId: studentId || `msi-stu-${cleanPhone}`,
            studentPhone: cleanPhone,
            studentName: body.studentName || 'Registered Student',
            courseId,
            courseTitle: body.courseTitle || courseId,
            enrolledAt: new Date().toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' }),
            progressPercentage: 100,
            completedLectureIds: [],
            assignedBy: 'teacher',
            certificateIssued: issued,
          });
        }
      }
    }

    const disk = readEnrollmentsFromDisk();
    const idx = disk.findIndex(
      (e) =>
        e.courseId === courseId &&
        ((studentId && e.studentId === studentId) ||
          (cleanPhone && (e.studentPhone || '').replace(/\D/g, '').slice(-10) === cleanPhone))
    );
    if (idx >= 0) {
      disk[idx].certificateIssued = issued;
      addOrUpdateEnrollmentOnDisk(disk[idx]);
    }

    return NextResponse.json({
      success: true,
      certificateIssued: issued,
      message: issued ? 'Certificate enabled for student.' : 'Certificate disabled for student.',
    });
  } catch (error: any) {
    return NextResponse.json(
      { success: false, message: error?.message || 'Error updating certificate status' },
      { status: 500 }
    );
  }
}

export async function DELETE(req: NextRequest) {
  try {
    const { searchParams } = new URL(req.url);
    const courseId = searchParams.get('courseId');
    const studentPhone = searchParams.get('studentPhone');
    const studentId = searchParams.get('studentId');

    if (courseId) {
      deleteEnrollmentsForCourseOnDisk(courseId);
    }
    if (studentPhone || studentId) {
      deleteEnrollmentsForStudentOnDisk(studentPhone || studentId || '');
    }

    return NextResponse.json({
      success: true,
      message: 'Enrollment(s) deleted.',
      remaining: readEnrollmentsFromDisk(),
    });
  } catch (error: any) {
    return NextResponse.json(
      { success: false, message: error?.message || 'Error deleting enrollment' },
      { status: 500 }
    );
  }
}
