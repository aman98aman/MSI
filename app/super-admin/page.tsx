'use client';

import React, { useState, useEffect, useMemo, useCallback } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { MSI_COURSE_MENU_OPTIONS } from '@/lib/constants';
import {
  LayoutDashboard,
  Users,
  GraduationCap,
  UserCheck,
  PhoneCall,
  BookOpen,
  Image as ImageIcon,
  Receipt,
  ShieldCheck,
  Search,
  Plus,
  Trash2,
  Eye,
  Check,
  X,
  AlertCircle,
  Calendar,
  Clock,
  TrendingUp,
  Sparkles,
  Send,
  Upload,
  Lock,
  LogOut,
  Filter,
  ArrowUpRight,
  Download,
  RefreshCw,
  Video,
  CheckCircle2,
  XCircle,
  AlertTriangle,
  FileText,
  BadgePercent,
  Play,
  Layers,
  Phone,
  Mail,
  MapPin,
  ChevronLeft,
  ChevronRight,
  FolderOpen,
  Copy,
  FileSpreadsheet,
  Share2,
  HelpCircle,
  Radio,
  Tv,
  Server,
  ArrowRight,
  Cpu,
  Key,
  Printer,
  Globe,
  ExternalLink,
  EyeOff,
  Pencil,
  Edit3,
} from 'lucide-react';
import {
  MSICourse,
  MSILecture,
  MSISection,
  TeacherApprovalRecord,
  CourseEnrollment,
  getStoredCourses,
  saveStoredCourses,
  deleteCourseAction,
  deleteTeacherAction,
  getStoredTeachers,
  saveStoredTeachers,
  getStoredEnrollments,
  syncEnrollmentsFromServer,
  enrollStudentAction,
  approveTeacherAction,
  rejectTeacherAction,
  assignCoursesToTeacherAction,
  assignCourseToFacultyAction,
  findTeacherByIdOrName,
  markCourseDeletedLocally,
  unmarkCourseDeletedLocally,
  markTeacherDeletedLocally,
  unmarkTeacherDeletedLocally,
  LMS_SYNC_EVENT,
} from '@/lib/lmsStore';
import { Lead } from '@/components/reception/data/leadsMockData';
import { ReceptionistRecord } from '@/lib/receptionistStore';
import { MarketingUserRecord } from '@/lib/marketingUserStore';
import { GalleryItem } from '../api/admin/gallery/route';
import { AdminTransaction } from '../api/admin/transactions/route';
import * as XLSX from 'xlsx';
import ExcelLeadManagerModal from '@/components/super-admin/ExcelLeadManagerModal';
import FeeReceiptModal from '@/components/student/FeeReceiptModal';
import ThemeToggle from '@/components/glass/ThemeToggle';
import HomePopupManager from '@/components/super-admin/HomePopupManager';
import PublicLiveManager from '@/components/super-admin/PublicLiveManager';
import TopTickerManager from '@/components/super-admin/TopTickerManager';
import { signInWithEmailAndPassword, sendPasswordResetEmail, signOut } from 'firebase/auth';
import { getFirebaseAuth } from '@/lib/firebaseClient';


type AdminTab =
  | 'dashboard'
  | 'students'
  | 'leads'
  | 'teachers'
  | 'courses'
  | 'gallery'
  | 'transactions'
  | 'marketing'
  | 'homePopup'
  | 'publicLive'
  | 'topTicker';

interface RegisteredStudent {
  id: string;
  phone: string;
  name: string;
  stream: string;
  email?: string;
  password?: string;
  registeredAt: string;
  role?: string;
  profile?: Record<string, any>;
  totalFee?: number;
  paidFee?: number;
  dueFee?: number;
  nextDueDate?: string;
}

export default function SuperAdminMasterDashboard() {
  // Session Authentication State (Firebase Auth)
  const [isAuthenticated, setIsAuthenticated] = useState<boolean>(false);
  const [authEmail, setAuthEmail] = useState('');
  const [authPassword, setAuthPassword] = useState('');
  const [authError, setAuthError] = useState('');
  const [authInfo, setAuthInfo] = useState('');
  const [isAuthLoading, setIsAuthLoading] = useState(false);

  // Navigation State
  const [activeTab, setActiveTab] = useState<AdminTab>('dashboard');
  const [searchQuery, setSearchQuery] = useState('');
  const [currentDateTime, setCurrentDateTime] = useState('');

  // Primary Data States (Persistent via Disk APIs)
  const [students, setStudents] = useState<RegisteredStudent[]>([]);
  const [leads, setLeads] = useState<Lead[]>([]);
  const [galleryItems, setGalleryItems] = useState<GalleryItem[]>([]);
  const [teachers, setTeachers] = useState<TeacherApprovalRecord[]>([]);
  const [courses, setCourses] = useState<MSICourse[]>([]);
  const [enrollments, setEnrollments] = useState<CourseEnrollment[]>([]);
  const [transactions, setTransactions] = useState<AdminTransaction[]>([]);
  const [isRefreshing, setIsRefreshing] = useState(false);

  // Notification Toast
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const showToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(null), 3600);
  };

  // â”€â”€ Modals State â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
  // 1. Add Student Modal
  const [showAddStudentModal, setShowAddStudentModal] = useState(false);
  const [newStudentName, setNewStudentName] = useState('');
  const [newStudentPhone, setNewStudentPhone] = useState('');
  const [newStudentStream, setNewStudentStream] = useState('PCS-J Punjab Judicial Services');
  const [newStudentEmail, setNewStudentEmail] = useState('');
  const [newStudentPassword, setNewStudentPassword] = useState('Student@MSI2026');
  const [isSubmittingStudent, setIsSubmittingStudent] = useState(false);
  const [newStudentTotalFee, setNewStudentTotalFee] = useState('50000');
  const [newStudentPaidFee, setNewStudentPaidFee] = useState('0');
  const [newStudentNextDueDate, setNewStudentNextDueDate] = useState('');
  const [newStudentCourseIds, setNewStudentCourseIds] = useState<string[]>([]);

  // Advanced Lead Filters State (Requirement 5)
  const [leadStatusFilter, setLeadStatusFilter] = useState<'All' | 'New' | 'Converted' | 'Dead' | 'Follow-up'>('All');
  const [leadSearchInput, setLeadSearchInput] = useState('');
  const [leadDateFilter, setLeadDateFilter] = useState('');
  const [leadSourceFilter, setLeadSourceFilter] = useState('All');
  const [leadsPage, setLeadsPage] = useState(1);
  const LEADS_PER_PAGE = 50;

  const [editStudentTotalFee, setEditStudentTotalFee] = useState('0');
  const [editStudentPaidFee, setEditStudentPaidFee] = useState('0');
  const [editStudentDueFee, setEditStudentDueFee] = useState('0');
  const [editStudentNextDueDate, setEditStudentNextDueDate] = useState('');

  // Collect Fee Modal State
  const [studentForCollectFee, setStudentForCollectFee] = useState<RegisteredStudent | null>(null);
  const [collectFeeAmount, setCollectFeeAmount] = useState('');
  const [collectFeePaymentMethod, setCollectFeePaymentMethod] = useState('UPI');
  const [collectFeeRemarks, setCollectFeeRemarks] = useState('Academic Tuition Settlement');
  const [isSubmittingCollectFee, setIsSubmittingCollectFee] = useState(false);

  // 2. View Student Details Modal
  const [selectedStudentForView, setSelectedStudentForView] = useState<RegisteredStudent | null>(null);

  // 3. Delete Student Confirmation Modal
  const [studentToDelete, setStudentToDelete] = useState<RegisteredStudent | null>(null);
  const [isDeletingStudent, setIsDeletingStudent] = useState(false);
  const [createdStudentCredentials, setCreatedStudentCredentials] = useState<{
    name: string;
    phone: string;
    email?: string;
    stream: string;
    pass: string;
  } | null>(null);
  const [showStudentPasswords, setShowStudentPasswords] = useState<Record<string, boolean>>({});
  const toggleStudentPasswordVisibility = (phone: string) => {
    setShowStudentPasswords((prev) => ({ ...prev, [phone]: !prev[phone] }));
  };

  // 3b. Assign Course Directly to Student Modal State
  const [selectedStudentForCourseAssign, setSelectedStudentForCourseAssign] = useState<RegisteredStudent | null>(null);
  const [assignCourseTargetCourseId, setAssignCourseTargetCourseId] = useState('');
  const [assignCourseNote, setAssignCourseNote] = useState('Authorized by MSI Super Admin Directorate');
  const [isSubmittingCourseAssign, setIsSubmittingCourseAssign] = useState(false);

  // 4. Add Lead Modal (Dispatches directly to Reception)
  const [showAddLeadModal, setShowAddLeadModal] = useState(false);
  const [newLeadName, setNewLeadName] = useState('');
  const [newLeadMobile, setNewLeadMobile] = useState('');
  const [newLeadLocation, setNewLeadLocation] = useState('Chandigarh / Mohali');
  const [newLeadCourse, setNewLeadCourse] = useState<string>(MSI_COURSE_MENU_OPTIONS[0]);
  const [newLeadSource, setNewLeadSource] = useState('Meta Ads (Facebook/Instagram)');
  const [newLeadAgent, setNewLeadAgent] = useState('');
  const [newLeadNotes, setNewLeadNotes] = useState('');
  const [isSubmittingLead, setIsSubmittingLead] = useState(false);
  const [leadAuditTarget, setLeadAuditTarget] = useState<Lead | null>(null);

  // 4a. Receptionist Staff Management
  const [receptionists, setReceptionists] = useState<ReceptionistRecord[]>([]);
  const [receptionistsLoaded, setReceptionistsLoaded] = useState(false);

  const seniorDeskRecord = useMemo(() => {
    const found = receptionists.find(
      (r) =>
        r.id === 'rec-harshit-01' ||
        (r.phone && r.phone.replace(/\D/g, '').slice(-10) === '9792303434') ||
        (r.email && r.email.toLowerCase().includes('harshit')) ||
        (r.name && r.name.toLowerCase().includes('harshit'))
    );
    if (found) return found;
    if (receptionistsLoaded) return null;
    return {
      id: 'rec-harshit-01',
      name: 'Harshit (Senior Desk)',
      phone: '9792303434',
      email: 'harshit.reception@msi-institutes.edu.in',
      password: 'Harshit@reception',
      status: 'active' as const,
      createdAt: '2026-01-01T00:00:00.000Z',
      role: 'reception' as const,
    };
  }, [receptionists, receptionistsLoaded]);

  const visibleReceptionists = useMemo(() => {
    return receptionists.filter(
      (rec) =>
        rec.id !== seniorDeskRecord?.id &&
        rec.phone.replace(/\D/g, '').slice(-10) !== (seniorDeskRecord?.phone || '').replace(/\D/g, '').slice(-10)
    );
  }, [receptionists, seniorDeskRecord]);

  const totalReceptionistCount = (seniorDeskRecord ? 1 : 0) + visibleReceptionists.length;

  const totalRevenue = useMemo(() => {
    return transactions.reduce((sum, t) => sum + (Number(t.amount) || 0), 0);
  }, [transactions]);
  const [showAddReceptionistModal, setShowAddReceptionistModal] = useState(false);
  const [newReceptionistName, setNewReceptionistName] = useState('');
  const [newReceptionistPhone, setNewReceptionistPhone] = useState('');
  const [newReceptionistEmail, setNewReceptionistEmail] = useState('');
  const [newReceptionistPassword, setNewReceptionistPassword] = useState('Reception@MSI2026');
  const [isSubmittingReceptionist, setIsSubmittingReceptionist] = useState(false);
  const [receptionistToDelete, setReceptionistToDelete] = useState<ReceptionistRecord | null>(null);
  const [isDeletingReceptionist, setIsDeletingReceptionist] = useState(false);
  const [createdReceptionistCredentials, setCreatedReceptionistCredentials] = useState<{
    name: string;
    phone: string;
    email?: string;
    pass: string;
  } | null>(null);

  // 4d. Marketing Staff Management States
  const [marketingUsers, setMarketingUsers] = useState<MarketingUserRecord[]>([]);
  const [marketingUsersLoaded, setMarketingUsersLoaded] = useState(false);
  const [showAddMarketingModal, setShowAddMarketingModal] = useState(false);
  const [newMarketingName, setNewMarketingName] = useState('');
  const [newMarketingPhone, setNewMarketingPhone] = useState('');
  const [newMarketingEmail, setNewMarketingEmail] = useState('');
  const [newMarketingPassword, setNewMarketingPassword] = useState('Marketing@MSI2026');
  const [newMarketingDesignation, setNewMarketingDesignation] = useState('Marketing Executive');
  const [isSubmittingMarketing, setIsSubmittingMarketing] = useState(false);
  const [marketingUserToDelete, setMarketingUserToDelete] = useState<MarketingUserRecord | null>(null);
  const [isDeletingMarketing, setIsDeletingMarketing] = useState(false);
  const [createdMarketingCredentials, setCreatedMarketingCredentials] = useState<{
    name: string;
    phone: string;
    email?: string;
    pass: string;
  } | null>(null);
  const [selectedMarketingIds, setSelectedMarketingIds] = useState<string[]>([]);
  const [showBulkDeleteMarketingModal, setShowBulkDeleteMarketingModal] = useState(false);
  const [isBulkDeletingMarketing, setIsBulkDeletingMarketing] = useState(false);

  // 4b. Bulk Lead Import Modal (Excel / CSV)
  const [showBulkLeadModal, setShowBulkLeadModal] = useState(false);
  const [bulkLeadsText, setBulkLeadsText] = useState('');
  const [bulkDefaultSource, setBulkDefaultSource] = useState('Meta Ads (Facebook/Instagram)');
  const [bulkDefaultAgent, setBulkDefaultAgent] = useState('Auto Round-Robin Distribution');
  const [bulkDefaultCourse, setBulkDefaultCourse] = useState('PCS-J Punjab Judicial Services');
  const [isImportingBulk, setIsImportingBulk] = useState(false);

  // 4c. Meta Webhook Modal (For Ankit)
  const [showMetaWebhookModal, setShowMetaWebhookModal] = useState(false);

  // 5. Add Gallery Media Modal
  const [showAddGalleryModal, setShowAddGalleryModal] = useState(false);
  const [newGalleryTitle, setNewGalleryTitle] = useState('');
  const [newGalleryCategory, setNewGalleryCategory] = useState<'institute' | 'labs' | 'library' | 'events'>('institute');
  const [newGalleryImage, setNewGalleryImage] = useState('/images/hero-1.webp');
  const [newGalleryTagline, setNewGalleryTagline] = useState('Campus Excellence');
  const [newGalleryDesc, setNewGalleryDesc] = useState('');
  const [isSubmittingGallery, setIsSubmittingGallery] = useState(false);

  // 5b. Edit Gallery Item Modal
  const [galleryToEdit, setGalleryToEdit] = useState<GalleryItem | null>(null);
  const [editGalleryTitle, setEditGalleryTitle] = useState('');
  const [editGalleryCategory, setEditGalleryCategory] = useState<'institute' | 'labs' | 'library' | 'events'>('institute');
  const [editGalleryImage, setEditGalleryImage] = useState('');
  const [editGalleryTagline, setEditGalleryTagline] = useState('Campus Excellence');
  const [editGalleryDesc, setEditGalleryDesc] = useState('');
  const [editGallerySpan, setEditGallerySpan] = useState<'normal' | 'wide'>('normal');
  const [isUpdatingGallery, setIsUpdatingGallery] = useState(false);

  // 6. Delete Gallery Item
  const [galleryToDelete, setGalleryToDelete] = useState<GalleryItem | null>(null);

  // 7. Teacher Assignment / Approval Modal
  const [assigningTeacher, setAssigningTeacher] = useState<TeacherApprovalRecord | null>(null);
  const [teacherSelectedCourseIds, setTeacherSelectedCourseIds] = useState<string[]>([]);
  const [teacherToDelete, setTeacherToDelete] = useState<TeacherApprovalRecord | null>(null);
  const [isDeletingTeacher, setIsDeletingTeacher] = useState(false);

  // 8. Add Faculty Modal
  const [showAddTeacherModal, setShowAddTeacherModal] = useState(false);
  const [isSubmittingTeacher, setIsSubmittingTeacher] = useState(false);
  const [newTeacherName, setNewTeacherName] = useState('');
  const [newTeacherEmail, setNewTeacherEmail] = useState('');
  const [newTeacherPhone, setNewTeacherPhone] = useState('');
  const [newTeacherSpecialization, setNewTeacherSpecialization] = useState('Constitutional Law & Jurisprudence');
  const [newTeacherExp, setNewTeacherExp] = useState('8');
  const [newTeacherPassword, setNewTeacherPassword] = useState('MSI@Faculty2026');
  const [createdFacultyCredentials, setCreatedFacultyCredentials] = useState<{
    name: string;
    email: string;
    phone?: string;
    specialization?: string;
    pass: string;
  } | null>(null);

  // 9. Course Creation Modal (Super Admin LMS)
  const [showAddCourseModal, setShowAddCourseModal] = useState(false);
  const [newCourseTitle, setNewCourseTitle] = useState('');
  const [newCourseHeadline, setNewCourseHeadline] = useState('');
  const [newCourseCategory, setNewCourseCategory] = useState<
    'Judiciary' | 'Law Entrance' | 'Criminal Law' | 'Constitutional Law' | 'Cyber Law' | 'Postgraduate'
  >('Judiciary');
  const [newCoursePrice, setNewCoursePrice] = useState('4999');
  const [newCourseOriginalPrice, setNewCourseOriginalPrice] = useState('14999');
  const [newCourseTeacherId, setNewCourseTeacherId] = useState('');
  const [newCourseLevel, setNewCourseLevel] = useState<'All Levels' | 'Beginner' | 'Intermediate' | 'Advanced'>('All Levels');
  const [newCourseDesc, setNewCourseDesc] = useState('');
  const [newCourseThumbnail, setNewCourseThumbnail] = useState('https://images.unsplash.com/photo-1589829545856-d10d557cf95f?auto=format&fit=crop&w=1200&q=80');
  const [newCourseThumbnailPreview, setNewCourseThumbnailPreview] = useState<string | null>(null);
  const [newCourseLectureTitle, setNewCourseLectureTitle] = useState('Orientation & Landmark Constitutional Doctrines');
  const [newCourseLectureVideo, setNewCourseLectureVideo] = useState('https://player.mediadelivery.net/embed/782652/175638d1-0e6d-4d8c-beaa-23f879ef5afc');
  const [newCoursePdfUrl, setNewCoursePdfUrl] = useState('');
  const [newCoursePdfName, setNewCoursePdfName] = useState('');
  const [newCoursePdfSize, setNewCoursePdfSize] = useState('');
  const [isUploadingNewPdf, setIsUploadingNewPdf] = useState(false);
  const [newCourseShowOnHomePopup, setNewCourseShowOnHomePopup] = useState(false);
  const [isSubmittingCourse, setIsSubmittingCourse] = useState(false);

  // 9a. Course Edit Modal State
  const [courseToEdit, setCourseToEdit] = useState<MSICourse | null>(null);
  const [editCourseTitle, setEditCourseTitle] = useState('');
  const [editCourseHeadline, setEditCourseHeadline] = useState('');
  const [editCourseCategory, setEditCourseCategory] = useState<'Judiciary' | 'Law Entrance' | 'Criminal Law' | 'Constitutional Law' | 'Cyber Law' | 'Postgraduate'>('Judiciary');
  const [editCourseLevel, setEditCourseLevel] = useState<'All Levels' | 'Beginner' | 'Intermediate' | 'Advanced'>('All Levels');
  const [editCoursePrice, setEditCoursePrice] = useState('4999');
  const [editCourseOriginalPrice, setEditCourseOriginalPrice] = useState('14999');
  const [editCourseTeacherId, setEditCourseTeacherId] = useState('');
  const [editCourseDesc, setEditCourseDesc] = useState('');
  const [editCourseThumbnail, setEditCourseThumbnail] = useState('');
  const [editCourseBadge, setEditCourseBadge] = useState<string>('Hot & New');
  const [editCoursePdfUrl, setEditCoursePdfUrl] = useState('');
  const [editCoursePdfName, setEditCoursePdfName] = useState('');
  const [editCoursePdfSize, setEditCoursePdfSize] = useState('');
  const [isUploadingEditPdf, setIsUploadingEditPdf] = useState(false);
  const [editCourseShowOnHomePopup, setEditCourseShowOnHomePopup] = useState(false);
  const [isSubmittingEditCourse, setIsSubmittingEditCourse] = useState(false);

  // 9b. Faculty Edit Modal State
  const [facultyToEdit, setFacultyToEdit] = useState<TeacherApprovalRecord | null>(null);
  const [editFacultyName, setEditFacultyName] = useState('');
  const [editFacultyEmail, setEditFacultyEmail] = useState('');
  const [editFacultyPhone, setEditFacultyPhone] = useState('');
  const [editFacultySpecialization, setEditFacultySpecialization] = useState('');
  const [editFacultyDesignation, setEditFacultyDesignation] = useState('');
  const [editFacultyDepartment, setEditFacultyDepartment] = useState('');
  const [editFacultyExp, setEditFacultyExp] = useState('8');
  const [editFacultyPassword, setEditFacultyPassword] = useState('');
  const [isSubmittingEditFaculty, setIsSubmittingEditFaculty] = useState(false);

  // 9c. Student Edit Modal State
  const [studentToEdit, setStudentToEdit] = useState<RegisteredStudent | null>(null);
  const [editStudentName, setEditStudentName] = useState('');
  const [editStudentPhone, setEditStudentPhone] = useState('');
  const [editStudentStream, setEditStudentStream] = useState('');
  const [editStudentEmail, setEditStudentEmail] = useState('');
  const [editStudentPassword, setEditStudentPassword] = useState('');
  const [isSubmittingEditStudent, setIsSubmittingEditStudent] = useState(false);

  // 9d. Receptionist Edit Modal State
  const [receptionistToEdit, setReceptionistToEdit] = useState<ReceptionistRecord | null>(null);
  const [editReceptionistName, setEditReceptionistName] = useState('');
  const [editReceptionistPhone, setEditReceptionistPhone] = useState('');
  const [editReceptionistEmail, setEditReceptionistEmail] = useState('');
  const [editReceptionistPassword, setEditReceptionistPassword] = useState('');
  const [isSubmittingEditReceptionist, setIsSubmittingEditReceptionist] = useState(false);

  // 9e. Delete Course Modal
  const [courseToDelete, setCourseToDelete] = useState<MSICourse | null>(null);
  const [isDeletingCourse, setIsDeletingCourse] = useState(false);

  // 10. Add Recorded Lecture Modal to existing Course
  const [selectedCourseForLecture, setSelectedCourseForLecture] = useState<MSICourse | null>(null);
  const [newLectureTitle, setNewLectureTitle] = useState('');
  const [newLectureVideoUrl, setNewLectureVideoUrl] = useState('https://player.mediadelivery.net/play/782652/175638d1-0e6d-4d8c-beaa-23f879ef5afc');
  const [newLectureDuration, setNewLectureDuration] = useState('45 mins');
  const [newLectureSummary, setNewLectureSummary] = useState('');
  const [isSubmittingLecture, setIsSubmittingLecture] = useState(false);

  // 10b. Assign Faculty to Course Modal State
  const [selectedCourseForFacultyAssign, setSelectedCourseForFacultyAssign] = useState<MSICourse | null>(null);
  const [assignFacultyTargetTeacherId, setAssignFacultyTargetTeacherId] = useState('');
  const [assignFacultyCustomName, setAssignFacultyCustomName] = useState('');
  const [assignFacultyAutoEnroll, setAssignFacultyAutoEnroll] = useState(true);
  const [isSubmittingFacultyAssign, setIsSubmittingFacultyAssign] = useState(false);

  // 11. Transaction Receipts State
  const [selectedTxnForReceipt, setSelectedTxnForReceipt] = useState<AdminTransaction | null>(null);

  // 11b. Transaction Deletion State
  const [txnToDelete, setTxnToDelete] = useState<AdminTransaction | null>(null);
  const [isDeletingTxn, setIsDeletingTxn] = useState(false);

  // 12. Manual Invoice & Bulk Deletion States
  const [showCreateManualInvoiceModal, setShowCreateManualInvoiceModal] = useState<boolean>(false);
  const [manualInvoiceSelectedStudent, setManualInvoiceSelectedStudent] = useState<any>(null);

  // Bulk Student Deletion
  const [selectedStudentPhones, setSelectedStudentPhones] = useState<string[]>([]);
  const [showBulkDeleteStudentsModal, setShowBulkDeleteStudentsModal] = useState<boolean>(false);
  const [isBulkDeletingStudents, setIsBulkDeletingStudents] = useState<boolean>(false);

  // Bulk Lead Deletion & Single Lead Delete
  const [selectedLeadIds, setSelectedLeadIds] = useState<string[]>([]);
  const [leadToDelete, setLeadToDelete] = useState<Lead | null>(null);
  const [showBulkDeleteLeadsModal, setShowBulkDeleteLeadsModal] = useState<boolean>(false);
  const [isBulkDeletingLeads, setIsBulkDeletingLeads] = useState<boolean>(false);

  // Bulk Receptionist Deletion
  const [selectedReceptionistIds, setSelectedReceptionistIds] = useState<string[]>([]);
  const [showBulkDeleteReceptionistsModal, setShowBulkDeleteReceptionistsModal] = useState<boolean>(false);
  const [isBulkDeletingReceptionists, setIsBulkDeletingReceptionists] = useState<boolean>(false);

  // ── Authentication Check ──────────────────────────────────────────────────
  useEffect(() => {
    const isLoggedIn =
      localStorage.getItem('msi_superadmin_logged_in') === 'true' ||
      localStorage.getItem('msi_super_admin_authenticated') === 'true';
    if (isLoggedIn) {
      setIsAuthenticated(true);
    }
  }, []);

  const handleLoginSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError('');
    setAuthInfo('');
    setIsAuthLoading(true);

    const email = authEmail.trim();
    const pass = authPassword;

    try {
      const auth = getFirebaseAuth();
      const cred = await signInWithEmailAndPassword(auth, email, pass);
      const idToken = await cred.user.getIdToken();

      const res = await fetch('/api/auth/firebase-superadmin', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ idToken }),
      });
      const data = await res.json();

      if (!res.ok || !data.success) {
        await signOut(auth).catch(() => {});
        setAuthError(data.message || 'Not authorized for Super Admin access.');
        return;
      }

      localStorage.setItem('msi_superadmin_logged_in', 'true');
      localStorage.setItem('msi_super_admin_authenticated', 'true');
      localStorage.setItem('msi_active_admin_id', data.user?.id || 'super-admin-01');
      localStorage.setItem('msi_active_admin_name', data.user?.name || 'MSI Administrator');
      localStorage.setItem('msi_active_admin_email', data.user?.email || email);
      setIsAuthenticated(true);
      showToast('Firebase Super Admin Clearance Verified! Welcome, Administrator.');
    } catch (err: any) {
      const code = String(err?.code || '');
      if (
        code === 'auth/invalid-credential' ||
        code === 'auth/wrong-password' ||
        code === 'auth/user-not-found'
      ) {
        setAuthError('Invalid Firebase email or password. Please verify in Firebase Console.');
      } else if (code === 'auth/too-many-requests') {
        setAuthError('Too many failed attempts. Please wait a moment or reset your password.');
      } else {
        setAuthError(err?.message || 'Firebase authentication failed.');
      }
    } finally {
      setIsAuthLoading(false);
    }
  };

  const handleForgotPassword = async () => {
    setAuthError('');
    setAuthInfo('');
    const email = authEmail.trim();
    if (!email || !email.includes('@')) {
      setAuthError('Please enter your Super Admin email above first to receive a password reset link.');
      return;
    }
    try {
      const auth = getFirebaseAuth();
      await sendPasswordResetEmail(auth, email);
      setAuthInfo(`Password reset link sent to ${email}. Check your inbox (and spam folder).`);
    } catch (err: any) {
      setAuthError(err?.message || 'Could not send password reset email.');
    }
  };

  const handleLogout = () => {
    localStorage.removeItem('msi_superadmin_logged_in');
    localStorage.removeItem('msi_super_admin_authenticated');
    localStorage.removeItem('msi_active_admin_email');
    try {
      signOut(getFirebaseAuth()).catch(() => {});
    } catch {}
    setIsAuthenticated(false);
    showToast('Logged out of Super Admin Master Portal.');
  };

  // â”€â”€ Live Clock â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
  useEffect(() => {
    const updateTime = () => {
      const now = new Date();
      const dateStr = now.toLocaleDateString('en-IN', {
        weekday: 'short',
        day: '2-digit',
        month: 'short',
        year: 'numeric',
      });
      const timeStr = now.toLocaleTimeString('en-IN', {
        hour: '2-digit',
        minute: '2-digit',
        second: '2-digit',
        hour12: true,
      });
      setCurrentDateTime(`${dateStr} • ${timeStr}`);
    };
    updateTime();
    const timer = setInterval(updateTime, 1000);
    return () => clearInterval(timer);
  }, []);

  // â”€â”€ Master Data Fetchers â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
  const fetchStudents = useCallback(async () => {
    try {
      const res = await fetch('/api/admin/students', { cache: 'no-store' });
      const data = await res.json();
      if (data.success && Array.isArray(data.students)) {
        setStudents(data.students);
      }
    } catch (err) {
      console.warn('Could not fetch students from disk:', err);
    }
  }, []);

  const fetchLeads = useCallback(async () => {
    try {
      const res = await fetch('/api/admin/leads', { cache: 'no-store' });
      const data = await res.json();
      if (data.success && Array.isArray(data.leads)) {
        setLeads(data.leads);
      }
    } catch (err) {
      console.warn('Could not fetch leads from disk:', err);
    }
  }, []);

  const fetchGallery = useCallback(async () => {
    try {
      const res = await fetch('/api/admin/gallery', { cache: 'no-store' });
      const data = await res.json();
      if (data.success && Array.isArray(data.items)) {
        setGalleryItems(data.items);
      }
    } catch (err) {
      console.warn('Could not fetch gallery from disk:', err);
    }
  }, []);

  const fetchTransactions = useCallback(async () => {
    try {
      const res = await fetch('/api/admin/transactions', { cache: 'no-store' });
      const data = await res.json();
      if (data.success && Array.isArray(data.transactions)) {
        setTransactions(data.transactions);
      }
    } catch (err) {
      console.warn('Could not fetch transactions:', err);
    }
  }, []);

  const fetchFaculty = useCallback(async () => {
    try {
      const res = await fetch('/api/admin/faculty', { cache: 'no-store' });
      const data = await res.json();
      if (data.success && Array.isArray(data.teachers)) {
        setTeachers(data.teachers);
        saveStoredTeachers(data.teachers, false);
      }
    } catch (err) {
      console.warn('Could not fetch faculty from disk:', err);
    }
  }, []);

  const fetchReceptionists = useCallback(async () => {
    try {
      const res = await fetch('/api/admin/receptionists', { cache: 'no-store' });
      const data = await res.json();
      if (data.success && Array.isArray(data.receptionists)) {
        setReceptionists(data.receptionists);
      }
    } catch (err) {
      console.warn('Could not fetch receptionists from disk:', err);
    } finally {
      setReceptionistsLoaded(true);
    }
  }, []);

  const fetchMarketingUsers = useCallback(async () => {
    try {
      const res = await fetch('/api/admin/marketing-users', { cache: 'no-store' });
      const data = await res.json();
      if (data.success && Array.isArray(data.users)) {
        setMarketingUsers(data.users);
      }
    } catch (err) {
      console.warn('Could not fetch marketing users from disk:', err);
    } finally {
      setMarketingUsersLoaded(true);
    }
  }, []);

  const fetchCourses = useCallback(async () => {
    try {
      const res = await fetch('/api/courses', { cache: 'no-store' });
      const data = await res.json();
      if (data.success && Array.isArray(data.courses)) {
        setCourses(data.courses);
        saveStoredCourses(data.courses, false);
      }
    } catch (err) {
      console.warn('Could not fetch courses from disk:', err);
    }
  }, []);

  const refreshAllData = useCallback(async () => {
    setIsRefreshing(true);
    await Promise.all([
      fetchStudents(),
      fetchLeads(),
      fetchReceptionists(),
      fetchMarketingUsers(),
      fetchGallery(),
      fetchTransactions(),
      fetchFaculty(),
      fetchCourses(),
      new Promise<void>((resolve) => {
        setEnrollments(getStoredEnrollments());
        resolve();
      }),
    ]);
    setIsRefreshing(false);
  }, [fetchStudents, fetchLeads, fetchReceptionists, fetchMarketingUsers, fetchGallery, fetchTransactions, fetchFaculty, fetchCourses]);

  useEffect(() => {
    if (isAuthenticated) {
      refreshAllData();

      const pollInterval = setInterval(() => {
        fetchStudents();
        fetchLeads();
        fetchReceptionists();
        fetchMarketingUsers();
        fetchFaculty();
        fetchCourses();
        fetchTransactions();
      }, 5000);

      let bc: BroadcastChannel | null = null;
      try {
        if (typeof window !== 'undefined' && 'BroadcastChannel' in window) {
          bc = new BroadcastChannel('msi_sync_channel');
          bc.onmessage = (event) => {
            const t = event.data?.type;
            if (t === 'STUDENT_ENROLLED' || t === 'COURSE_ASSIGNED') {
              fetchCourses();
              fetchStudents();
            } else if (t === 'LEAD_CREATED' || t === 'LEAD_UPDATED' || t === 'LEAD_STATUS_CHANGED') {
              fetchLeads();
            }
          };
        }
      } catch (_) {}

      const handleLeadsSyncEvent = () => {
        fetchLeads();
      };
      if (typeof window !== 'undefined') {
        window.addEventListener('msi_leads_sync', handleLeadsSyncEvent);
      }

      return () => {
        clearInterval(pollInterval);
        if (bc) bc.close();
        if (typeof window !== 'undefined') {
          window.removeEventListener('msi_leads_sync', handleLeadsSyncEvent);
        }
      };
    }
  }, [isAuthenticated, refreshAllData, fetchStudents, fetchLeads, fetchReceptionists, fetchFaculty, fetchCourses, fetchTransactions]);

  // Immediate data fetch on tab switch
  useEffect(() => {
    if (isAuthenticated) {
      if (activeTab === 'students') {
        fetchStudents();
      } else if (activeTab === 'leads') {
        fetchLeads();
        fetchReceptionists();
      } else if (activeTab === 'teachers') {
        fetchFaculty();
      } else if (activeTab === 'courses') {
        fetchCourses();
      } else if (activeTab === 'transactions') {
        fetchTransactions();
      } else if (activeTab === 'marketing') {
        fetchMarketingUsers();
      }
    }
  }, [activeTab, isAuthenticated, fetchStudents, fetchLeads, fetchReceptionists, fetchMarketingUsers, fetchFaculty, fetchCourses, fetchTransactions]);

  // â”€â”€ Action Handlers â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
  // 1. Add Student
  const handleCreateStudent = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newStudentName.trim() || !newStudentPhone.trim()) {
      showToast('Please enter both student name and 10-digit mobile number.');
      return;
    }

    setIsSubmittingStudent(true);
    try {
      const assignedPassword = newStudentPassword.trim() || 'Student@MSI2026';
      const res = await fetch('/api/admin/students', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: newStudentName.trim(),
          phone: newStudentPhone.trim(),
          stream: newStudentStream,
          email: newStudentEmail.trim(),
          password: assignedPassword,
        }),
      });

      const data = await res.json();
      if (data.success) {
        setCreatedStudentCredentials({
          name: newStudentName.trim(),
          phone: newStudentPhone.trim(),
          email: newStudentEmail.trim(),
          stream: newStudentStream,
          pass: assignedPassword,
        });
        showToast(`Student ${newStudentName} registered successfully and synced to database.`);
        if (newStudentCourseIds.length > 0) {
          for (const cid of newStudentCourseIds) {
            const matchedCrs = courses.find((c) => c.id === cid);
            await enrollStudentAction({
              studentPhone: newStudentPhone.trim(),
              studentName: newStudentName.trim(),
              courseId: cid,
              courseTitle: matchedCrs?.title || newStudentStream,
              assignedBy: 'super-admin',
              assignedByName: 'MSI Super Admin',
              progressPercentage: 0,
              completedLectureIds: [],
            });
          }
          setEnrollments(getStoredEnrollments());
        }
        setShowAddStudentModal(false);
        setNewStudentName('');
        setNewStudentPhone('');
        setNewStudentEmail('');
        setNewStudentCourseIds([]);
        if (Array.isArray(data.students)) {
          setStudents(data.students);
        } else {
          fetchStudents();
        }
        try {
          window.dispatchEvent(new Event('storage'));
        } catch (_) {}
      } else {
        showToast(data.message || 'Error creating student.');
      }
    } catch (err: any) {
      showToast('Network error while saving student.');
    } finally {
      setIsSubmittingStudent(false);
    }
  };

  // 2. Delete Student
  const handleDeleteStudent = async () => {
    if (!studentToDelete) return;
    const targetStudent = studentToDelete;
    const targetPhone = (targetStudent.phone || '').replace(/\D/g, '').slice(-10);
    const targetId = targetStudent.id;

    // Optimistically remove from state immediately
    setStudents((prev) =>
      prev.filter((s) => {
        const sPhone = (s.phone || '').replace(/\D/g, '').slice(-10);
        return s.id !== targetId && (!targetPhone || sPhone !== targetPhone);
      })
    );

    setIsDeletingStudent(true);
    try {
      const phoneParam = encodeURIComponent(targetPhone || targetStudent.phone || '');
      const idParam = encodeURIComponent(targetId || '');
      const res = await fetch(`/api/admin/students?phone=${phoneParam}&id=${idParam}`, {
        method: 'DELETE',
      });
      // Cascade delete enrollments
      fetch(`/api/admin/enrollments?studentPhone=${phoneParam}&studentId=${idParam}`, {
        method: 'DELETE',
      }).catch(() => {});

      const data = await res.json();
      if (data.success) {
        showToast(`Student account (${targetStudent.name}) permanently removed from system.`);

        if (typeof window !== 'undefined' && 'BroadcastChannel' in window) {
          const bc = new BroadcastChannel('msi_sync_channel');
          bc.postMessage({
            type: 'STUDENT_DELETED',
            studentId: targetId,
            studentPhone: targetPhone,
            studentName: targetStudent.name,
          });
          bc.close();
        }

        // Revoke active session if active student is the one deleted
        if (typeof window !== 'undefined') {
          const activePhone = (localStorage.getItem('msi_active_student_phone') || '').replace(/\D/g, '').slice(-10);
          if (activePhone && activePhone === targetPhone) {
            localStorage.removeItem('msi_student_logged_in');
            localStorage.removeItem('msi_active_student_phone');
            localStorage.removeItem('msi_active_student_name');
            localStorage.removeItem('msi_active_student_email');
            localStorage.removeItem('msi_active_student_stream');
            localStorage.removeItem('msi_active_student_profile');
          }
        }

        if (data.students && Array.isArray(data.students)) {
          setStudents(data.students);
        }
        setStudentToDelete(null);
        fetchStudents();
        try {
          window.dispatchEvent(new Event('storage'));
        } catch (_) {}
      } else {
        showToast(data.message || 'Failed to delete student.');
        fetchStudents();
      }
    } catch (err) {
      showToast('Network error while deleting student.');
      fetchStudents();
    } finally {
      setIsDeletingStudent(false);
    }
  };

  // 2b. Direct Course Assignment to Student
  const handleAssignCourseToStudent = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedStudentForCourseAssign || !assignCourseTargetCourseId) {
      showToast('Please select a course program.');
      return;
    }

    const targetCourse = courses.find((c) => c.id === assignCourseTargetCourseId);
    if (!targetCourse) {
      showToast('Course not found.');
      return;
    }

    setIsSubmittingCourseAssign(true);
    try {
      // 1. Record enrollment locally
      enrollStudentAction(
        selectedStudentForCourseAssign.id,
        targetCourse.id,
        'super-admin',
        'MSI Super Admin',
        assignCourseNote.trim() || 'Direct Admission Authorization',
        selectedStudentForCourseAssign.phone,
        selectedStudentForCourseAssign.name,
        undefined,
        targetCourse.title
      );

      // 2. Persist to disk via /api/admin/enrollments
      await fetch('/api/admin/enrollments', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          studentId: selectedStudentForCourseAssign.id,
          studentPhone: selectedStudentForCourseAssign.phone,
          studentName: selectedStudentForCourseAssign.name,
          courseId: targetCourse.id,
          courseTitle: targetCourse.title,
          assignedBy: 'super-admin',
          assignedByName: 'MSI Super Admin',
          assignedNote: assignCourseNote.trim() || 'Direct Admission Authorization',
        }),
      });

      // 3. Broadcast to all open client sessions
      if (typeof window !== 'undefined' && 'BroadcastChannel' in window) {
        const bc = new BroadcastChannel('msi_sync_channel');
        bc.postMessage({
          type: 'STUDENT_ENROLLED',
          studentId: selectedStudentForCourseAssign.id,
          studentPhone: selectedStudentForCourseAssign.phone,
          courseId: targetCourse.id,
          assignedBy: 'super-admin',
          assignedByName: 'MSI Super Admin',
        });
        bc.close();
      }

      window.dispatchEvent(new Event('msi_courses_sync'));
      window.dispatchEvent(new Event('storage'));

      showToast(
        `Course "${targetCourse.title}" successfully assigned to ${selectedStudentForCourseAssign.name}! Immediately visible on their student dashboard.`
      );
      setSelectedStudentForCourseAssign(null);
      setAssignCourseTargetCourseId('');
      setAssignCourseNote('Authorized by MSI Super Admin Directorate');
    } catch (err) {
      console.error(err);
      showToast('Error assigning course to student.');
    } finally {
      setIsSubmittingCourseAssign(false);
    }
  };

  // 3. Add Lead (Two-Way Sync with Reception Desk)
  const handleCreateLead = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newLeadName.trim() || !newLeadMobile.trim()) {
      showToast('Please enter both lead name and mobile number.');
      return;
    }

    setIsSubmittingLead(true);
    try {
      const selectedAgent =
        newLeadAgent === 'Auto Round-Robin Distribution'
          ? receptionists.length > 0
            ? receptionists[Math.floor(Math.random() * receptionists.length)].name
            : ''
          : newLeadAgent;

      const res = await fetch('/api/admin/leads', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: newLeadName.trim(),
          mobile: newLeadMobile.trim(),
          location: newLeadLocation.trim(),
          targetCourse: newLeadCourse,
          notes: newLeadNotes.trim() || `Inbound lead from ${newLeadSource}`,
          source: newLeadSource,
          agent: selectedAgent,
        }),
      });

      const data = await res.json();
      if (data.success) {
        showToast(`Lead created! Assigned to ${selectedAgent} with source "${newLeadSource}".`);
        setShowAddLeadModal(false);
        setNewLeadName('');
        setNewLeadMobile('');
        setNewLeadNotes('');
        if (data.leads && Array.isArray(data.leads)) {
          setLeads(data.leads);
        } else if (data.lead) {
          setLeads((prev) => [data.lead, ...prev.filter((l) => l.id !== data.lead.id)]);
        }
        try {
          window.dispatchEvent(new Event('msi_leads_sync'));
        } catch (_) {}
      } else {
        showToast(data.message || 'Failed to dispatch lead.');
      }
    } catch (err) {
      showToast('Network error while creating lead.');
    } finally {
      setIsSubmittingLead(false);
    }
  };

  // 3b. Quick Lead Status Switcher (Syncs with Reception Desk & Disk)
  const handleSuperAdminLeadStatus = async (leadId: string, newStatus: 'New' | 'Follow-up' | 'Converted' | 'Dead') => {
    try {
      setLeads((prev) =>
        prev.map((l) => (l.id === leadId ? { ...l, status: newStatus } : l))
      );
      showToast(`Lead status updated to ${newStatus}`);
      await fetch('/api/admin/leads', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id: leadId, updates: { status: newStatus } }),
      });
      if (typeof window !== 'undefined') {
        window.dispatchEvent(new CustomEvent('msi_leads_sync'));
        try {
          const bc = new BroadcastChannel('msi_sync_channel');
          bc.postMessage({ type: 'LEAD_STATUS_CHANGED', leadId, status: newStatus });
          bc.close();
        } catch (_) {}
      }
    } catch (err) {
      console.error('Failed to update lead status:', err);
    }
  };

  // 3b-2. Export Leads to Excel (.xlsx)
  const handleExportLeadsToExcel = () => {
    try {
      if (filteredLeads.length === 0) {
        showToast('No leads available to export.');
        return;
      }
      const dataToExport = filteredLeads.map((l, idx) => ({
        '#': idx + 1,
        'Lead ID': l.id,
        'Candidate Name': l.name,
        'Mobile Number': l.mobile,
        'Location / City': l.location,
        'Target Course': l.targetCourse,
        'Lead Source': l.source,
        'Status': l.status,
        'Assigned Telecaller': l.agent,
        'Latest Remark': l.latestRemark,
        'Received Date': l.receivedDate,
      }));

      const ws = XLSX.utils.json_to_sheet(dataToExport);
      ws['!cols'] = [
        { wch: 6 },
        { wch: 22 },
        { wch: 22 },
        { wch: 18 },
        { wch: 20 },
        { wch: 32 },
        { wch: 28 },
        { wch: 14 },
        { wch: 30 },
        { wch: 45 },
        { wch: 20 },
      ];

      const wb = XLSX.utils.book_new();
      XLSX.utils.book_append_sheet(wb, ws, 'MSI_Leads');
      const filename = `MSI_Leads_Report_${new Date().toISOString().split('T')[0]}.xlsx`;
      XLSX.writeFile(wb, filename);
      showToast(`Exported ${filteredLeads.length} leads to ${filename}!`);
    } catch (err) {
      console.error(err);
      showToast('Error exporting leads to Excel.');
    }
  };

  // 3c. Bulk Import Leads (Excel / CSV)
  const handleBulkImportLeads = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!bulkLeadsText.trim()) {
      showToast('Please enter or paste CSV/Excel lead data.');
      return;
    }

    setIsImportingBulk(true);
    try {
      const lines = bulkLeadsText.trim().split('\n').filter((l) => l.trim().length > 0);
      const telecallersList = receptionists.map((r) => r.name);

      const parsedLeads: any[] = [];
      for (let i = 0; i < lines.length; i++) {
        const line = lines[i];
        if (i === 0 && (line.toLowerCase().includes('name') || line.toLowerCase().includes('mobile'))) {
          continue;
        }

        const parts = line.includes('\t') ? line.split('\t') : line.split(',');
        const name = parts[0]?.trim() || `Candidate #${i + 1}`;
        const mobile = parts[1]?.trim() || '9876543210';
        const location = parts[2]?.trim() || 'Chandigarh / Mohali';
        const course = parts[3]?.trim() || bulkDefaultCourse;
        const source = parts[4]?.trim() || bulkDefaultSource;
        const rawStatus = parts[5]?.trim() || 'New';
        const agent =
          bulkDefaultAgent === 'Auto Round-Robin Distribution' || !parts[6]?.trim()
            ? telecallersList[i % telecallersList.length]
            : parts[6].trim();
        const notes = parts[7]?.trim() || parts[6]?.trim() || `Batch imported lead (${source})`;

        parsedLeads.push({
          name,
          mobile,
          location,
          targetCourse: course,
          source,
          status: rawStatus,
          agent,
          notes,
        });
      }

      if (parsedLeads.length === 0) {
        showToast('No valid candidate rows detected.');
        setIsImportingBulk(false);
        return;
      }

      const res = await fetch('/api/admin/leads', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          bulk: true,
          leads: parsedLeads,
        }),
      });

      const data = await res.json();
      if (data.success) {
        showToast(`Imported ${parsedLeads.length} leads successfully! Distributed to counselors.`);
        setShowBulkLeadModal(false);
        setBulkLeadsText('');
        if (data.leads && Array.isArray(data.leads)) {
          setLeads(data.leads);
        } else {
          fetchLeads();
        }
        try {
          window.dispatchEvent(new Event('msi_leads_sync'));
        } catch (_) {}
      } else {
        showToast(data.message || 'Bulk import failed.');
      }
    } catch (err) {
      showToast('Network error during bulk lead import.');
    } finally {
      setIsImportingBulk(false);
    }
  };

  // 3c. Receptionist Staff Management Handlers
  const handleCreateReceptionist = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newReceptionistName.trim() || !newReceptionistPhone.trim()) {
      showToast('Please specify receptionist staff name and 10-digit mobile number.');
      return;
    }

    setIsSubmittingReceptionist(true);
    try {
      const assignedPass = newReceptionistPassword.trim() || 'Reception@MSI2026';
      const res = await fetch('/api/admin/receptionists', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: newReceptionistName.trim(),
          phone: newReceptionistPhone.trim(),
          email: newReceptionistEmail.trim(),
          password: assignedPass,
        }),
      });

      const data = await res.json();
      if (data.success) {
        setCreatedReceptionistCredentials({
          name: newReceptionistName.trim(),
          phone: newReceptionistPhone.trim(),
          email: newReceptionistEmail.trim(),
          pass: assignedPass,
        });
        showToast(`Receptionist ${newReceptionistName} account created!`);
        setShowAddReceptionistModal(false);
        setNewReceptionistName('');
        setNewReceptionistPhone('');
        setNewReceptionistEmail('');
        fetchReceptionists();
      } else {
        showToast(data.message || 'Failed to create receptionist.');
      }
    } catch (err) {
      showToast('Network error while saving receptionist.');
    } finally {
      setIsSubmittingReceptionist(false);
    }
  };

  const handleDeleteReceptionist = async () => {
    if (!receptionistToDelete) return;
    setIsDeletingReceptionist(true);
    try {
      const res = await fetch(`/api/admin/receptionists?id=${receptionistToDelete.id}`, {
        method: 'DELETE',
      });
      const data = await res.json();
      if (data.success) {
        showToast(`Receptionist ${receptionistToDelete.name} removed permanently from system.`);

        if (typeof window !== 'undefined' && 'BroadcastChannel' in window) {
          const bc = new BroadcastChannel('msi_sync_channel');
          bc.postMessage({
            type: 'RECEPTIONIST_DELETED',
            receptionistId: receptionistToDelete.id,
            receptionistPhone: receptionistToDelete.phone,
            receptionistEmail: receptionistToDelete.email,
            receptionistName: receptionistToDelete.name,
          });
          bc.close();
        }

        // Revoke active session if currently active receptionist is the one deleted
        if (typeof window !== 'undefined') {
          const activePhone = (localStorage.getItem('msi_active_staff_phone') || '').replace(/\D/g, '').slice(-10);
          const targetPhone = (receptionistToDelete.phone || '').replace(/\D/g, '').slice(-10);
          const activeId = localStorage.getItem('msi_active_staff_id');
          if ((activePhone && activePhone === targetPhone) || (activeId && activeId === receptionistToDelete.id)) {
            localStorage.removeItem('msi_reception_logged_in');
            localStorage.removeItem('msi_active_staff_id');
            localStorage.removeItem('msi_active_staff_name');
            localStorage.removeItem('msi_active_staff_phone');
            localStorage.removeItem('msi_active_staff_email');
          }
        }

        if (data.receptionists) {
          setReceptionists(data.receptionists);
        }
        setReceptionistToDelete(null);
        fetchReceptionists();
        try {
          window.dispatchEvent(new Event('storage'));
        } catch (_) {}
      } else {
        showToast(data.message || 'Could not delete receptionist.');
      }
    } catch (err) {
      showToast('Network error while deleting receptionist.');
    } finally {
      setIsDeletingReceptionist(false);
    }
  };

  // ── Marketing Staff Handlers ──────────────────────────────────────────────
  const handleCreateMarketingUser = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newMarketingName.trim() || !newMarketingPhone.trim() || !newMarketingPassword.trim()) {
      showToast('Please enter full name, mobile number, and password.');
      return;
    }

    const cleanPhone = newMarketingPhone.replace(/\D/g, '').slice(-10);
    if (cleanPhone.length !== 10) {
      showToast('Please enter a valid 10-digit mobile number.');
      return;
    }

    setIsSubmittingMarketing(true);
    try {
      const res = await fetch('/api/admin/marketing-users', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: newMarketingName.trim(),
          phone: cleanPhone,
          email: newMarketingEmail.trim().toLowerCase(),
          password: newMarketingPassword.trim(),
          designation: newMarketingDesignation.trim(),
        }),
      });

      const data = await res.json();
      if (data.success) {
        showToast(`Marketing account for ${newMarketingName} created successfully!`);
        setShowAddMarketingModal(false);
        setCreatedMarketingCredentials({
          name: newMarketingName.trim(),
          phone: cleanPhone,
          email: newMarketingEmail.trim(),
          pass: newMarketingPassword.trim(),
        });
        setNewMarketingName('');
        setNewMarketingPhone('');
        setNewMarketingEmail('');
        setNewMarketingPassword('Marketing@MSI2026');
        fetchMarketingUsers();
      } else {
        showToast(data.message || 'Failed to create marketing user.');
      }
    } catch (err) {
      showToast('Network error while creating marketing member.');
    } finally {
      setIsSubmittingMarketing(false);
    }
  };

  const handleDeleteMarketingUser = async () => {
    if (!marketingUserToDelete) return;
    setIsDeletingMarketing(true);
    try {
      const res = await fetch(`/api/admin/marketing-users?id=${encodeURIComponent(marketingUserToDelete.id)}`, {
        method: 'DELETE',
      });
      const data = await res.json();
      if (data.success) {
        showToast(`Marketing user ${marketingUserToDelete.name} removed successfully.`);
        setMarketingUsers((prev) => prev.filter((u) => u.id !== marketingUserToDelete.id));
        setMarketingUserToDelete(null);
        fetchMarketingUsers();
      } else {
        showToast(data.message || 'Failed to delete marketing staff.');
      }
    } catch (err) {
      showToast('Network error while deleting marketing staff.');
    } finally {
      setIsDeletingMarketing(false);
    }
  };

  const isAllMarketingSelected =
    marketingUsers.length > 0 &&
    marketingUsers.every((u) => selectedMarketingIds.includes(u.id));

  const toggleSelectAllMarketing = () => {
    if (isAllMarketingSelected) {
      setSelectedMarketingIds([]);
    } else {
      setSelectedMarketingIds(marketingUsers.map((u) => u.id));
    }
  };

  const toggleSelectMarketing = (id: string) => {
    setSelectedMarketingIds((prev) =>
      prev.includes(id) ? prev.filter((p) => p !== id) : [...prev, id]
    );
  };

  const handleBulkDeleteMarketing = async () => {
    if (selectedMarketingIds.length === 0) return;
    setIsBulkDeletingMarketing(true);

    setMarketingUsers((prev) => prev.filter((u) => !selectedMarketingIds.includes(u.id)));

    try {
      const res = await fetch('/api/admin/marketing-users', {
        method: 'DELETE',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ids: selectedMarketingIds }),
      });
      const data = await res.json();
      if (data.success) {
        showToast(`${selectedMarketingIds.length} marketing member(s) removed successfully.`);
      } else {
        showToast(data.message || 'Failed to delete marketing members.');
      }
      setSelectedMarketingIds([]);
      setShowBulkDeleteMarketingModal(false);
      fetchMarketingUsers();
    } catch (err) {
      showToast('Network error while deleting marketing members.');
      fetchMarketingUsers();
    } finally {
      setIsBulkDeletingMarketing(false);
    }
  };

  // Helper for image compression to keep base64 within Vercel body limits
  const compressImageFile = (file: File, maxWidth = 1600, quality = 0.85): Promise<string> => {
    return new Promise((resolve) => {
      const reader = new FileReader();
      reader.onload = (event) => {
        const raw = event.target?.result as string;
        if (!raw) return resolve('');
        if (typeof window === 'undefined') return resolve(raw);
        const img = new window.Image();
        img.onload = () => {
          const canvas = document.createElement('canvas');
          let width = img.width;
          let height = img.height;
          if (width > maxWidth) {
            height = Math.round((height * maxWidth) / width);
            width = maxWidth;
          }
          canvas.width = width;
          canvas.height = height;
          const ctx = canvas.getContext('2d');
          if (ctx) {
            ctx.drawImage(img, 0, 0, width, height);
            const dataUrl = canvas.toDataURL('image/webp', quality);
            resolve(dataUrl);
          } else {
            resolve(raw);
          }
        };
        img.onerror = () => resolve(raw);
        img.src = raw;
      };
      reader.readAsDataURL(file);
    });
  };

  // 4. Add Gallery Media (Direct File Upload & Instant Sync)
  const handleGalleryFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (!file.type.startsWith('image/')) {
      showToast('Please select a valid image file (PNG, JPG, WEBP).');
      return;
    }

    try {
      const compressed = await compressImageFile(file);
      if (compressed) {
        setNewGalleryImage(compressed);
      }
    } catch (_) {
      const reader = new FileReader();
      reader.onload = (event) => {
        const base64 = event.target?.result as string;
        if (base64) {
          setNewGalleryImage(base64);
        }
      };
      reader.readAsDataURL(file);
    }
  };

  // 4b. Edit Gallery Media File Change
  const handleEditGalleryFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (!file.type.startsWith('image/')) {
      showToast('Please select a valid image file (PNG, JPG, WEBP).');
      return;
    }

    try {
      const compressed = await compressImageFile(file);
      if (compressed) {
        setEditGalleryImage(compressed);
      }
    } catch (_) {
      const reader = new FileReader();
      reader.onload = (event) => {
        const base64 = event.target?.result as string;
        if (base64) {
          setEditGalleryImage(base64);
        }
      };
      reader.readAsDataURL(file);
    }
  };

  const handleOpenEditGallery = (item: GalleryItem) => {
    setGalleryToEdit(item);
    setEditGalleryTitle(item.title);
    setEditGalleryCategory(item.category);
    setEditGalleryImage(item.image);
    setEditGalleryTagline(item.tagline || 'Campus Excellence');
    setEditGalleryDesc(item.desc || '');
    setEditGallerySpan(item.span || 'normal');
  };

  const handleUpdateGallery = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!galleryToEdit || !editGalleryTitle.trim() || !editGalleryImage.trim()) {
      showToast('Please specify title and provide an image.');
      return;
    }

    setIsUpdatingGallery(true);
    try {
      const res = await fetch('/api/admin/gallery', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          id: galleryToEdit.id,
          title: editGalleryTitle.trim(),
          category: editGalleryCategory,
          image: editGalleryImage.trim(),
          tagline: editGalleryTagline.trim(),
          desc: editGalleryDesc.trim(),
          span: editGallerySpan,
        }),
      });

      const data = await res.json();
      if (data.success) {
        showToast('Gallery media updated successfully! Live on /gallery.');
        setGalleryToEdit(null);
        if (Array.isArray(data.items)) {
          setGalleryItems(data.items);
        } else {
          fetchGallery();
        }
        try {
          window.dispatchEvent(new Event('msi_gallery_sync'));
          window.dispatchEvent(new Event('storage'));
          if (typeof window !== 'undefined' && 'BroadcastChannel' in window) {
            const bc = new BroadcastChannel('msi_sync_channel');
            bc.postMessage({ type: 'GALLERY_UPDATED' });
            bc.close();
          }
        } catch (_) {}
      } else {
        showToast(data.message || 'Failed to update gallery media.');
      }
    } catch (err) {
      showToast('Network error while updating gallery media.');
    } finally {
      setIsUpdatingGallery(false);
    }
  };

  const handleCreateGallery = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newGalleryTitle.trim() || !newGalleryImage.trim()) {
      showToast('Please specify title and select/provide an image.');
      return;
    }

    setIsSubmittingGallery(true);
    try {
      const res = await fetch('/api/admin/gallery', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          title: newGalleryTitle.trim(),
          category: newGalleryCategory,
          image: newGalleryImage.trim(),
          tagline: newGalleryTagline.trim(),
          desc: newGalleryDesc.trim() || 'MSI Campus photographic facility record.',
        }),
      });

      const data = await res.json();
      if (data.success) {
        showToast('Media published! Public /gallery website updated instantly.');
        setShowAddGalleryModal(false);
        setNewGalleryTitle('');
        setNewGalleryDesc('');
        if (Array.isArray(data.items)) {
          setGalleryItems(data.items);
        } else {
          fetchGallery();
        }
        try {
          window.dispatchEvent(new Event('msi_gallery_sync'));
          window.dispatchEvent(new Event('storage'));
          if (typeof window !== 'undefined' && 'BroadcastChannel' in window) {
            const bc = new BroadcastChannel('msi_sync_channel');
            bc.postMessage({ type: 'GALLERY_UPDATED' });
            bc.close();
          }
        } catch (_) {}
      } else {
        showToast(data.message || 'Failed to upload gallery media.');
      }
    } catch (err) {
      showToast('Network error while saving gallery media.');
    } finally {
      setIsSubmittingGallery(false);
    }
  };

  // 5. Delete Gallery Media
  const handleDeleteGallery = async () => {
    if (!galleryToDelete) return;
    try {
      const res = await fetch(`/api/admin/gallery?id=${galleryToDelete.id}`, {
        method: 'DELETE',
      });
      const data = await res.json();
      if (data.success) {
        showToast('Media removed from website gallery.');
        setGalleryToDelete(null);
        if (Array.isArray(data.items)) {
          setGalleryItems(data.items);
        } else {
          fetchGallery();
        }
        try {
          window.dispatchEvent(new Event('msi_gallery_sync'));
          window.dispatchEvent(new Event('storage'));
          if (typeof window !== 'undefined' && 'BroadcastChannel' in window) {
            const bc = new BroadcastChannel('msi_sync_channel');
            bc.postMessage({ type: 'GALLERY_UPDATED' });
            bc.close();
          }
        } catch (_) {}
      } else {
        showToast(data.message || 'Failed to delete gallery item.');
      }
    } catch (err) {
      showToast('Network error while deleting gallery media.');
    }
  };

  // 6. Teacher Approval & Assignment
  const handleApproveTeacher = (teacherId: string) => {
    const updated = approveTeacherAction(teacherId);
    setTeachers(updated);
    showToast('Faculty member approved! Account is now active.');
  };

  const handleRejectTeacher = (teacherId: string) => {
    const updated = rejectTeacherAction(teacherId, 'Document verification pending by Dean of Academic Affairs.');
    setTeachers(updated);
    showToast('Faculty status marked as rejected.');
  };

  const handleSaveCourseAssignments = async () => {
    if (!assigningTeacher) return;
    const updated = assignCoursesToTeacherAction(assigningTeacher.id, teacherSelectedCourseIds);
    setTeachers(updated);
    const updatedCourses = getStoredCourses();
    setCourses(updatedCourses);

    const updatedTeacher = updated.find((t) => t.id === assigningTeacher.id);
    if (updatedTeacher) {
      try {
        await fetch('/api/admin/faculty', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(updatedTeacher),
        });
      } catch (err) {
        console.warn('Failed to persist faculty course assignments to server disk:', err);
      }
    }

    // Also persist each updated course to disk so it has instructor assigned
    const assignedCoursesList = updatedCourses.filter((c) => teacherSelectedCourseIds.includes(c.id));
    for (const c of assignedCoursesList) {
      try {
        fetch('/api/courses', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(c),
        }).catch(() => {});
      } catch (_) {}
    }

    if (typeof window !== 'undefined' && 'BroadcastChannel' in window) {
      const bc = new BroadcastChannel('msi_sync_channel');
      bc.postMessage({
        type: 'COURSE_ASSIGNED',
        teacherId: assigningTeacher.id,
        teacherEmail: assigningTeacher.email,
        teacherName: assigningTeacher.name,
        assignedCourseIds: teacherSelectedCourseIds,
      });
      bc.close();
    }
    window.dispatchEvent(new Event('msi_courses_sync'));
    window.dispatchEvent(new Event('storage'));

    setAssigningTeacher(null);
    showToast(`Courses assigned to ${assigningTeacher.name} successfully.`);
  };

  const handleCreateTeacher = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTeacherName.trim() || !newTeacherEmail.trim()) {
      showToast('Please provide faculty name and email.');
      return;
    }

    const tempPassword = newTeacherPassword.trim() || 'MSI@Faculty2026';
    const cleanEmail = newTeacherEmail.trim().toLowerCase();
    const cleanPhone = newTeacherPhone.trim() || '+91 98000 00000';

    setIsSubmittingTeacher(true);
    try {
      // 1. Persist to server disk data/teachers.json
      const res = await fetch('/api/admin/faculty', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: newTeacherName.trim(),
          email: cleanEmail,
          phone: cleanPhone,
          specialization: newTeacherSpecialization.trim() || 'Constitutional Law & Jurisprudence',
          experienceYears: Number(newTeacherExp) || 8,
          password: tempPassword,
          temporaryPassword: tempPassword,
        }),
      });

      const data = await res.json();
      if (data.success && data.teacher) {
        unmarkTeacherDeletedLocally(data.teacher.id, data.teacher.email, data.teacher.phone);
        const current = getStoredTeachers();
        const updated = [
          data.teacher,
          ...current.filter((t) => t.id !== data.teacher.id && t.email.toLowerCase() !== cleanEmail),
        ];
        saveStoredTeachers(updated, false);
        setTeachers(updated);
        setShowAddTeacherModal(false);
        setNewTeacherName('');
        setNewTeacherEmail('');
        setNewTeacherPhone('');
        setCreatedFacultyCredentials({
          name: data.teacher.name,
          email: data.teacher.email,
          phone: data.teacher.phone,
          specialization: data.teacher.specialization,
          pass: tempPassword,
        });

        if (typeof window !== 'undefined' && 'BroadcastChannel' in window) {
          const bc = new BroadcastChannel('msi_sync_channel');
          bc.postMessage({ type: 'FACULTY_CREATED', teacherId: data.teacher.id });
          bc.close();
        }

        showToast(`Faculty member ${data.teacher.name} created! Authorized for immediate login.`);
      } else {
        showToast(data.message || 'Error saving faculty member.');
      }
    } catch (err) {
      showToast('Error saving faculty member.');
    } finally {
      setIsSubmittingTeacher(false);
    }
  };

  const handleDeleteTeacher = async () => {
    if (!teacherToDelete) return;
    const target = teacherToDelete;
    const targetId = target.id;
    const targetEmail = (target.email || '').trim().toLowerCase();
    const targetName = target.name;
    const targetPhone = target.phone || '';

    // 1. Optimistic removal: IMMEDIATELY filter out only the target teacher from state
    setTeachers((prev) =>
      prev.filter((t) => {
        const tId = t.id;
        const tEmail = (t.email || '').trim().toLowerCase();
        if (targetId && tId === targetId) return false;
        if (targetEmail && tEmail === targetEmail) return false;
        return true;
      })
    );
    setTeacherToDelete(null);
    setIsDeletingTeacher(true);

    try {
      const idParam = encodeURIComponent(targetId || '');
      const emailParam = encodeURIComponent(targetEmail || '');
      const res = await fetch(`/api/admin/faculty?id=${idParam}&email=${emailParam}`, {
        method: 'DELETE',
      });
      const data = await res.json();

      markTeacherDeletedLocally(targetId, targetEmail, targetPhone);
      const remaining = deleteTeacherAction(targetId, targetEmail, targetPhone);

      if (data.success) {
        if (Array.isArray(data.teachers) && data.teachers.length > 0) {
          setTeachers(data.teachers);
          saveStoredTeachers(data.teachers, false);
        } else {
          setTeachers(remaining);
          saveStoredTeachers(remaining, false);
        }

        if (typeof window !== 'undefined' && 'BroadcastChannel' in window) {
          const bc = new BroadcastChannel('msi_sync_channel');
          bc.postMessage({
            type: 'FACULTY_DELETED',
            teacherId: targetId,
            teacherEmail: targetEmail,
            teacherPhone: targetPhone,
            teacherName: targetName,
          });
          bc.close();
        }

        showToast(`Faculty member (${targetName}) permanently removed and session revoked.`);
      } else {
        showToast(data.message || 'Failed to delete faculty member.');
        fetchFaculty();
      }
    } catch (err) {
      showToast('Network error while deleting faculty member.');
      fetchFaculty();
    } finally {
      setIsDeletingTeacher(false);
    }
  };

  // 7. Create Course & Assign Faculty (LMS)
  const handleCreateCourse = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newCourseTitle.trim()) {
      showToast('Please provide course program title.');
      return;
    }

    setIsSubmittingCourse(true);
    try {
      const assignedFaculty =
        teachers.find((t) => t.id === newCourseTeacherId) || teachers[0] || {
          id: 'fac-01',
          name: 'Dr. Ekta Gahlawat',
          designation: 'Professor of Law & Constitutional Jurist',
          avatarUrl: '/images/faculty/faculty-1.webp',
        };

      const courseId = `crs-msi-${Date.now().toString().slice(-6)}`;
      const slug = newCourseTitle.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '');
      const newCourse: MSICourse = {
        id: courseId,
        slug,
        title: newCourseTitle.trim(),
        headline: newCourseHeadline.trim() || 'Comprehensive Curriculum & Judicial Practice',
        description: newCourseDesc.trim() || 'Official curriculum accredited by MSI Group of Institutes.',
        category: newCourseCategory,
        department: 'law',
        badge: 'Hot & New',
        rating: 5.0,
        reviewCount: 1,
        totalDuration: '40 hours',
        totalLectures: 1,
        level: newCourseLevel,
        thumbnail: newCourseThumbnail.trim() || '/images/courses/clat.jpg',
        price: Number(newCoursePrice) || 4999,
        originalPrice: Number(newCourseOriginalPrice) || 14999,
        isFreeForMsiStudents: true,
        instructorId: assignedFaculty.id,
        instructorName: assignedFaculty.name,
        instructorTitle: assignedFaculty.designation,
        instructorAvatar: assignedFaculty.avatarUrl,
        whatYouWillLearn: [
          'Mastery over ratio decidendi and obiter dicta distinctions',
          'Timed answer drafting drills and Bare Act interpretations',
          'Live judicial mentoring and doubt clearing',
        ],
        requirements: ['Dedication to daily legal study drills', 'No prior legal diploma required'],
        pdfUrl: newCoursePdfUrl.trim() || undefined,
        pdfOriginalName: newCoursePdfName.trim() || undefined,
        mockTestPdfs: newCoursePdfUrl.trim()
          ? [
              {
                title: newCoursePdfName.trim() || `${newCourseTitle.trim()} - Mock Test & Answers`,
                pdfUrl: newCoursePdfUrl.trim(),
                size: newCoursePdfSize || 'Official PDF',
                uploadedAt: new Date().toISOString(),
              },
            ]
          : undefined,
        sections: [
          {
            id: `sec-${Date.now()}-1`,
            title: 'Module 1: Mock Test Papers & Curriculum Overview',
            duration: '3 hours',
            lectures: [
              {
                id: `lec-${Date.now()}-1`,
                title: newCourseLectureTitle.trim() || `${newCourseTitle.trim()} - Mock Test Paper & Guidelines`,
                duration: '45 mins',
                durationSeconds: 2700,
                videoUrl: newCourseLectureVideo.trim() || 'https://vz-389201.b-cdn.net/sample.mp4',
                preview: true,
                summary: 'Initial recorded foundational orientation lecture for registered scholars.',
                resources: newCoursePdfUrl.trim()
                  ? [
                      {
                        title: newCoursePdfName.trim() || `${newCourseTitle.trim()} - Mock Test Paper (PDF)`,
                        type: 'pdf',
                        size: newCoursePdfSize || 'Official PDF',
                        downloadUrl: newCoursePdfUrl.trim(),
                      },
                    ]
                  : [
                      {
                        title: 'Official Lecture Handout & Landmark Briefs',
                        type: 'pdf',
                        size: '2.4 MB',
                        downloadUrl: '#',
                      },
                    ],
              },
            ],
          },
        ],
        updatedDate: new Date().toLocaleDateString('en-US', { month: 'short', year: 'numeric' }),
        language: 'English & Bilingual Legal Notes',
        isPublished: true,
        showOnHomeScreenPopup: newCourseShowOnHomePopup,
      };

      // Unmark local deletions for this id/slug
      unmarkCourseDeletedLocally(courseId);
      unmarkCourseDeletedLocally(slug);

      // 1. Persist to server disk data/courses.json
      const res = await fetch('/api/courses', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(newCourse),
      });

      const data = await res.json();
      if (!data.success) {
        showToast(data.message || 'Error creating course on server disk.');
        return;
      }

      const serverCourses = data.courses || [newCourse, ...courses.filter((c) => c.id !== newCourse.id)];
      saveStoredCourses(serverCourses, false);
      setCourses(serverCourses);

      // 2. Auto-assign to faculty
      if (assignedFaculty) {
        const currentTeachers = getStoredTeachers();
        let targetUpdatedTeacher: TeacherApprovalRecord | null = null;
        const updatedTeachers = currentTeachers.map((t) => {
          if (t.id === assignedFaculty.id) {
            targetUpdatedTeacher = {
              ...t,
              assignedCourseIds: Array.from(new Set([...(t.assignedCourseIds || []), courseId])),
            };
            return targetUpdatedTeacher;
          }
          return t;
        });
        saveStoredTeachers(updatedTeachers, false);
        setTeachers(updatedTeachers);

        if (targetUpdatedTeacher) {
          try {
            await fetch('/api/admin/faculty', {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify(targetUpdatedTeacher),
            });
          } catch (err) {
            console.warn('Failed to sync faculty to server disk:', err);
          }
        }
      }

      setShowAddCourseModal(false);
      setNewCourseTitle('');
      setNewCourseHeadline('');
      setNewCourseDesc('');
      setNewCourseThumbnail('https://images.unsplash.com/photo-1589829545856-d10d557cf95f?auto=format&fit=crop&w=1200&q=80');
      setNewCourseThumbnailPreview(null);
      setNewCoursePdfUrl('');
      setNewCoursePdfName('');
      setNewCoursePdfSize('');
      setNewCourseShowOnHomePopup(false);

      if (typeof window !== 'undefined' && 'BroadcastChannel' in window) {
        const bc = new BroadcastChannel('msi_sync_channel');
        bc.postMessage({ type: 'COURSE_PUBLISHED', courseId: newCourse.id });
        bc.postMessage({ type: 'COURSE_CREATED', courseId: newCourse.id });
        bc.close();
      }
      try {
        window.dispatchEvent(new Event('msi_courses_sync'));
        window.dispatchEvent(new Event('storage'));
      } catch (_) {}

      showToast(`Course "${newCourse.title}" published and assigned to ${assignedFaculty.name}!`);
    } catch (err) {
      showToast('Error creating course program.');
    } finally {
      setIsSubmittingCourse(false);
    }
  };

  // Helper: PDF Upload Handler for Courses
  const handleUploadCoursePdf = async (file: File, isEdit: boolean) => {
    if (!file) return;
    if (!file.name.toLowerCase().endsWith('.pdf') && file.type !== 'application/pdf') {
      showToast('Please upload a valid PDF document (.pdf)');
      return;
    }
    if (isEdit) setIsUploadingEditPdf(true);
    else setIsUploadingNewPdf(true);

    try {
      const formData = new FormData();
      formData.append('file', file);
      formData.append('fileName', file.name);

      const res = await fetch('/api/lms/upload-pdf', {
        method: 'POST',
        body: formData,
      });
      const data = await res.json();
      if (data.success && data.pdfPath) {
        const formattedSize =
          file.size > 1024 * 1024
            ? `${(file.size / (1024 * 1024)).toFixed(1)} MB`
            : `${Math.round(file.size / 1024)} KB`;
        if (isEdit) {
          setEditCoursePdfUrl(data.pdfPath);
          setEditCoursePdfName(file.name);
          setEditCoursePdfSize(formattedSize);
        } else {
          setNewCoursePdfUrl(data.pdfPath);
          setNewCoursePdfName(file.name);
          setNewCoursePdfSize(formattedSize);
        }
        showToast(`✓ PDF "${file.name}" uploaded & attached successfully!`);
      } else {
        showToast(data.message || 'Failed to upload PDF.');
      }
    } catch (err: any) {
      showToast('Error uploading PDF file.');
    } finally {
      if (isEdit) setIsUploadingEditPdf(false);
      else setIsUploadingNewPdf(false);
    }
  };

  // 7b. Open Edit Course
  const handleOpenEditCourse = (crs: MSICourse) => {
    setCourseToEdit(crs);
    setEditCourseTitle(crs.title || '');
    setEditCourseHeadline(crs.headline || '');
    setEditCourseCategory(crs.category || 'Judiciary');
    setEditCourseLevel(crs.level || 'All Levels');
    setEditCoursePrice(String(crs.price || 4999));
    setEditCourseOriginalPrice(String(crs.originalPrice || 14999));
    setEditCourseTeacherId(crs.instructorId || (teachers[0]?.id || ''));
    setEditCourseDesc(crs.description || '');
    setEditCourseThumbnail(crs.thumbnail || '');
    setEditCourseBadge(crs.badge || 'Hot & New');

    const existingPdfUrl =
      crs.pdfUrl ||
      crs.sections?.[0]?.lectures?.[0]?.resources?.find((r) => r.downloadUrl && r.downloadUrl !== '#')?.downloadUrl ||
      '';
    const existingPdfName =
      crs.pdfOriginalName ||
      (crs.pdfUrl ? crs.pdfUrl.split('/').pop() || 'Mock_Test.pdf' : existingPdfUrl ? 'Mock_Test_Paper.pdf' : '');
    setEditCoursePdfUrl(existingPdfUrl);
    setEditCoursePdfName(existingPdfName);
    setEditCoursePdfSize(existingPdfUrl ? 'Official PDF' : '');
    setEditCourseShowOnHomePopup(crs.showOnHomeScreenPopup === true);
  };

  // 7c. Submit Course Update
  const handleUpdateCourse = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!courseToEdit || !editCourseTitle.trim()) {
      showToast('Course title is required.');
      return;
    }
    setIsSubmittingEditCourse(true);
    try {
      const assignedTeacher = teachers.find((t) => t.id === editCourseTeacherId) || {
        id: courseToEdit.instructorId,
        name: courseToEdit.instructorName,
        designation: courseToEdit.instructorTitle,
        avatarUrl: courseToEdit.instructorAvatar,
      };

      const updatedCourse: MSICourse = {
        ...courseToEdit,
        title: editCourseTitle.trim(),
        headline: editCourseHeadline.trim() || courseToEdit.headline,
        category: editCourseCategory,
        level: editCourseLevel,
        price: Number(editCoursePrice) || courseToEdit.price,
        originalPrice: Number(editCourseOriginalPrice) || courseToEdit.originalPrice,
        description: editCourseDesc.trim() || courseToEdit.description,
        thumbnail: editCourseThumbnail.trim() || courseToEdit.thumbnail,
        badge: (editCourseBadge as any) || undefined,
        instructorId: assignedTeacher.id,
        instructorName: assignedTeacher.name,
        instructorTitle: assignedTeacher.designation || 'Professor of Law',
        instructorAvatar: assignedTeacher.avatarUrl || '/images/avatars/avatar-1.webp',
        updatedDate: new Date().toLocaleDateString('en-US', { month: 'short', year: 'numeric' }),
        showOnHomeScreenPopup: editCourseShowOnHomePopup,
        pdfUrl: editCoursePdfUrl.trim() || undefined,
        pdfOriginalName: editCoursePdfName.trim() || undefined,
        mockTestPdfs: editCoursePdfUrl.trim()
          ? [
              {
                title: editCoursePdfName.trim() || `${editCourseTitle.trim()} - Mock Test & Answers`,
                pdfUrl: editCoursePdfUrl.trim(),
                size: editCoursePdfSize || 'Official PDF',
                uploadedAt: new Date().toISOString(),
              },
            ]
          : courseToEdit.mockTestPdfs || undefined,
        sections: (() => {
          const secs = courseToEdit.sections ? [...courseToEdit.sections] : [];
          if (editCoursePdfUrl.trim()) {
            if (secs.length === 0) {
              secs.push({
                id: `sec-${Date.now()}-1`,
                title: 'Module 1: Mock Test Papers & Curriculum Overview',
                duration: '3 hours',
                lectures: [
                  {
                    id: `lec-${Date.now()}-1`,
                    title: `${editCourseTitle.trim()} - Mock Test Paper & Guidelines`,
                    duration: '45 mins',
                    durationSeconds: 2700,
                    videoUrl: 'https://vz-389201.b-cdn.net/sample.mp4',
                    preview: true,
                    summary: 'Comprehensive mock test paper and evaluation guidelines for enrolled candidates.',
                    resources: [
                      {
                        title: editCoursePdfName.trim() || `${editCourseTitle.trim()} - Mock Test Paper (PDF)`,
                        type: 'pdf',
                        size: editCoursePdfSize || 'Official PDF',
                        downloadUrl: editCoursePdfUrl.trim(),
                      },
                    ],
                  },
                ],
              });
            } else if (secs[0]?.lectures?.[0]) {
              const existingRes =
                secs[0].lectures[0].resources?.filter(
                  (r) => r.downloadUrl !== editCoursePdfUrl.trim() && r.downloadUrl !== '#'
                ) || [];
              secs[0].lectures[0].resources = [
                {
                  title: editCoursePdfName.trim() || `${editCourseTitle.trim()} - Mock Test Paper (PDF)`,
                  type: 'pdf',
                  size: editCoursePdfSize || 'Official PDF',
                  downloadUrl: editCoursePdfUrl.trim(),
                },
                ...existingRes,
              ];
            }
          }
          return secs;
        })(),
      };

      // 1. Persist to API
      const res = await fetch('/api/courses', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(updatedCourse),
      });
      const data = await res.json();
      if (!data.success) {
        showToast(data.message || 'Error updating course.');
        return;
      }

      // 2. Update local storage & state
      const currentCourses = getStoredCourses();
      const updatedList = (data.courses || currentCourses).map((c: MSICourse) => (c.id === updatedCourse.id ? updatedCourse : c));
      saveStoredCourses(updatedList, false);
      setCourses(updatedList);

      if (typeof window !== 'undefined' && 'BroadcastChannel' in window) {
        const bc = new BroadcastChannel('msi_sync_channel');
        bc.postMessage({ type: 'COURSE_PUBLISHED', courseId: updatedCourse.id });
        bc.close();
      }
      try {
        window.dispatchEvent(new Event('msi_courses_sync'));
        window.dispatchEvent(new Event('storage'));
      } catch (_) {}

      setCourseToEdit(null);
      showToast(`Course "${updatedCourse.title}" updated successfully.`);
    } catch (err) {
      showToast('Error updating course.');
    } finally {
      setIsSubmittingEditCourse(false);
    }
  };

  // 7d. Open Edit Faculty
  const handleOpenEditFaculty = (tc: TeacherApprovalRecord) => {
    setFacultyToEdit(tc);
    setEditFacultyName(tc.name || '');
    setEditFacultyEmail(tc.email || '');
    setEditFacultyPhone(tc.phone || '');
    setEditFacultySpecialization(tc.specialization || '');
    setEditFacultyDesignation(tc.designation || 'Professor of Law & Faculty Jurist');
    setEditFacultyDepartment(tc.department || 'School of Law & Judicial Studies');
    setEditFacultyExp(String(tc.experienceYears || 8));
    setEditFacultyPassword(tc.password || tc.temporaryPassword || 'Faculty@MSI2026');
  };

  // 7e. Submit Faculty Update
  const handleUpdateFaculty = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!facultyToEdit || !editFacultyName.trim() || !editFacultyEmail.trim()) {
      showToast('Faculty name and email are required.');
      return;
    }
    setIsSubmittingEditFaculty(true);
    try {
      const updatedData = {
        ...facultyToEdit,
        name: editFacultyName.trim(),
        email: editFacultyEmail.trim().toLowerCase(),
        phone: editFacultyPhone.trim() || facultyToEdit.phone,
        specialization: editFacultySpecialization.trim() || facultyToEdit.specialization,
        designation: editFacultyDesignation.trim() || facultyToEdit.designation,
        department: editFacultyDepartment.trim() || facultyToEdit.department,
        experienceYears: Number(editFacultyExp) || facultyToEdit.experienceYears,
        password: editFacultyPassword.trim() || facultyToEdit.password,
        temporaryPassword: editFacultyPassword.trim() || facultyToEdit.temporaryPassword,
      };

      const res = await fetch('/api/admin/faculty', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(updatedData),
      });
      const data = await res.json();
      if (data.success && data.teacher) {
        const currentTeachers = getStoredTeachers();
        const updatedList = currentTeachers.map((t) => (t.id === data.teacher.id ? data.teacher : t));
        saveStoredTeachers(updatedList, false);
        setTeachers(updatedList);
        setFacultyToEdit(null);
        showToast(`Faculty member "${data.teacher.name}" updated successfully.`);
        fetchFaculty();
      } else {
        showToast(data.message || 'Error updating faculty.');
      }
    } catch (err) {
      showToast('Error updating faculty member.');
    } finally {
      setIsSubmittingEditFaculty(false);
    }
  };

  // 7f. Open Edit Student
  const handleOpenEditStudent = (stu: RegisteredStudent) => {
    setStudentToEdit(stu);
    setEditStudentName(stu.name || '');
    setEditStudentPhone(stu.phone || '');
    setEditStudentStream(stu.stream || 'PCS-J Punjab Judicial Services');
    setEditStudentEmail(stu.email || '');
    setEditStudentPassword(stu.password || 'Student@MSI2026');
    const tFee = stu.totalFee ?? 0;
    const pFee = stu.paidFee ?? 0;
    const dFee = stu.dueFee ?? Math.max(0, tFee - pFee);
    setEditStudentTotalFee(String(tFee));
    setEditStudentPaidFee(String(pFee));
    setEditStudentDueFee(String(dFee));
    setEditStudentNextDueDate(stu.nextDueDate || '');
  };

  // 7g. Submit Student Update
  const handleUpdateStudent = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!studentToEdit || !editStudentName.trim() || !editStudentPhone.trim()) {
      showToast('Student name and mobile number are required.');
      return;
    }
    setIsSubmittingEditStudent(true);
    try {
      const totalNum = Number(editStudentTotalFee) || 0;
      const paidNum = Number(editStudentPaidFee) || 0;
      const dueNum = Number(editStudentDueFee) || Math.max(0, totalNum - paidNum);

      const res = await fetch('/api/admin/students', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          id: studentToEdit.id,
          phone: studentToEdit.phone,
          updates: {
            name: editStudentName.trim(),
            stream: editStudentStream.trim(),
            email: editStudentEmail.trim(),
            password: editStudentPassword.trim() || 'Student@MSI2026',
            totalFee: totalNum,
            paidFee: paidNum,
            dueFee: dueNum,
            nextDueDate: editStudentNextDueDate || '',
            profile: {
              name: editStudentName.trim(),
              courseTitle: editStudentStream.trim(),
              email: editStudentEmail.trim(),
              totalFee: totalNum,
              paidFee: paidNum,
              dueFee: dueNum,
              nextDueDate: editStudentNextDueDate || '',
            },
          },
        }),
      });
      const data = await res.json();
      if (data.success) {
        showToast(`Student "${editStudentName}" updated successfully.`);
        if (data.students && Array.isArray(data.students)) {
          setStudents(data.students);
        } else if (data.student) {
          setStudents((prev) =>
            prev.map((s) =>
              s.id === studentToEdit.id || (s.phone && s.phone.replace(/\D/g, '').slice(-10) === studentToEdit.phone.replace(/\D/g, '').slice(-10))
                ? { ...s, ...data.student }
                : s
            )
          );
        }
        setStudentToEdit(null);
        fetchStudents();
        try {
          window.dispatchEvent(new Event('storage'));
        } catch (_) {}
      } else {
        showToast(data.message || 'Error updating student.');
      }
    } catch (err) {
      showToast('Network error while updating student.');
    } finally {
      setIsSubmittingEditStudent(false);
    }
  };

  // 7h. Open Edit Receptionist
  const handleOpenEditReceptionist = (rec: ReceptionistRecord) => {
    setReceptionistToEdit(rec);
    setEditReceptionistName(rec.name || '');
    setEditReceptionistPhone(rec.phone || '');
    setEditReceptionistEmail(rec.email || '');
    setEditReceptionistPassword(rec.password || 'Harshit@reception');
  };

  // 7i. Submit Receptionist Update
  const handleUpdateReceptionist = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!receptionistToEdit || !editReceptionistName.trim() || !editReceptionistPhone.trim()) {
      showToast('Receptionist name and mobile number are required.');
      return;
    }
    setIsSubmittingEditReceptionist(true);
    try {
      const res = await fetch('/api/admin/receptionists', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          id: receptionistToEdit.id,
          name: editReceptionistName.trim(),
          phone: editReceptionistPhone.trim(),
          email: editReceptionistEmail.trim(),
          password: editReceptionistPassword.trim(),
        }),
      });
      const data = await res.json();
      if (data.success) {
        showToast(`Receptionist "${editReceptionistName}" updated successfully.`);
        setReceptionistToEdit(null);
        fetchReceptionists();
      } else {
        showToast(data.message || 'Error updating receptionist.');
      }
    } catch (err) {
      showToast('Network error while updating receptionist.');
    } finally {
      setIsSubmittingEditReceptionist(false);
    }
  };

  // 7j. Submit Collected Fee Payment
  const handleRecordFeePayment = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!studentForCollectFee || !collectFeeAmount || Number(collectFeeAmount) <= 0) {
      showToast('Please specify a valid payment amount.');
      return;
    }

    const payAmt = Number(collectFeeAmount);
    setIsSubmittingCollectFee(true);

    try {
      const cleanPhone = (studentForCollectFee.phone || '').replace(/\D/g, '').slice(-10);
      const currentTotal = studentForCollectFee.totalFee ?? payAmt;
      const currentPaid = (studentForCollectFee.paidFee ?? 0) + payAmt;
      const currentDue = Math.max(0, currentTotal - currentPaid);

      // 1. Update Student Ledger in database
      const stuRes = await fetch('/api/admin/students', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          phone: cleanPhone,
          updates: {
            totalFee: currentTotal,
            paidFee: currentPaid,
            dueFee: currentDue,
          },
        }),
      });

      // 2. Record Transaction in Ledger
      const invoiceNo = `INV-MSI-2026-${Math.floor(1000 + Math.random() * 9000)}`;
      const now = new Date();
      const timeStr = now.toLocaleDateString('en-IN', {
        day: '2-digit',
        month: 'short',
        year: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
        hour12: true,
      });

      const txnRes = await fetch('/api/admin/transactions', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          studentName: studentForCollectFee.name,
          studentPhone: `+91 ${cleanPhone.slice(0, 5)} ${cleanPhone.slice(5)}`,
          courseId: 'fee-settlement',
          courseTitle: studentForCollectFee.stream || 'Institutional Fee Settlement',
          amount: payAmt,
          paymentMethod: `Direct Cash / ${collectFeePaymentMethod}`,
          orderId: `rec_${Date.now().toString().slice(-8)}`,
          status: 'captured',
          receiptNumber: invoiceNo,
          timestamp: timeStr,
        }),
      });

      const txnData = await txnRes.json();
      showToast(`Fee payment of ₹${payAmt.toLocaleString('en-IN')} recorded for ${studentForCollectFee.name}!`);
      
      const newTxnObj = txnData.transaction || {
        id: `#TXN-${Date.now().toString().slice(-5)}`,
        studentName: studentForCollectFee.name,
        studentPhone: `+91 ${cleanPhone.slice(0, 5)} ${cleanPhone.slice(5)}`,
        courseTitle: studentForCollectFee.stream || 'Institutional Fee Settlement',
        amount: payAmt,
        paymentMethod: `Direct Cash / ${collectFeePaymentMethod}`,
        status: 'captured',
        receiptNumber: invoiceNo,
        timestamp: timeStr,
      };

      setStudentForCollectFee(null);
      setCollectFeeAmount('');
      fetchStudents();
      fetchTransactions();

      // Open authentic non-editable receipt immediately
      setSelectedTxnForReceipt(newTxnObj as any);
    } catch (err) {
      showToast('Network error while recording fee payment.');
    } finally {
      setIsSubmittingCollectFee(false);
    }
  };

  // 8. Add Lecture to existing Course
  const handleAddLectureToCourse = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedCourseForLecture || !newLectureTitle.trim()) {
      showToast('Please specify lecture title.');
      return;
    }

    setIsSubmittingLecture(true);
    try {
      const currentCourses = getStoredCourses();
      let updatedTargetCourse: MSICourse | null = null;
      const updatedCourses = currentCourses.map((crs) => {
        if (crs.id === selectedCourseForLecture.id) {
          const sections =
            crs.sections && crs.sections.length > 0
              ? [...crs.sections]
              : [
                  {
                    id: `sec-${Date.now()}`,
                    title: 'Module 1: Core Curriculum & Recorded Lectures',
                    duration: '2 hours',
                    lectures: [],
                  },
                ];

          const newLec: MSILecture = {
            id: `lec-${Date.now()}`,
            title: newLectureTitle.trim(),
            duration: newLectureDuration.trim() || '45 mins',
            durationSeconds: 2700,
            videoUrl: newLectureVideoUrl.trim() || 'https://vz-389201.b-cdn.net/sample.mp4',
            preview: false,
            summary: newLectureSummary.trim() || 'Classroom recording with case law analysis.',
            resources: [
              {
                title: `${newLectureTitle.trim()} Notes & Bare Act Handout`,
                type: 'pdf',
                size: '1.8 MB',
                downloadUrl: '#',
              },
            ],
          };

          sections[0].lectures.push(newLec);
          const totalLecs = sections.reduce((acc, s) => acc + s.lectures.length, 0);

          updatedTargetCourse = {
            ...crs,
            sections,
            totalLectures: totalLecs,
            updatedDate: new Date().toLocaleDateString('en-US', { month: 'short', year: 'numeric' }),
          };
          return updatedTargetCourse;
        }
        return crs;
      });

      if (updatedTargetCourse) {
        try {
          await fetch('/api/courses', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(updatedTargetCourse),
          });
        } catch (err) {
          console.warn('Failed to sync added lecture to server disk:', err);
        }
      }

      saveStoredCourses(updatedCourses, false);
      setCourses(updatedCourses);

      if (typeof window !== 'undefined' && 'BroadcastChannel' in window) {
        const bc = new BroadcastChannel('msi_sync_channel');
        bc.postMessage({ type: 'COURSE_PUBLISHED', courseId: selectedCourseForLecture.id });
        bc.close();
      }
      try {
        window.dispatchEvent(new Event('msi_courses_sync'));
        window.dispatchEvent(new Event('storage'));
      } catch (_) {}

      setSelectedCourseForLecture(null);
      setNewLectureTitle('');
      setNewLectureVideoUrl('');
      setNewLectureSummary('');
      showToast(`Recorded lecture added to ${selectedCourseForLecture.title}!`);
    } catch (err) {
      showToast('Error adding recorded lecture.');
    } finally {
      setIsSubmittingLecture(false);
    }
  };

  // 8b. Assign Faculty to Course
  const handleAssignCourseToFaculty = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedCourseForFacultyAssign) return;

    const identifier = assignFacultyCustomName.trim() || assignFacultyTargetTeacherId;
    if (!identifier) {
      showToast('Please select or specify a faculty member.');
      return;
    }

    setIsSubmittingFacultyAssign(true);
    try {
      const res = assignCourseToFacultyAction(
        selectedCourseForFacultyAssign.id,
        identifier,
        assignFacultyAutoEnroll
      );

      if (res) {
        saveStoredCourses(getStoredCourses(), false);
        saveStoredTeachers(getStoredTeachers(), false);
        setCourses(getStoredCourses());
        setTeachers(getStoredTeachers());

        // Sync updated course & faculty to server disk
        const assignedCourse =
          res.updatedCourses.find((c) => c.id === selectedCourseForFacultyAssign.id) ||
          selectedCourseForFacultyAssign;

        try {
          await fetch('/api/courses', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(assignedCourse),
          });

          await fetch('/api/admin/faculty', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(res.teacher),
          });

          if (typeof window !== 'undefined' && 'BroadcastChannel' in window) {
            const bc = new BroadcastChannel('msi_sync_channel');
            bc.postMessage({ type: 'COURSE_ASSIGNED', courseId: assignedCourse.id, teacherId: res.teacher.id });
            bc.close();
          }
          window.dispatchEvent(new Event('msi_courses_sync'));
          window.dispatchEvent(new Event('storage'));
        } catch (_) {}

        showToast(
          `Course "${selectedCourseForFacultyAssign.title}" successfully assigned to ${res.teacher.name}! Enrolled students now have immediate access.`
        );
        setSelectedCourseForFacultyAssign(null);
        setAssignFacultyCustomName('');
      } else {
        showToast(`Faculty member "${identifier}" not found in roster.`);
      }
    } catch (err) {
      console.error(err);
      showToast('Error assigning course to faculty.');
    } finally {
      setIsSubmittingFacultyAssign(false);
    }
  };

  // 8c. Delete Course Program
  const handleDeleteCourse = async () => {
    if (!courseToDelete) return;
    setIsDeletingCourse(true);
    try {
      const res = await fetch(`/api/courses?id=${encodeURIComponent(courseToDelete.id)}`, {
        method: 'DELETE',
      });
      // Also cleanup enrollments for this course
      fetch(`/api/admin/enrollments?courseId=${encodeURIComponent(courseToDelete.id)}`, {
        method: 'DELETE',
      }).catch(() => {});

      const data = await res.json();
      if (data.success) {
        markCourseDeletedLocally(courseToDelete.id);
        if (courseToDelete.slug) markCourseDeletedLocally(courseToDelete.slug);
        const remaining = deleteCourseAction(courseToDelete.id);
        const finalCourses = data.courses || remaining;
        saveStoredCourses(finalCourses, false);
        setCourses(finalCourses);

        if (typeof window !== 'undefined' && 'BroadcastChannel' in window) {
          const bc = new BroadcastChannel('msi_sync_channel');
          bc.postMessage({
            type: 'COURSE_DELETED',
            courseId: courseToDelete.id,
            courseSlug: courseToDelete.slug,
          });
          bc.close();
        }
        try {
          window.dispatchEvent(new Event('msi_courses_sync'));
          window.dispatchEvent(new Event('storage'));
        } catch (_) {}

        showToast(`Course "${courseToDelete.title}" removed permanently from public website and server disk.`);
        setCourseToDelete(null);
      } else {
        showToast(data.message || 'Failed to delete course.');
      }
    } catch (err) {
      showToast('Network error while deleting course.');
    } finally {
      setIsDeletingCourse(false);
    }
  };


  // â”€â”€ Filtered Search Results â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
  const filteredStudents = useMemo(() => {
    if (!searchQuery.trim()) return students;
    const q = searchQuery.toLowerCase();
    return students.filter(
      (s) =>
        s.name.toLowerCase().includes(q) ||
        s.phone.includes(q) ||
        s.stream.toLowerCase().includes(q) ||
        (s.email && s.email.toLowerCase().includes(q))
    );
  }, [students, searchQuery]);

  const normalizeStatusSafe = (raw: any): 'New' | 'Follow-up' | 'Converted' | 'Dead' => {
    if (!raw) return 'New';
    const s = String(raw).trim().toLowerCase();

    // 1. Check Dead first
    if (
      s.includes('dead') ||
      s.includes('lost') ||
      s.includes('not interested') ||
      s.includes('no interest') ||
      s.includes('reject') ||
      s.includes('junk') ||
      s.includes('invalid') ||
      s.includes('closed') ||
      s.includes('drop') ||
      s.includes('wrong')
    ) {
      return 'Dead';
    }

    // 2. Check Converted next
    if (
      s.includes('convert') ||
      s.includes('enroll') ||
      s.includes('admit') ||
      s.includes('admission') ||
      s.includes('paid') ||
      s.includes('joined') ||
      s.includes('won') ||
      s.includes('success')
    ) {
      return 'Converted';
    }

    // 3. Check Follow-up
    if (
      s.includes('follow') ||
      s.includes('call') ||
      s.includes('interested') ||
      s.includes('pending') ||
      s.includes('pipeline') ||
      s.includes('wait')
    ) {
      return 'Follow-up';
    }

    return 'New';
  };

  const leadCounts = useMemo(() => {
    return {
      All: leads.length,
      New: leads.filter((l) => normalizeStatusSafe(l.status) === 'New').length,
      Converted: leads.filter((l) => normalizeStatusSafe(l.status) === 'Converted').length,
      Dead: leads.filter((l) => normalizeStatusSafe(l.status) === 'Dead').length,
      'Follow-up': leads.filter((l) => normalizeStatusSafe(l.status) === 'Follow-up').length,
    };
  }, [leads]);

  const filteredLeads = useMemo(() => {
    return leads.filter((l) => {
      if (leadStatusFilter !== 'All' && normalizeStatusSafe(l.status) !== leadStatusFilter) {
        return false;
      }
      const effectiveSearch = leadSearchInput.trim() || searchQuery.trim();
      if (effectiveSearch) {
        const q = effectiveSearch.toLowerCase();
        const nameMatch = l.name?.toLowerCase().includes(q);
        const mobileMatch = l.mobile?.includes(q);
        const emailMatch = (l as any).email?.toLowerCase().includes(q);
        const courseMatch = l.targetCourse?.toLowerCase().includes(q);
        const locMatch = l.location?.toLowerCase().includes(q);
        if (!nameMatch && !mobileMatch && !emailMatch && !courseMatch && !locMatch) {
          return false;
        }
      }
      if (leadDateFilter.trim()) {
        const rec = (l.receivedDate || '').toLowerCase();
        if (!rec.includes(leadDateFilter.trim().toLowerCase())) {
          return false;
        }
      }
      if (leadSourceFilter !== 'All') {
        if (l.source !== leadSourceFilter) {
          return false;
        }
      }
      return true;
    });
  }, [leads, leadStatusFilter, leadSearchInput, searchQuery, leadDateFilter, leadSourceFilter]);

  const totalLeadPages = Math.max(1, Math.ceil(filteredLeads.length / LEADS_PER_PAGE));
  const paginatedLeads = useMemo(() => {
    const start = (leadsPage - 1) * LEADS_PER_PAGE;
    return filteredLeads.slice(start, start + LEADS_PER_PAGE);
  }, [filteredLeads, leadsPage]);

  useEffect(() => {
    setLeadsPage(1);
  }, [leadStatusFilter, leadSearchInput, searchQuery, leadDateFilter, leadSourceFilter]);

  // ── 2a. Bulk Student Deletion Handlers ─────────────────────────────────────
  const isAllFilteredStudentsSelected =
    filteredStudents.length > 0 &&
    filteredStudents.every((stu) => selectedStudentPhones.includes(stu.phone || stu.id));

  const toggleSelectAllStudents = () => {
    if (isAllFilteredStudentsSelected) {
      setSelectedStudentPhones([]);
    } else {
      setSelectedStudentPhones(filteredStudents.map((stu) => stu.phone || stu.id));
    }
  };

  const toggleSelectStudent = (idOrPhone: string) => {
    setSelectedStudentPhones((prev) =>
      prev.includes(idOrPhone) ? prev.filter((p) => p !== idOrPhone) : [...prev, idOrPhone]
    );
  };

  const handleBulkDeleteStudents = async () => {
    if (selectedStudentPhones.length === 0) return;
    const countToDelete = selectedStudentPhones.length;
    setIsBulkDeletingStudents(true);

    const items = students
      .filter((s) => selectedStudentPhones.includes(s.phone) || selectedStudentPhones.includes(s.id))
      .map((s) => ({
        phone: (s.phone || '').replace(/\D/g, '').slice(-10),
        id: s.id,
        name: s.name,
      }));

    // Optimistic UI update
    setStudents((prev) =>
      prev.filter(
        (s) =>
          !selectedStudentPhones.includes(s.phone) &&
          !selectedStudentPhones.includes(s.id) &&
          !selectedStudentPhones.includes((s.phone || '').replace(/\D/g, '').slice(-10))
      )
    );

    try {
      const res = await fetch('/api/admin/students', {
        method: 'DELETE',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ items, phones: selectedStudentPhones }),
      });
      const data = await res.json();
      if (data.success) {
        showToast(`${countToDelete} student accounts permanently removed from system.`);
        if (data.students && Array.isArray(data.students)) {
          setStudents(data.students);
        }
        setSelectedStudentPhones([]);
        setShowBulkDeleteStudentsModal(false);
        fetchStudents();
      } else {
        showToast(data.message || 'Error executing bulk student deletion.');
        fetchStudents();
      }
    } catch (err) {
      showToast('Network error while performing bulk student deletion.');
      fetchStudents();
    } finally {
      setIsBulkDeletingStudents(false);
    }
  };

  // ── 2b. Leads Selection & Deletion Handlers ────────────────────────────────
  const isAllFilteredLeadsSelected =
    paginatedLeads.length > 0 &&
    paginatedLeads.every((ld) => selectedLeadIds.includes(ld.id));

  const toggleSelectAllLeads = () => {
    if (isAllFilteredLeadsSelected) {
      const pageIds = paginatedLeads.map((ld) => ld.id);
      setSelectedLeadIds((prev) => prev.filter((id) => !pageIds.includes(id)));
    } else {
      const pageIds = paginatedLeads.map((ld) => ld.id);
      setSelectedLeadIds((prev) => Array.from(new Set([...prev, ...pageIds])));
    }
  };

  const toggleSelectLead = (id: string) => {
    setSelectedLeadIds((prev) =>
      prev.includes(id) ? prev.filter((p) => p !== id) : [...prev, id]
    );
  };

  const handleDeleteLead = async (lead: Lead) => {
    try {
      setLeads((prev) => prev.filter((l) => l.id !== lead.id));
      setSelectedLeadIds((prev) => prev.filter((id) => id !== lead.id));
      setLeadToDelete(null);

      const res = await fetch(`/api/admin/leads?id=${encodeURIComponent(lead.id)}`, {
        method: 'DELETE',
      });
      const data = await res.json();
      if (data.success) {
        showToast(`Lead ${lead.name} removed from queue.`);
        if (data.leads && Array.isArray(data.leads)) {
          setLeads(data.leads);
        }
      } else {
        showToast(data.message || 'Failed to delete lead.');
        fetchLeads();
      }
    } catch (err) {
      showToast('Network error while deleting lead.');
      fetchLeads();
    }
  };

  const handleBulkDeleteLeads = async () => {
    if (selectedLeadIds.length === 0) return;
    const countToDelete = selectedLeadIds.length;
    const isAllTotalSelected = selectedLeadIds.length >= leads.length;
    setIsBulkDeletingLeads(true);

    // Optimistic UI update
    setLeads((prev) => prev.filter((l) => !selectedLeadIds.includes(l.id)));

    try {
      const res = await fetch('/api/admin/leads', {
        method: 'DELETE',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          all: isAllTotalSelected,
          ids: selectedLeadIds,
        }),
      });
      const data = await res.json();
      if (data.success) {
        showToast(`${countToDelete} leads removed successfully.`);
        if (data.leads && Array.isArray(data.leads)) {
          setLeads(data.leads);
        }
      } else {
        showToast(data.message || 'Failed to delete leads.');
        fetchLeads();
      }
      setSelectedLeadIds([]);
      setShowBulkDeleteLeadsModal(false);
    } catch (err) {
      showToast('Network error while deleting leads.');
      fetchLeads();
    } finally {
      setIsBulkDeletingLeads(false);
    }
  };

  // ── 2c. Receptionist Selection & Bulk Deletion Handlers ─────────────────────
  const allReceptionistItems = useMemo(() => {
    return [
      ...(seniorDeskRecord ? [seniorDeskRecord] : []),
      ...visibleReceptionists,
    ];
  }, [seniorDeskRecord, visibleReceptionists]);

  const isAllReceptionistsSelected =
    allReceptionistItems.length > 0 &&
    allReceptionistItems.every((r) => selectedReceptionistIds.includes(r.id));

  const toggleSelectAllReceptionists = () => {
    if (isAllReceptionistsSelected) {
      setSelectedReceptionistIds([]);
    } else {
      setSelectedReceptionistIds(allReceptionistItems.map((r) => r.id));
    }
  };

  const toggleSelectReceptionist = (id: string) => {
    setSelectedReceptionistIds((prev) =>
      prev.includes(id) ? prev.filter((p) => p !== id) : [...prev, id]
    );
  };

  const handleBulkDeleteReceptionists = async () => {
    if (selectedReceptionistIds.length === 0) return;
    const countToDelete = selectedReceptionistIds.length;
    setIsBulkDeletingReceptionists(true);

    // Optimistic UI update
    setReceptionists((prev) => prev.filter((r) => !selectedReceptionistIds.includes(r.id)));

    try {
      const res = await fetch('/api/admin/receptionists', {
        method: 'DELETE',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ids: selectedReceptionistIds }),
      });
      const data = await res.json();
      if (data.success) {
        showToast(`${countToDelete} receptionist accounts removed from system.`);
        if (data.receptionists && Array.isArray(data.receptionists)) {
          setReceptionists(data.receptionists);
        }
      } else {
        showToast(data.message || 'Failed to delete receptionists.');
      }
      setSelectedReceptionistIds([]);
      setShowBulkDeleteReceptionistsModal(false);
      fetchReceptionists();
    } catch (err) {
      showToast('Network error while deleting receptionists.');
      fetchReceptionists();
    } finally {
      setIsBulkDeletingReceptionists(false);
    }
  };

  // ── 2d. Manual Invoice Creation & Editing Handlers ─────────────────────────
  const handleSaveManualInvoice = async (invoiceData: any) => {
    try {
      const rawAmt = Number(invoiceData.netAmount) || 0;
      const cleanPhone = (invoiceData.buyerPhone || '').replace(/\D/g, '').slice(-10);

      // 1. If matching registered student exists, update their ledger
      const matchedStudent = students.find(
        (s) =>
          (s.phone && (s.phone.replace(/\D/g, '').slice(-10) === cleanPhone)) ||
          s.name.toLowerCase() === invoiceData.soldToName.toLowerCase()
      );

      if (matchedStudent && rawAmt > 0) {
        const curTotal = matchedStudent.totalFee ?? rawAmt;
        const curPaid = (matchedStudent.paidFee ?? 0) + rawAmt;
        const curDue = Math.max(0, curTotal - curPaid);
        await fetch('/api/admin/students', {
          method: 'PATCH',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            phone: cleanPhone,
            updates: {
              totalFee: curTotal,
              paidFee: curPaid,
              dueFee: curDue,
            },
          }),
        });
      }

      // 2. Save transaction to ledger
      const res = await fetch('/api/admin/transactions', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          receiptNumber: invoiceData.invoiceNo,
          studentName: invoiceData.soldToName,
          studentPhone: invoiceData.buyerPhone,
          amount: rawAmt,
          courseTitle: invoiceData.items?.[0]?.description || 'Manual Institutional Invoice',
          type: 'admission_fee',
          paymentMethod: invoiceData.modeOfSupply || 'CASH / BANK TRANSFER',
          status: 'SUCCESS',
          remarks: invoiceData.remarks || `Manual Invoice #${invoiceData.invoiceNo}`,
          invoiceData,
        }),
      });

      const data = await res.json();
      if (data.success) {
        showToast(`Official Tax Invoice #${invoiceData.invoiceNo} saved & recorded in ledger!`);
        setShowCreateManualInvoiceModal(false);
        setManualInvoiceSelectedStudent(null);
        fetchTransactions();
        fetchStudents();
      } else {
        showToast(data.message || 'Error recording invoice in ledger');
      }
    } catch (err) {
      showToast('Network error while saving invoice');
    }
  };

  const handleUpdateTransactionInvoice = async (txn: AdminTransaction, savedInvoice: any) => {
    try {
      const res = await fetch('/api/admin/transactions', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          id: txn.id,
          receiptNumber: txn.receiptNumber || (txn as any).receiptNo,
          updates: {
            invoiceData: savedInvoice,
            amount: Number(savedInvoice.netAmount) || txn.amount,
            studentName: savedInvoice.soldToName || txn.studentName,
            studentPhone: savedInvoice.buyerPhone || txn.studentPhone,
            remarks: savedInvoice.remarks || (txn as any).remarks,
          },
        }),
      });
      const data = await res.json();
      if (data.success) {
        showToast(`Invoice for ${txn.studentName} updated successfully!`);
        setSelectedTxnForReceipt(null);
        fetchTransactions();
      } else {
        showToast(data.message || 'Failed to update transaction');
      }
    } catch (err) {
      showToast('Network error while updating transaction invoice');
    }
  };

  // ── Delete a single transaction permanently from ledger ──
  const handleDeleteTransaction = async (txnId: string) => {
    if (!txnId) return;
    // Optimistically remove from state
    setTransactions((prev) => prev.filter((t) => t.id !== txnId));
    setTxnToDelete(null);
    setSelectedTxnForReceipt(null);
    setIsDeletingTxn(true);

    try {
      const res = await fetch(`/api/admin/transactions?id=${encodeURIComponent(txnId)}`, {
        method: 'DELETE',
      });
      const data = await res.json();
      if (data.success) {
        showToast(`Transaction ${txnId} permanently deleted. Revenue recalculated.`);
        if (Array.isArray(data.transactions)) {
          setTransactions(data.transactions);
        }
      } else {
        showToast(data.message || 'Failed to delete transaction.');
        fetchTransactions();
      }
    } catch (err) {
      showToast('Network error while deleting transaction.');
      fetchTransactions();
    } finally {
      setIsDeletingTxn(false);
    }
  };

  // ── Render Gatekeeper if Unauthenticated ──────────────────────────────────
  if (!isAuthenticated) {
    return (
      <div className="min-h-screen dashboard-bg flex flex-col justify-between relative overflow-hidden text-slate-900 dark:text-white">
        {/* Decorative ambient gradients */}
        <div className="absolute -top-40 -left-40 w-[600px] h-[600px] bg-indigo-500/10 dark:bg-indigo-500/20 rounded-full blur-3xl pointer-events-none" />
        <div className="absolute -bottom-40 -right-40 w-[600px] h-[600px] bg-violet-500/10 dark:bg-violet-500/20 rounded-full blur-3xl pointer-events-none" />

        <header className="relative z-10 px-6 sm:px-12 py-6 flex items-center justify-between">
          <Link href="/" className="flex items-center space-x-3 group">
            <div className="relative w-11 h-11 transition-transform group-hover:scale-105">
              <Image
                src="/images/msi-crest.png"
                alt="MSI Crest"
                fill
                sizes="44px"
                className="object-contain"
                priority
              />
            </div>
            <div>
              <span className="font-bold text-lg sm:text-xl tracking-tight text-slate-900 dark:text-white block leading-none">
                MSI GROUP
              </span>
              <span className="text-[10px] tracking-[0.2em] uppercase font-semibold text-indigo-600 dark:text-indigo-400">
                Super Admin Terminal
              </span>
            </div>
          </Link>
          <div className="flex items-center gap-3">
            <ThemeToggle />
            <Link
              href="/student/login"
              className="text-xs font-semibold text-indigo-600 dark:text-indigo-400 hover:underline flex items-center gap-1"
            >
              <span>Student &amp; Reception</span>
              <ChevronRight className="w-3.5 h-3.5" />
            </Link>
          </div>
        </header>

        <main className="relative z-10 flex-1 flex items-center justify-center px-4 py-8">
          <div className="w-full max-w-md glass-card-elevated rounded-3xl p-8 sm:p-10 relative overflow-hidden shadow-2xl border border-white/20 dark:border-white/10">
            <div className="absolute top-0 left-0 right-0 h-1.5 bg-gradient-to-r from-indigo-500 via-violet-500 to-blue-500" />

            <div className="text-center mb-6">
              <div className="w-14 h-14 rounded-2xl bg-indigo-500/10 dark:bg-indigo-500/20 text-indigo-600 dark:text-indigo-400 border border-indigo-500/30 flex items-center justify-center mx-auto mb-3 shadow-sm">
                <ShieldCheck className="w-7 h-7 stroke-[2.2]" />
              </div>
              <span className="text-[11px] font-mono uppercase tracking-widest text-indigo-600 dark:text-indigo-400 font-bold block mb-1">
                Clearance Level 1
              </span>
              <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
                Super Admin Master Portal
              </h1>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                Enter authorized credentials for full institutional governance
              </p>
            </div>

            {authError && (
              <div className="mb-4 p-3 rounded-xl bg-red-500/10 border border-red-500/30 text-red-600 dark:text-red-400 text-xs font-medium flex items-center gap-2">
                <AlertCircle className="w-4 h-4 shrink-0" />
                <span>{authError}</span>
              </div>
            )}

            {authInfo && (
              <div className="mb-4 p-3 rounded-xl bg-emerald-500/10 border border-emerald-500/30 text-emerald-700 dark:text-emerald-300 text-xs font-medium flex items-center gap-2">
                <Check className="w-4 h-4 shrink-0" />
                <span>{authInfo}</span>
              </div>
            )}

            <form onSubmit={handleLoginSubmit} className="space-y-4">
              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-slate-700 dark:text-slate-300 mb-1.5">
                  Firebase Super Admin Email
                </label>
                <div className="relative">
                  <Mail className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    type="email"
                    required
                    value={authEmail}
                    onChange={(e) => setAuthEmail(e.target.value)}
                    placeholder="admin@msi-institutes.edu.in"
                    className="w-full pl-10 pr-4 py-3 rounded-xl border border-slate-200 dark:border-white/10 bg-slate-50 dark:bg-white/5 text-xs sm:text-sm text-slate-900 dark:text-white placeholder:text-slate-400 focus:outline-none focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500 font-medium transition-all"
                  />
                </div>
              </div>

              <div>
                <div className="flex items-center justify-between mb-1.5">
                  <label className="block text-xs font-bold uppercase tracking-wider text-slate-700 dark:text-slate-300">
                    Firebase Password
                  </label>
                  <button
                    type="button"
                    onClick={handleForgotPassword}
                    className="text-[11px] font-bold text-indigo-600 dark:text-indigo-400 hover:underline cursor-pointer"
                  >
                    Forgot / Reset Password?
                  </button>
                </div>
                <div className="relative">
                  <Lock className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    type="password"
                    required
                    value={authPassword}
                    onChange={(e) => setAuthPassword(e.target.value)}
                    placeholder="Enter your Firebase password"
                    className="w-full pl-10 pr-4 py-3 rounded-xl border border-slate-200 dark:border-white/10 bg-slate-50 dark:bg-white/5 text-xs sm:text-sm text-slate-900 dark:text-white placeholder:text-slate-400 focus:outline-none focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500 font-medium transition-all"
                  />
                </div>
              </div>

              <button
                type="submit"
                disabled={isAuthLoading}
                className="w-full mt-2 py-3 rounded-xl bg-gradient-to-r from-indigo-600 via-indigo-700 to-violet-700 hover:from-indigo-700 hover:to-violet-800 text-white font-bold text-xs uppercase tracking-wider transition-all shadow-lg shadow-indigo-500/25 flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50"
              >
                {isAuthLoading ? (
                  <>
                    <RefreshCw className="w-4 h-4 animate-spin" />
                    <span>Verifying Clearance...</span>
                  </>
                ) : (
                  <>
                    <ShieldCheck className="w-4 h-4" />
                    <span>Unlock Master Dashboard</span>
                  </>
                )}
              </button>
            </form>

            <div className="mt-6 pt-4 border-t border-slate-200 dark:border-white/10 text-center text-[11px] text-slate-500 dark:text-slate-400">
              Protected by SHA-256 session encryption • MSI Institutional Server
            </div>
          </div>
        </main>
      </div>
    );
  }

  // ── Render Authenticated Master Dashboard ────────────────────────────
  return (
    <div className="min-h-screen dashboard-bg text-slate-900 dark:text-white antialiased flex">
      {/* Toast Notification */}
      {toastMessage && (
        <div className="fixed bottom-6 right-6 z-50 glass-card-elevated text-slate-900 dark:text-white px-5 py-3 rounded-2xl shadow-2xl border border-indigo-500/30 flex items-center gap-3 text-xs sm:text-sm font-semibold animate-fadeIn">
          <Sparkles className="w-4 h-4 text-indigo-500 shrink-0" />
          <span>{toastMessage}</span>
        </div>
      )}

      {/* ── Fixed Sidebar ──────────────────────────────────────────────── */}
      <aside className="fixed left-0 top-0 bottom-0 w-[260px] glass-sidebar z-50 flex flex-col select-none border-r border-slate-200/80 dark:border-white/10">
        {/* Brand header */}
        <div className="p-4 flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-gradient-to-tr from-indigo-600 to-violet-600 flex items-center justify-center shrink-0 shadow-md text-white font-black text-sm tracking-wider">
            MSI
          </div>
          <div className="min-w-0 flex-1">
            <div className="font-bold text-sm text-slate-900 dark:text-white tracking-tight truncate leading-tight">
              MSI GROUP
            </div>
            <div className="text-[10px] text-indigo-600 dark:text-indigo-400 uppercase font-semibold tracking-wider">
              Admin Portal
            </div>
          </div>
          <div className="w-2.5 h-2.5 rounded-full bg-emerald-500 shrink-0 animate-pulse" />
        </div>

        <div className="h-px bg-slate-200 dark:bg-white/10 mx-4 mb-2" />

        {/* Sidebar Nav Items */}
        <div className="flex-1 overflow-y-auto px-3 space-y-4 py-2 text-xs font-semibold">
          {/* Overview */}
          <div className="space-y-1">
            <div className="px-3 py-1 text-[10px] uppercase tracking-wider text-slate-400 font-bold">
              Overview
            </div>
            <button
              onClick={() => setActiveTab('dashboard')}
              className={`w-full flex items-center gap-3 px-3 py-2 rounded-xl transition-all text-left cursor-pointer ${
                activeTab === 'dashboard'
                  ? 'bg-indigo-500/10 dark:bg-indigo-500/20 text-indigo-600 dark:text-indigo-400 font-bold border-l-2 border-indigo-600 dark:border-indigo-400 shadow-xs'
                  : 'text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-white/5 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              <LayoutDashboard className="w-4 h-4 shrink-0" />
              <span className="truncate">Executive Dashboard</span>
            </button>
          </div>

          {/* User Management */}
          <div className="space-y-1">
            <div className="px-3 py-1 text-[10px] uppercase tracking-wider text-slate-400 font-bold">
              User Management
            </div>
            <button
              onClick={() => setActiveTab('students')}
              className={`w-full flex items-center justify-between px-3 py-2 rounded-xl transition-all text-left cursor-pointer ${
                activeTab === 'students'
                  ? 'bg-indigo-500/10 dark:bg-indigo-500/20 text-indigo-600 dark:text-indigo-400 font-bold border-l-2 border-indigo-600 dark:border-indigo-400 shadow-xs'
                  : 'text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-white/5 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              <div className="flex items-center gap-3 min-w-0">
                <GraduationCap className="w-4 h-4 shrink-0" />
                <span className="truncate">Registered Students</span>
              </div>
              <span className="px-2 py-0.5 rounded-full bg-indigo-50 dark:bg-indigo-950/60 text-indigo-600 dark:text-indigo-300 text-[10px] font-bold">
                {students.length}
              </span>
            </button>
            <button
              onClick={() => setActiveTab('teachers')}
              className={`w-full flex items-center justify-between px-3 py-2 rounded-xl transition-all text-left cursor-pointer ${
                activeTab === 'teachers'
                  ? 'bg-indigo-500/10 dark:bg-indigo-500/20 text-indigo-600 dark:text-indigo-400 font-bold border-l-2 border-indigo-600 dark:border-indigo-400 shadow-xs'
                  : 'text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-white/5 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              <div className="flex items-center gap-3 min-w-0">
                <UserCheck className="w-4 h-4 shrink-0" />
                <span className="truncate">Teachers &amp; Faculty</span>
              </div>
              <span className="px-2 py-0.5 rounded-full bg-blue-50 dark:bg-blue-950/60 text-blue-600 dark:text-blue-300 text-[10px] font-bold">
                {teachers.length}
              </span>
            </button>
          </div>

          {/* Lead CRM & Reception */}
          <div className="space-y-1">
            <div className="px-3 py-1 text-[10px] uppercase tracking-wider text-slate-400 font-bold">
              Reception &amp; Intake
            </div>
            <button
              onClick={() => setActiveTab('leads')}
              className={`w-full flex items-center justify-between px-3 py-2 rounded-xl transition-all text-left cursor-pointer ${
                activeTab === 'leads'
                  ? 'bg-indigo-500/10 dark:bg-indigo-500/20 text-indigo-600 dark:text-indigo-400 font-bold border-l-2 border-indigo-600 dark:border-indigo-400 shadow-xs'
                  : 'text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-white/5 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              <div className="flex items-center gap-3 min-w-0">
                <PhoneCall className="w-4 h-4 shrink-0" />
                <span className="truncate">Lead CRM Register</span>
              </div>
              <span className="px-2 py-0.5 rounded-full bg-emerald-50 dark:bg-emerald-950/60 text-emerald-600 dark:text-emerald-300 text-[10px] font-bold">
                {leads.length}
              </span>
            </button>
            <Link
              href="/reception/dashboard"
              target="_blank"
              className="w-full flex items-center justify-between px-3 py-2 rounded-xl text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-white/5 hover:text-slate-900 dark:hover:text-white transition-colors text-left cursor-pointer"
            >
              <div className="flex items-center gap-3 min-w-0">
                <FolderOpen className="w-4 h-4 shrink-0 text-indigo-500" />
                <span className="truncate">Live Reception Desk</span>
              </div>
              <ArrowUpRight className="w-3.5 h-3.5 text-slate-400" />
            </Link>
          </div>

          {/* Academic Management */}
          <div className="space-y-1">
            <div className="px-3 py-1 text-[10px] uppercase tracking-wider text-slate-400 font-bold">
              Academic Management
            </div>
            <button
              onClick={() => setActiveTab('courses')}
              className={`w-full flex items-center justify-between px-3 py-2 rounded-xl transition-all text-left cursor-pointer ${
                activeTab === 'courses'
                  ? 'bg-indigo-500/10 dark:bg-indigo-500/20 text-indigo-600 dark:text-indigo-400 font-bold border-l-2 border-indigo-600 dark:border-indigo-400 shadow-xs'
                  : 'text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-white/5 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              <div className="flex items-center gap-3 min-w-0">
                <BookOpen className="w-4 h-4 shrink-0" />
                <span className="truncate">Courses &amp; LMS</span>
              </div>
              <span className="px-2 py-0.5 rounded-full bg-blue-50 dark:bg-blue-950/60 text-blue-600 dark:text-blue-300 text-[10px] font-bold">
                {courses.length}
              </span>
            </button>
            <Link
              href="/admin/online-examinations"
              className="w-full flex items-center justify-between px-3 py-2 rounded-xl text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-white/5 hover:text-slate-900 dark:hover:text-white transition-colors text-left cursor-pointer"
            >
              <div className="flex items-center gap-3 min-w-0">
                <ShieldCheck className="w-4 h-4 shrink-0 text-[#89190E]" />
                <span className="truncate font-semibold">Online Exams &amp; Events</span>
              </div>
              <ArrowUpRight className="w-3.5 h-3.5 shrink-0 text-slate-400" />
            </Link>
          </div>

          {/* Content & Website Portal */}
          <div className="space-y-1">
            <div className="px-3 py-1 text-[10px] uppercase tracking-wider text-slate-400 font-bold">
              Website CMS
            </div>
            <button
              onClick={() => setActiveTab('gallery')}
              className={`w-full flex items-center justify-between px-3 py-2 rounded-xl transition-all text-left cursor-pointer ${
                activeTab === 'gallery'
                  ? 'bg-indigo-500/10 dark:bg-indigo-500/20 text-indigo-600 dark:text-indigo-400 font-bold border-l-2 border-indigo-600 dark:border-indigo-400 shadow-xs'
                  : 'text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-white/5 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              <div className="flex items-center gap-3 min-w-0">
                <ImageIcon className="w-4 h-4 shrink-0" />
                <span className="truncate">Website Gallery Sync</span>
              </div>
              <span className="px-2 py-0.5 rounded-full bg-purple-50 dark:bg-purple-950/60 text-purple-600 dark:text-purple-300 text-[10px] font-bold">
                {galleryItems.length}
              </span>
            </button>
            <Link
              href="/gallery"
              target="_blank"
              className="w-full flex items-center justify-between px-3 py-2 rounded-xl text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-white/5 hover:text-slate-900 dark:hover:text-white transition-colors text-left cursor-pointer"
            >
              <div className="flex items-center gap-3 min-w-0">
                <ArrowUpRight className="w-4 h-4 shrink-0 text-indigo-500" />
                <span className="truncate">Open Public /gallery</span>
              </div>
            </Link>
          </div>

          {/* Finance & Transactions */}
          <div className="space-y-1">
            <div className="px-3 py-1 text-[10px] uppercase tracking-wider text-slate-400 font-bold">
              Finance
            </div>
            <button
              onClick={() => setActiveTab('transactions')}
              className={`w-full flex items-center gap-3 px-3 py-2 rounded-xl transition-all text-left cursor-pointer ${
                activeTab === 'transactions'
                  ? 'bg-indigo-500/10 dark:bg-indigo-500/20 text-indigo-600 dark:text-indigo-400 font-bold border-l-2 border-indigo-600 dark:border-indigo-400 shadow-xs'
                  : 'text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-white/5 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              <Receipt className="w-4 h-4 shrink-0" />
              <span className="truncate">Transactions &amp; Receipts</span>
            </button>
          </div>

          {/* Marketing & Outreach */}
          <div className="space-y-1">
            <div className="px-3 py-1 text-[10px] uppercase tracking-wider text-[#8C716C] font-bold">
              Marketing & Outreach
            </div>
            <button
              onClick={() => setActiveTab('marketing')}
              className={`w-full flex items-center justify-between px-3 py-2 rounded-xl transition-colors text-left cursor-pointer ${
                activeTab === 'marketing'
                  ? 'bg-[#E8EEFF] text-[#89190E] font-bold shadow-xs'
                  : 'text-[#58413D] hover:bg-[#F0F3FF] hover:text-[#071B37]'
              }`}
            >
              <div className="flex items-center gap-3 min-w-0">
                <Share2 className="w-4 h-4 shrink-0" />
                <span className="truncate">Marketing Team & Desk</span>
              </div>
              <span className="px-2 py-0.5 rounded-full bg-amber-100 text-amber-800 text-[10px] font-bold">
                {marketingUsers.length}
              </span>
            </button>
            <Link
              href="/marketing"
              target="_blank"
              className="w-full flex items-center justify-between px-3 py-1.5 rounded-xl text-xs font-semibold text-[#89190E] hover:bg-[#F0F3FF] transition-colors"
            >
              <div className="flex items-center gap-2 truncate">
                <ArrowUpRight className="w-3.5 h-3.5 shrink-0 text-[#89190E]" />
                <span className="truncate">Open Marketing Portal</span>
              </div>
            </Link>
          </div>

          {/* Home Popup & Promotions */}
          <div className="space-y-1">
            <div className="px-3 py-1 text-[10px] uppercase tracking-wider text-[#8C716C] font-bold">
              Promotions
            </div>
            <button
              onClick={() => setActiveTab('homePopup')}
              className={`w-full flex items-center justify-between px-3 py-2 rounded-xl transition-colors text-left cursor-pointer ${
                activeTab === 'homePopup'
                  ? 'bg-[#E8EEFF] text-[#89190E] font-bold shadow-xs'
                  : 'text-[#58413D] hover:bg-[#F0F3FF] hover:text-[#071B37]'
              }`}
            >
              <div className="flex items-center gap-3 min-w-0">
                <Sparkles className="w-4 h-4 shrink-0" />
                <span className="truncate">Home Popup Manager</span>
              </div>
              <span className="px-2 py-0.5 rounded-full bg-green-100 text-green-800 text-[10px] font-bold">
                LIVE
              </span>
            </button>

            <button
              onClick={() => setActiveTab('publicLive')}
              className={`w-full flex items-center justify-between px-3 py-2 rounded-xl transition-colors text-left cursor-pointer ${
                activeTab === 'publicLive'
                  ? 'bg-[#E8EEFF] text-[#89190E] font-bold shadow-xs'
                  : 'text-[#58413D] hover:bg-[#F0F3FF] hover:text-[#071B37]'
              }`}
            >
              <div className="flex items-center gap-3 min-w-0">
                <Radio className="w-4 h-4 shrink-0" />
                <span className="truncate">Public YouTube Live</span>
              </div>
              <span className="px-2 py-0.5 rounded-full bg-rose-100 text-rose-700 text-[10px] font-bold">
                YT
              </span>
            </button>

            <button
              onClick={() => setActiveTab('topTicker')}
              className={`w-full flex items-center justify-between px-3 py-2 rounded-xl transition-colors text-left cursor-pointer ${
                activeTab === 'topTicker'
                  ? 'bg-[#E8EEFF] text-[#89190E] font-bold shadow-xs'
                  : 'text-[#58413D] hover:bg-[#F0F3FF] hover:text-[#071B37]'
              }`}
            >
              <div className="flex items-center gap-3 min-w-0">
                <Sparkles className="w-4 h-4 shrink-0" />
                <span className="truncate">Top Ticker Bar</span>
              </div>
              <span className="px-2 py-0.5 rounded-full bg-amber-100 text-amber-800 text-[10px] font-bold">
                BAR
              </span>
            </button>
          </div>
        </div>

        {/* Sidebar Footer User Card */}
        <div className="p-3 bg-slate-50 dark:bg-white/5 border-t border-slate-200 dark:border-white/10">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-full bg-gradient-to-tr from-indigo-600 to-violet-600 text-white flex items-center justify-center font-bold text-xs shrink-0 shadow-sm">
              AD
            </div>
            <div className="min-w-0 flex-1">
              <div className="text-xs font-bold text-slate-900 dark:text-white truncate">
                MSI Administrator
              </div>
              <div className="text-[10px] text-indigo-600 dark:text-indigo-400 font-bold uppercase truncate">
                Super Admin
              </div>
            </div>
            <button
              onClick={handleLogout}
              className="p-1.5 rounded-lg text-slate-400 hover:text-red-600 hover:bg-slate-100 dark:hover:bg-white/10 transition-colors cursor-pointer"
              title="Logout from Super Admin"
            >
              <LogOut className="w-4 h-4" />
            </button>
          </div>
        </div>
      </aside>

      {/* ── Main View Container ────────────────────────────────────────── */}
      <div className="pl-[260px] flex-1 flex flex-col min-w-0">
        {/* Fixed Top Header */}
        <header className="sticky top-0 h-16 glass-nav z-40 flex items-center justify-between px-6 border-b border-slate-200/80 dark:border-white/10">
          <div className="flex items-center gap-4 flex-1 max-w-2xl">
            <div className="flex items-center gap-1.5 text-xs text-slate-500 dark:text-slate-400">
              <span className="hover:text-indigo-600 dark:hover:text-indigo-400 cursor-pointer">MSI</span>
              <ChevronRight className="w-3.5 h-3.5 text-slate-400" />
              <span className="text-slate-900 dark:text-white font-bold capitalize">{activeTab}</span>
            </div>

            <div className="relative flex-1 max-w-md hidden md:block">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search real students, leads, faculty, courses..."
                className="w-full pl-9 pr-4 py-1.5 rounded-xl border border-slate-200 dark:border-white/10 bg-slate-100 dark:bg-white/5 text-xs text-slate-900 dark:text-white placeholder:text-slate-400 focus:outline-none focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500 transition-all"
              />
            </div>
          </div>

          <div className="flex items-center gap-4">
            <div className="hidden xl:flex items-center gap-1.5 text-xs text-slate-500 dark:text-slate-400 font-mono">
              <Calendar className="w-3.5 h-3.5 text-indigo-500" />
              <span>{currentDateTime}</span>
            </div>

            <ThemeToggle />

            <button
              onClick={refreshAllData}
              disabled={isRefreshing}
              className="p-2 rounded-xl text-slate-500 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-white/10 hover:text-slate-900 dark:hover:text-white transition-all cursor-pointer"
              title="Refresh all data directly from disk"
            >
              <RefreshCw className={`w-4 h-4 ${isRefreshing ? 'animate-spin text-indigo-500' : ''}`} />
            </button>

            <div className="h-5 w-px bg-slate-200 dark:bg-white/10" />

            <div className="flex items-center gap-2">
              <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 text-[10px] font-bold border border-emerald-500/20">
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
                <span>Production Server Synced</span>
              </span>
            </div>
          </div>
        </header>

        {/* â”€â”€ Tab Content â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€ */}
        <main className="p-6 sm:p-8 space-y-6">
          {/* TAB 1: EXECUTIVE DASHBOARD */}
          {activeTab === 'dashboard' && (
            <div className="space-y-6 animate-fadeIn">
              {/* 1. Welcome & Primary Command Header */}
              <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 glass-card p-6 rounded-3xl shadow-sm border border-slate-200/80 dark:border-white/10">
                <div>
                  <div className="flex items-center gap-2 text-indigo-600 dark:text-indigo-400 text-[11px] font-bold uppercase tracking-widest mb-1">
                    <span className="w-2 h-2 rounded-full bg-indigo-500 animate-pulse" />
                    Administrative Clearance Level 1
                  </div>
                  <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
                    Good Morning, Administrator
                  </h1>
                  <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                    Live operational overview for MSI Group of Institutes • All data synced with permanent storage
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-2.5">
                  <button
                    onClick={() => setShowAddStudentModal(true)}
                    className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-gradient-to-r from-indigo-600 to-violet-600 hover:from-indigo-700 hover:to-violet-700 text-white text-xs font-bold transition-all shadow-md cursor-pointer"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>+ Add Student</span>
                  </button>
                  <button
                    onClick={() => setShowAddLeadModal(true)}
                    className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-slate-900 dark:bg-white/10 hover:bg-slate-800 dark:hover:bg-white/20 text-white text-xs font-bold transition-all shadow-sm cursor-pointer"
                  >
                    <Send className="w-3.5 h-3.5 text-indigo-400" />
                    <span>+ Generate Lead</span>
                  </button>
                  <button
                    onClick={() => setShowAddTeacherModal(true)}
                    className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl glass-card hover:bg-slate-100 dark:hover:bg-white/10 text-slate-900 dark:text-white text-xs font-bold transition-all shadow-sm cursor-pointer"
                  >
                    <UserCheck className="w-3.5 h-3.5 text-indigo-500" />
                    <span>+ Create Teacher</span>
                  </button>
                </div>
              </div>

              {/* 2. Rapid Operational Dispatches (8 Action Strip) */}
              <section className="glass-card p-5 rounded-3xl shadow-sm border border-slate-200/80 dark:border-white/10">
                <div className="flex items-center justify-between mb-3 text-xs">
                  <span className="uppercase tracking-wider font-bold text-slate-400 text-[10px]">
                    Rapid Operational Dispatches
                  </span>
                  <span className="text-slate-500 dark:text-slate-400 text-[11px] font-semibold">
                    8 Authorized Actions
                  </span>
                </div>
                <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-8 gap-2.5">
                  <button
                    onClick={() => setShowAddStudentModal(true)}
                    className="group flex flex-col items-center justify-center p-3 rounded-2xl bg-slate-100/70 dark:bg-white/5 hover:bg-indigo-50 dark:hover:bg-indigo-950/40 transition-all text-center cursor-pointer hover:-translate-y-0.5"
                  >
                    <div className="w-9 h-9 rounded-full bg-white dark:bg-slate-800 flex items-center justify-center text-indigo-600 dark:text-indigo-400 mb-1.5 shadow-sm group-hover:bg-indigo-600 group-hover:text-white transition-colors">
                      <GraduationCap className="w-4 h-4" />
                    </div>
                    <span className="text-[11px] font-bold text-slate-800 dark:text-slate-200">Add Student</span>
                  </button>

                  <button
                    onClick={() => setShowAddLeadModal(true)}
                    className="group flex flex-col items-center justify-center p-3 rounded-2xl bg-slate-100/70 dark:bg-white/5 hover:bg-indigo-50 dark:hover:bg-indigo-950/40 transition-all text-center cursor-pointer hover:-translate-y-0.5"
                  >
                    <div className="w-9 h-9 rounded-full bg-white dark:bg-slate-800 flex items-center justify-center text-indigo-600 dark:text-indigo-400 mb-1.5 shadow-sm group-hover:bg-indigo-600 group-hover:text-white transition-colors">
                      <PhoneCall className="w-4 h-4" />
                    </div>
                    <span className="text-[11px] font-bold text-slate-800 dark:text-slate-200">Dispatch Lead</span>
                  </button>

                  <button
                    onClick={() => setShowAddTeacherModal(true)}
                    className="group flex flex-col items-center justify-center p-3 rounded-2xl bg-slate-100/70 dark:bg-white/5 hover:bg-indigo-50 dark:hover:bg-indigo-950/40 transition-all text-center cursor-pointer hover:-translate-y-0.5"
                  >
                    <div className="w-9 h-9 rounded-full bg-white dark:bg-slate-800 flex items-center justify-center text-indigo-600 dark:text-indigo-400 mb-1.5 shadow-sm group-hover:bg-indigo-600 group-hover:text-white transition-colors">
                      <UserCheck className="w-4 h-4" />
                    </div>
                    <span className="text-[11px] font-bold text-slate-800 dark:text-slate-200">Create Teacher</span>
                  </button>

                  <button
                    onClick={() => setShowAddGalleryModal(true)}
                    className="group flex flex-col items-center justify-center p-3 rounded-2xl bg-slate-100/70 dark:bg-white/5 hover:bg-indigo-50 dark:hover:bg-indigo-950/40 transition-all text-center cursor-pointer hover:-translate-y-0.5"
                  >
                    <div className="w-9 h-9 rounded-full bg-white dark:bg-slate-800 flex items-center justify-center text-indigo-600 dark:text-indigo-400 mb-1.5 shadow-sm group-hover:bg-indigo-600 group-hover:text-white transition-colors">
                      <ImageIcon className="w-4 h-4" />
                    </div>
                    <span className="text-[11px] font-bold text-slate-800 dark:text-slate-200">Gallery Media</span>
                  </button>

                  <button
                    onClick={() => setActiveTab('courses')}
                    className="group flex flex-col items-center justify-center p-3 rounded-2xl bg-slate-100/70 dark:bg-white/5 hover:bg-indigo-50 dark:hover:bg-indigo-950/40 transition-all text-center cursor-pointer hover:-translate-y-0.5"
                  >
                    <div className="w-9 h-9 rounded-full bg-white dark:bg-slate-800 flex items-center justify-center text-indigo-600 dark:text-indigo-400 mb-1.5 shadow-sm group-hover:bg-indigo-600 group-hover:text-white transition-colors">
                      <BookOpen className="w-4 h-4" />
                    </div>
                    <span className="text-[11px] font-bold text-slate-800 dark:text-slate-200">Courses &amp; LMS</span>
                  </button>

                  <Link
                    href="/reception/dashboard"
                    target="_blank"
                    className="group flex flex-col items-center justify-center p-3 rounded-2xl bg-slate-100/70 dark:bg-white/5 hover:bg-indigo-50 dark:hover:bg-indigo-950/40 transition-all text-center cursor-pointer hover:-translate-y-0.5"
                  >
                    <div className="w-9 h-9 rounded-full bg-white dark:bg-slate-800 flex items-center justify-center text-indigo-600 dark:text-indigo-400 mb-1.5 shadow-sm group-hover:bg-indigo-600 group-hover:text-white transition-colors">
                      <FolderOpen className="w-4 h-4" />
                    </div>
                    <span className="text-[11px] font-bold text-slate-800 dark:text-slate-200">Reception Desk</span>
                  </Link>

                  <Link
                    href="/live-stream"
                    target="_blank"
                    className="group flex flex-col items-center justify-center p-3 rounded-2xl bg-slate-100/70 dark:bg-white/5 hover:bg-indigo-50 dark:hover:bg-indigo-950/40 transition-all text-center cursor-pointer hover:-translate-y-0.5"
                  >
                    <div className="w-9 h-9 rounded-full bg-white dark:bg-slate-800 flex items-center justify-center text-indigo-600 dark:text-indigo-400 mb-1.5 shadow-sm group-hover:bg-indigo-600 group-hover:text-white transition-colors">
                      <Video className="w-4 h-4" />
                    </div>
                    <span className="text-[11px] font-bold text-slate-800 dark:text-slate-200">Live Class</span>
                  </Link>

                  <button
                    onClick={() => setActiveTab('transactions')}
                    className="group flex flex-col items-center justify-center p-3 rounded-2xl bg-slate-100/70 dark:bg-white/5 hover:bg-indigo-50 dark:hover:bg-indigo-950/40 transition-all text-center cursor-pointer hover:-translate-y-0.5"
                  >
                    <div className="w-9 h-9 rounded-full bg-white dark:bg-slate-800 flex items-center justify-center text-indigo-600 dark:text-indigo-400 mb-1.5 shadow-sm group-hover:bg-indigo-600 group-hover:text-white transition-colors">
                      <Receipt className="w-4 h-4" />
                    </div>
                    <span className="text-[11px] font-bold text-slate-800 dark:text-slate-200">Reconcile Fees</span>
                  </button>
                </div>
              </section>

              {/* 3. Executive Overview: 6 Compact KPI Cards */}
              <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-6 gap-4">
                {/* Students KPI */}
                <div
                  onClick={() => setActiveTab('students')}
                  className="glass-card p-5 rounded-2xl shadow-sm hover:scale-[1.01] hover:border-indigo-500/40 transition-all cursor-pointer flex flex-col justify-between group"
                >
                  <div className="flex items-center justify-between mb-2">
                    <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                      Real Students
                    </span>
                    <div className="w-7 h-7 rounded-lg bg-indigo-500/10 dark:bg-indigo-500/20 flex items-center justify-center text-indigo-600 dark:text-indigo-400 group-hover:bg-indigo-600 group-hover:text-white transition-colors">
                      <GraduationCap className="w-3.5 h-3.5" />
                    </div>
                  </div>
                  <div>
                    <div className="font-mono text-3xl font-bold text-slate-900 dark:text-white">
                      {students.length}
                    </div>
                    <div className="flex items-center gap-1 text-[11px] text-emerald-600 dark:text-emerald-400 font-bold mt-0.5">
                      <TrendingUp className="w-3 h-3" />
                      <span>Verified Disk Accounts</span>
                    </div>
                  </div>
                  <div className="mt-2 text-[10px] text-slate-500 dark:text-slate-400 truncate border-t border-slate-200 dark:border-white/10 pt-1.5">
                    {students.length > 0 ? `${students.length} Verified Student Account${students.length > 1 ? "s" : ""}` : "No Students Enrolled"}
                  </div>
                </div>

                {/* Teachers KPI */}
                <div
                  onClick={() => setActiveTab('teachers')}
                  className="glass-card p-5 rounded-2xl shadow-sm hover:scale-[1.01] hover:border-indigo-500/40 transition-all cursor-pointer flex flex-col justify-between group"
                >
                  <div className="flex items-center justify-between mb-2">
                    <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                      Faculty
                    </span>
                    <div className="w-7 h-7 rounded-lg bg-blue-500/10 dark:bg-blue-500/20 flex items-center justify-center text-blue-600 dark:text-blue-400 group-hover:bg-blue-600 group-hover:text-white transition-colors">
                      <UserCheck className="w-3.5 h-3.5" />
                    </div>
                  </div>
                  <div>
                    <div className="font-mono text-3xl font-bold text-slate-900 dark:text-white">
                      {teachers.length}
                    </div>
                    <div className="flex items-center gap-1 text-[11px] text-blue-600 dark:text-blue-400 font-bold mt-0.5">
                      <Check className="w-3 h-3" />
                      <span>100% Certified Jurists</span>
                    </div>
                  </div>
                  <div className="mt-2 text-[10px] text-slate-500 dark:text-slate-400 truncate border-t border-slate-200 dark:border-white/10 pt-1.5">
                    Judicial Coaching Mentors
                  </div>
                </div>

                {/* Courses KPI */}
                <div
                  onClick={() => setActiveTab('courses')}
                  className="glass-card p-5 rounded-2xl shadow-sm hover:scale-[1.01] hover:border-indigo-500/40 transition-all cursor-pointer flex flex-col justify-between group"
                >
                  <div className="flex items-center justify-between mb-2">
                    <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                      Courses
                    </span>
                    <div className="w-7 h-7 rounded-lg bg-indigo-500/10 dark:bg-indigo-500/20 flex items-center justify-center text-indigo-600 dark:text-indigo-400 group-hover:bg-indigo-600 group-hover:text-white transition-colors">
                      <BookOpen className="w-3.5 h-3.5" />
                    </div>
                  </div>
                  <div>
                    <div className="font-mono text-3xl font-bold text-slate-900 dark:text-white">
                      {courses.length}
                    </div>
                    <div className="flex items-center gap-1 text-[11px] text-indigo-600 dark:text-indigo-400 font-bold mt-0.5">
                      <Sparkles className="w-3 h-3" />
                      <span>CLAT • Judiciary • NET</span>
                    </div>
                  </div>
                  <div className="mt-2 text-[10px] text-slate-500 dark:text-slate-400 truncate border-t border-slate-200 dark:border-white/10 pt-1.5">
                    Syllabus published
                  </div>
                </div>

                {/* Leads KPI */}
                <div
                  onClick={() => setActiveTab('leads')}
                  className="glass-card p-5 rounded-2xl shadow-sm hover:scale-[1.01] hover:border-indigo-500/40 transition-all cursor-pointer flex flex-col justify-between group"
                >
                  <div className="flex items-center justify-between mb-2">
                    <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                      CRM Leads
                    </span>
                    <div className="w-7 h-7 rounded-lg bg-amber-500/10 dark:bg-amber-500/20 flex items-center justify-center text-amber-600 dark:text-amber-400 group-hover:bg-amber-600 group-hover:text-white transition-colors">
                      <PhoneCall className="w-3.5 h-3.5" />
                    </div>
                  </div>
                  <div>
                    <div className="font-mono text-3xl font-bold text-slate-900 dark:text-white">
                      {leads.length}
                    </div>
                    <div className="flex items-center gap-1 text-[11px] text-amber-600 dark:text-amber-400 font-bold mt-0.5">
                      <Clock className="w-3 h-3" />
                      <span>Two-Way Desk Synced</span>
                    </div>
                  </div>
                  <div className="mt-2 text-[10px] text-slate-500 dark:text-slate-400 truncate border-t border-slate-200 dark:border-white/10 pt-1.5">
                    Reception Queue Active
                  </div>
                </div>

                {/* Revenue MTD KPI */}
                <div
                  onClick={() => setActiveTab('transactions')}
                  className="glass-card p-5 rounded-2xl shadow-sm hover:scale-[1.01] hover:border-indigo-500/40 transition-all cursor-pointer flex flex-col justify-between group"
                >
                  <div className="flex items-center justify-between mb-2">
                    <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                      Revenue MTD
                    </span>
                    <div className="w-7 h-7 rounded-lg bg-emerald-500/10 dark:bg-emerald-500/20 flex items-center justify-center text-emerald-600 dark:text-emerald-400 group-hover:bg-emerald-600 group-hover:text-white transition-colors">
                      <Receipt className="w-3.5 h-3.5" />
                    </div>
                  </div>
                  <div>
                    <div className="font-mono text-3xl font-bold text-emerald-600 dark:text-emerald-400">
                      {totalRevenue > 0 ? `₹${(totalRevenue / 100000).toFixed(2)}L` : "₹0"}
                    </div>
                    <div className="flex items-center gap-1 text-[11px] text-emerald-600 dark:text-emerald-400 font-bold mt-0.5">
                      <CheckCircle2 className="w-3 h-3" />
                      <span>Audited &amp; Verified</span>
                    </div>
                  </div>
                  <div className="mt-2 text-[10px] text-slate-500 dark:text-slate-400 truncate border-t border-slate-200 dark:border-white/10 pt-1.5">
                    Admissions Fee Receipts
                  </div>
                </div>

                {/* Gallery Media KPI */}
                <div
                  onClick={() => setActiveTab('gallery')}
                  className="glass-card p-5 rounded-2xl shadow-sm hover:scale-[1.01] hover:border-indigo-500/40 transition-all cursor-pointer flex flex-col justify-between group"
                >
                  <div className="flex items-center justify-between mb-2">
                    <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                      Website Media
                    </span>
                    <div className="w-7 h-7 rounded-lg bg-purple-500/10 dark:bg-purple-500/20 flex items-center justify-center text-purple-600 dark:text-purple-400 group-hover:bg-purple-600 group-hover:text-white transition-colors">
                      <ImageIcon className="w-3.5 h-3.5" />
                    </div>
                  </div>
                  <div>
                    <div className="font-mono text-3xl font-bold text-slate-900 dark:text-white">
                      {galleryItems.length}
                    </div>
                    <div className="flex items-center gap-1 text-[11px] text-purple-600 dark:text-purple-400 font-bold mt-0.5">
                      <Sparkles className="w-3 h-3" />
                      <span>Live on /gallery</span>
                    </div>
                  </div>
                  <div className="mt-2 text-[10px] text-slate-500 dark:text-slate-400 truncate border-t border-slate-200 dark:border-white/10 pt-1.5">
                    Campus photographs
                  </div>
                </div>
              </section>

              {/* 4. Analytics Grid: Enrollment Trends (SVG from code.html) & Razorpay Split */}
              <section className="grid grid-cols-1 lg:grid-cols-12 gap-6">
                {/* Left: Enrollment Trends Chart */}
                <div className="lg:col-span-7 glass-card p-6 rounded-3xl shadow-sm border border-slate-200/80 dark:border-white/10 flex flex-col justify-between">
                  <div className="flex items-center justify-between mb-4">
                    <div>
                      <h2 className="text-lg font-bold text-slate-900 dark:text-white">
                        Enrollment Trends &amp; Intake Curve
                      </h2>
                      <p className="text-xs text-slate-500 dark:text-slate-400">
                        Admissions distribution (May - Oct 2026) across Judiciary &amp; CLAT cohorts
                      </p>
                    </div>
                    <span className="px-2.5 py-1 rounded-lg bg-indigo-50 dark:bg-indigo-950/60 text-[11px] font-bold text-indigo-600 dark:text-indigo-400">
                      Monthly Cohorts
                    </span>
                  </div>

                  {/* SVG Chart from code.html */}
                  <div className="w-full h-52 relative flex items-end pt-4 pb-2">
                    <svg
                      className="w-full h-full overflow-visible"
                      fill="none"
                      preserveAspectRatio="none"
                      viewBox="0 0 540 180"
                    >
                      <line x1="0" y1="180" x2="540" y2="180" stroke="#E8EEFF" strokeWidth="1" />
                      <line x1="0" y1="135" x2="540" y2="135" stroke="#E8EEFF" strokeDasharray="4 4" strokeWidth="1" />
                      <line x1="0" y1="90" x2="540" y2="90" stroke="#E8EEFF" strokeDasharray="4 4" strokeWidth="1" />
                      <line x1="0" y1="45" x2="540" y2="45" stroke="#E8EEFF" strokeDasharray="4 4" strokeWidth="1" />
                      {/* Area & Stroke (Crimson) */}
                      <path
                        d="M 30 150 C 90 140, 140 110, 210 95 C 280 80, 350 40, 420 30 C 470 24, 510 18, 510 18"
                        stroke="#89190E"
                        strokeWidth="3"
                        fill="none"
                      />
                      <polygon
                        points="30,150 210,95 420,30 510,18 510,180 30,180"
                        fill="rgba(137,25,14,0.08)"
                      />
                      {/* Judiciary (Gold) */}
                      <path
                        d="M 30 165 C 90 155, 140 135, 210 120 C 280 110, 350 75, 420 65 C 470 60, 510 52, 510 52"
                        stroke="#B8860B"
                        strokeWidth="2"
                        strokeDasharray="4 4"
                        fill="none"
                      />
                      <circle cx="30" cy="150" r="4" fill="#FFFFFF" stroke="#89190E" strokeWidth="2" />
                      <circle cx="210" cy="95" r="4" fill="#FFFFFF" stroke="#89190E" strokeWidth="2" />
                      <circle cx="420" cy="30" r="4" fill="#FFFFFF" stroke="#89190E" strokeWidth="2" />
                      <circle cx="510" cy="18" r="5" fill="#89190E" stroke="#FFFFFF" strokeWidth="2" />
                    </svg>
                  </div>

                  <div className="flex justify-between text-[11px] font-mono text-slate-400 pt-2 border-t border-slate-200 dark:border-white/10">
                    <span>MAY</span>
                    <span>JUN</span>
                    <span>JUL</span>
                    <span>AUG</span>
                    <span>SEP</span>
                    <span className="font-bold text-indigo-600 dark:text-indigo-400">OCT 2026 (PEAK)</span>
                  </div>

                  <div className="mt-4 pt-3 flex flex-wrap items-center justify-between gap-3 bg-slate-50 dark:bg-white/5 p-3 rounded-2xl text-xs">
                    <div className="flex items-center gap-4">
                      <span className="flex items-center gap-1.5 font-semibold text-slate-900 dark:text-white">
                        <span className="w-2.5 h-2.5 rounded-full bg-indigo-500" />
                        Judiciary Foundation (58%)
                      </span>
                      <span className="flex items-center gap-1.5 font-semibold text-slate-900 dark:text-white">
                        <span className="w-2.5 h-2.5 rounded-full bg-violet-500" />
                        CLAT 2-Year (29%)
                      </span>
                    </div>
                    <div className="font-mono text-[11px] text-slate-500 dark:text-slate-400">
                      Conversion Rate: <strong className="text-emerald-600 dark:text-emerald-400">31.4%</strong>
                    </div>
                  </div>
                </div>

                {/* Right: Revenue Breakdown & Razorpay Settlement */}
                <div className="lg:col-span-5 glass-card p-6 rounded-3xl shadow-sm border border-slate-200/80 dark:border-white/10 flex flex-col justify-between">
                  <div>
                    <div className="flex items-center justify-between mb-4">
                      <div>
                        <h2 className="text-lg font-bold text-slate-900 dark:text-white">
                          Revenue Overview
                        </h2>
                        <p className="text-xs text-slate-500 dark:text-slate-400">
                          Institutional Admissions Reconciliation
                        </p>
                      </div>
                      <span className="px-2.5 py-1 rounded-full bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 text-[11px] font-bold border border-emerald-500/20">
                        98.4% Success
                      </span>
                    </div>

                    <div className="grid grid-cols-2 gap-3 mb-4">
                      <div className="p-3.5 rounded-2xl bg-slate-50 dark:bg-white/5 border border-slate-200 dark:border-white/10">
                        <span className="text-[10px] uppercase font-bold text-slate-400 block">
                          Captured Fees
                        </span>
                        <div className="font-mono text-xl font-bold text-indigo-600 dark:text-indigo-400 mt-0.5">
                          {totalRevenue > 0 ? `₹${totalRevenue.toLocaleString("en-IN")}` : "₹0"}
                        </div>
                        <span className="text-[10px] text-slate-400">{transactions.length} settled order{transactions.length === 1 ? "" : "s"}</span>
                      </div>
                      <div className="p-3.5 rounded-2xl bg-slate-50 dark:bg-white/5 border border-slate-200 dark:border-white/10">
                        <span className="text-[10px] uppercase font-bold text-slate-400 block">
                          Avg Order Value
                        </span>
                        <div className="font-mono text-xl font-bold text-slate-900 dark:text-white mt-0.5">
                          {transactions.length > 0 ? `₹${Math.round(totalRevenue / transactions.length).toLocaleString("en-IN")}` : "₹0"}
                        </div>
                        <span className="text-[10px] text-slate-400">Across legal batches</span>
                      </div>
                    </div>

                    <div className="space-y-2">
                      <div className="flex justify-between items-center text-xs font-bold text-slate-900 dark:text-white">
                        <span>Payment Channels</span>
                        <span className="text-slate-400 font-normal text-[11px]">Instant UPI</span>
                      </div>
                      <div className="w-full h-2.5 rounded-full bg-slate-100 dark:bg-white/10 flex overflow-hidden">
                        <div className="bg-indigo-600 h-full" style={{ width: '60%' }} title="UPI: 60%" />
                        <div className="bg-violet-600 h-full" style={{ width: '25%' }} title="NetBanking: 25%" />
                        <div className="bg-blue-600 h-full" style={{ width: '15%' }} title="Cards: 15%" />
                      </div>
                      <div className="grid grid-cols-3 gap-2 pt-1 text-[11px] text-slate-500 dark:text-slate-400">
                        <span className="flex items-center gap-1">
                          <span className="w-2 h-2 rounded-full bg-indigo-600" /> UPI: 60%
                        </span>
                        <span className="flex items-center gap-1">
                          <span className="w-2 h-2 rounded-full bg-violet-600" /> NetBanking: 25%
                        </span>
                        <span className="flex items-center gap-1">
                          <span className="w-2 h-2 rounded-full bg-blue-600" /> Cards: 15%
                        </span>
                      </div>
                    </div>
                  </div>

                  <div className="pt-4 border-t border-slate-200 dark:border-white/10 mt-4 flex items-center justify-between text-xs">
                    <span className="font-mono text-[11px] text-slate-400">
                      Merchant: <code className="text-indigo-600 dark:text-indigo-400">RZP_MSI_LIVE_9021</code>
                    </span>
                    <button
                      onClick={() => setActiveTab('transactions')}
                      className="text-indigo-600 dark:text-indigo-400 font-bold hover:underline flex items-center gap-1 cursor-pointer"
                    >
                      <span>View Receipts</span>
                      <ChevronRight className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              </section>

              {/* 5. Today's Live Operations Cards (from code.html) */}
              <section className="grid grid-cols-1 md:grid-cols-2 gap-6">
                {/* Live Classes Monitor */}
                <div className="glass-card p-6 rounded-3xl shadow-sm border border-slate-200/80 dark:border-white/10 flex flex-col justify-between">
                  <div>
                    <div className="flex items-center justify-between mb-4">
                      <div className="flex items-center gap-2">
                        <Video className="w-4 h-4 text-indigo-500" />
                        <h3 className="text-base font-bold text-slate-900 dark:text-white">
                          Live Sessions Today
                        </h3>
                      </div>
                      <span className="px-2 py-0.5 rounded-full bg-red-100 text-[#89190E] text-[10px] font-bold animate-pulse">
                        â— 1 In Progress
                      </span>
                    </div>

                    <div className="space-y-2.5">
                      <div className="p-3 rounded-xl bg-[#F0F3FF] flex items-center justify-between gap-3">
                        <div className="min-w-0">
                          <div className="flex items-center gap-2 mb-0.5">
                            <span className="px-2 py-0.5 rounded-md bg-[#89190E] text-white text-[9px] font-bold">
                              LIVE
                            </span>
                            <span className="text-[10px] text-gray-500 font-mono">Room A</span>
                          </div>
                          <h4 className="text-xs font-bold text-[#071B37] truncate">
                            Judiciary CrPC Procedural Law Masterclass
                          </h4>
                          <p className="text-[11px] text-gray-500">
                            Dr. Ekta Gahlawat • 48 Active Scholars
                          </p>
                        </div>
                        <Link
                          href="/live-stream"
                          target="_blank"
                          className="px-3 py-1.5 rounded-lg bg-[#89190E] text-white text-xs font-bold hover:bg-[#65130D] transition-colors shrink-0"
                        >
                          Monitor
                        </Link>
                      </div>

                      <div className="p-3 rounded-xl bg-[#F0F3FF] flex items-center justify-between gap-3">
                        <div className="min-w-0">
                          <div className="flex items-center gap-2 mb-0.5">
                            <span className="px-2 py-0.5 rounded-md bg-[#10233F] text-white text-[9px] font-bold">
                              02:30 PM
                            </span>
                            <span className="text-[10px] text-gray-500 font-mono">Room B</span>
                          </div>
                          <h4 className="text-xs font-bold text-[#071B37] truncate">
                            CLAT Legal Reasoning & Case Briefing
                          </h4>
                          <p className="text-[11px] text-gray-500">
                            Mr. Anurag Dwivedi • Afternoon Cohort
                          </p>
                        </div>
                        <span className="text-[10px] font-bold text-gray-400">Scheduled</span>
                      </div>
                    </div>
                  </div>

                  <div className="pt-3 border-t border-gray-100 mt-3 flex justify-end">
                    <Link
                      href="/courses"
                      target="_blank"
                      className="text-xs font-bold text-[#89190E] hover:underline flex items-center gap-1"
                    >
                      <span>View Master Academic Schedule</span>
                      <ChevronRight className="w-3.5 h-3.5" />
                    </Link>
                  </div>
                </div>

                {/* Reception Intake Summary */}
                <div className="glass-card p-6 rounded-3xl shadow-sm border border-slate-200/80 dark:border-white/10 flex flex-col justify-between">
                  <div>
                    <div className="flex items-center justify-between mb-4">
                      <div className="flex items-center gap-2">
                        <PhoneCall className="w-4 h-4 text-indigo-500" />
                        <h3 className="text-base font-bold text-slate-900 dark:text-white">
                          Reception Desk Synchronized Queue
                        </h3>
                      </div>
                      <span className="px-2.5 py-0.5 rounded-full bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 text-[10px] font-bold border border-emerald-500/20">
                        {leads.length} Leads in Queue
                      </span>
                    </div>

                    <div className="grid grid-cols-2 gap-3 mb-3">
                      <div className="p-3.5 rounded-2xl bg-slate-50 dark:bg-white/5 border border-slate-200 dark:border-white/10">
                        <span className="text-[10px] uppercase font-bold text-slate-400 block">
                          New Unassigned
                        </span>
                        <div className="font-mono text-xl font-bold text-indigo-600 dark:text-indigo-400 mt-0.5">
                          {leads.filter((l) => l.status === 'New').length}
                        </div>
                        <span className="text-[10px] text-slate-400">Awaiting callback</span>
                      </div>
                      <div className="p-3.5 rounded-2xl bg-slate-50 dark:bg-white/5 border border-slate-200 dark:border-white/10">
                        <span className="text-[10px] uppercase font-bold text-slate-400 block">
                          Active Follow-ups
                        </span>
                        <div className="font-mono text-xl font-bold text-amber-600 dark:text-amber-400 mt-0.5">
                          {leads.filter((l) => l.status === 'Follow-up').length}
                        </div>
                        <span className="text-[10px] text-slate-400">Counselor active</span>
                      </div>
                    </div>

                    <p className="text-[11px] text-slate-500 dark:text-slate-400 leading-relaxed">
                      Two-way link established with Receptionist Harshit. Leads created in this terminal instantly show up on the reception intake register.
                    </p>
                  </div>

                  <div className="pt-3 border-t border-slate-200 dark:border-white/10 mt-3 flex justify-end">
                    <button
                      onClick={() => setActiveTab('leads')}
                      className="text-xs font-bold text-indigo-600 dark:text-indigo-400 hover:underline flex items-center gap-1 cursor-pointer"
                    >
                      <span>Open Unified Lead CRM</span>
                      <ChevronRight className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              </section>
            </div>
          )}

          {/* TAB 2: REGISTERED STUDENTS MANAGEMENT (AUDIO 2 SPECIFIC: ONLY REAL STUDENTS) */}
          {activeTab === 'students' && (
            <div className="space-y-6 animate-fadeIn">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 glass-card p-6 rounded-3xl border border-slate-200/80 dark:border-white/10 shadow-sm">
                <div>
                  <div className="flex items-center gap-2 text-[11px] font-bold text-indigo-600 dark:text-indigo-400 uppercase tracking-wider mb-1">
                    <GraduationCap className="w-4 h-4" />
                    <span>Real Registered Students Database</span>
                  </div>
                  <h2 className="font-serif text-2xl font-bold text-slate-900 dark:text-white">
                    Active Student Accounts ({filteredStudents.length})
                  </h2>
                  <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                    Live disk-backed records. Hard-refresh safe • Deletions and additions sync with student portal.
                  </p>
                </div>

                <div className="flex items-center gap-3">
                  <button
                    type="button"
                    onClick={() => {
                      setManualInvoiceSelectedStudent(null);
                      setShowCreateManualInvoiceModal(true);
                    }}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold transition-all shadow-xs cursor-pointer"
                  >
                    <FileText className="w-4 h-4" />
                    <span>+ Create Manual Invoice</span>
                  </button>
                  <button
                    onClick={() => setShowAddStudentModal(true)}
                    className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-gradient-to-r from-indigo-600 to-violet-600 hover:from-indigo-700 hover:to-violet-700 text-white text-xs font-bold transition-all shadow-md btn-press cursor-pointer"
                  >
                    <Plus className="w-4 h-4" />
                    <span>+ Add New Student</span>
                  </button>
                </div>
              </div>

              {/* Students Table */}
              <div className="glass-card rounded-2xl border border-slate-200/80 dark:border-white/10 shadow-sm overflow-hidden">
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs border-collapse">
                    <thead>
                      <tr className="bg-slate-100/75 dark:bg-white/5 uppercase font-bold text-[10px] text-slate-500 dark:text-slate-400 tracking-wider border-b border-slate-200 dark:border-white/10">
                        <th className="py-3.5 px-3 w-10 text-center">
                          <input
                            type="checkbox"
                            aria-label="Select all students"
                            checked={isAllFilteredStudentsSelected}
                            onChange={toggleSelectAllStudents}
                            className="w-4 h-4 rounded text-indigo-600 focus:ring-indigo-500 cursor-pointer"
                          />
                        </th>
                        <th className="py-3.5 px-4">Student Name</th>
                        <th className="py-3.5 px-4">Mobile Number</th>
                        <th className="py-3.5 px-4">Enrolled Stream / Batch</th>
                        <th className="py-3.5 px-4 font-mono">Total Fee</th>
                        <th className="py-3.5 px-4 font-mono">Paid</th>
                        <th className="py-3.5 px-4 font-mono">Fee Due</th>
                        <th className="py-3.5 px-4">Password</th>
                        <th className="py-3.5 px-4 text-right">Actions</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 dark:divide-white/5">
                      {filteredStudents.length === 0 ? (
                        <tr>
                          <td colSpan={9} className="text-center py-12 text-slate-400 dark:text-slate-500 font-sans">
                            No registered students found. Click "+ Add New Student" to enroll the first student.
                          </td>
                        </tr>
                      ) : (
                        filteredStudents.map((stu) => (
                          <tr key={stu.id || stu.phone} className="hover:bg-slate-50/80 dark:hover:bg-white/5 transition-colors">
                            <td className="py-3.5 px-3 text-center">
                              <input
                                type="checkbox"
                                aria-label={`Select student ${stu.name}`}
                                checked={selectedStudentPhones.includes(stu.phone || stu.id)}
                                onChange={() => toggleSelectStudent(stu.phone || stu.id)}
                                className="w-4 h-4 rounded text-indigo-600 focus:ring-indigo-500 cursor-pointer"
                              />
                            </td>
                            <td className="py-3.5 px-4">
                              <div className="flex items-center gap-2.5">
                                <div className="w-8 h-8 rounded-full bg-indigo-500/10 text-indigo-600 dark:text-indigo-400 border border-indigo-500/20 flex items-center justify-center font-bold text-xs shrink-0">
                                  {(stu.name || 'ST').slice(0, 2).toUpperCase()}
                                </div>
                                <div>
                                  <span className="font-bold text-slate-900 dark:text-white block">{stu.name}</span>
                                  <span className="text-[10px] text-slate-500 dark:text-slate-400 font-mono">{stu.email || '—'}</span>
                                </div>
                              </div>
                            </td>
                            <td className="py-3.5 px-4 font-mono font-semibold text-slate-700 dark:text-slate-300">
                              +91 {stu.phone.slice(0, 5)} {stu.phone.slice(5)}
                            </td>
                            <td className="py-3.5 px-4 text-slate-600 dark:text-slate-400 font-medium max-w-xs">
                              <div className="truncate">{stu.stream}</div>
                              {(() => {
                                const studentEnrs = enrollments.filter(
                                  (e) => e.studentPhone === stu.phone || e.studentId === stu.id
                                );
                                return (
                                  <div className="flex items-center gap-1.5 mt-1">
                                    <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded text-[10px] font-semibold bg-indigo-50 dark:bg-indigo-950/40 text-indigo-700 dark:text-indigo-300 border border-indigo-200/50">
                                      <BookOpen className="w-2.5 h-2.5" />
                                      {studentEnrs.length} {studentEnrs.length === 1 ? 'LMS Course' : 'LMS Courses'}
                                    </span>
                                  </div>
                                );
                              })()}
                            </td>
                            <td className="py-3.5 px-4 font-mono font-bold text-slate-900 dark:text-white">
                              ₹{(stu.totalFee || 0).toLocaleString('en-IN')}
                            </td>
                            <td className="py-3.5 px-4 font-mono font-bold text-emerald-600 dark:text-emerald-400">
                              ₹{(stu.paidFee || 0).toLocaleString('en-IN')}
                            </td>
                            <td className="py-3.5 px-4 font-mono">
                              {stu.dueFee && stu.dueFee > 0 ? (
                                <span className="inline-flex px-2 py-0.5 rounded-full text-[10px] font-bold bg-amber-500/10 text-amber-600 dark:text-amber-400 border border-amber-500/20">
                                  ₹{stu.dueFee.toLocaleString('en-IN')} Due
                                </span>
                              ) : (
                                <span className="inline-flex px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border border-emerald-500/20">
                                  Cleared ✓
                                </span>
                              )}
                            </td>
                            <td className="py-3.5 px-4 font-mono">
                              <div className="flex items-center gap-1.5">
                                <span className="bg-slate-100 dark:bg-white/5 border border-slate-200 dark:border-white/10 px-2 py-0.5 rounded text-[11px] font-bold text-indigo-600 dark:text-indigo-400 font-mono">
                                  {showStudentPasswords[stu.phone]
                                    ? (stu.password || 'Student@MSI2026')
                                    : '••••••••'}
                                </span>
                                <button
                                  type="button"
                                  onClick={() => toggleStudentPasswordVisibility(stu.phone)}
                                  className="text-slate-400 hover:text-indigo-600 dark:hover:text-indigo-400 cursor-pointer"
                                  title={showStudentPasswords[stu.phone] ? 'Hide Password' : 'Show Password'}
                                >
                                  {showStudentPasswords[stu.phone] ? (
                                    <EyeOff className="w-3 h-3" />
                                  ) : (
                                    <Eye className="w-3 h-3" />
                                  )}
                                </button>
                                <button
                                  type="button"
                                  onClick={() => {
                                    navigator.clipboard.writeText(stu.password || 'Student@MSI2026');
                                    showToast(`Password for ${stu.name} copied!`);
                                  }}
                                  className="text-slate-400 hover:text-indigo-600 dark:hover:text-indigo-400 cursor-pointer"
                                  title="Copy Password"
                                >
                                  <Copy className="w-3 h-3" />
                                </button>
                              </div>
                            </td>
                            <td className="py-3.5 px-4 text-right">
                              <div className="flex items-center justify-end gap-1.5">
                                <button
                                  type="button"
                                  onClick={() => {
                                    setManualInvoiceSelectedStudent(stu);
                                    setShowCreateManualInvoiceModal(true);
                                  }}
                                  className="p-1.5 rounded-lg bg-blue-50 hover:bg-blue-600 hover:text-white text-blue-700 transition-colors cursor-pointer"
                                  title="Create / Print Official Manual Invoice for this Student"
                                >
                                  <FileText className="w-3.5 h-3.5" />
                                </button>
                                <button
                                  type="button"
                                  onClick={() => {
                                    setStudentForCollectFee(stu);
                                    setCollectFeeAmount(String(stu.dueFee && stu.dueFee > 0 ? stu.dueFee : (stu.totalFee || 5000)));
                                  }}
                                  className="p-1.5 rounded-lg bg-amber-500/10 hover:bg-amber-500 hover:text-white text-amber-600 dark:text-amber-400 border border-amber-500/20 transition-colors cursor-pointer"
                                  title="Record / Collect Fee Payment & Generate Receipt"
                                >
                                  <Receipt className="w-3.5 h-3.5" />
                                </button>
                                <button
                                  onClick={() => {
                                    setSelectedStudentForCourseAssign(stu);
                                    setAssignCourseTargetCourseId(courses[0]?.id || '');
                                  }}
                                  className="p-1.5 rounded-lg bg-indigo-500/10 hover:bg-indigo-600 hover:text-white text-indigo-600 dark:text-indigo-400 border border-indigo-500/20 transition-colors cursor-pointer"
                                  title="Assign Course Directly to Student"
                                >
                                  <BookOpen className="w-3.5 h-3.5" />
                                </button>
                                <button
                                  onClick={() => setSelectedStudentForView(stu)}
                                  className="p-1.5 rounded-lg bg-slate-100 dark:bg-white/5 hover:bg-slate-800 dark:hover:bg-white/20 hover:text-white text-slate-600 dark:text-slate-300 border border-slate-200 dark:border-white/10 transition-colors cursor-pointer"
                                  title="View Complete Student Profile"
                                >
                                  <Eye className="w-3.5 h-3.5" />
                                </button>
                                <button
                                  onClick={() => handleOpenEditStudent(stu)}
                                  className="p-1.5 rounded-lg bg-emerald-500/10 hover:bg-emerald-600 hover:text-white text-emerald-600 dark:text-emerald-400 border border-emerald-500/20 transition-colors cursor-pointer"
                                  title="Edit Student Profile, Stream & Fee Structure"
                                >
                                  <Pencil className="w-3.5 h-3.5" />
                                </button>
                                <button
                                  onClick={() => setStudentToDelete(stu)}
                                  className="p-1.5 rounded-lg bg-rose-500/10 hover:bg-rose-600 hover:text-white text-rose-600 dark:text-rose-400 border border-rose-500/20 transition-colors cursor-pointer"
                                  title="Permanently Delete Student"
                                >
                                  <Trash2 className="w-3.5 h-3.5" />
                                </button>
                              </div>
                            </td>
                          </tr>
                        ))
                      )}
                    </tbody>
                  </table>
                </div>
              </div>

              {/* Floating Bulk Action Bar for Selected Students */}
              {selectedStudentPhones.length > 0 && (
                <div className="fixed bottom-6 left-1/2 -translate-x-1/2 z-40 bg-[#071B37] text-white px-5 py-3 rounded-2xl shadow-2xl flex items-center gap-4 border border-white/10 animate-bounce-short">
                  <div className="flex items-center gap-2 text-xs">
                    <span className="w-6 h-6 rounded-full bg-[#89190E] text-white font-bold flex items-center justify-center text-[11px]">
                      {selectedStudentPhones.length}
                    </span>
                    <span>student{selectedStudentPhones.length > 1 ? 's' : ''} selected</span>
                  </div>
                  <div className="h-4 w-px bg-white/20" />
                  <button
                    type="button"
                    onClick={() => setShowBulkDeleteStudentsModal(true)}
                    className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl bg-red-600 hover:bg-red-700 text-white text-xs font-bold transition-all cursor-pointer shadow-xs"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    <span>Delete Selected ({selectedStudentPhones.length})</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setSelectedStudentPhones([])}
                    className="text-xs text-gray-300 hover:text-white cursor-pointer"
                  >
                    Deselect All
                  </button>
                </div>
              )}
            </div>
          )}

          {/* TAB 3: LEAD CRM & RECEPTION LINK (AUDIO 2 SPECIFIC: TWO-WAY SYNC) */}
          {activeTab === 'leads' && (
            <div className="space-y-6 animate-fadeIn">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 glass-card p-6 rounded-3xl border border-slate-200/80 dark:border-white/10 shadow-sm">
                <div>
                  <div className="flex items-center gap-2 text-[11px] font-bold text-indigo-600 dark:text-indigo-400 uppercase tracking-wider mb-1">
                    <PhoneCall className="w-4 h-4" />
                    <span>Reception Telecalling Desk Synchronization</span>
                  </div>
                  <h2 className="font-serif text-2xl font-bold text-slate-900 dark:text-white">
                    Unified Lead Register ({filteredLeads.length})
                  </h2>
                  <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                    Any lead entered here immediately displays on the Reception Desk portal and persists permanently on disk.
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-2.5">
                  <button
                    type="button"
                    onClick={() => setShowMetaWebhookModal(true)}
                    className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-slate-200 dark:border-white/10 hover:bg-slate-100 dark:hover:bg-white/5 text-slate-700 dark:text-slate-300 text-xs font-bold transition-all shadow-xs cursor-pointer"
                  >
                    <Share2 className="w-3.5 h-3.5 text-indigo-600 dark:text-indigo-400" />
                    <span>Meta Webhook</span>
                  </button>

                  <button
                    type="button"
                    onClick={handleExportLeadsToExcel}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-emerald-500/10 hover:bg-emerald-500/20 border border-emerald-500/30 text-emerald-700 dark:text-emerald-300 text-xs font-bold transition-all shadow-xs cursor-pointer"
                    title="Export all current leads to an Excel spreadsheet (.xlsx)"
                  >
                    <Download className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
                    <span>Export to Excel (.xlsx)</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => setShowBulkLeadModal(true)}
                    className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-amber-500/10 hover:bg-amber-500/20 border border-amber-500/30 text-amber-700 dark:text-amber-300 text-xs font-bold transition-all shadow-xs cursor-pointer"
                    title="Open Excel Studio to directly form an Excel sheet or upload spreadsheet"
                  >
                    <FileSpreadsheet className="w-4 h-4 text-amber-600 dark:text-amber-400" />
                    <span>Excel Sheet Studio (Upload / Form Sheet)</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => setShowAddLeadModal(true)}
                    className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-gradient-to-r from-indigo-600 to-violet-600 hover:from-indigo-700 hover:to-violet-700 text-white text-xs font-bold transition-all shadow-md btn-press cursor-pointer"
                  >
                    <Plus className="w-4 h-4" />
                    <span>+ Generate Single Lead</span>
                  </button>
                </div>
              </div>

              {/* Requirement 5: Interactive Lead Status Filter Tabs with Counts */}
              <div className="flex flex-wrap items-center justify-between gap-3 p-2.5 bg-slate-100/70 dark:bg-white/5 rounded-2xl border border-slate-200/80 dark:border-white/10 shadow-xs">
                <div className="flex flex-wrap items-center gap-1.5">
                  {(
                    [
                      { id: 'All', label: 'All Leads', count: leadCounts.All, bgActive: 'bg-[#89190E]' },
                      { id: 'New', label: 'New', count: leadCounts.New, bgActive: 'bg-indigo-600' },
                      { id: 'Converted', label: 'Converted', count: leadCounts.Converted, bgActive: 'bg-emerald-600' },
                      { id: 'Dead', label: 'Dead', count: leadCounts.Dead, bgActive: 'bg-rose-600' },
                      { id: 'Follow-up', label: 'Follow-up', count: leadCounts['Follow-up'], bgActive: 'bg-amber-600' },
                    ] as const
                  ).map((tab) => {
                    const isActive = leadStatusFilter === tab.id;
                    return (
                      <button
                        key={tab.id}
                        type="button"
                        onClick={() => setLeadStatusFilter(tab.id as any)}
                        className={`flex items-center gap-2 px-3.5 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                          isActive
                            ? `${tab.bgActive} text-white shadow-md shadow-black/10 scale-102`
                            : 'bg-white dark:bg-white/10 text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-white/15 border border-slate-200 dark:border-white/10'
                        }`}
                      >
                        <span>{tab.label}</span>
                        <span
                          className={`px-2 py-0.5 rounded-full text-[10px] font-mono font-bold ${
                            isActive
                              ? 'bg-white/25 text-white'
                              : 'bg-slate-100 dark:bg-white/10 text-slate-600 dark:text-slate-300'
                          }`}
                        >
                          {tab.count}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Requirement 5: Search, Date-wise & Source Filter Controls */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 p-4 glass-card rounded-2xl border border-slate-200/80 dark:border-white/10 shadow-xs">
                <div className="relative">
                  <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    value={leadSearchInput}
                    onChange={(e) => setLeadSearchInput(e.target.value)}
                    placeholder="Search candidate name, mobile, email..."
                    className="w-full pl-9 pr-3 py-2 rounded-xl border border-slate-200 dark:border-white/10 bg-white/70 dark:bg-white/5 text-xs text-slate-900 dark:text-white focus:outline-none focus:border-[#89190E]"
                  />
                </div>

                <div className="relative">
                  <Calendar className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    value={leadDateFilter}
                    onChange={(e) => setLeadDateFilter(e.target.value)}
                    placeholder="Filter by date (e.g. Today, Jan 2026)..."
                    className="w-full pl-9 pr-3 py-2 rounded-xl border border-slate-200 dark:border-white/10 bg-white/70 dark:bg-white/5 text-xs text-slate-900 dark:text-white focus:outline-none focus:border-[#89190E]"
                  />
                </div>

                <div className="flex items-center gap-2">
                  <Filter className="w-4 h-4 text-slate-400 shrink-0" />
                  <select
                    value={leadSourceFilter}
                    onChange={(e) => setLeadSourceFilter(e.target.value)}
                    className="w-full p-2 rounded-xl border border-slate-200 dark:border-white/10 bg-white/70 dark:bg-white/5 text-xs font-semibold text-slate-800 dark:text-slate-200 focus:outline-none"
                  >
                    <option value="All">All Lead Sources</option>
                    <option value="Super Admin (#2410)">Super Admin (#2410)</option>
                    <option value="Meta Ads (Facebook/Instagram)">Meta Ads (Facebook/Instagram)</option>
                    <option value="Google Ads">Google Ads</option>
                    <option value="Website Form">Website Form</option>
                    <option value="Walk-in Desk">Walk-in Desk</option>
                    <option value="Phone Enquiry">Phone Enquiry</option>
                    <option value="Alumni Referral">Alumni Referral</option>
                  </select>
                  {(leadStatusFilter !== 'All' || leadSearchInput || leadDateFilter || leadSourceFilter !== 'All') && (
                    <button
                      type="button"
                      onClick={() => {
                        setLeadStatusFilter('All');
                        setLeadSearchInput('');
                        setLeadDateFilter('');
                        setLeadSourceFilter('All');
                      }}
                      className="px-2.5 py-1.5 text-xs font-bold text-rose-600 hover:text-rose-700 underline whitespace-nowrap cursor-pointer"
                    >
                      Reset
                    </button>
                  )}
                </div>
              </div>


              {/* Leads Table */}
              <div className="glass-card rounded-2xl border border-slate-200/80 dark:border-white/10 shadow-sm overflow-hidden">
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs border-collapse">
                    <thead>
                      <tr className="bg-slate-100/75 dark:bg-white/5 uppercase font-bold text-[10px] text-slate-500 dark:text-slate-400 tracking-wider border-b border-slate-200 dark:border-white/10">
                        <th className="py-3.5 px-3 w-10 text-center">
                          <input
                            type="checkbox"
                            aria-label="Select all leads"
                            checked={isAllFilteredLeadsSelected}
                            onChange={toggleSelectAllLeads}
                            className="w-4 h-4 rounded text-indigo-600 focus:ring-indigo-500 cursor-pointer"
                          />
                        </th>
                        <th className="py-3.5 px-4">Lead Name</th>
                        <th className="py-3.5 px-4">Contact Mobile</th>
                        <th className="py-3.5 px-4">Target Course</th>
                        <th className="py-3.5 px-4">Location</th>
                        <th className="py-3.5 px-4">Status</th>
                        <th className="py-3.5 px-4">Assigned Telecaller</th>
                        <th className="py-3.5 px-4">Latest Counselor Remark</th>
                        <th className="py-3.5 px-4 text-right">Actions</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 dark:divide-white/5">
                      {filteredLeads.length === 0 ? (
                        <tr>
                          <td colSpan={9} className="text-center py-12 text-slate-400 dark:text-slate-500 font-sans">
                            No leads found in reception queue.
                          </td>
                        </tr>
                      ) : (
                        paginatedLeads.map((ld) => {
                          const rowClass =
                            ld.status === 'Dead'
                              ? 'border-l-4 border-l-rose-500 bg-rose-500/5 hover:bg-rose-500/10'
                              : ld.status === 'Converted'
                              ? 'border-l-4 border-l-emerald-500 bg-emerald-500/5 hover:bg-emerald-500/10'
                              : ld.status === 'Follow-up'
                              ? 'border-l-4 border-l-amber-500 bg-amber-500/5 hover:bg-amber-500/10'
                              : 'border-l-4 border-l-indigo-500 bg-indigo-500/5 hover:bg-indigo-500/10';

                          return (
                            <tr key={ld.id} className={`transition-colors ${rowClass}`}>
                              <td className="py-3.5 px-3 text-center">
                                <input
                                  type="checkbox"
                                  aria-label={`Select lead ${ld.name}`}
                                  checked={selectedLeadIds.includes(ld.id)}
                                  onChange={() => toggleSelectLead(ld.id)}
                                  className="w-4 h-4 rounded text-[#89190E] focus:ring-[#89190E] cursor-pointer"
                                />
                              </td>
                              <td className="py-3.5 px-4">
                                <span className="font-bold text-slate-900 dark:text-white block">{ld.name}</span>
                                <span className="text-[10px] text-slate-500 dark:text-slate-400">{ld.source}</span>
                              </td>
                              <td className="py-3.5 px-4 font-mono font-bold text-slate-900 dark:text-white">
                                {ld.mobile}
                              </td>
                              <td className="py-3.5 px-4 text-slate-700 dark:text-slate-300 font-medium">
                                {ld.targetCourse}
                              </td>
                              <td className="py-3.5 px-4 text-slate-600 dark:text-slate-400">{ld.location}</td>
                              <td className="py-3.5 px-4">
                                <div className="flex flex-col gap-1.5">
                                  <span
                                    className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-[10px] font-bold w-fit ${
                                      ld.status === 'Converted'
                                        ? 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border border-emerald-500/20'
                                        : ld.status === 'Follow-up'
                                        ? 'bg-amber-500/10 text-amber-600 dark:text-amber-400 border border-amber-500/20'
                                        : ld.status === 'Dead'
                                        ? 'bg-rose-500/10 text-rose-600 dark:text-rose-400 border border-rose-500/20'
                                        : 'bg-indigo-500/10 text-indigo-600 dark:text-indigo-400 border border-indigo-500/20'
                                    }`}
                                  >
                                    {ld.status}
                                  </span>
                                  <div className="flex items-center gap-1">
                                    {(['New', 'Follow-up', 'Converted', 'Dead'] as const).map((st) => (
                                      <button
                                        key={st}
                                        type="button"
                                        onClick={() => handleSuperAdminLeadStatus(ld.id, st)}
                                        title={`Switch to ${st}`}
                                        className={`px-1.5 py-0.5 text-[9px] font-bold rounded cursor-pointer transition-all ${
                                          ld.status === st
                                            ? st === 'Converted'
                                              ? 'bg-emerald-600 text-white shadow-xs'
                                              : st === 'Follow-up'
                                              ? 'bg-amber-500 text-white shadow-xs'
                                              : st === 'Dead'
                                              ? 'bg-rose-600 text-white shadow-xs'
                                              : 'bg-indigo-600 text-white shadow-xs'
                                            : 'bg-slate-100 dark:bg-white/5 hover:bg-slate-200 dark:hover:bg-white/10 text-slate-600 dark:text-slate-300 border border-slate-200 dark:border-white/10'
                                        }`}
                                      >
                                        {st === 'Follow-up' ? 'Follow' : st === 'Converted' ? 'Convert' : st}
                                      </button>
                                    ))}
                                  </div>
                                </div>
                              </td>
                              <td className="py-3.5 px-4 text-slate-700 dark:text-slate-300 font-medium">
                                {!ld.agent || (ld.agent === 'Harshit (Reception Desk)' && !ld.assignedReceptionistName) ? (
                                  <span className="text-slate-400">—</span>
                                ) : (
                                  ld.agent
                                )}
                              </td>
                              <td className="py-3.5 px-4 text-slate-500 dark:text-slate-400 max-w-xs">
                                <p className="truncate text-xs text-slate-700 dark:text-slate-200 font-medium">
                                  {ld.latestRemark}
                                </p>
                                <div className="flex flex-wrap items-center gap-1.5 mt-1">
                                  {ld.lastUpdatedBy && (
                                    <span className="inline-flex items-center px-1.5 py-0.5 rounded bg-amber-500/10 text-amber-700 dark:text-amber-300 border border-amber-500/20 text-[10px] font-bold">
                                      Updated by {ld.lastUpdatedBy} ({ld.lastUpdatedRole || 'Reception'})
                                    </span>
                                  )}
                                  {Array.isArray(ld.remarksHistory) && ld.remarksHistory.length > 0 && (
                                    <button
                                      type="button"
                                      onClick={() => setLeadAuditTarget(ld)}
                                      className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded bg-indigo-500/10 hover:bg-indigo-500/20 text-indigo-700 dark:text-indigo-300 border border-indigo-500/20 text-[10px] font-bold cursor-pointer transition-colors"
                                    >
                                      <Eye className="w-2.5 h-2.5" />
                                      <span>Remarks ({ld.remarksHistory.length})</span>
                                    </button>
                                  )}
                                </div>
                              </td>
                              <td className="py-3.5 px-4 text-right">
                                <button
                                  type="button"
                                  onClick={() => setLeadToDelete(ld)}
                                  className="p-1.5 rounded-lg bg-rose-500/10 hover:bg-rose-600 hover:text-white text-rose-600 dark:text-rose-400 transition-colors cursor-pointer"
                                  title="Delete Lead"
                                >
                                  <Trash2 className="w-3.5 h-3.5" />
                                </button>
                              </td>
                            </tr>
                          );
                        })
                      )}
                    </tbody>
                  </table>
                </div>

                {/* 50 Rows per Page Pagination Bar (Requirement) */}
                {filteredLeads.length > 0 && (
                  <div className="px-6 py-4 border-t border-slate-200/80 dark:border-white/10 flex flex-col sm:flex-row items-center justify-between gap-3 bg-slate-50/70 dark:bg-white/[0.02]">
                    <div className="text-xs text-slate-500 dark:text-slate-400">
                      Showing{' '}
                      <span className="font-bold text-slate-900 dark:text-white">
                        {(leadsPage - 1) * LEADS_PER_PAGE + 1}
                      </span>{' '}
                      to{' '}
                      <span className="font-bold text-slate-900 dark:text-white">
                        {Math.min(leadsPage * LEADS_PER_PAGE, filteredLeads.length)}
                      </span>{' '}
                      of{' '}
                      <span className="font-bold text-slate-900 dark:text-white">
                        {filteredLeads.length}
                      </span>{' '}
                      leads (50 per page)
                    </div>

                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => setLeadsPage((p) => Math.max(1, p - 1))}
                        disabled={leadsPage === 1}
                        className="px-3 py-1.5 rounded-xl border border-slate-200 dark:border-white/10 text-xs font-bold text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-white/5 disabled:opacity-40 disabled:cursor-not-allowed transition-all cursor-pointer flex items-center gap-1"
                      >
                        <ChevronLeft className="w-3.5 h-3.5" />
                        <span>Previous</span>
                      </button>

                      <div className="flex items-center gap-1">
                        {Array.from({ length: totalLeadPages }, (_, i) => i + 1)
                          .filter((p) => p === 1 || p === totalLeadPages || Math.abs(p - leadsPage) <= 2)
                          .map((p, idx, arr) => {
                            const prev = arr[idx - 1];
                            const showEllipsis = prev && p - prev > 1;
                            return (
                              <React.Fragment key={p}>
                                {showEllipsis && (
                                  <span className="px-1 text-slate-400 text-xs select-none">...</span>
                                )}
                                <button
                                  type="button"
                                  onClick={() => setLeadsPage(p)}
                                  className={`w-8 h-8 rounded-xl text-xs font-bold transition-all cursor-pointer flex items-center justify-center ${
                                    leadsPage === p
                                      ? 'bg-indigo-600 text-white shadow-sm'
                                      : 'text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-white/5 border border-transparent hover:border-slate-200 dark:hover:border-white/10'
                                  }`}
                                >
                                  {p}
                                </button>
                              </React.Fragment>
                            );
                          })}
                      </div>

                      <button
                        type="button"
                        onClick={() => setLeadsPage((p) => Math.min(totalLeadPages, p + 1))}
                        disabled={leadsPage === totalLeadPages}
                        className="px-3 py-1.5 rounded-xl border border-slate-200 dark:border-white/10 text-xs font-bold text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-white/5 disabled:opacity-40 disabled:cursor-not-allowed transition-all cursor-pointer flex items-center gap-1"
                      >
                        <span>Next</span>
                        <ChevronRight className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                )}
              </div>

              {/* Floating Bulk Action Bar for Selected Leads */}
              {selectedLeadIds.length > 0 && (
                <div className="fixed bottom-6 left-1/2 -translate-x-1/2 z-40 bg-[#071B37] text-white px-5 py-3 rounded-2xl shadow-2xl flex items-center gap-4 border border-white/10 animate-bounce-short">
                  <div className="flex items-center gap-2 text-xs">
                    <span className="w-6 h-6 rounded-full bg-[#89190E] text-white font-bold flex items-center justify-center text-[11px]">
                      {selectedLeadIds.length}
                    </span>
                    <span>lead{selectedLeadIds.length > 1 ? 's' : ''} selected</span>
                  </div>
                  <div className="h-4 w-px bg-white/20" />
                  <button
                    type="button"
                    onClick={() => setShowBulkDeleteLeadsModal(true)}
                    className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl bg-red-600 hover:bg-red-700 text-white text-xs font-bold transition-all cursor-pointer shadow-xs"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    <span>Delete Selected ({selectedLeadIds.length})</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setSelectedLeadIds([])}
                    className="text-xs text-gray-300 hover:text-white cursor-pointer"
                  >
                    Deselect All
                  </button>
                </div>
              )}

              {/* Receptionist Staff Accounts Card (User Audio Request) */}
              <div className="glass-card rounded-2xl border border-slate-200/80 dark:border-white/10 shadow-sm overflow-hidden">
                <div className="p-6 border-b border-slate-200 dark:border-white/10 flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-slate-100/50 dark:bg-white/5">
                  <div>
                    <div className="flex items-center gap-2 text-[11px] font-bold text-indigo-600 dark:text-indigo-400 uppercase tracking-wider mb-1">
                      <Users className="w-4 h-4" />
                      <span>Front Desk Staff Credentials</span>
                    </div>
                    <h3 className="font-serif text-xl font-bold text-slate-900 dark:text-white">
                      Receptionist Accounts ({totalReceptionistCount})
                    </h3>
                    <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                      Front-desk team members authorized to log in at <code className="bg-slate-200/60 dark:bg-white/10 px-1.5 py-0.5 rounded text-indigo-600 dark:text-indigo-400 font-mono text-[11px]">/login</code> or <code className="bg-slate-200/60 dark:bg-white/10 px-1.5 py-0.5 rounded text-indigo-600 dark:text-indigo-400 font-mono text-[11px]">/reception/login</code> to receive inquiries and call leads.
                    </p>
                  </div>

                  <div className="flex items-center gap-2.5">
                    <Link
                      href="/reception/login"
                      target="_blank"
                      className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-slate-200 dark:border-white/10 hover:border-indigo-500 text-indigo-600 dark:text-indigo-400 text-xs font-bold transition-all shadow-xs"
                    >
                      <ExternalLink className="w-3.5 h-3.5" />
                      <span>Open Reception Portal</span>
                    </Link>

                    <button
                      onClick={() => setShowAddReceptionistModal(true)}
                      className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-gradient-to-r from-indigo-600 to-violet-600 hover:from-indigo-700 hover:to-violet-700 text-white text-xs font-bold transition-all shadow-md btn-press cursor-pointer"
                    >
                      <Plus className="w-3.5 h-3.5" />
                      <span>+ Add Receptionist Staff</span>
                    </button>
                  </div>
                </div>

                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs border-collapse">
                    <thead>
                      <tr className="bg-slate-100/75 dark:bg-white/5 uppercase font-bold text-[10px] text-slate-500 dark:text-slate-400 tracking-wider border-b border-slate-200 dark:border-white/10">
                        <th className="py-3 px-3 w-10 text-center">
                          <input
                            type="checkbox"
                            aria-label="Select all receptionists"
                            checked={isAllReceptionistsSelected}
                            onChange={toggleSelectAllReceptionists}
                            className="w-4 h-4 rounded text-indigo-600 focus:ring-indigo-500 cursor-pointer"
                          />
                        </th>
                        <th className="py-3 px-4">Staff Member</th>
                        <th className="py-3 px-4">Login Mobile</th>
                        <th className="py-3 px-4">Login Password</th>
                        <th className="py-3 px-4">Email ID</th>
                        <th className="py-3 px-4">Authorization</th>
                        <th className="py-3 px-4 text-right">Actions</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 dark:divide-white/5">
                      {/* Senior Receptionist / Permanent Desk Row */}
                      {seniorDeskRecord && (
                        <tr className="hover:bg-slate-50/80 dark:hover:bg-white/5 transition-colors bg-indigo-50/20 dark:bg-indigo-950/20">
                          <td className="py-3 px-3 text-center">
                            <input
                              type="checkbox"
                              aria-label={`Select receptionist ${seniorDeskRecord.name}`}
                              checked={selectedReceptionistIds.includes(seniorDeskRecord.id)}
                              onChange={() => toggleSelectReceptionist(seniorDeskRecord.id)}
                              className="w-4 h-4 rounded text-indigo-600 focus:ring-indigo-500 cursor-pointer"
                            />
                          </td>
                          <td className="py-3 px-4">
                            <div className="flex items-center gap-2.5">
                              <div className="w-7 h-7 rounded-full bg-indigo-600 text-white flex items-center justify-center font-bold text-[11px] shrink-0">
                                {(seniorDeskRecord.name || 'H').slice(0, 1).toUpperCase()}
                              </div>
                              <div>
                                <span className="font-bold text-slate-900 dark:text-white block">{seniorDeskRecord.name}</span>
                                <span className="text-[10px] text-slate-500 dark:text-slate-400">Fixed System Administrator</span>
                              </div>
                            </div>
                          </td>
                          <td className="py-3 px-4 font-mono font-bold text-slate-900 dark:text-white">
                            {seniorDeskRecord.phone}
                          </td>
                          <td className="py-3 px-4 font-mono">
                            <div className="flex items-center gap-1.5">
                              <span className="bg-slate-100 dark:bg-white/5 border border-slate-200 dark:border-white/10 px-2 py-0.5 rounded text-[11px] font-bold text-indigo-600 dark:text-indigo-400 font-mono">
                                {seniorDeskRecord.password}
                              </span>
                              <button
                                type="button"
                                onClick={() => {
                                  navigator.clipboard.writeText(seniorDeskRecord.password);
                                  showToast(`Password for ${seniorDeskRecord.name} copied!`);
                                }}
                                className="text-slate-400 hover:text-indigo-600 dark:hover:text-indigo-400 cursor-pointer"
                                title="Copy Password"
                              >
                                <Copy className="w-3 h-3" />
                              </button>
                            </div>
                          </td>
                          <td className="py-3 px-4 text-slate-500 dark:text-slate-400 font-mono text-[11px]">
                            {seniorDeskRecord.email || '—'}
                          </td>
                          <td className="py-3 px-4">
                            <span className="inline-flex px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border border-emerald-500/20">
                              Active Senior Desk
                            </span>
                          </td>
                          <td className="py-3 px-4 text-right">
                            <div className="flex items-center justify-end gap-1.5">
                              <button
                                onClick={() => handleOpenEditReceptionist(seniorDeskRecord)}
                                className="p-1.5 rounded-lg text-emerald-600 dark:text-emerald-400 hover:bg-emerald-500/10 transition-colors cursor-pointer"
                                title="Edit Receptionist Account"
                              >
                                <Pencil className="w-3.5 h-3.5" />
                              </button>
                              <button
                                onClick={() => setReceptionistToDelete(seniorDeskRecord)}
                                className="p-1.5 rounded-lg text-rose-500 dark:text-rose-400 hover:bg-rose-500/10 transition-colors cursor-pointer"
                                title="Delete Receptionist Account"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            </div>
                          </td>
                        </tr>
                      )}

                      {/* Dynamic Receptionists */}
                      {visibleReceptionists.map((rec) => (
                        <tr key={rec.id} className="hover:bg-slate-50/80 dark:hover:bg-white/5 transition-colors">
                          <td className="py-3 px-3 text-center">
                            <input
                              type="checkbox"
                              aria-label={`Select receptionist ${rec.name}`}
                              checked={selectedReceptionistIds.includes(rec.id)}
                              onChange={() => toggleSelectReceptionist(rec.id)}
                              className="w-4 h-4 rounded text-indigo-600 focus:ring-indigo-500 cursor-pointer"
                            />
                          </td>
                          <td className="py-3 px-4">
                            <div className="flex items-center gap-2.5">
                              <div className="w-7 h-7 rounded-full bg-indigo-500/10 text-indigo-600 dark:text-indigo-400 border border-indigo-500/20 flex items-center justify-center font-bold text-[11px] shrink-0">
                                {rec.name.slice(0, 1).toUpperCase()}
                              </div>
                              <div>
                                <span className="font-bold text-slate-900 dark:text-white block">{rec.name}</span>
                                <span className="text-[10px] text-slate-500 dark:text-slate-400 font-mono">ID: {rec.id}</span>
                              </div>
                            </div>
                          </td>
                          <td className="py-3 px-4 font-mono font-bold text-slate-900 dark:text-white">
                            {rec.phone}
                          </td>
                          <td className="py-3 px-4 font-mono">
                            <div className="flex items-center gap-1.5">
                              <span className="bg-slate-100 dark:bg-white/5 border border-slate-200 dark:border-white/10 px-2 py-0.5 rounded text-[11px] font-bold text-indigo-600 dark:text-indigo-400 font-mono">
                                {rec.password}
                              </span>
                              <button
                                type="button"
                                onClick={() => {
                                  navigator.clipboard.writeText(rec.password);
                                  showToast(`Password for ${rec.name} copied!`);
                                }}
                                className="text-slate-400 hover:text-indigo-600 dark:hover:text-indigo-400 cursor-pointer"
                                title="Copy Password"
                              >
                                <Copy className="w-3 h-3" />
                              </button>
                            </div>
                          </td>
                          <td className="py-3 px-4 text-slate-500 dark:text-slate-400 font-mono text-[11px]">
                            {rec.email || '—'}
                          </td>
                          <td className="py-3 px-4">
                            <span className="inline-flex px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border border-emerald-500/20">
                              Active
                            </span>
                          </td>
                          <td className="py-3 px-4 text-right">
                            <div className="flex items-center justify-end gap-1.5">
                              <button
                                onClick={() => handleOpenEditReceptionist(rec)}
                                className="p-1.5 rounded-lg text-emerald-600 dark:text-emerald-400 hover:bg-emerald-500/10 transition-colors cursor-pointer"
                                title="Edit Receptionist Account"
                              >
                                <Pencil className="w-3.5 h-3.5" />
                              </button>
                              <button
                                onClick={() => setReceptionistToDelete(rec)}
                                className="p-1.5 rounded-lg text-rose-500 dark:text-rose-400 hover:bg-rose-500/10 transition-colors cursor-pointer"
                                title="Delete Receptionist Account"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            </div>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>

              {/* Floating Bulk Action Bar for Selected Receptionists */}
              {selectedReceptionistIds.length > 0 && (
                <div className="fixed bottom-6 left-1/2 -translate-x-1/2 z-40 bg-[#071B37] text-white px-5 py-3 rounded-2xl shadow-2xl flex items-center gap-4 border border-white/10 animate-bounce-short">
                  <div className="flex items-center gap-2 text-xs">
                    <span className="w-6 h-6 rounded-full bg-[#89190E] text-white font-bold flex items-center justify-center text-[11px]">
                      {selectedReceptionistIds.length}
                    </span>
                    <span>staff member{selectedReceptionistIds.length > 1 ? 's' : ''} selected</span>
                  </div>
                  <div className="h-4 w-px bg-white/20" />
                  <button
                    type="button"
                    onClick={() => setShowBulkDeleteReceptionistsModal(true)}
                    className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl bg-red-600 hover:bg-red-700 text-white text-xs font-bold transition-all cursor-pointer shadow-xs"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    <span>Delete Selected ({selectedReceptionistIds.length})</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setSelectedReceptionistIds([])}
                    className="text-xs text-gray-300 hover:text-white cursor-pointer"
                  >
                    Deselect All
                  </button>
                </div>
              )}
            </div>
          )}

          {/* TAB 4: TEACHERS & FACULTY (AUDIO 3 SPECIFIC) */}
          {activeTab === 'teachers' && (
            <div className="space-y-6 animate-fadeIn">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 glass-card p-6 rounded-3xl border border-slate-200/80 dark:border-white/10 shadow-sm">
                <div>
                  <div className="flex items-center gap-2 text-[11px] font-bold text-indigo-600 dark:text-indigo-400 uppercase tracking-wider mb-1">
                    <UserCheck className="w-4 h-4" />
                    <span>Institutional Faculty Management</span>
                  </div>
                  <h2 className="font-serif text-2xl font-bold text-slate-900 dark:text-white">
                    Certified Mentors & Instructors ({teachers.length})
                  </h2>
                  <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                    Faculty accounts for judicial and legal entrance coaching. Approvals and assignments reflect across faculty dashboards.
                  </p>
                </div>

                <div className="flex items-center gap-3">
                  <button
                    onClick={() => setShowAddTeacherModal(true)}
                    className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-gradient-to-r from-indigo-600 to-violet-600 hover:from-indigo-700 hover:to-violet-700 text-white text-xs font-bold transition-all shadow-md btn-press cursor-pointer"
                  >
                    <Plus className="w-4 h-4" />
                    <span>+ Add Faculty Member</span>
                  </button>
                </div>
              </div>

              {/* Teachers Grid */}
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
                {teachers.map((tc) => (
                  <div
                    key={tc.id}
                    className="glass-card rounded-2xl border border-slate-200/80 dark:border-white/10 p-5 shadow-sm hover:shadow-md transition-all flex flex-col justify-between"
                  >
                    <div>
                      <div className="flex items-start justify-between gap-3 mb-3">
                        <div className="flex items-center gap-3">
                          <div className="w-12 h-12 rounded-xl bg-indigo-500/10 text-indigo-600 dark:text-indigo-400 font-serif font-bold text-base flex items-center justify-center border border-indigo-500/20 shrink-0">
                            {tc.name.slice(0, 2).toUpperCase()}
                          </div>
                          <div>
                            <h3 className="font-bold text-sm text-slate-900 dark:text-white leading-tight">
                              {tc.name}
                            </h3>
                            <span className="text-[11px] text-indigo-600 dark:text-indigo-400 font-medium block">
                              {tc.designation}
                            </span>
                            <span className="text-[10px] text-slate-500 dark:text-slate-400 font-mono">
                              {tc.email}
                            </span>
                          </div>
                        </div>
                        <span
                          className={`px-2 py-0.5 rounded-full text-[10px] font-bold border ${
                            tc.status === 'approved'
                              ? 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border-emerald-500/20'
                              : tc.status === 'pending'
                              ? 'bg-amber-500/10 text-amber-600 dark:text-amber-400 border-amber-500/20'
                              : 'bg-rose-500/10 text-rose-600 dark:text-rose-400 border-rose-500/20'
                          }`}
                        >
                          {tc.status.toUpperCase()}
                        </span>
                      </div>

                      <div className="p-3 rounded-xl bg-slate-100/75 dark:bg-white/5 border border-slate-200/60 dark:border-white/5 text-xs space-y-1 mb-3">
                        <div className="text-[11px] text-slate-600 dark:text-slate-400">
                          <strong className="text-slate-700 dark:text-slate-300">Specialization:</strong> {tc.specialization || tc.department}
                        </div>
                        <div className="text-[11px] text-slate-600 dark:text-slate-400">
                          <strong className="text-slate-700 dark:text-slate-300">Experience:</strong> {tc.experienceYears} Years Academic / Judicial
                        </div>
                        <div className="text-[11px] text-slate-600 dark:text-slate-400">
                          <strong className="text-slate-700 dark:text-slate-300">Assigned Courses:</strong> {tc.assignedCourseIds?.length || 0} Batches
                        </div>
                      </div>
                    </div>

                    <div className="pt-3 border-t border-slate-100 dark:border-white/10 flex items-center justify-between gap-2">
                      <button
                        onClick={() => {
                          setAssigningTeacher(tc);
                          setTeacherSelectedCourseIds(tc.assignedCourseIds || []);
                        }}
                        className="flex-1 py-1.5 rounded-lg bg-indigo-500/10 hover:bg-indigo-500/20 text-indigo-600 dark:text-indigo-400 font-bold text-[11px] transition-colors cursor-pointer text-center border border-indigo-500/20"
                      >
                        Assign Courses
                      </button>

                      {tc.status === 'pending' && (
                        <>
                          <button
                            onClick={() => handleApproveTeacher(tc.id)}
                            className="px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-[11px] transition-colors cursor-pointer shadow-xs"
                          >
                            Approve
                          </button>
                          <button
                            onClick={() => handleRejectTeacher(tc.id)}
                            className="px-3 py-1.5 rounded-lg bg-rose-600 hover:bg-rose-700 text-white font-bold text-[11px] transition-colors cursor-pointer shadow-xs"
                          >
                            Reject
                          </button>
                        </>
                      )}

                      <button
                        onClick={() => handleOpenEditFaculty(tc)}
                        className="py-1.5 px-2.5 rounded-lg bg-slate-100 dark:bg-white/5 hover:bg-slate-200 dark:hover:bg-white/10 border border-slate-200 dark:border-white/10 text-slate-700 dark:text-slate-300 font-bold text-[11px] transition-colors cursor-pointer flex items-center justify-center gap-1"
                        title={`Edit ${tc.name}`}
                      >
                        <Pencil className="w-3.5 h-3.5 text-slate-600 dark:text-slate-400" />
                        <span>Edit</span>
                      </button>

                      <button
                        onClick={() => setTeacherToDelete(tc)}
                        className="p-1.5 rounded-lg text-rose-500 dark:text-rose-400 hover:bg-rose-500/10 border border-rose-200 dark:border-rose-500/20 transition-colors cursor-pointer"
                        title={`Delete ${tc.name}`}
                        aria-label={`Delete ${tc.name}`}
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* TAB 5: COURSES & LMS */}
          {activeTab === 'courses' && (
            <div className="space-y-6 animate-fadeIn">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 glass-card p-6 rounded-3xl border border-slate-200/80 dark:border-white/10 shadow-sm">
                <div>
                  <div className="flex items-center gap-2 text-[11px] font-bold text-indigo-600 dark:text-indigo-400 uppercase tracking-wider mb-1">
                    <BookOpen className="w-4 h-4" />
                    <span>Curriculum & Batch Administration</span>
                  </div>
                  <h2 className="font-serif text-2xl font-bold text-slate-900 dark:text-white">
                    Published Law Coaching Programs ({courses.length})
                  </h2>
                  <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                    Judiciary, CLAT, AILET, and LL.M Foundation syllabi synchronized with student learning portal.
                  </p>
                </div>

                <div className="flex items-center gap-3">
                  <button
                    onClick={() => {
                      if (teachers.length > 0 && !newCourseTeacherId) {
                        setNewCourseTeacherId(teachers[0].id);
                      }
                      setShowAddCourseModal(true);
                    }}
                    className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-gradient-to-r from-indigo-600 to-violet-600 hover:from-indigo-700 hover:to-violet-700 text-white text-xs font-bold transition-all shadow-md btn-press cursor-pointer"
                  >
                    <Plus className="w-4 h-4" />
                    <span>+ Create Course & Assign Faculty</span>
                  </button>
                </div>
              </div>

              {/* Courses Grid */}
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
                {courses.map((crs) => (
                  <div
                    key={crs.id}
                    className="glass-card rounded-2xl border border-slate-200/80 dark:border-white/10 p-5 shadow-sm hover:shadow-md transition-all flex flex-col justify-between"
                  >
                    <div>
                      {crs.thumbnail && (
                        <div className="relative h-32 w-full rounded-xl overflow-hidden mb-3 bg-slate-100 dark:bg-white/5">
                          <Image
                            src={crs.thumbnail}
                            alt={crs.title}
                            fill
                            className="object-cover"
                            sizes="(max-width: 768px) 100vw, 33vw"
                          />
                          <span className="absolute top-2 left-2 px-2 py-0.5 rounded-full bg-black/60 text-white text-[9px] font-bold uppercase backdrop-blur-xs">
                            {crs.category}
                          </span>
                        </div>
                      )}

                      <div className="flex items-center justify-between mb-2">
                        <span className="px-2 py-0.5 rounded-full bg-indigo-500/10 text-indigo-600 dark:text-indigo-400 border border-indigo-500/20 text-[10px] font-bold uppercase">
                          {crs.category}
                        </span>
                        <span className="font-bold text-xs text-slate-900 dark:text-white font-mono">
                          ₹{crs.price.toLocaleString('en-IN')}
                        </span>
                      </div>
                      <h3 className="font-serif font-bold text-base text-slate-900 dark:text-white mb-1">
                        {crs.title}
                      </h3>
                      <p className="text-xs text-slate-500 dark:text-slate-400 line-clamp-2 mb-3">
                        {crs.headline}
                      </p>
                      <div className="p-3 rounded-xl bg-[#F0F3FF] text-[11px] space-y-1 text-[#58413D]">
                        <div>
                          <strong>Assigned Faculty:</strong> <span className="text-[#89190E] font-bold">{crs.instructorName}</span>
                        </div>
                        <div>
                          <strong>Curriculum:</strong> {crs.sections?.length || 0} Modules • {crs.totalDuration} • {crs.totalLectures || 0} Lectures
                        </div>
                        <div>
                          <strong>Rating:</strong> â­ {crs.rating} ({crs.reviewCount} reviews)
                        </div>

                        {/* Recent Sequential Lectures Preview */}
                        {crs.sections && crs.sections[0]?.lectures?.length > 0 && (
                          <div className="pt-2 border-t border-[#E8EEFF]/80 mt-2 space-y-1">
                            <span className="text-[10px] font-mono font-bold uppercase text-[#071B37] block">
                              Lectures Published ({crs.sections[0].lectures.length}):
                            </span>
                            <div className="space-y-0.5">
                              {crs.sections[0].lectures.slice(0, 3).map((lec) => (
                                <div key={lec.id} className="flex items-center justify-between text-[10px] text-gray-600 truncate">
                                  <span className="truncate pr-1">
                                    • {lec.title}
                                  </span>
                                  <span className="font-mono text-[9px] text-gray-400 shrink-0">{lec.duration}</span>
                                </div>
                              ))}
                              {crs.sections[0].lectures.length > 3 && (
                                <span className="text-[9px] text-[#89190E] font-semibold block">
                                  +{crs.sections[0].lectures.length - 3} more lectures
                                </span>
                              )}
                            </div>
                          </div>
                        )}
                      </div>
                    </div>

                    <div className="pt-3 border-t border-gray-100 mt-4 flex flex-wrap items-center justify-between text-xs gap-2">
                      <div className="flex items-center gap-1.5 flex-wrap">
                        <button
                          onClick={() => {
                            setSelectedCourseForFacultyAssign(crs);
                            setAssignFacultyTargetTeacherId(crs.instructorId || teachers[0]?.id || '');
                            setAssignFacultyCustomName('');
                            setAssignFacultyAutoEnroll(true);
                          }}
                          className="px-2.5 py-1.5 rounded-lg bg-[#F0F3FF] hover:bg-[#E8EEFF] text-[#071B37] font-bold text-[11px] transition-colors cursor-pointer flex items-center gap-1"
                          title="Assign this course to a specific faculty member by name"
                        >
                          <UserCheck className="w-3.5 h-3.5 text-[#89190E]" />
                          <span>Assign Faculty</span>
                        </button>

                        <button
                          onClick={() => {
                            setSelectedCourseForLecture(crs);
                            setNewLectureTitle('');
                            setNewLectureVideoUrl('');
                          }}
                          className="px-2.5 py-1.5 rounded-lg bg-[#FFF9EF] hover:bg-[#FCEFD8] border border-[#EFC988] text-[#89190E] font-bold text-[11px] transition-colors cursor-pointer flex items-center gap-1"
                        >
                          <Plus className="w-3.5 h-3.5" />
                          <span>+ Add Lecture</span>
                        </button>

                        <button
                          onClick={() => handleOpenEditCourse(crs)}
                          className="px-2.5 py-1.5 rounded-lg bg-emerald-50 hover:bg-emerald-100 border border-emerald-200 text-emerald-800 font-bold text-[11px] transition-colors cursor-pointer flex items-center gap-1"
                          title="Edit Course Details & Price"
                        >
                          <Pencil className="w-3.5 h-3.5 text-emerald-700" />
                          <span>Edit</span>
                        </button>
                      </div>

                      <div className="flex items-center gap-2">
                        <button
                          onClick={() => setCourseToDelete(crs)}
                          className="p-1.5 rounded-lg text-red-500 hover:bg-red-50 hover:text-red-700 transition-colors cursor-pointer"
                          title="Delete Course from Website"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                        <Link
                          href={`/courses`}
                          target="_blank"
                          className="text-[#89190E] font-bold hover:underline flex items-center gap-1 shrink-0"
                        >
                          <span>View Public Page</span>
                          <ArrowUpRight className="w-3.5 h-3.5" />
                        </Link>
                      </div>
                    </div>
                  </div>
                ))}
              </div>

            </div>
          )}

          {/* TAB 6: WEBSITE GALLERY MANAGEMENT (AUDIO 3 SPECIFIC: DIRECT LINK TO /gallery) */}
          {activeTab === 'gallery' && (
            <div className="space-y-6 animate-fadeIn">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-white p-6 rounded-2xl border border-[#E8EEFF] shadow-xs">
                <div>
                  <div className="flex items-center gap-2 text-[11px] font-bold text-[#89190E] uppercase tracking-wider mb-1">
                    <ImageIcon className="w-4 h-4" />
                    <span>Website Gallery Synchronization</span>
                  </div>
                  <h2 className="font-serif text-2xl font-bold text-[#071B37]">
                    Public Campus Media ({galleryItems.length})
                  </h2>
                  <p className="text-xs text-[#58413D] mt-0.5">
                    Images and videos uploaded here instantly reflect on the public{' '}
                    <Link href="/gallery" target="_blank" className="text-[#89190E] font-bold underline">
                      /gallery
                    </Link>{' '}
                    page. Hard refresh safe.
                  </p>
                </div>

                <div className="flex items-center gap-3">
                  <button
                    onClick={() => setShowAddGalleryModal(true)}
                    className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-[#89190E] hover:bg-[#65130D] text-white text-xs font-bold transition-all shadow-xs cursor-pointer"
                  >
                    <Plus className="w-4 h-4" />
                    <span>+ Upload Media to /gallery</span>
                  </button>
                  <Link
                    href="/gallery"
                    target="_blank"
                    className="inline-flex items-center gap-1 px-3.5 py-2.5 rounded-xl bg-white hover:bg-[#F0F3FF] text-[#071B37] border border-[#E8EEFF] text-xs font-bold transition-all"
                  >
                    <span>View /gallery</span>
                    <ArrowUpRight className="w-3.5 h-3.5 text-[#89190E]" />
                  </Link>
                </div>
              </div>

              {/* Gallery Grid */}
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
                {galleryItems.map((item) => (
                  <div
                    key={item.id}
                    className="bg-white rounded-2xl border border-[#E8EEFF] overflow-hidden shadow-xs hover:shadow-md transition-all flex flex-col justify-between group"
                  >
                    <div className="relative h-48 w-full bg-gray-100 overflow-hidden">
                      <Image
                        src={item.image}
                        alt={item.title}
                        fill
                        unoptimized
                        sizes="(max-width: 768px) 100vw, 33vw"
                        className="object-cover group-hover:scale-105 transition-transform duration-500"
                      />
                      <span className="absolute top-3 left-3 px-2.5 py-1 rounded-full bg-[#10233F]/90 text-white text-[10px] font-bold uppercase tracking-wider backdrop-blur-xs">
                        {item.category}
                      </span>
                    </div>

                    <div className="p-4 flex-1 flex flex-col justify-between">
                      <div>
                        <span className="text-[10px] font-bold uppercase tracking-wider text-[#89190E] block mb-0.5">
                          {item.tagline}
                        </span>
                        <h3 className="font-serif font-bold text-sm text-[#071B37] mb-1">
                          {item.title}
                        </h3>
                        <p className="text-xs text-[#58413D] line-clamp-2">
                          {item.desc}
                        </p>
                      </div>

                      <div className="pt-3 border-t border-gray-100 mt-3 flex items-center justify-between">
                        <span className="text-[10px] font-mono text-gray-400">
                          ID: #{item.id}
                        </span>
                        <div className="flex items-center gap-2">
                          <button
                            onClick={() => handleOpenEditGallery(item)}
                            className="px-2.5 py-1 rounded-lg bg-blue-50 hover:bg-blue-600 hover:text-white text-blue-600 text-xs font-bold transition-colors flex items-center gap-1 cursor-pointer"
                            title="Edit Gallery Media"
                          >
                            <Edit3 className="w-3.5 h-3.5" />
                            <span>Edit</span>
                          </button>
                          <button
                            onClick={() => setGalleryToDelete(item)}
                            className="px-2.5 py-1 rounded-lg bg-red-50 hover:bg-red-600 hover:text-white text-red-600 text-xs font-bold transition-colors flex items-center gap-1 cursor-pointer"
                            title="Delete Gallery Media"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                            <span>Delete</span>
                          </button>
                        </div>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* TAB 7: INSTITUTIONAL TRANSACTIONS & RECEIPTS */}
          {activeTab === 'transactions' && (
            <div className="space-y-6 animate-fadeIn">
              {/* Professional Financial Header */}
              <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 bg-white p-6 rounded-2xl border border-[#E8EEFF] shadow-xs">
                <div>
                  <div className="flex items-center gap-2 text-[11px] font-bold text-[#89190E] uppercase tracking-wider mb-1">
                    <Receipt className="w-4 h-4" />
                    <span>Institutional Finance & Accounts</span>
                  </div>
                  <h2 className="font-serif text-2xl font-bold text-[#071B37]">
                    Fee Collections & Admissions Transactions
                  </h2>
                  <p className="text-xs text-[#58413D] mt-0.5">
                    Live reconciled admissions revenue, student fee receipts, and institutional audit ledger.
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-2.5">
                  <button
                    type="button"
                    onClick={() => {
                      setManualInvoiceSelectedStudent(null);
                      setShowCreateManualInvoiceModal(true);
                    }}
                    className="px-4 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold flex items-center gap-2 shadow-xs transition-colors cursor-pointer"
                  >
                    <FileText className="w-3.5 h-3.5" />
                    <span>+ Create Manual Invoice</span>
                  </button>

                  {students.length > 0 && (
                    <button
                      type="button"
                      onClick={() => {
                        setStudentForCollectFee(students[0]);
                        setCollectFeeAmount(String(students[0].dueFee || ''));
                      }}
                      className="px-4 py-2.5 rounded-xl bg-[#89190E] hover:bg-[#6e130a] text-white text-xs font-bold flex items-center gap-2 shadow-xs transition-colors cursor-pointer"
                    >
                      <Plus className="w-3.5 h-3.5" />
                      <span>Record Fee Payment</span>
                    </button>
                  )}

                  <button
                    type="button"
                    onClick={() => {
                      fetchTransactions();
                      showToast('Transactions ledger refreshed.');
                    }}
                    className="p-2.5 rounded-xl border border-[#D5E1ED] bg-white hover:bg-gray-50 text-gray-600 transition-colors cursor-pointer"
                    title="Refresh transactions ledger"
                  >
                    <RefreshCw className="w-4 h-4" />
                  </button>
                </div>
              </div>

              {/* Financial Metrics Strip */}
              <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                <div className="bg-white p-5 rounded-2xl border border-[#E8EEFF] shadow-xs">
                  <span className="text-[11px] font-bold uppercase tracking-wider text-gray-400 block">
                    Total Captured Revenue
                  </span>
                  <div className="font-serif font-bold text-2xl text-[#071B37] mt-1">
                    ₹
                    {(
                      transactions.reduce((acc, t) => acc + (t.amount || 0), 0)
                    ).toLocaleString('en-IN')}
                  </div>
                  <span className="text-[11px] text-emerald-600 font-bold block mt-0.5">
                    100% Settled in INR
                  </span>
                </div>

                <div className="bg-white p-5 rounded-2xl border border-[#E8EEFF] shadow-xs">
                  <span className="text-[11px] font-bold uppercase tracking-wider text-gray-400 block">
                    Completed Transactions
                  </span>
                  <div className="font-serif font-bold text-2xl text-[#071B37] mt-1">
                    {transactions.length}
                  </div>
                  <span className="text-[11px] text-gray-500 font-medium block mt-0.5">
                    Admission fee settlements
                  </span>
                </div>

                <div className="bg-white p-5 rounded-2xl border border-[#E8EEFF] shadow-xs">
                  <span className="text-[11px] font-bold uppercase tracking-wider text-gray-400 block">
                    Audit Settlement
                  </span>
                  <div className="font-serif font-bold text-2xl text-emerald-600 mt-1">
                    100.0%
                  </div>
                  <span className="text-[11px] text-emerald-700 font-medium block mt-0.5">
                    Fully Reconciled & Compliant
                  </span>
                </div>

                <div className="bg-white p-5 rounded-2xl border border-[#E8EEFF] shadow-xs">
                  <span className="text-[11px] font-bold uppercase tracking-wider text-gray-400 block">
                    Payment Gateway
                  </span>
                  <div className="font-serif font-bold text-xl text-[#071B37] mt-1">
                    Institutional Active
                  </div>
                  <span className="text-[11px] text-emerald-700 font-medium block mt-0.5">
                    Secure UPI, Cards & NetBanking
                  </span>
                </div>
              </div>

              {/* Transactions Ledger Table */}
              <div className="bg-white rounded-2xl border border-[#E8EEFF] shadow-xs overflow-hidden">
                <div className="p-5 border-b border-[#E8EEFF] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div>
                    <h3 className="font-serif font-bold text-base text-[#071B37]">
                      Live Admissions Transactions Ledger
                    </h3>
                    <p className="text-xs text-gray-500 mt-0.5">
                      All official student fee collections, online settlements, and authentic institutional receipts.
                    </p>
                  </div>
                  <span className="text-xs font-mono font-bold text-gray-500 bg-gray-100 px-3 py-1 rounded-lg">
                    {transactions.length} Records Found
                  </span>
                </div>

                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs border-collapse">
                    <thead>
                      <tr className="bg-[#F0F3FF] uppercase font-bold text-[10px] text-[#8C716C] tracking-wider border-b border-[#E8EEFF]">
                        <th className="py-3.5 px-4">Receipt / Trans ID</th>
                        <th className="py-3.5 px-4">Student Scholar</th>
                        <th className="py-3.5 px-4">Course Enrolled</th>
                        <th className="py-3.5 px-4">Amount</th>
                        <th className="py-3.5 px-4">Payment Method</th>
                        <th className="py-3.5 px-4">Status</th>
                        <th className="py-3.5 px-4">Timestamp</th>
                        <th className="py-3.5 px-4 text-right">Actions</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#E8EEFF]">
                      {transactions.length === 0 ? (
                        <tr>
                          <td colSpan={8} className="py-12 text-center text-xs text-gray-400 font-sans">
                            No payment transactions recorded yet. Real transactions will automatically appear here when student fees are settled via Razorpay or direct fee collection.
                          </td>
                        </tr>
                      ) : (
                        transactions.map((txn) => (
                          <tr key={txn.id} className="hover:bg-[#F0F3FF]/50 transition-colors">
                            <td className="py-3.5 px-4 font-mono font-bold text-[#89190E]">
                              {txn.id}
                              <span className="block text-[9px] font-mono text-gray-400">
                                {(txn.razorpayPaymentId || txn.orderId || txn.razorpayOrderId) ? `Ref: ${txn.razorpayPaymentId || txn.orderId || txn.razorpayOrderId}` : ''}
                              </span>
                            </td>
                            <td className="py-3.5 px-4 font-bold text-[#071B37]">
                              {txn.studentName}
                              {txn.studentPhone && (
                                <span className="block text-[10px] text-gray-400 font-mono">
                                  {txn.studentPhone}
                                </span>
                              )}
                            </td>
                            <td className="py-3.5 px-4 text-[#58413D] max-w-xs truncate font-medium">
                              {txn.courseTitle}
                            </td>
                            <td className="py-3.5 px-4 font-serif font-extrabold text-[#071B37]">
                              ₹{txn.amount?.toLocaleString('en-IN') || '0'}
                            </td>
                            <td className="py-3.5 px-4 text-[#58413D]">
                              {txn.paymentMethod || 'Online Gateway'}
                            </td>
                            <td className="py-3.5 px-4">
                              <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-emerald-100 text-emerald-800 text-[10px] font-bold">
                                <CheckCircle2 className="w-3 h-3 text-emerald-600" />
                                Verified & Settled ✓
                              </span>
                            </td>
                            <td className="py-3.5 px-4 text-gray-500 font-mono text-[11px]">
                              {txn.timestamp}
                            </td>
                            <td className="py-3.5 px-4 text-right">
                              <button
                                type="button"
                                onClick={() => setSelectedTxnForReceipt(txn)}
                                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-[#D5E1ED] text-xs font-bold text-[#071B37] hover:bg-[#F0F3FF] hover:border-[#89190E] transition-colors cursor-pointer"
                                title="View & Edit Official Tax Invoice / Receipt"
                              >
                                <FileText className="w-3.5 h-3.5 text-[#89190E]" />
                                <span>Receipt / Invoice</span>
                              </button>
                              <button
                                type="button"
                                onClick={() => setTxnToDelete(txn)}
                                className="inline-flex items-center gap-1 px-2 py-1.5 rounded-xl border border-rose-200 text-xs font-bold text-rose-600 hover:bg-rose-50 hover:border-rose-400 transition-colors cursor-pointer ml-1.5"
                                title="Permanently Delete Transaction"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            </td>
                          </tr>
                        ))
                      )}
                    </tbody>
                  </table>
                </div>
              </div>

                    {/* ── MODAL: COLLECT / RECORD FEE PAYMENT ── */}
      {studentForCollectFee && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs animate-fadeIn">
          <div className="w-full max-w-md bg-white rounded-3xl p-6 sm:p-8 shadow-2xl border border-[#E8DCCB] relative">
            <button
              onClick={() => setStudentForCollectFee(null)}
              className="absolute top-5 right-5 text-gray-400 hover:text-gray-700 cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>

            <div className="flex items-center gap-3 mb-5">
              <div className="w-10 h-10 rounded-xl bg-amber-100 text-amber-800 flex items-center justify-center">
                <Receipt className="w-5 h-5" />
              </div>
              <div>
                <span className="text-[10px] font-bold uppercase tracking-wider text-amber-800">
                  Accounts & Fee Reconciliation
                </span>
                <h3 className="font-serif text-lg font-bold text-[#10233F]">
                  Record Fee Payment
                </h3>
                <p className="text-xs text-gray-500">
                  Record official fee collection & generate authentic receipt.
                </p>
              </div>
            </div>

            <div className="p-3.5 rounded-xl bg-[#F0F3FF] text-xs space-y-1.5 mb-4">
              <div className="flex justify-between">
                <span className="text-gray-500">Student:</span>
                <strong className="text-[#10233F]">{studentForCollectFee.name}</strong>
              </div>
              <div className="flex justify-between">
                <span className="text-gray-500">Mobile:</span>
                <span className="font-mono text-[#10233F]">+91 {studentForCollectFee.phone}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-gray-500">Course / Stream:</span>
                <span className="font-semibold text-indigo-900">{studentForCollectFee.stream}</span>
              </div>
              <div className="flex justify-between border-t border-gray-200 pt-1.5 mt-1.5">
                <span className="text-gray-500">Current Balance Due:</span>
                <span className="font-mono font-bold text-[#89190E]">
                  ₹{(studentForCollectFee.dueFee ?? Math.max(0, (studentForCollectFee.totalFee || 0) - (studentForCollectFee.paidFee || 0))).toLocaleString('en-IN')}
                </span>
              </div>
            </div>

            <form onSubmit={handleRecordFeePayment} className="space-y-4">
              <div>
                <label className="block text-xs font-bold uppercase text-[#10233F] mb-1">
                  Amount to Collect (₹) *
                </label>
                <input
                  type="number"
                  required
                  min="1"
                  value={collectFeeAmount}
                  onChange={(e) => setCollectFeeAmount(e.target.value)}
                  placeholder="e.g. 25000"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-[#E8DCCB] text-xs font-mono font-bold text-[#89190E] focus:outline-none focus:border-[#89190E]"
                />
              </div>

              <div>
                <label className="block text-xs font-bold uppercase text-[#10233F] mb-1">
                  Payment Mode *
                </label>
                <select
                  value={collectFeePaymentMethod}
                  onChange={(e) => setCollectFeePaymentMethod(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-[#E8DCCB] text-xs text-[#10233F] focus:outline-none focus:border-[#89190E]"
                >
                  <option value="UPI">UPI (Google Pay / PhonePe / Paytm)</option>
                  <option value="Cash Counter">Cash Counter / Campus Desk</option>
                  <option value="Bank Transfer (NEFT/RTGS)">Bank Transfer (NEFT / RTGS)</option>
                  <option value="Cheque / DD">Demand Draft / Cheque</option>
                  <option value="Card (POS Machine)">Debit / Credit Card (POS Machine)</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-bold uppercase text-[#10233F] mb-1">
                  Fee Category / Remarks
                </label>
                <input
                  type="text"
                  value={collectFeeRemarks}
                  onChange={(e) => setCollectFeeRemarks(e.target.value)}
                  placeholder="e.g. First Installment Tuition Clearance"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-[#E8DCCB] text-xs text-[#10233F] focus:outline-none focus:border-[#89190E]"
                />
              </div>

              <div className="pt-2 flex gap-3">
                <button
                  type="button"
                  onClick={() => setStudentForCollectFee(null)}
                  disabled={isSubmittingCollectFee}
                  className="flex-1 py-2.5 rounded-xl border border-[#E8DCCB] text-xs font-bold text-gray-600 hover:bg-gray-50 cursor-pointer disabled:opacity-50"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isSubmittingCollectFee || !collectFeeAmount}
                  className="flex-1 py-2.5 rounded-xl bg-[#89190E] hover:bg-[#65130D] text-white text-xs font-bold shadow-xs cursor-pointer disabled:opacity-50 flex items-center justify-center gap-2"
                >
                  {isSubmittingCollectFee ? (
                    <RefreshCw className="w-4 h-4 animate-spin" />
                  ) : (
                    <Check className="w-4 h-4" />
                  )}
                  <span>Record & View Receipt</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Official GST Tax Invoice & Fee Receipt Modal */}
              {selectedTxnForReceipt && (
                <FeeReceiptModal
                  transaction={selectedTxnForReceipt}
                  allowEdit={true}
                  availableCourses={courses}
                  onSave={(savedInvoice) => handleUpdateTransactionInvoice(selectedTxnForReceipt, savedInvoice)}
                  onDelete={handleDeleteTransaction}
                  onClose={() => setSelectedTxnForReceipt(null)}
                />
              )}

      {/* Transaction Delete Confirmation Modal */}
      {txnToDelete && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs animate-fadeIn">
          <div className="w-full max-w-md bg-white rounded-3xl p-6 sm:p-8 shadow-2xl border border-red-200 text-center">
            <Trash2 className="w-10 h-10 text-red-400 mx-auto mb-3" />
            <h3 className="font-serif font-bold text-lg text-[#071B37] mb-2">Delete Transaction & Invoice?</h3>
            <p className="text-xs text-gray-500 mb-5 leading-relaxed">
              Are you sure you want to permanently delete <strong>{txnToDelete.id}</strong> (₹{txnToDelete.amount?.toLocaleString('en-IN')})? This amount will be deducted from Total Captured Revenue.
            </p>
            <div className="flex gap-3">
              <button onClick={() => setTxnToDelete(null)} disabled={isDeletingTxn} className="flex-1 py-2.5 rounded-xl border border-gray-200 text-xs font-bold text-gray-600 hover:bg-gray-50 cursor-pointer disabled:opacity-50">Cancel</button>
              <button onClick={() => handleDeleteTransaction(txnToDelete.id)} disabled={isDeletingTxn} className="flex-1 py-2.5 rounded-xl bg-red-600 hover:bg-red-700 text-white text-xs font-bold shadow-xs cursor-pointer disabled:opacity-50 flex items-center justify-center gap-2">
                {isDeletingTxn ? 'Deleting...' : 'Delete Permanently'}
              </button>
            </div>
          </div>
        </div>
      )}

              {/* Create Manual Invoice Modal */}
              {showCreateManualInvoiceModal && (
                <FeeReceiptModal
                  isCreateMode={true}
                  allowEdit={true}
                  availableCourses={courses}
                  prefillStudent={manualInvoiceSelectedStudent}
                  availableStudents={students}
                  onSave={handleSaveManualInvoice}
                  onClose={() => {
                    setShowCreateManualInvoiceModal(false);
                    setManualInvoiceSelectedStudent(null);
                  }}
                />
              )}
            </div>
          )}

          {/* ================================================================ */}
          {/* TAB: MARKETING TEAM MANAGEMENT                                  */}
          {/* ================================================================ */}
          {activeTab === 'marketing' && (
            <div className="space-y-6">
              {/* Top Banner & Quick Actions */}
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-white p-6 rounded-2xl border border-[#E8EEFF] shadow-xs">
                <div>
                  <div className="flex items-center gap-2">
                    <h2 className="text-xl font-serif font-black text-[#071B37]">
                      Marketing & Outreach Staff Management
                    </h2>
                    <span className="px-2.5 py-0.5 rounded-full bg-[#89190E]/10 text-[#89190E] border border-[#89190E]/20 text-[11px] font-bold">
                      {marketingUsers.length} Staff Members
                    </span>
                  </div>
                  <p className="text-xs text-gray-500 mt-1 max-w-2xl leading-relaxed">
                    Marketing executives sign in at <strong className="text-[#89190E]">/marketing/login</strong> to publish & delete public website articles, assign incoming leads to receptionists, and monitor front desk follow-up ratios.
                  </p>
                </div>

                <div className="flex items-center gap-3">
                  <Link
                    href="/marketing"
                    target="_blank"
                    className="px-4 py-2.5 rounded-xl border border-gray-200 text-xs font-bold text-gray-700 hover:bg-gray-50 flex items-center gap-1.5 transition-colors"
                  >
                    <ExternalLink className="w-3.5 h-3.5" />
                    <span>Open Marketing Portal</span>
                  </Link>

                  <button
                    onClick={() => {
                      setNewMarketingName('');
                      setNewMarketingPhone('');
                      setNewMarketingEmail('');
                      setNewMarketingPassword('Marketing@MSI2026');
                      setNewMarketingDesignation('Marketing Executive');
                      setShowAddMarketingModal(true);
                    }}
                    className="px-5 py-2.5 rounded-xl bg-[#89190E] hover:bg-[#70140B] text-white text-xs font-bold flex items-center gap-2 shadow-md shadow-[#89190E]/20 transition-all cursor-pointer"
                  >
                    <Plus className="w-4 h-4" />
                    <span>+ Add Marketing Member</span>
                  </button>
                </div>
              </div>

              {/* Floating Bulk Action Bar */}
              {selectedMarketingIds.length > 0 && (
                <div className="bg-[#10233F] text-white px-5 py-3 rounded-2xl flex items-center justify-between shadow-xl border border-[#EFC988]/40 animate-slide-in">
                  <div className="flex items-center gap-3 text-xs">
                    <span className="w-2.5 h-2.5 rounded-full bg-[#EFC988] animate-pulse" />
                    <span>
                      <strong className="font-bold text-[#EFC988]">{selectedMarketingIds.length}</strong> of{' '}
                      {marketingUsers.length} marketing member(s) selected
                    </span>
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      onClick={() => setSelectedMarketingIds([])}
                      className="px-3 py-1.5 rounded-xl text-xs font-semibold text-gray-300 hover:text-white transition-colors cursor-pointer"
                    >
                      Deselect All
                    </button>
                    <button
                      onClick={() => setShowBulkDeleteMarketingModal(true)}
                      className="px-4 py-1.5 rounded-xl bg-red-600 hover:bg-red-700 text-white font-bold text-xs flex items-center gap-1.5 transition-colors cursor-pointer shadow-xs"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                      <span>Delete Selected ({selectedMarketingIds.length})</span>
                    </button>
                  </div>
                </div>
              )}

              {/* Marketing Staff Table */}
              <div className="bg-white rounded-2xl border border-[#E8EEFF] shadow-xs overflow-hidden">
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs">
                    <thead className="bg-[#F0F3FF]/70 text-[#58413D] uppercase tracking-wider text-[11px] border-b border-[#E8EEFF]">
                      <tr>
                        <th className="py-3 px-4 w-10 text-center">
                          <input
                            type="checkbox"
                            checked={isAllMarketingSelected}
                            onChange={toggleSelectAllMarketing}
                            className="w-4 h-4 rounded text-[#89190E] focus:ring-[#89190E] cursor-pointer"
                          />
                        </th>
                        <th className="py-3 px-4 font-bold">Staff Member</th>
                        <th className="py-3 px-4 font-bold">Designation</th>
                        <th className="py-3 px-4 font-bold">Login Mobile</th>
                        <th className="py-3 px-4 font-bold">Official Email</th>
                        <th className="py-3 px-4 font-bold">Portal Password</th>
                        <th className="py-3 px-4 font-bold">Status</th>
                        <th className="py-3 px-4 font-bold text-right">Actions</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#E8EEFF]">
                      {marketingUsers.length === 0 ? (
                        <tr>
                          <td colSpan={8} className="py-12 text-center text-gray-400">
                            No marketing members registered yet. Click &ldquo;+ Add Marketing Member&rdquo; to create credentials.
                          </td>
                        </tr>
                      ) : (
                        marketingUsers.map((user) => {
                          const isSelected = selectedMarketingIds.includes(user.id);
                          return (
                            <tr
                              key={user.id}
                              className={`transition-colors ${
                                isSelected ? 'bg-amber-50/60' : 'hover:bg-[#F0F3FF]/50'
                              }`}
                            >
                              <td className="py-3.5 px-4 text-center">
                                <input
                                  type="checkbox"
                                  checked={isSelected}
                                  onChange={() => toggleSelectMarketing(user.id)}
                                  className="w-4 h-4 rounded text-[#89190E] focus:ring-[#89190E] cursor-pointer"
                                />
                              </td>
                              <td className="py-3.5 px-4 font-medium">
                                <div className="font-bold text-[#071B37] text-sm">{user.name}</div>
                                <div className="text-[10px] text-gray-400 font-mono">ID: {user.id}</div>
                              </td>
                              <td className="py-3.5 px-4">
                                <span className="px-2 py-0.5 rounded-md bg-[#89190E]/5 text-[#89190E] font-semibold text-[11px]">
                                  {user.designation || 'Marketing Executive'}
                                </span>
                              </td>
                              <td className="py-3.5 px-4 font-mono font-bold text-[#071B37]">
                                +91 {user.phone}
                              </td>
                              <td className="py-3.5 px-4 font-mono text-gray-600">
                                {user.email || '—'}
                              </td>
                              <td className="py-3.5 px-4">
                                <div className="flex items-center gap-1.5">
                                  <span className="font-mono font-bold text-[#89190E] bg-gray-50 px-2 py-0.5 rounded border border-gray-200 text-xs">
                                    {user.password}
                                  </span>
                                  <button
                                    type="button"
                                    onClick={() => {
                                      navigator.clipboard.writeText(user.password);
                                      showToast(`Password for ${user.name} copied!`);
                                    }}
                                    className="p-1 text-gray-400 hover:text-[#89190E] cursor-pointer"
                                    title="Copy Password"
                                  >
                                    <Copy className="w-3.5 h-3.5" />
                                  </button>
                                </div>
                              </td>
                              <td className="py-3.5 px-4">
                                <span
                                  className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                                    user.status === 'active'
                                      ? 'bg-emerald-100 text-emerald-800'
                                      : 'bg-slate-100 text-slate-600'
                                  }`}
                                >
                                  {user.status}
                                </span>
                              </td>
                              <td className="py-3.5 px-4 text-right">
                                <div className="flex items-center justify-end gap-1.5">
                                  <button
                                    type="button"
                                    onClick={() => {
                                      const text = `MSI Marketing Desk Login:\nStaff Name: ${user.name}\nLogin Mobile: ${user.phone}\nPassword: ${user.password}\nPortal URL: ${typeof window !== 'undefined' ? window.location.origin : ''}/marketing/login`;
                                      navigator.clipboard.writeText(text);
                                      showToast(`WhatsApp credentials card for ${user.name} copied!`);
                                    }}
                                    className="p-1.5 rounded-lg border border-gray-200 text-gray-600 hover:text-emerald-700 hover:bg-emerald-50 transition-colors cursor-pointer"
                                    title="Copy WhatsApp Credentials"
                                  >
                                    <Share2 className="w-3.5 h-3.5" />
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => setMarketingUserToDelete(user)}
                                    className="p-1.5 rounded-lg border border-red-200 text-red-600 hover:bg-red-50 transition-colors cursor-pointer"
                                    title="Delete Marketing Account"
                                  >
                                    <Trash2 className="w-3.5 h-3.5" />
                                  </button>
                                </div>
                              </td>
                            </tr>
                          );
                        })
                      )}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          )}
        </main>
      </div>

      {/* â”€â”€ MODALS â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€ */}
      {/* 1. Add Student Modal */}
      {showAddStudentModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs animate-fadeIn">
          <div className="w-full max-w-lg bg-white rounded-3xl p-6 sm:p-8 shadow-2xl border border-[#E8DCCB] relative">
            <button
              onClick={() => setShowAddStudentModal(false)}
              className="absolute top-5 right-5 text-gray-400 hover:text-gray-700"
            >
              <X className="w-5 h-5" />
            </button>

            <div className="flex items-center gap-3 mb-5">
              <div className="w-10 h-10 rounded-xl bg-[#89190E]/10 text-[#89190E] flex items-center justify-center">
                <GraduationCap className="w-5 h-5" />
              </div>
              <div>
                <h3 className="font-serif text-lg font-bold text-[#10233F]">
                  Add Real Student Account
                </h3>
                <p className="text-xs text-gray-500">
                  Persists directly to disk. Student can log in immediately.
                </p>
              </div>
            </div>

            <form onSubmit={handleCreateStudent} className="space-y-4">
              <div>
                <label className="block text-xs font-bold uppercase text-[#10233F] mb-1">
                  Full Student Name *
                </label>
                <input
                  type="text"
                  required
                  value={newStudentName}
                  onChange={(e) => setNewStudentName(e.target.value)}
                  placeholder="e.g. Vikramaditya Rathore"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-[#E8DCCB] text-xs text-[#10233F] focus:outline-none focus:border-[#89190E]"
                />
              </div>

              <div>
                <label className="block text-xs font-bold uppercase text-[#10233F] mb-1">
                  10-Digit Mobile Number *
                </label>
                <input
                  type="text"
                  required
                  value={newStudentPhone}
                  onChange={(e) => setNewStudentPhone(e.target.value)}
                  placeholder="e.g. 9812345678"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-[#E8DCCB] text-xs text-[#10233F] font-mono focus:outline-none focus:border-[#89190E]"
                />
              </div>

              <div>
                <label className="block text-xs font-bold uppercase text-[#10233F] mb-1">
                  Enrolled Stream / Batch
                </label>
                <select
                  value={newStudentStream}
                  onChange={(e) => setNewStudentStream(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-[#E8DCCB] text-xs text-[#10233F] focus:outline-none focus:border-[#89190E]"
                >
                  <option value="PCS-J Punjab Judicial Services">PCS-J Punjab Judicial Services</option>
                  <option value="Judiciary Comprehensive Foundation & Procedural Law">Judiciary Comprehensive Foundation</option>
                  <option value="CLAT 2-Year Integrated Foundation">CLAT 2-Year Integrated Foundation</option>
                  <option value="CLAT 1-Year Fast-Track Target Batch">CLAT 1-Year Fast-Track Target Batch</option>
                  <option value="UGC NET Law & Jurisprudence">UGC NET Law & Jurisprudence</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-bold uppercase text-[#10233F] mb-1">
                  Assign LMS Courses (Optional)
                </label>
                <div className="max-h-36 overflow-y-auto rounded-xl border border-[#E8DCCB] p-2 space-y-1.5 bg-slate-50/50">
                  {courses.length === 0 ? (
                    <p className="text-[11px] text-gray-500 italic p-1">No LMS courses found</p>
                  ) : (
                    courses.map((crs) => {
                      const isChecked = newStudentCourseIds.includes(crs.id);
                      return (
                        <label
                          key={crs.id}
                          className={`flex items-center gap-2 p-2 rounded-lg text-xs cursor-pointer transition-colors ${
                            isChecked
                              ? 'bg-indigo-50 border border-indigo-200 text-indigo-900 font-semibold'
                              : 'hover:bg-gray-100 text-slate-700'
                          }`}
                        >
                          <input
                            type="checkbox"
                            checked={isChecked}
                            onChange={(e) => {
                              if (e.target.checked) {
                                setNewStudentCourseIds((prev) => [...prev, crs.id]);
                              } else {
                                setNewStudentCourseIds((prev) => prev.filter((id) => id !== crs.id));
                              }
                            }}
                            className="rounded border-gray-300 text-indigo-600 focus:ring-indigo-500"
                          />
                          <div className="flex-1 truncate">
                            <span className="truncate">{crs.title}</span>
                            {crs.category && (
                              <span className="ml-1.5 text-[10px] text-gray-400 font-mono">({crs.category})</span>
                            )}
                          </div>
                        </label>
                      );
                    })
                  )}
                </div>
                <p className="text-[10px] text-gray-400 mt-1">
                  Selected courses will be instantly accessible in the student LMS portal upon account creation.
                </p>
              </div>

              <div>
                <label className="block text-xs font-bold uppercase text-[#10233F] mb-1">
                  Email ID (Optional)
                </label>
                <input
                  type="email"
                  value={newStudentEmail}
                  onChange={(e) => setNewStudentEmail(e.target.value)}
                  placeholder="student@msi-institutes.edu.in"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-[#E8DCCB] text-xs text-[#10233F] focus:outline-none focus:border-[#89190E]"
                />
              </div>

              <div>
                <label className="block text-xs font-bold uppercase text-[#10233F] mb-1">
                  Portal Login Password
                </label>
                <input
                  type="text"
                  value={newStudentPassword}
                  onChange={(e) => setNewStudentPassword(e.target.value)}
                  placeholder="Student@MSI2026"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-[#E8DCCB] text-xs font-mono text-[#10233F] focus:outline-none focus:border-[#89190E]"
                />
              </div>

              <div className="grid grid-cols-2 gap-3 pt-1 border-t border-gray-100">
                <div>
                  <label className="block text-xs font-bold uppercase text-[#10233F] mb-1">
                    Total Course Fee (₹) *
                  </label>
                  <input
                    type="number"
                    min="0"
                    value={newStudentTotalFee}
                    onChange={(e) => setNewStudentTotalFee(e.target.value)}
                    placeholder="e.g. 50000"
                    className="w-full px-3.5 py-2.5 rounded-xl border border-[#E8DCCB] text-xs font-mono font-bold text-[#10233F] focus:outline-none focus:border-[#89190E]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold uppercase text-[#10233F] mb-1">
                    Initial Paid Amount (₹)
                  </label>
                  <input
                    type="number"
                    min="0"
                    value={newStudentPaidFee}
                    onChange={(e) => setNewStudentPaidFee(e.target.value)}
                    placeholder="e.g. 20000"
                    className="w-full px-3.5 py-2.5 rounded-xl border border-[#E8DCCB] text-xs font-mono font-bold text-emerald-700 focus:outline-none focus:border-[#89190E]"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold uppercase text-[#10233F] mb-1">
                  Next Due Date (Optional)
                </label>
                <input
                  type="text"
                  value={newStudentNextDueDate}
                  onChange={(e) => setNewStudentNextDueDate(e.target.value)}
                  placeholder="e.g. 15 Dec 2026"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-[#E8DCCB] text-xs text-[#10233F] focus:outline-none focus:border-[#89190E]"
                />
              </div>

              <div className="pt-3 flex gap-3">
                <button
                  type="button"
                  onClick={() => setShowAddStudentModal(false)}
                  className="flex-1 py-2.5 rounded-xl border border-[#E8DCCB] text-xs font-bold text-gray-600 hover:bg-gray-50"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isSubmittingStudent}
                  className="flex-1 py-2.5 rounded-xl bg-[#89190E] hover:bg-[#65130D] text-white text-xs font-bold flex items-center justify-center gap-2 shadow-xs cursor-pointer"
                >
                  {isSubmittingStudent ? (
                    <RefreshCw className="w-4 h-4 animate-spin" />
                  ) : (
                    <Check className="w-4 h-4" />
                  )}
                  <span>Save to Permanent Disk</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* 2. View Student Details Modal */}
      {selectedStudentForView && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs animate-fadeIn">
          <div className="w-full max-w-lg bg-white rounded-3xl p-6 sm:p-8 shadow-2xl border border-[#E8DCCB] relative">
            <button
              onClick={() => setSelectedStudentForView(null)}
              className="absolute top-5 right-5 text-gray-400 hover:text-gray-700"
            >
              <X className="w-5 h-5" />
            </button>

            <div className="flex items-center gap-3.5 mb-5">
              <div className="w-12 h-12 rounded-2xl bg-[#89190E] text-white flex items-center justify-center font-bold text-lg">
                {selectedStudentForView.name.slice(0, 2).toUpperCase()}
              </div>
              <div>
                <h3 className="font-serif text-xl font-bold text-[#10233F]">
                  {selectedStudentForView.name}
                </h3>
                <span className="text-xs text-[#89190E] font-semibold">
                  {selectedStudentForView.stream}
                </span>
              </div>
            </div>

            <div className="space-y-3 bg-[#F0F3FF] p-4 rounded-2xl text-xs">
              <div className="flex justify-between py-1 border-b border-gray-200">
                <span className="text-gray-500">Student ID:</span>
                <span className="font-mono font-bold text-[#10233F]">
                  {selectedStudentForView.id}
                </span>
              </div>
              <div className="flex justify-between py-1 border-b border-gray-200">
                <span className="text-gray-500">Mobile Number:</span>
                <span className="font-mono font-bold text-[#10233F]">
                  +91 {selectedStudentForView.phone}
                </span>
              </div>
              <div className="flex justify-between py-1 border-b border-gray-200">
                <span className="text-gray-500">Official Email:</span>
                <span className="font-mono text-[#10233F]">
                  {selectedStudentForView.email || '—'}
                </span>
              </div>
              <div className="flex justify-between py-1 border-b border-gray-200">
                <span className="text-gray-500">Registered On:</span>
                <span className="text-[#10233F]">
                  {selectedStudentForView.registeredAt
                    ? new Date(selectedStudentForView.registeredAt).toLocaleString('en-IN')
                    : 'Active'}
                </span>
              </div>
              <div className="flex justify-between items-center py-1 border-b border-gray-200">
                <span className="text-gray-500">Portal Password:</span>
                <div className="flex items-center gap-1.5">
                  <span className="font-mono font-bold text-[#89190E] bg-white px-2 py-0.5 rounded border border-gray-200">
                    {selectedStudentForView.password || 'Student@MSI2026'}
                  </span>
                  <button
                    type="button"
                    onClick={() => {
                      navigator.clipboard.writeText(selectedStudentForView.password || 'Student@MSI2026');
                      showToast('Student password copied to clipboard!');
                    }}
                    className="p-1 text-gray-400 hover:text-[#89190E] cursor-pointer"
                    title="Copy Password"
                  >
                    <Copy className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
              <div className="flex justify-between py-1">
                <span className="text-gray-500">Enrolled Batch:</span>
                <span className="font-semibold text-[#89190E]">
                  {selectedStudentForView.profile?.batch || selectedStudentForView.stream}
                </span>
              </div>
            </div>

            {/* Enrolled Courses */}
            <div className="mt-4 pt-3 border-t border-gray-100">
              <div className="flex items-center justify-between mb-2">
                <span className="text-xs font-bold uppercase text-[#10233F] flex items-center gap-1.5">
                  <BookOpen className="w-3.5 h-3.5 text-indigo-600" />
                  Enrolled LMS Courses
                </span>
                <span className="text-[10px] font-mono font-bold bg-indigo-50 text-indigo-700 px-2 py-0.5 rounded-full">
                  {
                    enrollments.filter(
                      (e) =>
                        e.studentPhone === selectedStudentForView.phone ||
                        e.studentId === selectedStudentForView.id
                    ).length
                  }{' '}
                  Active
                </span>
              </div>
              <div className="space-y-1.5 max-h-36 overflow-y-auto">
                {(() => {
                  const studentEnrs = enrollments.filter(
                    (e) =>
                      e.studentPhone === selectedStudentForView.phone ||
                      e.studentId === selectedStudentForView.id
                  );
                  if (studentEnrs.length === 0) {
                    return (
                      <p className="text-xs text-gray-400 italic p-2 bg-slate-50 rounded-xl text-center">
                        No courses currently enrolled. Click "+ Assign Course" below.
                      </p>
                    );
                  }
                  return studentEnrs.map((enr, idx) => (
                    <div
                      key={idx}
                      className="flex items-center justify-between p-2.5 rounded-xl bg-slate-50 border border-slate-200/60 text-xs"
                    >
                      <div className="flex items-center gap-2 truncate">
                        <CheckCircle2 className="w-3.5 h-3.5 text-emerald-500 shrink-0" />
                        <span className="font-semibold text-slate-800 truncate">
                          {enr.courseTitle || enr.courseId}
                        </span>
                      </div>
                      <span className="text-[10px] font-mono text-slate-400 shrink-0 ml-2">
                        {enr.enrolledAt
                          ? new Date(enr.enrolledAt).toLocaleDateString('en-IN')
                          : 'Active'}
                      </span>
                    </div>
                  ));
                })()}
              </div>
            </div>

            <div className="mt-5 flex items-center justify-between gap-3">
              <button
                type="button"
                onClick={() => {
                  const stu = selectedStudentForView;
                  setSelectedStudentForView(null);
                  setSelectedStudentForCourseAssign(stu);
                  setAssignCourseTargetCourseId(courses[0]?.id || '');
                }}
                className="px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-xs flex items-center gap-1.5 cursor-pointer shadow-xs"
              >
                <BookOpen className="w-3.5 h-3.5" />
                <span>+ Assign Course</span>
              </button>
              <button
                onClick={() => setSelectedStudentForView(null)}
                className="px-5 py-2 rounded-xl bg-[#10233F] text-white font-bold text-xs cursor-pointer"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}

      {/* 2b. Assign Course Directly to Student Modal */}
      {selectedStudentForCourseAssign && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs animate-fadeIn">
          <div className="w-full max-w-lg bg-white rounded-3xl p-6 sm:p-8 shadow-2xl border border-[#E8DCCB] relative">
            <button
              onClick={() => setSelectedStudentForCourseAssign(null)}
              className="absolute top-5 right-5 text-gray-400 hover:text-gray-700"
            >
              <X className="w-5 h-5" />
            </button>

            <div className="flex items-center gap-3 mb-5">
              <div className="w-10 h-10 rounded-xl bg-indigo-50 text-indigo-700 flex items-center justify-center">
                <BookOpen className="w-5 h-5" />
              </div>
              <div>
                <h3 className="font-serif text-lg font-bold text-[#10233F]">
                  Assign Course Directly to Student
                </h3>
                <p className="text-xs text-gray-500">
                  Direct Super Admin clearance. Course appears immediately on student&apos;s dashboard.
                </p>
              </div>
            </div>

            <div className="p-3.5 rounded-2xl bg-[#FFF9EF] border border-[#E8DCCB] mb-4 text-xs">
              <span className="text-gray-500 block">Assigning to:</span>
              <strong className="text-sm text-[#10233F] block font-serif">
                {selectedStudentForCourseAssign.name} (+91 {selectedStudentForCourseAssign.phone})
              </strong>
              <span className="text-[11px] text-[#89190E] font-medium block mt-0.5">
                Current Batch: {selectedStudentForCourseAssign.stream}
              </span>
            </div>

            <form onSubmit={handleAssignCourseToStudent} className="space-y-4">
              <div>
                <label className="block text-xs font-bold uppercase text-[#10233F] mb-1">
                  Select Course Program *
                </label>
                <select
                  required
                  value={assignCourseTargetCourseId}
                  onChange={(e) => setAssignCourseTargetCourseId(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-[#E8DCCB] text-xs text-[#10233F] focus:outline-none focus:border-[#89190E]"
                >
                  <option value="">-- Choose a course program --</option>
                  {courses.map((crs) => (
                    <option key={crs.id} value={crs.id}>
                      {crs.title} ({crs.category} • {crs.instructorName})
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-bold uppercase text-[#10233F] mb-1">
                  Directive / Dean Note (Visible on Student Dashboard)
                </label>
                <input
                  type="text"
                  value={assignCourseNote}
                  onChange={(e) => setAssignCourseNote(e.target.value)}
                  placeholder="e.g. Authorized by Super Admin Directorate for Academic Session 2026"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-[#E8DCCB] text-xs text-[#10233F] focus:outline-none focus:border-[#89190E]"
                />
              </div>

              <div className="pt-3 flex gap-3">
                <button
                  type="button"
                  onClick={() => setSelectedStudentForCourseAssign(null)}
                  className="flex-1 py-2.5 rounded-xl border border-[#E8DCCB] text-xs font-bold text-gray-600 hover:bg-gray-50 cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isSubmittingCourseAssign || !assignCourseTargetCourseId}
                  className="flex-1 py-2.5 rounded-xl bg-indigo-700 hover:bg-indigo-800 disabled:opacity-50 text-white text-xs font-bold flex items-center justify-center gap-2 shadow-sm cursor-pointer"
                >
                  {isSubmittingCourseAssign ? (
                    <RefreshCw className="w-4 h-4 animate-spin" />
                  ) : (
                    <Check className="w-4 h-4" />
                  )}
                  <span>Confirm Course Assignment</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* 3. Delete Student Confirmation Modal */}
      {studentToDelete && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs animate-fadeIn">
          <div className="w-full max-w-md bg-white rounded-3xl p-6 sm:p-8 shadow-2xl border border-red-200 text-center">
            <div className="w-12 h-12 rounded-full bg-red-100 text-red-600 flex items-center justify-center mx-auto mb-3">
              <AlertTriangle className="w-6 h-6" />
            </div>
            <h3 className="font-serif text-lg font-bold text-[#10233F] mb-1">
              Delete Student Account?
            </h3>
            <p className="text-xs text-gray-500 mb-5">
              Are you sure you want to permanently delete <strong>{studentToDelete.name}</strong> ({studentToDelete.phone})? This will immediately remove their account from disk and block student portal access.
            </p>
            <div className="flex gap-3">
              <button
                type="button"
                onClick={() => setStudentToDelete(null)}
                disabled={isDeletingStudent}
                className="flex-1 py-2.5 rounded-xl border border-gray-200 text-xs font-bold text-gray-600 hover:bg-gray-50 cursor-pointer disabled:opacity-50"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleDeleteStudent}
                disabled={isDeletingStudent}
                className="flex-1 py-2.5 rounded-xl bg-red-600 hover:bg-red-700 text-white text-xs font-bold shadow-xs cursor-pointer disabled:opacity-50 flex items-center justify-center gap-2"
              >
                {isDeletingStudent ? (
                  <>
                    <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                    <span>Deleting...</span>
                  </>
                ) : (
                  <span>Confirm Delete</span>
                )}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Bulk Delete Students Confirmation Modal */}
      {showBulkDeleteStudentsModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs animate-fadeIn">
          <div className="w-full max-w-md bg-white rounded-3xl p-6 sm:p-8 shadow-2xl border border-red-200 text-center">
            <div className="w-12 h-12 rounded-full bg-red-100 text-red-600 flex items-center justify-center mx-auto mb-3">
              <AlertTriangle className="w-6 h-6" />
            </div>
            <h3 className="font-serif text-lg font-bold text-[#10233F] mb-1">
              Delete {selectedStudentPhones.length} Selected Students?
            </h3>
            <p className="text-xs text-gray-500 mb-5 leading-relaxed">
              Are you sure you want to permanently delete all <strong>{selectedStudentPhones.length}</strong> selected student accounts? Their portal access, fee records, and credentials will be removed from disk immediately.
            </p>
            <div className="flex gap-3">
              <button
                type="button"
                onClick={() => setShowBulkDeleteStudentsModal(false)}
                disabled={isBulkDeletingStudents}
                className="flex-1 py-2.5 rounded-xl border border-gray-200 text-xs font-bold text-gray-600 hover:bg-gray-50 cursor-pointer disabled:opacity-50"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleBulkDeleteStudents}
                disabled={isBulkDeletingStudents}
                className="flex-1 py-2.5 rounded-xl bg-red-600 hover:bg-red-700 text-white text-xs font-bold shadow-xs cursor-pointer disabled:opacity-50 flex items-center justify-center gap-2"
              >
                {isBulkDeletingStudents ? (
                  <>
                    <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                    <span>Deleting ({selectedStudentPhones.length})...</span>
                  </>
                ) : (
                  <>
                    <Trash2 className="w-3.5 h-3.5" />
                    <span>Delete All {selectedStudentPhones.length}</span>
                  </>
                )}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* 3b. Student Credentials Success Dialog */}
      {createdStudentCredentials && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs animate-fadeIn">
          <div className="w-full max-w-md bg-white rounded-3xl p-6 sm:p-8 shadow-2xl border border-emerald-200 text-center">
            <div className="w-12 h-12 rounded-full bg-emerald-100 text-emerald-700 flex items-center justify-center mx-auto mb-3">
              <CheckCircle2 className="w-6 h-6" />
            </div>
            <h3 className="font-serif text-xl font-bold text-[#10233F] mb-1">
              Student Account Created!
            </h3>
            <p className="text-xs text-gray-500 mb-4">
              Share these credentials with the student. They can log in immediately at the Student Portal.
            </p>
            <div className="p-4 rounded-2xl bg-[#F0F3FF] text-left text-xs space-y-2 mb-5 font-sans">
              <div className="flex justify-between">
                <span className="text-gray-500">Student Name:</span>
                <span className="font-bold text-[#10233F]">{createdStudentCredentials.name}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-gray-500">Mobile / Login ID:</span>
                <span className="font-mono font-bold text-[#10233F]">{createdStudentCredentials.phone}</span>
              </div>
              <div className="flex justify-between items-center">
                <span className="text-gray-500">Password:</span>
                <span className="font-mono font-bold text-[#89190E] bg-white px-2 py-0.5 rounded border border-gray-200">
                  {createdStudentCredentials.pass}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-gray-500">Enrolled Stream:</span>
                <span className="font-semibold text-emerald-800">{createdStudentCredentials.stream}</span>
              </div>
            </div>
            <div className="flex gap-3">
              <button
                type="button"
                onClick={() => {
                  const text = `MSI Student Login Credentials:\nName: ${createdStudentCredentials.name}\nLogin Mobile: ${createdStudentCredentials.phone}\nPassword: ${createdStudentCredentials.pass}\nStream: ${createdStudentCredentials.stream}\nPortal: ${typeof window !== 'undefined' ? window.location.origin : ''}/student/login`;
                  navigator.clipboard.writeText(text);
                  showToast('Credentials copied to clipboard!');
                }}
                className="flex-1 py-2.5 rounded-xl border border-[#E8DCCB] text-xs font-bold text-[#10233F] hover:bg-gray-50 flex items-center justify-center gap-1.5 cursor-pointer"
              >
                <Copy className="w-3.5 h-3.5 text-[#89190E]" />
                <span>Copy Credentials</span>
              </button>
              <button
                type="button"
                onClick={() => setCreatedStudentCredentials(null)}
                className="flex-1 py-2.5 rounded-xl bg-[#89190E] hover:bg-[#65130D] text-white text-xs font-bold shadow-xs cursor-pointer"
              >
                Done
              </button>
            </div>
          </div>
        </div>
      )}

      {/* 3c. Add Receptionist Staff Modal */}
      {showAddReceptionistModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs animate-fadeIn">
          <div className="w-full max-w-lg bg-white rounded-3xl p-6 sm:p-8 shadow-2xl border border-[#E8DCCB] relative">
            <button
              onClick={() => setShowAddReceptionistModal(false)}
              className="absolute top-5 right-5 text-gray-400 hover:text-gray-700 cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>

            <div className="flex items-center gap-3 mb-5">
              <div className="w-10 h-10 rounded-xl bg-[#89190E]/10 text-[#89190E] flex items-center justify-center">
                <Users className="w-5 h-5" />
              </div>
              <div>
                <h3 className="font-serif text-lg font-bold text-[#10233F]">
                  Add Receptionist Staff Member
                </h3>
                <p className="text-xs text-gray-500">
                  Creates front-desk login credentials to answer telecalls, view intake leads, and record remarks.
                </p>
              </div>
            </div>

            <form onSubmit={handleCreateReceptionist} className="space-y-4">
              <div>
                <label className="block text-xs font-bold uppercase text-[#10233F] mb-1">
                  Receptionist Full Name *
                </label>
                <input
                  type="text"
                  required
                  value={newReceptionistName}
                  onChange={(e) => setNewReceptionistName(e.target.value)}
                  placeholder="e.g. Priya Sharma"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-[#E8DCCB] text-xs text-[#10233F] focus:outline-none focus:border-[#89190E]"
                />
              </div>

              <div>
                <label className="block text-xs font-bold uppercase text-[#10233F] mb-1">
                  10-Digit Mobile Number (Login ID) *
                </label>
                <input
                  type="text"
                  required
                  value={newReceptionistPhone}
                  onChange={(e) => setNewReceptionistPhone(e.target.value)}
                  placeholder="e.g. 9876543210"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-[#E8DCCB] text-xs text-[#10233F] font-mono focus:outline-none focus:border-[#89190E]"
                />
              </div>

              <div>
                <label className="block text-xs font-bold uppercase text-[#10233F] mb-1">
                  Official Email ID (Optional)
                </label>
                <input
                  type="email"
                  value={newReceptionistEmail}
                  onChange={(e) => setNewReceptionistEmail(e.target.value)}
                  placeholder="e.g. priya.reception@msigroup.edu.in"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-[#E8DCCB] text-xs text-[#10233F] font-mono focus:outline-none focus:border-[#89190E]"
                />
              </div>

              <div>
                <label className="block text-xs font-bold uppercase text-[#10233F] mb-1">
                  Portal Login Password *
                </label>
                <input
                  type="text"
                  required
                  value={newReceptionistPassword}
                  onChange={(e) => setNewReceptionistPassword(e.target.value)}
                  placeholder="Reception@MSI2026"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-[#E8DCCB] text-xs font-mono font-bold text-[#89190E] focus:outline-none focus:border-[#89190E]"
                />
                <p className="text-[10px] text-gray-400 mt-1">
                  Receptionist will use this password to sign in at /login or /reception/login.
                </p>
              </div>

              <div className="pt-3 flex gap-3">
                <button
                  type="button"
                  onClick={() => setShowAddReceptionistModal(false)}
                  className="flex-1 py-2.5 rounded-xl border border-[#E8DCCB] text-xs font-bold text-gray-600 hover:bg-gray-50 cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isSubmittingReceptionist}
                  className="flex-1 py-2.5 rounded-xl bg-[#89190E] hover:bg-[#65130D] text-white text-xs font-bold flex items-center justify-center gap-2 shadow-xs cursor-pointer"
                >
                  {isSubmittingReceptionist ? (
                    <RefreshCw className="w-4 h-4 animate-spin" />
                  ) : (
                    <Check className="w-4 h-4" />
                  )}
                  <span>Create Receptionist</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* 3d. Delete Receptionist Confirmation Modal */}
      {receptionistToDelete && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs animate-fadeIn">
          <div className="w-full max-w-md bg-white rounded-3xl p-6 sm:p-8 shadow-2xl border border-red-200 text-center">
            <div className="w-12 h-12 rounded-full bg-red-100 text-red-600 flex items-center justify-center mx-auto mb-3">
              <AlertTriangle className="w-6 h-6" />
            </div>
            <h3 className="font-serif text-lg font-bold text-[#10233F] mb-1">
              Delete Receptionist Account?
            </h3>
            <p className="text-xs text-gray-500 mb-5 leading-relaxed">
              Are you sure you want to delete receptionist <strong>{receptionistToDelete.name}</strong> ({receptionistToDelete.phone})? They will immediately lose access to the reception portal.
            </p>
            <div className="flex gap-3">
              <button
                type="button"
                onClick={() => setReceptionistToDelete(null)}
                disabled={isDeletingReceptionist}
                className="flex-1 py-2.5 rounded-xl border border-gray-200 text-xs font-bold text-gray-600 hover:bg-gray-50 cursor-pointer disabled:opacity-50"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleDeleteReceptionist}
                disabled={isDeletingReceptionist}
                className="flex-1 py-2.5 rounded-xl bg-red-600 hover:bg-red-700 text-white text-xs font-bold shadow-xs cursor-pointer disabled:opacity-50 flex items-center justify-center gap-2"
              >
                {isDeletingReceptionist ? (
                  <>
                    <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                    <span>Deleting...</span>
                  </>
                ) : (
                  <>
                    <Trash2 className="w-3.5 h-3.5" />
                    <span>Confirm Delete</span>
                  </>
                )}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Delete Single Lead Confirmation Modal */}
      {leadToDelete && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs animate-fadeIn">
          <div className="w-full max-w-md bg-white rounded-3xl p-6 sm:p-8 shadow-2xl border border-red-200 text-center">
            <div className="w-12 h-12 rounded-full bg-red-100 text-red-600 flex items-center justify-center mx-auto mb-3">
              <AlertTriangle className="w-6 h-6" />
            </div>
            <h3 className="font-serif text-lg font-bold text-[#10233F] mb-1">
              Delete Lead Record?
            </h3>
            <p className="text-xs text-gray-500 mb-5 leading-relaxed">
              Are you sure you want to permanently delete lead <strong>{leadToDelete.name}</strong> ({leadToDelete.mobile})? This lead will be removed from the telecalling desk immediately.
            </p>
            <div className="flex gap-3">
              <button
                type="button"
                onClick={() => setLeadToDelete(null)}
                className="flex-1 py-2.5 rounded-xl border border-gray-200 text-xs font-bold text-gray-600 hover:bg-gray-50 cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => handleDeleteLead(leadToDelete)}
                className="flex-1 py-2.5 rounded-xl bg-red-600 hover:bg-red-700 text-white text-xs font-bold shadow-xs cursor-pointer flex items-center justify-center gap-2"
              >
                <Trash2 className="w-3.5 h-3.5" />
                <span>Confirm Delete</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Bulk Delete Leads Confirmation Modal */}
      {showBulkDeleteLeadsModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs animate-fadeIn">
          <div className="w-full max-w-md bg-white rounded-3xl p-6 sm:p-8 shadow-2xl border border-red-200 text-center">
            <div className="w-12 h-12 rounded-full bg-red-100 text-red-600 flex items-center justify-center mx-auto mb-3">
              <AlertTriangle className="w-6 h-6" />
            </div>
            <h3 className="font-serif text-lg font-bold text-[#10233F] mb-1">
              Delete {selectedLeadIds.length} Selected Leads?
            </h3>
            <p className="text-xs text-gray-500 mb-5 leading-relaxed">
              Are you sure you want to permanently delete <strong>{selectedLeadIds.length}</strong> selected inquiry leads? They will be removed from both super-admin and reception telecalling registers.
            </p>
            <div className="flex gap-3">
              <button
                type="button"
                onClick={() => setShowBulkDeleteLeadsModal(false)}
                disabled={isBulkDeletingLeads}
                className="flex-1 py-2.5 rounded-xl border border-gray-200 text-xs font-bold text-gray-600 hover:bg-gray-50 cursor-pointer disabled:opacity-50"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleBulkDeleteLeads}
                disabled={isBulkDeletingLeads}
                className="flex-1 py-2.5 rounded-xl bg-red-600 hover:bg-red-700 text-white text-xs font-bold shadow-xs cursor-pointer disabled:opacity-50 flex items-center justify-center gap-2"
              >
                {isBulkDeletingLeads ? (
                  <>
                    <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                    <span>Deleting ({selectedLeadIds.length})...</span>
                  </>
                ) : (
                  <>
                    <Trash2 className="w-3.5 h-3.5" />
                    <span>Delete All {selectedLeadIds.length}</span>
                  </>
                )}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Bulk Delete Receptionists Confirmation Modal */}
      {showBulkDeleteReceptionistsModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs animate-fadeIn">
          <div className="w-full max-w-md bg-white rounded-3xl p-6 sm:p-8 shadow-2xl border border-red-200 text-center">
            <div className="w-12 h-12 rounded-full bg-red-100 text-red-600 flex items-center justify-center mx-auto mb-3">
              <AlertTriangle className="w-6 h-6" />
            </div>
            <h3 className="font-serif text-lg font-bold text-[#10233F] mb-1">
              Delete {selectedReceptionistIds.length} Front Desk Staff?
            </h3>
            <p className="text-xs text-gray-500 mb-5 leading-relaxed">
              Are you sure you want to permanently delete <strong>{selectedReceptionistIds.length}</strong> selected receptionist accounts? They will immediately lose access to the reception portal.
            </p>
            <div className="flex gap-3">
              <button
                type="button"
                onClick={() => setShowBulkDeleteReceptionistsModal(false)}
                disabled={isBulkDeletingReceptionists}
                className="flex-1 py-2.5 rounded-xl border border-gray-200 text-xs font-bold text-gray-600 hover:bg-gray-50 cursor-pointer disabled:opacity-50"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleBulkDeleteReceptionists}
                disabled={isBulkDeletingReceptionists}
                className="flex-1 py-2.5 rounded-xl bg-red-600 hover:bg-red-700 text-white text-xs font-bold shadow-xs cursor-pointer disabled:opacity-50 flex items-center justify-center gap-2"
              >
                {isBulkDeletingReceptionists ? (
                  <>
                    <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                    <span>Deleting ({selectedReceptionistIds.length})...</span>
                  </>
                ) : (
                  <>
                    <Trash2 className="w-3.5 h-3.5" />
                    <span>Delete All {selectedReceptionistIds.length}</span>
                  </>
                )}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* 3e. Receptionist Credentials Created Dialog */}
      {createdReceptionistCredentials && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs animate-fadeIn">
          <div className="w-full max-w-md bg-white rounded-3xl p-6 sm:p-8 shadow-2xl border border-emerald-200 text-center">
            <div className="w-12 h-12 rounded-full bg-emerald-100 text-emerald-700 flex items-center justify-center mx-auto mb-3">
              <CheckCircle2 className="w-6 h-6" />
            </div>
            <h3 className="font-serif text-xl font-bold text-[#10233F] mb-1">
              Receptionist Account Created!
            </h3>
            <p className="text-xs text-gray-500 mb-4">
              Share these credentials with the front desk receptionist. They can log in directly at the reception desk.
            </p>
            <div className="p-4 rounded-2xl bg-[#F0F3FF] text-left text-xs space-y-2 mb-5 font-sans">
              <div className="flex justify-between">
                <span className="text-gray-500">Staff Name:</span>
                <span className="font-bold text-[#10233F]">{createdReceptionistCredentials.name}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-gray-500">Mobile / Login ID:</span>
                <span className="font-mono font-bold text-[#10233F]">{createdReceptionistCredentials.phone}</span>
              </div>
              <div className="flex justify-between items-center">
                <span className="text-gray-500">Password:</span>
                <span className="font-mono font-bold text-[#89190E] bg-white px-2 py-0.5 rounded border border-gray-200">
                  {createdReceptionistCredentials.pass}
                </span>
              </div>
            </div>
            <div className="flex gap-3">
              <button
                type="button"
                onClick={() => {
                  const text = `MSI Receptionist Login:\nName: ${createdReceptionistCredentials.name}\nLogin Mobile: ${createdReceptionistCredentials.phone}\nPassword: ${createdReceptionistCredentials.pass}\nPortal: ${typeof window !== 'undefined' ? window.location.origin : ''}/reception/login`;
                  navigator.clipboard.writeText(text);
                  showToast('Reception credentials copied to clipboard!');
                }}
                className="flex-1 py-2.5 rounded-xl border border-[#E8DCCB] text-xs font-bold text-[#10233F] hover:bg-gray-50 flex items-center justify-center gap-1.5 cursor-pointer"
              >
                <Copy className="w-3.5 h-3.5 text-[#89190E]" />
                <span>Copy Credentials</span>
              </button>
              <button
                type="button"
                onClick={() => setCreatedReceptionistCredentials(null)}
                className="flex-1 py-2.5 rounded-xl bg-[#89190E] hover:bg-[#65130D] text-white text-xs font-bold shadow-xs cursor-pointer"
              >
                Done
              </button>
            </div>
          </div>
        </div>
      )}

      {/* 3f. Delete Course Confirmation Modal */}
      {courseToDelete && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs animate-fadeIn">
          <div className="w-full max-w-md bg-white rounded-3xl p-6 sm:p-8 shadow-2xl border border-red-200 text-center">
            <div className="w-12 h-12 rounded-full bg-red-100 text-red-600 flex items-center justify-center mx-auto mb-3">
              <AlertTriangle className="w-6 h-6" />
            </div>
            <h3 className="font-serif text-lg font-bold text-[#10233F] mb-1">
              Delete Course Program?
            </h3>
            <p className="text-xs text-gray-500 mb-5 leading-relaxed">
              Are you sure you want to permanently delete <strong>{courseToDelete.title}</strong>? This will remove the course from the public website, student portal, and faculty assignments.
            </p>
            <div className="flex gap-3">
              <button
                type="button"
                onClick={() => setCourseToDelete(null)}
                disabled={isDeletingCourse}
                className="flex-1 py-2.5 rounded-xl border border-gray-200 text-xs font-bold text-gray-600 hover:bg-gray-50 cursor-pointer disabled:opacity-50"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleDeleteCourse}
                disabled={isDeletingCourse}
                className="flex-1 py-2.5 rounded-xl bg-red-600 hover:bg-red-700 text-white text-xs font-bold shadow-xs cursor-pointer disabled:opacity-50 flex items-center justify-center gap-2"
              >
                {isDeletingCourse ? (
                  <>
                    <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                    <span>Deleting...</span>
                  </>
                ) : (
                  <>
                    <Trash2 className="w-3.5 h-3.5" />
                    <span>Confirm Delete</span>
                  </>
                )}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* 4. Add Lead Modal (Dispatches to Reception Desk) */}
      {showAddLeadModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs animate-fadeIn">
          <div className="w-full max-w-lg bg-white rounded-3xl p-6 sm:p-8 shadow-2xl border border-[#E8DCCB] relative">
            <button
              onClick={() => setShowAddLeadModal(false)}
              className="absolute top-5 right-5 text-gray-400 hover:text-gray-700"
            >
              <X className="w-5 h-5" />
            </button>

            <div className="flex items-center gap-3 mb-5">
              <div className="w-10 h-10 rounded-xl bg-[#89190E]/10 text-[#89190E] flex items-center justify-center">
                <Send className="w-5 h-5" />
              </div>
              <div>
                <h3 className="font-serif text-lg font-bold text-[#10233F]">
                  Generate Reception Lead
                </h3>
                <p className="text-xs text-gray-500">
                  Routes directly to Receptionist Harshit on the Reception Desk portal.
                </p>
              </div>
            </div>

            <form onSubmit={handleCreateLead} className="space-y-4">
              <div>
                <label className="block text-xs font-bold uppercase text-[#10233F] mb-1">
                  Candidate Name *
                </label>
                <input
                  type="text"
                  required
                  value={newLeadName}
                  onChange={(e) => setNewLeadName(e.target.value)}
                  placeholder="e.g. Priyanshu Kashyap"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-[#E8DCCB] text-xs text-[#10233F] focus:outline-none focus:border-[#89190E]"
                />
              </div>

              <div>
                <label className="block text-xs font-bold uppercase text-[#10233F] mb-1">
                  Candidate Mobile Number *
                </label>
                <input
                  type="text"
                  required
                  value={newLeadMobile}
                  onChange={(e) => setNewLeadMobile(e.target.value)}
                  placeholder="e.g. 9876543210"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-[#E8DCCB] text-xs text-[#10233F] font-mono focus:outline-none focus:border-[#89190E]"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold uppercase text-[#10233F] mb-1">
                    Location / City
                  </label>
                  <input
                    type="text"
                    value={newLeadLocation}
                    onChange={(e) => setNewLeadLocation(e.target.value)}
                    placeholder="Chandigarh / Mohali"
                    className="w-full px-3.5 py-2.5 rounded-xl border border-[#E8DCCB] text-xs text-[#10233F] focus:outline-none focus:border-[#89190E]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold uppercase text-[#10233F] mb-1">
                    Target Course
                  </label>
                  <select
                    value={newLeadCourse}
                    onChange={(e) => setNewLeadCourse(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-[#E8DCCB] text-xs text-[#10233F] focus:outline-none focus:border-[#89190E]"
                  >
                    {MSI_COURSE_MENU_OPTIONS.map((course) => (
                      <option key={course} value={course}>
                        {course}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              {/* Source & Telecaller Assignment Fields */}
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold uppercase text-[#10233F] mb-1">
                    Lead Source *
                  </label>
                  <select
                    value={newLeadSource}
                    onChange={(e) => setNewLeadSource(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-[#E8DCCB] text-xs text-[#10233F] focus:outline-none focus:border-[#89190E]"
                  >
                    <option value="Meta Ads (Facebook/Instagram)">Meta Ads (Facebook/Instagram)</option>
                    <option value="Google Ads">Google Ads Search & Display</option>
                    <option value="Local Walk-in">Local Walk-in (Campus Desk)</option>
                    <option value="College Workshop">College Workshop & Judicial Seminar</option>
                    <option value="Website Enquiry">Website Inbound Form</option>
                    <option value="Alumni Referral">Alumni / Student Referral</option>
                    <option value="Super Admin (#2410)">Super Admin (#2410)</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-bold uppercase text-[#10233F] mb-1">
                    Assign To Telecaller *
                  </label>
                  <select
                    value={newLeadAgent}
                    onChange={(e) => setNewLeadAgent(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-[#E8DCCB] text-xs text-[#10233F] focus:outline-none focus:border-[#89190E]"
                  >
                    <option value="">Unassigned (Blank)</option>
                    {receptionists.map((r) => (
                      <option key={r.id} value={r.name}>
                        {r.name} ({r.phone})
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold uppercase text-[#10233F] mb-1">
                  Counselor Note / Instructions
                </label>
                <textarea
                  rows={2}
                  value={newLeadNotes}
                  onChange={(e) => setNewLeadNotes(e.target.value)}
                  placeholder="e.g. Inquired about scholarship test and fee structure."
                  className="w-full px-3.5 py-2 rounded-xl border border-[#E8DCCB] text-xs text-[#10233F] focus:outline-none focus:border-[#89190E]"
                />
              </div>

              <div className="pt-2 flex gap-3">
                <button
                  type="button"
                  onClick={() => setShowAddLeadModal(false)}
                  className="flex-1 py-2.5 rounded-xl border border-[#E8DCCB] text-xs font-bold text-gray-600 hover:bg-gray-50 cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isSubmittingLead}
                  className="flex-1 py-2.5 rounded-xl bg-[#89190E] hover:bg-[#65130D] text-white text-xs font-bold flex items-center justify-center gap-2 shadow-xs cursor-pointer"
                >
                  {isSubmittingLead ? (
                    <RefreshCw className="w-4 h-4 animate-spin" />
                  ) : (
                    <Send className="w-4 h-4" />
                  )}
                  <span>Dispatch to Reception</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* 4b. Excel Sheet Studio & Bulk Lead Generator Modal */}
      <ExcelLeadManagerModal
        isOpen={showBulkLeadModal}
        onClose={() => setShowBulkLeadModal(false)}
        onLeadsGenerated={(count) => {
          fetchLeads();
          showToast(`Successfully generated and dispatched ${count} leads to Reception Desk!`);
        }}
        showToast={showToast}
        existingLeads={leads}
      />

      {/* 4c. Meta Ads Webhook Integration Guide (For Ankit) */}
      {showMetaWebhookModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs animate-fadeIn">
          <div className="w-full max-w-xl bg-white rounded-3xl p-6 sm:p-8 shadow-2xl border border-[#E8DCCB] relative max-h-[92vh] overflow-y-auto">
            <button
              onClick={() => setShowMetaWebhookModal(false)}
              className="absolute top-5 right-5 text-gray-400 hover:text-gray-700 cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>

            <div className="flex items-center gap-3 mb-4">
              <div className="w-10 h-10 rounded-xl bg-blue-100 text-blue-700 flex items-center justify-center">
                <Share2 className="w-5 h-5" />
              </div>
              <div>
                <span className="text-[10px] font-bold uppercase tracking-wider text-[#89190E]">
                  Integration Guide for Ankit
                </span>
                <h3 className="font-serif text-lg font-bold text-[#10233F]">
                  Meta (Facebook/Instagram) & Google Ads CRM Sync
                </h3>
              </div>
            </div>

            <div className="space-y-4 text-xs text-[#526174]">
              <div className="p-3.5 rounded-2xl bg-[#FFF9EF] border border-[#E8DCCB] space-y-2">
                <span className="font-bold text-[#10233F] block">
                  1. Real-Time Webhook Callback URL:
                </span>
                <div className="flex items-center justify-between p-2 rounded-xl bg-white border border-[#E8DCCB] font-mono text-[11px] text-[#89190E]">
                  <span className="truncate">
                    {typeof window !== 'undefined' ? `${window.location.origin}/api/admin/leads?source=meta` : '/api/admin/leads?source=meta'}
                  </span>
                  <button
                    type="button"
                    onClick={() => {
                      if (typeof window !== 'undefined') {
                        navigator.clipboard.writeText(`${window.location.origin}/api/admin/leads?source=meta`);
                        showToast('Webhook URL copied to clipboard!');
                      }
                    }}
                    className="ml-2 text-gray-500 hover:text-gray-900 cursor-pointer"
                    title="Copy URL"
                  >
                    <Copy className="w-4 h-4" />
                  </button>
                </div>

                <span className="font-bold text-[#10233F] block pt-1">
                  2. Verify Token (Paste in Meta App Setup):
                </span>
                <div className="flex items-center justify-between p-2 rounded-xl bg-white border border-[#E8DCCB] font-mono text-[11px] text-[#10233F]">
                  <span>msi_meta_leads_2026_secret</span>
                  <button
                    type="button"
                    onClick={() => {
                      navigator.clipboard.writeText('msi_meta_leads_2026_secret');
                      showToast('Verify Token copied!');
                    }}
                    className="ml-2 text-gray-500 hover:text-gray-900 cursor-pointer"
                    title="Copy Token"
                  >
                    <Copy className="w-4 h-4" />
                  </button>
                </div>
              </div>

              <div className="space-y-2">
                <span className="font-bold text-[#10233F] block">
                  How Ankit can configure Meta Lead Ads:
                </span>
                <ol className="list-decimal list-inside space-y-1.5 pl-1 leading-relaxed">
                  <li>Go to <strong>Meta for Developers / Facebook Business Manager</strong> → Webhooks.</li>
                  <li>Subscribe to the <strong>Page</strong> object and check the <code>leadgen</code> topic.</li>
                  <li>Enter the Callback URL and Verify Token above. Verification is handled automatically.</li>
                  <li>Whenever an ad form is submitted on Instagram or Facebook, the lead is instantly parsed and routed to your telecallers!</li>
                </ol>
              </div>

              <div className="pt-2">
                <button
                  type="button"
                  onClick={() => setShowMetaWebhookModal(false)}
                  className="w-full py-2.5 rounded-xl bg-[#0C2340] hover:bg-[#07172B] text-white text-xs font-bold cursor-pointer"
                >
                  Done / Close
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* 5. Add Gallery Media Modal */}
      {showAddGalleryModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs animate-fadeIn">
          <div className="w-full max-w-lg bg-white rounded-3xl p-6 sm:p-8 shadow-2xl border border-[#E8DCCB] relative max-h-[92vh] overflow-y-auto">
            <button
              onClick={() => setShowAddGalleryModal(false)}
              className="absolute top-5 right-5 text-gray-400 hover:text-gray-700 cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>

            <div className="flex items-center gap-3 mb-5">
              <div className="w-10 h-10 rounded-xl bg-[#89190E]/10 text-[#89190E] flex items-center justify-center">
                <ImageIcon className="w-5 h-5" />
              </div>
              <div>
                <h3 className="font-serif text-lg font-bold text-[#10233F]">
                  Upload Media to Website /gallery
                </h3>
                <p className="text-xs text-gray-500">
                  Adds photo directly to the public website gallery. Reflects instantly on /gallery.
                </p>
              </div>
            </div>

            <form onSubmit={handleCreateGallery} className="space-y-4">
              <div>
                <label className="block text-xs font-bold uppercase text-[#10233F] mb-1">
                  Media Title *
                </label>
                <input
                  type="text"
                  required
                  value={newGalleryTitle}
                  onChange={(e) => setNewGalleryTitle(e.target.value)}
                  placeholder="e.g. Moot Court Hall & Appellate Bench"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-[#E8DCCB] text-xs text-[#10233F] focus:outline-none focus:border-[#89190E]"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold uppercase text-[#10233F] mb-1">
                    Category
                  </label>
                  <select
                    value={newGalleryCategory}
                    onChange={(e) =>
                      setNewGalleryCategory(e.target.value as 'institute' | 'labs' | 'library' | 'events')
                    }
                    className="w-full px-3.5 py-2.5 rounded-xl border border-[#E8DCCB] text-xs text-[#10233F] focus:outline-none focus:border-[#89190E]"
                  >
                    <option value="institute">Institute Spaces</option>
                    <option value="labs">Legal Research & Test Labs</option>
                    <option value="library">Central Library</option>
                    <option value="events">Moot Courts & Events</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-bold uppercase text-[#10233F] mb-1">
                    Tagline
                  </label>
                  <input
                    type="text"
                    value={newGalleryTagline}
                    onChange={(e) => setNewGalleryTagline(e.target.value)}
                    placeholder="e.g. Campus Excellence"
                    className="w-full px-3.5 py-2.5 rounded-xl border border-[#E8DCCB] text-xs text-[#10233F] focus:outline-none focus:border-[#89190E]"
                  />
                </div>
              </div>

              {/* Real File Upload from Computer */}
              <div>
                <label className="block text-xs font-bold uppercase text-[#10233F] mb-1">
                  Choose Photo from Your Device (PNG, JPG, WEBP)
                </label>
                <div className="border-2 border-dashed border-[#E8DCCB] rounded-2xl p-4 text-center hover:border-[#89190E] transition-colors bg-[#FFF9EF]/50">
                  <input
                    type="file"
                    accept="image/*"
                    id="gallery-file-input"
                    onChange={handleGalleryFileChange}
                    className="hidden"
                  />
                  <label
                    htmlFor="gallery-file-input"
                    className="cursor-pointer flex flex-col items-center justify-center space-y-1.5"
                  >
                    <Upload className="w-6 h-6 text-[#89190E]" />
                    <span className="text-xs font-bold text-[#10233F]">
                      Click to Browse Photo from Computer
                    </span>
                    <span className="text-[10px] text-gray-500">
                      Uploaded photo will be saved and displayed instantly on the public /gallery
                    </span>
                  </label>
                </div>
              </div>

              {/* Preview Thumbnail */}
              {newGalleryImage && (
                <div className="p-2.5 rounded-xl bg-gray-50 border border-gray-200 flex items-center space-x-3">
                  <div className="relative w-14 h-14 rounded-lg overflow-hidden border border-gray-300 bg-white shrink-0">
                    <img
                      src={newGalleryImage}
                      alt="Preview"
                      className="w-full h-full object-cover"
                    />
                  </div>
                  <div className="flex-1 min-w-0">
                    <span className="text-[11px] font-bold text-emerald-700 block">
                      ✓ Image Ready to Publish
                    </span>
                    <p className="text-[10px] text-gray-500 truncate font-mono">
                      {newGalleryImage.slice(0, 45)}...
                    </p>
                  </div>
                </div>
              )}

              <div>
                <label className="block text-xs font-bold uppercase text-[#10233F] mb-1">
                  Description
                </label>
                <textarea
                  rows={2}
                  value={newGalleryDesc}
                  onChange={(e) => setNewGalleryDesc(e.target.value)}
                  placeholder="Facility details, bare act libraries, and seating capacity."
                  className="w-full px-3.5 py-2 rounded-xl border border-[#E8DCCB] text-xs text-[#10233F] focus:outline-none focus:border-[#89190E]"
                />
              </div>

              <div className="pt-2 flex gap-3">
                <button
                  type="button"
                  onClick={() => setShowAddGalleryModal(false)}
                  className="flex-1 py-2.5 rounded-xl border border-[#E8DCCB] text-xs font-bold text-gray-600 hover:bg-gray-50 cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isSubmittingGallery}
                  className="flex-1 py-2.5 rounded-xl bg-[#89190E] hover:bg-[#65130D] text-white text-xs font-bold flex items-center justify-center gap-2 shadow-xs cursor-pointer"
                >
                  {isSubmittingGallery ? (
                    <RefreshCw className="w-4 h-4 animate-spin" />
                  ) : (
                    <Upload className="w-4 h-4" />
                  )}
                  <span>Publish to /gallery</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* 5b. Edit Gallery Media Modal */}
      {galleryToEdit && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs animate-fadeIn overflow-y-auto">
          <div className="w-full max-w-lg bg-white rounded-3xl p-6 sm:p-8 shadow-2xl border border-[#E8EEFF] my-8">
            <div className="flex items-center justify-between mb-5 pb-3 border-b border-gray-100">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center">
                  <Pencil className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="font-serif text-lg font-bold text-[#10233F]">
                    Edit Gallery Media #{galleryToEdit.id}
                  </h3>
                  <p className="text-xs text-gray-500">
                    Update title, category, description, or photo. Reflects live on /gallery.
                  </p>
                </div>
              </div>
              <button
                onClick={() => setGalleryToEdit(null)}
                className="w-8 h-8 rounded-full bg-gray-100 text-gray-500 hover:bg-gray-200 flex items-center justify-center cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleUpdateGallery} className="space-y-4">
              <div>
                <label className="block text-xs font-bold uppercase text-[#10233F] mb-1">
                  Media Title *
                </label>
                <input
                  type="text"
                  required
                  value={editGalleryTitle}
                  onChange={(e) => setEditGalleryTitle(e.target.value)}
                  placeholder="e.g. Moot Court Hall & Appellate Bench"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-[#E8DCCB] text-xs text-[#10233F] focus:outline-none focus:border-[#89190E]"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold uppercase text-[#10233F] mb-1">
                    Category
                  </label>
                  <select
                    value={editGalleryCategory}
                    onChange={(e) =>
                      setEditGalleryCategory(e.target.value as 'institute' | 'labs' | 'library' | 'events')
                    }
                    className="w-full px-3.5 py-2.5 rounded-xl border border-[#E8DCCB] text-xs text-[#10233F] focus:outline-none focus:border-[#89190E]"
                  >
                    <option value="institute">Institute Spaces</option>
                    <option value="labs">Legal Research & Test Labs</option>
                    <option value="library">Central Library</option>
                    <option value="events">Moot Courts & Events</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-bold uppercase text-[#10233F] mb-1">
                    Display Layout
                  </label>
                  <select
                    value={editGallerySpan}
                    onChange={(e) => setEditGallerySpan(e.target.value as 'normal' | 'wide')}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-[#E8DCCB] text-xs text-[#10233F] focus:outline-none focus:border-[#89190E]"
                  >
                    <option value="normal">Standard (4:3 ratio)</option>
                    <option value="wide">Wide Featured (16:9 ratio)</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold uppercase text-[#10233F] mb-1">
                  Tagline
                </label>
                <input
                  type="text"
                  value={editGalleryTagline}
                  onChange={(e) => setEditGalleryTagline(e.target.value)}
                  placeholder="e.g. Campus Excellence"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-[#E8DCCB] text-xs text-[#10233F] focus:outline-none focus:border-[#89190E]"
                />
              </div>

              {/* Replace Photo */}
              <div>
                <label className="block text-xs font-bold uppercase text-[#10233F] mb-1">
                  Change Photo (Optional - Browse new from device)
                </label>
                <div className="border-2 border-dashed border-[#E8DCCB] rounded-2xl p-3 text-center hover:border-blue-500 transition-colors bg-[#F8FAFC]">
                  <input
                    type="file"
                    accept="image/*"
                    id="edit-gallery-file-input"
                    onChange={handleEditGalleryFileChange}
                    className="hidden"
                  />
                  <label
                    htmlFor="edit-gallery-file-input"
                    className="cursor-pointer flex flex-col items-center justify-center space-y-1"
                  >
                    <Upload className="w-5 h-5 text-blue-600" />
                    <span className="text-xs font-bold text-[#10233F]">
                      Click to Choose New Photo
                    </span>
                    <span className="text-[10px] text-gray-500">
                      Auto-compressed & optimized for high-speed cloud loading
                    </span>
                  </label>
                </div>
              </div>

              {/* Current Preview */}
              {editGalleryImage && (
                <div className="p-2.5 rounded-xl bg-gray-50 border border-gray-200 flex items-center space-x-3">
                  <div className="relative w-14 h-14 rounded-lg overflow-hidden border border-gray-300 bg-white shrink-0">
                    <img
                      src={editGalleryImage}
                      alt="Preview"
                      className="w-full h-full object-cover"
                    />
                  </div>
                  <div className="flex-1 min-w-0">
                    <span className="text-[11px] font-bold text-blue-700 block">
                      Active Photo Preview
                    </span>
                    <p className="text-[10px] text-gray-500 truncate font-mono">
                      {editGalleryImage.slice(0, 45)}...
                    </p>
                  </div>
                </div>
              )}

              <div>
                <label className="block text-xs font-bold uppercase text-[#10233F] mb-1">
                  Description
                </label>
                <textarea
                  rows={2}
                  value={editGalleryDesc}
                  onChange={(e) => setEditGalleryDesc(e.target.value)}
                  placeholder="Facility details, bare act libraries, and seating capacity."
                  className="w-full px-3.5 py-2 rounded-xl border border-[#E8DCCB] text-xs text-[#10233F] focus:outline-none focus:border-[#89190E]"
                />
              </div>

              <div className="pt-2 flex gap-3">
                <button
                  type="button"
                  onClick={() => setGalleryToEdit(null)}
                  className="flex-1 py-2.5 rounded-xl border border-gray-200 text-xs font-bold text-gray-600 hover:bg-gray-50 cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isUpdatingGallery}
                  className="flex-1 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold flex items-center justify-center gap-2 shadow-xs cursor-pointer"
                >
                  {isUpdatingGallery ? (
                    <RefreshCw className="w-4 h-4 animate-spin" />
                  ) : (
                    <Check className="w-4 h-4" />
                  )}
                  <span>Save Changes</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}


      {/* 6. Delete Gallery Confirmation Modal */}
      {galleryToDelete && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs animate-fadeIn">
          <div className="w-full max-w-md bg-white rounded-3xl p-6 sm:p-8 shadow-2xl border border-red-200 text-center">
            <div className="w-12 h-12 rounded-full bg-red-100 text-red-600 flex items-center justify-center mx-auto mb-3">
              <AlertTriangle className="w-6 h-6" />
            </div>
            <h3 className="font-serif text-lg font-bold text-[#10233F] mb-1">
              Delete Gallery Media?
            </h3>
            <p className="text-xs text-gray-500 mb-5">
              Are you sure you want to delete <strong>{galleryToDelete.title}</strong>? This media item will be removed from the public website gallery.
            </p>
            <div className="flex gap-3">
              <button
                onClick={() => setGalleryToDelete(null)}
                className="flex-1 py-2.5 rounded-xl border border-gray-200 text-xs font-bold text-gray-600 hover:bg-gray-50"
              >
                Cancel
              </button>
              <button
                onClick={handleDeleteGallery}
                className="flex-1 py-2.5 rounded-xl bg-red-600 hover:bg-red-700 text-white text-xs font-bold shadow-xs cursor-pointer"
              >
                Confirm Delete
              </button>
            </div>
          </div>
        </div>
      )}

      {/* 7. Assign Courses to Teacher Modal */}
      {assigningTeacher && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs animate-fadeIn">
          <div className="w-full max-w-lg bg-white rounded-3xl p-6 sm:p-8 shadow-2xl border border-[#E8DCCB] relative">
            <button
              onClick={() => setAssigningTeacher(null)}
              className="absolute top-5 right-5 text-gray-400 hover:text-gray-700"
            >
              <X className="w-5 h-5" />
            </button>

            <div className="flex items-center gap-3 mb-4">
              <div className="w-10 h-10 rounded-xl bg-[#89190E]/10 text-[#89190E] flex items-center justify-center">
                <BookOpen className="w-5 h-5" />
              </div>
              <div>
                <h3 className="font-serif text-lg font-bold text-[#10233F]">
                  Assign Courses to {assigningTeacher.name}
                </h3>
                <p className="text-xs text-gray-500">
                  Select coaching programs this faculty member will lead.
                </p>
              </div>
            </div>

            <div className="space-y-2 max-h-60 overflow-y-auto pr-1 my-4">
              {courses.map((crs) => {
                const isSelected = teacherSelectedCourseIds.includes(crs.id);
                return (
                  <label
                    key={crs.id}
                    className={`flex items-center justify-between p-3 rounded-xl border text-xs cursor-pointer transition-colors ${
                      isSelected
                        ? 'border-[#89190E] bg-[#89190E]/5 font-bold text-[#89190E]'
                        : 'border-gray-200 hover:bg-gray-50 text-gray-700'
                    }`}
                  >
                    <span className="truncate pr-2">{crs.title}</span>
                    <input
                      type="checkbox"
                      checked={isSelected}
                      onChange={(e) => {
                        if (e.target.checked) {
                          setTeacherSelectedCourseIds([...teacherSelectedCourseIds, crs.id]);
                        } else {
                          setTeacherSelectedCourseIds(
                            teacherSelectedCourseIds.filter((id) => id !== crs.id)
                          );
                        }
                      }}
                      className="rounded accent-[#89190E]"
                    />
                  </label>
                );
              })}
            </div>

            <div className="flex gap-3">
              <button
                type="button"
                onClick={() => setAssigningTeacher(null)}
                className="flex-1 py-2.5 rounded-xl border border-gray-200 text-xs font-bold text-gray-600 hover:bg-gray-50"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleSaveCourseAssignments}
                className="flex-1 py-2.5 rounded-xl bg-[#89190E] hover:bg-[#65130D] text-white text-xs font-bold flex items-center justify-center gap-2 shadow-xs cursor-pointer"
              >
                <Check className="w-4 h-4" />
                <span>Save Course Assignments</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* 7c. Delete Faculty Member Confirmation Modal */}
      {teacherToDelete && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs animate-fadeIn">
          <div className="w-full max-w-md bg-white rounded-3xl p-6 sm:p-8 shadow-2xl border border-red-200 text-center">
            <div className="w-12 h-12 rounded-full bg-red-100 text-red-600 flex items-center justify-center mx-auto mb-3">
              <AlertTriangle className="w-6 h-6" />
            </div>
            <h3 className="font-serif text-lg font-bold text-[#10233F] mb-1">
              Delete Faculty Member?
            </h3>
            <p className="text-xs text-gray-500 mb-5 leading-relaxed">
              Are you sure you want to permanently delete <strong>{teacherToDelete.name}</strong> ({teacherToDelete.email})? This will remove their record from server disk (<code>data/teachers.json</code>), terminate portal access, and unassign courses.
            </p>
            <div className="flex gap-3">
              <button
                type="button"
                onClick={() => setTeacherToDelete(null)}
                disabled={isDeletingTeacher}
                className="flex-1 py-2.5 rounded-xl border border-gray-200 text-xs font-bold text-gray-600 hover:bg-gray-50 cursor-pointer disabled:opacity-50"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleDeleteTeacher}
                disabled={isDeletingTeacher}
                className="flex-1 py-2.5 rounded-xl bg-red-600 hover:bg-red-700 text-white text-xs font-bold shadow-xs cursor-pointer disabled:opacity-50 flex items-center justify-center gap-2"
              >
                {isDeletingTeacher ? (
                  <>
                    <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                    <span>Deleting...</span>
                  </>
                ) : (
                  <>
                    <Trash2 className="w-3.5 h-3.5" />
                    <span>Confirm Delete</span>
                  </>
                )}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* 7b. Assign Faculty to Course Modal */}
      {selectedCourseForFacultyAssign && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs animate-fadeIn">
          <div className="w-full max-w-lg bg-white rounded-3xl p-6 sm:p-8 shadow-2xl border border-[#E8DCCB] relative">
            <button
              onClick={() => setSelectedCourseForFacultyAssign(null)}
              className="absolute top-5 right-5 text-gray-400 hover:text-gray-700 cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>

            <div className="flex items-center gap-3 mb-4">
              <div className="w-10 h-10 rounded-xl bg-[#89190E]/10 text-[#89190E] flex items-center justify-center">
                <UserCheck className="w-5 h-5" />
              </div>
              <div>
                <h3 className="font-serif text-lg font-bold text-[#10233F]">
                  Assign Course to Faculty Member
                </h3>
                <p className="text-xs text-gray-500">
                  Select faculty by name to lead this curriculum program.
                </p>
              </div>
            </div>

            <form onSubmit={handleAssignCourseToFaculty} className="space-y-4 text-xs">
              <div className="p-3.5 rounded-xl bg-[#FFF9EF] border border-[#EFC988] text-[#89190E] space-y-1">
                <div className="font-bold text-xs">{selectedCourseForFacultyAssign.title}</div>
                <div className="text-[11px] text-[#526174]">
                  Current Instructor: <strong>{selectedCourseForFacultyAssign.instructorName}</strong>
                </div>
              </div>

              {/* Faculty Select Dropdown */}
              <div>
                <label className="block font-bold uppercase text-[10px] text-gray-600 mb-1">
                  Select Faculty Instructor *
                </label>
                <select
                  value={assignFacultyTargetTeacherId}
                  onChange={(e) => setAssignFacultyTargetTeacherId(e.target.value)}
                  className="w-full p-2.5 rounded-xl border border-gray-200 bg-white font-semibold text-[#10233F] focus:outline-none focus:border-[#89190E]"
                >
                  <option value="">-- Choose from Approved Faculty --</option>
                  {teachers.map((tc) => (
                    <option key={tc.id} value={tc.id}>
                      {tc.name} ({tc.department || tc.stream})
                    </option>
                  ))}
                </select>
              </div>

              {/* Or Specify Faculty by Name */}
              <div>
                <label className="block font-bold uppercase text-[10px] text-gray-600 mb-1">
                  Or Type Faculty Name (e.g. Dr. Ekta Gehlot / Dr. Ekta Gahlawat)
                </label>
                <input
                  type="text"
                  value={assignFacultyCustomName}
                  onChange={(e) => setAssignFacultyCustomName(e.target.value)}
                  placeholder="e.g. Dr. Ekta Gahlawat"
                  className="w-full p-2.5 rounded-xl border border-gray-200 bg-white text-[#10233F] focus:outline-none focus:border-[#89190E]"
                />
              </div>

              {/* Auto-enroll Registered Students */}
              <div className="p-3 rounded-xl bg-[#F0F3FF] border border-[#E8EEFF]">
                <label className="flex items-start space-x-2.5 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={assignFacultyAutoEnroll}
                    onChange={(e) => setAssignFacultyAutoEnroll(e.target.checked)}
                    className="rounded accent-[#89190E] mt-0.5"
                  />
                  <div className="text-[11px] text-[#071B37]">
                    <strong className="block font-bold">Auto-enroll Registered Students</strong>
                    <span className="text-gray-500 text-[10px]">
                      Registered scholars (Harshit, Ankit, Aarav, Meera, etc.) under this faculty will immediately see this course and all uploaded video lectures.
                    </span>
                  </div>
                </label>
              </div>

              <div className="flex gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setSelectedCourseForFacultyAssign(null)}
                  className="flex-1 py-2.5 rounded-xl border border-gray-200 text-xs font-bold text-gray-600 hover:bg-gray-50 cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isSubmittingFacultyAssign}
                  className="flex-1 py-2.5 rounded-xl bg-[#89190E] hover:bg-[#65130D] text-white text-xs font-bold flex items-center justify-center gap-2 shadow-xs cursor-pointer disabled:opacity-50"
                >
                  <Check className="w-4 h-4" />
                  <span>{isSubmittingFacultyAssign ? 'Assigning...' : 'Confirm Assignment'}</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* 8. Add Teacher / Faculty Modal */}
      {showAddTeacherModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs animate-fadeIn">
          <div className="w-full max-w-lg bg-white rounded-3xl p-6 sm:p-8 shadow-2xl border border-[#E8DCCB] relative">
            <button
              onClick={() => setShowAddTeacherModal(false)}
              className="absolute top-5 right-5 text-gray-400 hover:text-gray-700"
            >
              <X className="w-5 h-5" />
            </button>

            <div className="flex items-center gap-3 mb-5">
              <div className="w-10 h-10 rounded-xl bg-[#89190E]/10 text-[#89190E] flex items-center justify-center">
                <UserCheck className="w-5 h-5" />
              </div>
              <div>
                <h3 className="font-serif text-lg font-bold text-[#10233F]">
                  Add Faculty Jurist / Professor
                </h3>
                <p className="text-xs text-gray-500">
                  Approved faculty will have access to lecture delivery and student assignments.
                </p>
              </div>
            </div>

            <form onSubmit={handleCreateTeacher} className="space-y-4">
              <div>
                <label className="block text-xs font-bold uppercase text-[#10233F] mb-1">
                  Faculty Name *
                </label>
                <input
                  type="text"
                  required
                  value={newTeacherName}
                  onChange={(e) => setNewTeacherName(e.target.value)}
                  placeholder="e.g. Adv. Rohit Mehra"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-[#E8DCCB] text-xs text-[#10233F] focus:outline-none focus:border-[#89190E]"
                />
              </div>

              <div>
                <label className="block text-xs font-bold uppercase text-[#10233F] mb-1">
                  Official Email or Gmail ID *
                </label>
                <input
                  type="email"
                  required
                  value={newTeacherEmail}
                  onChange={(e) => setNewTeacherEmail(e.target.value)}
                  placeholder="e.g. rohit.law@gmail.com"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-[#E8DCCB] text-xs text-[#10233F] focus:outline-none focus:border-[#89190E]"
                />
              </div>

              <div>
                <label className="block text-xs font-bold uppercase text-[#10233F] mb-1">
                  Mobile / Phone Number (Optional)
                </label>
                <input
                  type="tel"
                  value={newTeacherPhone}
                  onChange={(e) => setNewTeacherPhone(e.target.value)}
                  placeholder="e.g. +91 98765 43210"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-[#E8DCCB] text-xs text-[#10233F] focus:outline-none focus:border-[#89190E]"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold uppercase text-[#10233F] mb-1">
                    Specialization
                  </label>
                  <input
                    type="text"
                    value={newTeacherSpecialization}
                    onChange={(e) => setNewTeacherSpecialization(e.target.value)}
                    placeholder="e.g. Criminal Procedure Code"
                    className="w-full px-3.5 py-2.5 rounded-xl border border-[#E8DCCB] text-xs text-[#10233F] focus:outline-none focus:border-[#89190E]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold uppercase text-[#10233F] mb-1">
                    Experience (Years)
                  </label>
                  <input
                    type="number"
                    value={newTeacherExp}
                    onChange={(e) => setNewTeacherExp(e.target.value)}
                    placeholder="8"
                    className="w-full px-3.5 py-2.5 rounded-xl border border-[#E8DCCB] text-xs text-[#10233F] focus:outline-none focus:border-[#89190E]"
                  />
                </div>
              </div>

              {/* Login Password Field */}
              <div>
                <div className="flex items-center justify-between mb-1">
                  <label className="block text-xs font-bold uppercase text-[#10233F]">
                    Faculty Login Password *
                  </label>
                  <button
                    type="button"
                    onClick={() => {
                      const gen = `MSI@Faculty${Math.floor(1000 + Math.random() * 9000)}`;
                      setNewTeacherPassword(gen);
                      showToast(`Generated: ${gen}`);
                    }}
                    className="text-[10px] text-[#89190E] font-bold hover:underline cursor-pointer"
                  >
                    âš¡ Auto-Generate
                  </button>
                </div>
                <input
                  type="text"
                  required
                  value={newTeacherPassword}
                  onChange={(e) => setNewTeacherPassword(e.target.value)}
                  placeholder="MSI@Faculty2026"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-[#E8DCCB] text-xs font-mono text-[#10233F] focus:outline-none focus:border-[#89190E]"
                />
                <p className="text-[10px] text-gray-500 mt-1">
                  This faculty member can log in directly using this password and their Gmail ID at /teacher/login.
                </p>
              </div>

              <div className="pt-2 flex gap-3">
                <button
                  type="button"
                  onClick={() => setShowAddTeacherModal(false)}
                  className="flex-1 py-2.5 rounded-xl border border-[#E8DCCB] text-xs font-bold text-gray-600 hover:bg-gray-50 cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="flex-1 py-2.5 rounded-xl bg-[#89190E] hover:bg-[#65130D] text-white text-xs font-bold flex items-center justify-center gap-2 shadow-xs cursor-pointer"
                >
                  <Check className="w-4 h-4" />
                  <span>Create & Approve Faculty</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* 8b. Faculty Credentials Issued Modal */}
      {createdFacultyCredentials && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs animate-fadeIn">
          <div className="w-full max-w-md bg-white rounded-3xl p-6 sm:p-8 shadow-2xl border border-emerald-200 text-center relative">
            <button
              onClick={() => setCreatedFacultyCredentials(null)}
              className="absolute top-5 right-5 text-gray-400 hover:text-gray-700 cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>

            <div className="w-12 h-12 rounded-full bg-emerald-100 text-emerald-600 flex items-center justify-center mx-auto mb-3">
              <CheckCircle2 className="w-6 h-6" />
            </div>

            <span className="text-[10px] font-bold uppercase tracking-wider text-emerald-700 block mb-1">
              Account Created & Approved
            </span>
            <h3 className="font-serif text-lg font-bold text-[#10233F] mb-1">
              Faculty Access Issued
            </h3>
            <p className="text-xs text-gray-500 mb-5">
              Faculty account for <strong>{createdFacultyCredentials.name}</strong> is live and authorized for immediate login.
            </p>

            <div className="p-4 rounded-2xl bg-[#FFF9EF] border border-[#E8DCCB] text-left space-y-3 mb-5 font-mono text-xs">
              <div>
                <span className="text-[10px] text-gray-500 block uppercase font-sans font-bold">Portal URL:</span>
                <span className="text-[#10233F] font-bold select-all">/teacher/login</span>
              </div>
              <div>
                <span className="text-[10px] text-gray-500 block uppercase font-sans font-bold">Official Email / Gmail:</span>
                <span className="text-[#10233F] font-bold select-all">{createdFacultyCredentials.email}</span>
              </div>
              {createdFacultyCredentials.phone && (
                <div>
                  <span className="text-[10px] text-gray-500 block uppercase font-sans font-bold">Mobile Phone:</span>
                  <span className="text-[#10233F] font-bold select-all">{createdFacultyCredentials.phone}</span>
                </div>
              )}
              <div>
                <span className="text-[10px] text-gray-500 block uppercase font-sans font-bold">Password:</span>
                <span className="text-[#89190E] font-bold select-all bg-white px-2 py-1 rounded-md border border-[#E8DCCB] inline-block mt-0.5">
                  {createdFacultyCredentials.pass}
                </span>
              </div>
            </div>

            <div className="flex flex-col gap-2.5">
              <div className="flex gap-3">
                <button
                  type="button"
                  onClick={() => {
                    const msg = `MSI Faculty Login Credentials:\nPortal: ${typeof window !== 'undefined' ? window.location.origin : ''}/teacher/login\nEmail: ${createdFacultyCredentials.email}\nPassword: ${createdFacultyCredentials.pass}\nStatus: Active & Authorized`;
                    navigator.clipboard.writeText(msg);
                    showToast('Credentials copied to clipboard!');
                  }}
                  className="flex-1 py-2.5 rounded-xl border border-[#E8DCCB] text-xs font-bold text-[#10233F] hover:bg-[#FFF9EF] flex items-center justify-center gap-2 cursor-pointer"
                >
                  <Copy className="w-4 h-4 text-[#89190E]" />
                  <span>Copy Credentials</span>
                </button>
                <Link
                  href="/teacher/login"
                  target="_blank"
                  className="flex-1 py-2.5 rounded-xl bg-[#89190E] hover:bg-[#65130D] text-white text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer shadow-xs"
                >
                  <span>Open Login</span>
                  <ExternalLink className="w-3.5 h-3.5" />
                </Link>
              </div>
              <button
                type="button"
                onClick={() => setCreatedFacultyCredentials(null)}
                className="w-full py-2 rounded-xl bg-gray-100 hover:bg-gray-200 text-gray-700 text-xs font-bold cursor-pointer"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}

      {/* 9. Create Course & Assign Faculty Modal */}
      {showAddCourseModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs animate-fadeIn">
          <div className="w-full max-w-xl bg-white rounded-3xl p-6 sm:p-8 shadow-2xl border border-[#E8DCCB] relative max-h-[92vh] overflow-y-auto">
            <button
              onClick={() => setShowAddCourseModal(false)}
              className="absolute top-5 right-5 text-gray-400 hover:text-gray-700 cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>

            <div className="flex items-center gap-3 mb-5">
              <div className="w-10 h-10 rounded-xl bg-[#89190E]/10 text-[#89190E] flex items-center justify-center">
                <BookOpen className="w-5 h-5" />
              </div>
              <div>
                <span className="text-[10px] font-bold uppercase tracking-wider text-[#89190E]">
                  LMS Course Builder
                </span>
                <h3 className="font-serif text-lg font-bold text-[#10233F]">
                  Create Course & Assign Faculty Jurist
                </h3>
                <p className="text-xs text-gray-500">
                  Super Admin configures curriculum, fees, and assigns certified faculty to lead lectures.
                </p>
              </div>
            </div>

            <form onSubmit={handleCreateCourse} className="space-y-4">
              <div>
                <label className="block text-xs font-bold uppercase text-[#10233F] mb-1">
                  Course Program Title *
                </label>
                <input
                  type="text"
                  required
                  value={newCourseTitle}
                  onChange={(e) => setNewCourseTitle(e.target.value)}
                  placeholder="e.g. PCS-J Comprehensive Judicial Services Foundation 2026"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-[#E8DCCB] text-xs text-[#10233F] focus:outline-none focus:border-[#89190E]"
                />
              </div>

              <div>
                <label className="block text-xs font-bold uppercase text-[#10233F] mb-1">
                  Headline / Catchphrase
                </label>
                <input
                  type="text"
                  value={newCourseHeadline}
                  onChange={(e) => setNewCourseHeadline(e.target.value)}
                  placeholder="e.g. Prelims + Mains Integrated Legal Answer Writing Mastery"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-[#E8DCCB] text-xs text-[#10233F] focus:outline-none focus:border-[#89190E]"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold uppercase text-[#10233F] mb-1">
                    Academic Stream / Category
                  </label>
                  <select
                    value={newCourseCategory}
                    onChange={(e) => setNewCourseCategory(e.target.value as any)}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-[#E8DCCB] text-xs text-[#10233F] focus:outline-none focus:border-[#89190E]"
                  >
                    <option value="Judiciary">Judiciary (PCS-J / HJS)</option>
                    <option value="Law Entrance">Law Entrance (CLAT / AILET)</option>
                    <option value="Criminal Law">Criminal Law & CrPC / BNS</option>
                    <option value="Constitutional Law">Constitutional Law & Doctrines</option>
                    <option value="Cyber Law">Cyber Law & Digital Evidence</option>
                    <option value="Postgraduate">Postgraduate LL.M Specialization</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-bold uppercase text-[#10233F] mb-1">
                    Assign Faculty Instructor *
                  </label>
                  <select
                    value={newCourseTeacherId}
                    onChange={(e) => setNewCourseTeacherId(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-[#E8DCCB] text-xs font-bold text-[#89190E] focus:outline-none focus:border-[#89190E]"
                  >
                    <option value="">-- Choose Instructor --</option>
                    {teachers.map((t) => (
                      <option key={t.id} value={t.id}>
                        {t.name} ({t.designation || 'Faculty'})
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-3 gap-3">
                <div>
                  <label className="block text-xs font-bold uppercase text-[#10233F] mb-1">
                    Enrolment Fee (₹) *
                  </label>
                  <input
                    type="number"
                    required
                    value={newCoursePrice}
                    onChange={(e) => setNewCoursePrice(e.target.value)}
                    placeholder="4999"
                    className="w-full px-3.5 py-2.5 rounded-xl border border-[#E8DCCB] text-xs font-bold text-[#10233F] focus:outline-none focus:border-[#89190E]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold uppercase text-[#10233F] mb-1">
                    Original Fee (₹)
                  </label>
                  <input
                    type="number"
                    value={newCourseOriginalPrice}
                    onChange={(e) => setNewCourseOriginalPrice(e.target.value)}
                    placeholder="14999"
                    className="w-full px-3.5 py-2.5 rounded-xl border border-[#E8DCCB] text-xs text-gray-500 focus:outline-none focus:border-[#89190E]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold uppercase text-[#10233F] mb-1">
                    Level
                  </label>
                  <select
                    value={newCourseLevel}
                    onChange={(e) => setNewCourseLevel(e.target.value as any)}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-[#E8DCCB] text-xs text-[#10233F] focus:outline-none focus:border-[#89190E]"
                  >
                    <option value="All Levels">All Levels</option>
                    <option value="Beginner">Beginner</option>
                    <option value="Intermediate">Intermediate</option>
                    <option value="Advanced">Advanced Judicial</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold uppercase text-[#10233F] mb-1">
                  Course Synopsis & Syllabus Notes
                </label>
                <textarea
                  rows={2}
                  value={newCourseDesc}
                  onChange={(e) => setNewCourseDesc(e.target.value)}
                  placeholder="Overview of syllabus, bare act coverage, landmark judgments, and mock test schedules."
                  className="w-full px-3.5 py-2 rounded-xl border border-[#E8DCCB] text-xs text-[#10233F] focus:outline-none focus:border-[#89190E]"
                />
              </div>

              {/* Course Thumbnail Image Upload (Audio 3 / User Request) */}
              <div className="p-3.5 rounded-2xl bg-[#F0F3FF] border border-[#E8EEFF] space-y-3">
                <div className="flex items-center justify-between">
                  <div>
                    <label className="block text-xs font-bold uppercase text-[#10233F]">
                      Course Thumbnail Image / Cover *
                    </label>
                    <span className="text-[10px] text-gray-500">
                      Upload from computer, enter URL, or choose an academic preset.
                    </span>
                  </div>
                  {newCourseThumbnail && (
                    <span className="text-[10px] font-bold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded-full border border-emerald-200">
                      ✓ Thumbnail Selected
                    </span>
                  )}
                </div>

                {/* Upload Button + URL Input */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  <div>
                    <label
                      htmlFor="course-thumbnail-upload"
                      className="w-full py-2.5 px-3 rounded-xl border border-dashed border-[#89190E] bg-white hover:bg-[#89190E]/5 text-[#89190E] text-xs font-bold flex items-center justify-center gap-2 cursor-pointer transition-colors"
                    >
                      <Upload className="w-3.5 h-3.5" />
                      <span>Upload Image File (PNG / JPG / WEBP)</span>
                    </label>
                    <input
                      id="course-thumbnail-upload"
                      type="file"
                      accept="image/*"
                      className="hidden"
                      onChange={(e) => {
                        const file = e.target.files?.[0];
                        if (!file) return;
                        if (!file.type.startsWith('image/')) {
                          showToast('Please select a valid image file.');
                          return;
                        }
                        const reader = new FileReader();
                        reader.onload = (event) => {
                          const result = event.target?.result as string;
                          if (result) {
                            setNewCourseThumbnail(result);
                            setNewCourseThumbnailPreview(result);
                            showToast('Course thumbnail uploaded successfully!');
                          }
                        };
                        reader.readAsDataURL(file);
                      }}
                    />
                  </div>

                  <div>
                    <input
                      type="text"
                      value={newCourseThumbnail.startsWith('data:') ? '' : newCourseThumbnail}
                      onChange={(e) => {
                        setNewCourseThumbnail(e.target.value);
                        setNewCourseThumbnailPreview(e.target.value);
                      }}
                      placeholder="Or paste image URL (e.g., https://...)"
                      className="w-full px-3 py-2.5 rounded-xl border border-[#E8DCCB] bg-white text-xs text-[#10233F] focus:outline-none focus:border-[#89190E]"
                    />
                  </div>
                </div>

                {/* Preset Options */}
                <div>
                  <span className="text-[10px] text-gray-500 font-bold block mb-1.5 uppercase">
                    Or Quick Select MSI Academic Presets:
                  </span>
                  <div className="flex flex-wrap gap-2">
                    {[
                      {
                        name: 'Judiciary & Law Books',
                        url: 'https://images.unsplash.com/photo-1589829545856-d10d557cf95f?auto=format&fit=crop&w=1200&q=80',
                      },
                      {
                        name: 'Courtroom Gavel',
                        url: 'https://images.unsplash.com/photo-1453733197781-704fa5988075?auto=format&fit=crop&w=1200&q=80',
                      },
                      {
                        name: 'Lady Justice & Library',
                        url: 'https://images.unsplash.com/photo-1505664194779-8beaceb93744?auto=format&fit=crop&w=1200&q=80',
                      },
                    ].map((preset) => (
                      <button
                        key={preset.name}
                        type="button"
                        onClick={() => {
                          setNewCourseThumbnail(preset.url);
                          setNewCourseThumbnailPreview(preset.url);
                        }}
                        className={`px-2.5 py-1 rounded-lg text-[10px] font-bold border transition-colors cursor-pointer ${
                          newCourseThumbnail === preset.url
                            ? 'bg-[#89190E] text-white border-[#89190E]'
                            : 'bg-white text-gray-700 border-gray-200 hover:border-[#89190E]'
                        }`}
                      >
                        {preset.name}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Live Preview */}
                {(newCourseThumbnailPreview || newCourseThumbnail) && (
                  <div className="flex items-center gap-3 p-2 bg-white rounded-xl border border-gray-200">
                    <div className="relative w-20 h-14 rounded-lg overflow-hidden bg-gray-100 shrink-0">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        src={newCourseThumbnailPreview || newCourseThumbnail}
                        alt="Thumbnail Preview"
                        className="w-full h-full object-cover"
                      />
                    </div>
                    <div className="text-[11px] truncate">
                      <span className="font-bold text-[#10233F] block">Live Thumbnail Preview</span>
                      <span className="text-gray-400 font-mono text-[9px] truncate block max-w-xs">
                        {newCourseThumbnail.startsWith('data:')
                          ? 'Uploaded File (Base64 Data URI)'
                          : newCourseThumbnail}
                      </span>
                    </div>
                  </div>
                )}
              </div>

              {/* Mock Test / Study Material PDF Upload & Attachment */}
              <div className="p-4 rounded-2xl bg-gradient-to-br from-amber-50/80 via-white to-red-50/40 border border-amber-200/90 space-y-3">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2.5">
                    <div className="w-8 h-8 rounded-xl bg-[#89190E] text-white flex items-center justify-center shadow-xs">
                      <FileText className="w-4 h-4" />
                    </div>
                    <div>
                      <span className="text-[10px] font-bold uppercase tracking-wider text-[#89190E] block">
                        Mock Test & Curriculum Asset
                      </span>
                      <label className="block text-xs font-bold text-[#10233F]">
                        Attach Mock Test PDF (Question Paper / Syllabus)
                      </label>
                    </div>
                  </div>
                  {newCoursePdfUrl && (
                    <span className="inline-flex items-center gap-1 text-[10px] font-bold px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-800 border border-emerald-300">
                      <Check className="w-3 h-3 text-emerald-700" /> Attached
                    </span>
                  )}
                </div>

                <p className="text-[11px] text-gray-500 leading-relaxed">
                  Upload your Mock Test PDF here. When candidates enroll (e.g. paying ₹50), this PDF becomes instantly accessible in their Student Learning & Notes Portal to attempt and review.
                </p>

                {newCoursePdfUrl ? (
                  <div className="flex items-center justify-between p-3 rounded-xl bg-white border border-emerald-200 shadow-xs">
                    <div className="flex items-center gap-2.5 min-w-0">
                      <div className="w-9 h-9 rounded-lg bg-red-50 border border-red-200 text-red-700 flex items-center justify-center shrink-0">
                        <FileText className="w-5 h-5" />
                      </div>
                      <div className="min-w-0">
                        <p className="text-xs font-bold text-[#10233F] truncate">
                          {newCoursePdfName || 'Mock_Test_Paper.pdf'}
                        </p>
                        <p className="text-[10px] text-gray-400 font-mono">
                          {newCoursePdfSize || 'Official PDF Document'} • Ready for students
                        </p>
                      </div>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      <a
                        href={newCoursePdfUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg text-xs font-bold text-[#89190E] bg-[#89190E]/10 hover:bg-[#89190E]/20 transition-colors"
                      >
                        <Eye className="w-3.5 h-3.5" />
                        <span>Preview</span>
                      </a>
                      <button
                        type="button"
                        onClick={() => {
                          setNewCoursePdfUrl('');
                          setNewCoursePdfName('');
                          setNewCoursePdfSize('');
                        }}
                        className="p-1.5 rounded-lg text-gray-400 hover:text-red-600 hover:bg-red-50 transition-colors cursor-pointer"
                        title="Remove attached PDF"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                ) : (
                  <div className="space-y-2">
                    <label
                      htmlFor="new-course-pdf-file"
                      className={`flex flex-col items-center justify-center p-4 border-2 border-dashed border-amber-300 hover:border-[#89190E] rounded-xl bg-white/90 hover:bg-amber-50/50 cursor-pointer transition-all ${
                        isUploadingNewPdf ? 'opacity-60 pointer-events-none' : ''
                      }`}
                    >
                      <input
                        id="new-course-pdf-file"
                        type="file"
                        accept="application/pdf,.pdf"
                        className="hidden"
                        onChange={(e) => {
                          const file = e.target.files?.[0];
                          if (file) handleUploadCoursePdf(file, false);
                        }}
                      />
                      {isUploadingNewPdf ? (
                        <div className="flex items-center gap-2 text-xs font-bold text-[#89190E]">
                          <RefreshCw className="w-4 h-4 animate-spin" />
                          <span>Uploading & storing PDF in Cloud GridFS...</span>
                        </div>
                      ) : (
                        <div className="text-center">
                          <Upload className="w-5 h-5 text-[#89190E] mx-auto mb-1.5" />
                          <span className="text-xs font-bold text-[#10233F] block">
                            Click to Upload Mock Test PDF (.pdf)
                          </span>
                          <span className="text-[10px] text-gray-400">
                            Stored securely on MongoDB GridFS / Server uploads
                          </span>
                        </div>
                      )}
                    </label>

                    <div className="flex items-center gap-2 pt-1">
                      <span className="text-[10px] font-bold uppercase text-gray-400 shrink-0">
                        Or PDF URL:
                      </span>
                      <input
                        type="url"
                        value={newCoursePdfUrl}
                        onChange={(e) => {
                          setNewCoursePdfUrl(e.target.value);
                          if (e.target.value && !newCoursePdfName) {
                            setNewCoursePdfName(e.target.value.split('/').pop() || 'Mock_Test.pdf');
                          }
                        }}
                        placeholder="https://.../clat-pg-mock-test.pdf"
                        className="flex-1 px-3 py-1.5 rounded-lg border border-[#E8DCCB] text-xs bg-white text-[#10233F] focus:outline-none focus:border-[#89190E]"
                      />
                    </div>
                  </div>
                )}
              </div>

              {/* Feature as Live Popup Offer on Home Screen Toggle */}
              <div className="flex items-center justify-between p-3.5 rounded-2xl bg-gradient-to-r from-red-50 via-amber-50 to-orange-50 border border-amber-200 shadow-2xs">
                <div className="flex items-center gap-2.5 pr-2">
                  <div className="w-8 h-8 rounded-xl bg-[#89190E] text-white flex items-center justify-center shrink-0 shadow-xs">
                    <Sparkles className="w-4 h-4 text-amber-300" />
                  </div>
                  <div>
                    <span className="text-[10px] font-bold uppercase tracking-wider text-[#89190E] block">
                      Home Screen Placement
                    </span>
                    <label className="block text-xs font-bold text-[#10233F]">
                      Feature this Course as Live Offer Popup on Home Screen?
                    </label>
                    <p className="text-[10px] text-gray-500">
                      When enabled, this course will appear as the floating offer popup to visitors right after the splash screen finishes.
                    </p>
                  </div>
                </div>
                <label className="relative inline-flex items-center cursor-pointer shrink-0">
                  <input
                    type="checkbox"
                    checked={newCourseShowOnHomePopup}
                    onChange={(e) => setNewCourseShowOnHomePopup(e.target.checked)}
                    className="sr-only peer"
                  />
                  <div className="w-11 h-6 bg-gray-200 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-[#89190E]"></div>
                </label>
              </div>

              {/* Initial Recorded Lecture Module */}
              <div className="p-3.5 rounded-2xl bg-[#FFF9EF] border border-[#E8DCCB] space-y-3">
                <span className="text-[11px] font-bold text-[#10233F] block uppercase tracking-wider">
                  Initial Module 1 Recorded Lecture:
                </span>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-[10px] font-bold uppercase text-gray-600 mb-1">
                      Lecture Title
                    </label>
                    <input
                      type="text"
                      value={newCourseLectureTitle}
                      onChange={(e) => setNewCourseLectureTitle(e.target.value)}
                      placeholder="Orientation & Landmark Doctrines"
                      className="w-full px-3 py-2 rounded-xl border border-[#E8DCCB] text-xs bg-white text-[#10233F] focus:outline-none focus:border-[#89190E]"
                    />
                  </div>
                  <div>
                    <label className="block text-[10px] font-bold uppercase text-gray-600 mb-1">
                      Video Stream URL (MP4 / BunnyCDN / HLS)
                    </label>
                    <input
                      type="url"
                      value={newCourseLectureVideo}
                      onChange={(e) => setNewCourseLectureVideo(e.target.value)}
                      placeholder="https://..."
                      className="w-full px-3 py-2 rounded-xl border border-[#E8DCCB] text-xs bg-white text-[#10233F] focus:outline-none focus:border-[#89190E]"
                    />
                  </div>
                </div>
              </div>

              <div className="pt-2 flex gap-3">
                <button
                  type="button"
                  onClick={() => setShowAddCourseModal(false)}
                  className="flex-1 py-2.5 rounded-xl border border-[#E8DCCB] text-xs font-bold text-gray-600 hover:bg-gray-50 cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isSubmittingCourse}
                  className="flex-1 py-2.5 rounded-xl bg-[#89190E] hover:bg-[#65130D] text-white text-xs font-bold flex items-center justify-center gap-2 shadow-xs cursor-pointer"
                >
                  {isSubmittingCourse ? (
                    <RefreshCw className="w-4 h-4 animate-spin" />
                  ) : (
                    <BookOpen className="w-4 h-4" />
                  )}
                  <span>Publish Course & Assign Faculty</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* 10. Add Recorded Lecture Modal to Existing Course */}
      {selectedCourseForLecture && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs animate-fadeIn">
          <div className="w-full max-w-lg bg-white rounded-3xl p-6 sm:p-8 shadow-2xl border border-[#E8DCCB] relative">
            <button
              onClick={() => setSelectedCourseForLecture(null)}
              className="absolute top-5 right-5 text-gray-400 hover:text-gray-700 cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>

            <div className="flex items-center gap-3 mb-4">
              <div className="w-10 h-10 rounded-xl bg-[#89190E]/10 text-[#89190E] flex items-center justify-center">
                <Video className="w-5 h-5" />
              </div>
              <div>
                <span className="text-[10px] font-bold uppercase tracking-wider text-[#89190E]">
                  Course LMS
                </span>
                <h3 className="font-serif text-lg font-bold text-[#10233F]">
                  Add Lecture to {selectedCourseForLecture.title}
                </h3>
                <p className="text-xs text-gray-500">
                  Instructor: <strong>{selectedCourseForLecture.instructorName}</strong>
                </p>
              </div>
            </div>

            <form onSubmit={handleAddLectureToCourse} className="space-y-4">
              <div>
                <label className="block text-xs font-bold uppercase text-[#10233F] mb-1">
                  Lecture Title *
                </label>
                <input
                  type="text"
                  required
                  value={newLectureTitle}
                  onChange={(e) => setNewLectureTitle(e.target.value)}
                  placeholder="e.g. Lecture 4: Section 164 Statements & Police Diary"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-[#E8DCCB] text-xs text-[#10233F] focus:outline-none focus:border-[#89190E]"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold uppercase text-[#10233F] mb-1">
                    Duration
                  </label>
                  <input
                    type="text"
                    value={newLectureDuration}
                    onChange={(e) => setNewLectureDuration(e.target.value)}
                    placeholder="45 mins"
                    className="w-full px-3.5 py-2.5 rounded-xl border border-[#E8DCCB] text-xs text-[#10233F] focus:outline-none focus:border-[#89190E]"
                  />
                </div>
                <div>
                  <div className="flex items-center justify-between mb-1">
                    <label className="block text-xs font-bold uppercase text-[#10233F]">
                      Video Stream / Cloud URL
                    </label>
                    <button
                      type="button"
                      onClick={() =>
                        setNewLectureVideoUrl(
                          'https://player.mediadelivery.net/play/782652/175638d1-0e6d-4d8c-beaa-23f879ef5afc'
                        )
                      }
                      className="text-[10px] text-[#89190E] font-bold hover:underline cursor-pointer"
                    >
                      â­ Bunny Stream Preset
                    </button>
                  </div>
                  <input
                    type="url"
                    value={newLectureVideoUrl}
                    onChange={(e) => setNewLectureVideoUrl(e.target.value)}
                    placeholder="https://player.mediadelivery.net/play/782652/..."
                    className="w-full px-3.5 py-2.5 rounded-xl border border-[#E8DCCB] text-xs text-[#10233F] focus:outline-none focus:border-[#89190E]"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold uppercase text-[#10233F] mb-1">
                  Lecture Summary & Study Points
                </label>
                <textarea
                  rows={2}
                  value={newLectureSummary}
                  onChange={(e) => setNewLectureSummary(e.target.value)}
                  placeholder="Key concepts covered, relevant case laws, and bare act sections."
                  className="w-full px-3.5 py-2 rounded-xl border border-[#E8DCCB] text-xs text-[#10233F] focus:outline-none focus:border-[#89190E]"
                />
              </div>

              <div className="pt-2 flex gap-3">
                <button
                  type="button"
                  onClick={() => setSelectedCourseForLecture(null)}
                  className="flex-1 py-2.5 rounded-xl border border-[#E8DCCB] text-xs font-bold text-gray-600 hover:bg-gray-50 cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isSubmittingLecture}
                  className="flex-1 py-2.5 rounded-xl bg-[#89190E] hover:bg-[#65130D] text-white text-xs font-bold flex items-center justify-center gap-2 shadow-xs cursor-pointer"
                >
                  {isSubmittingLecture ? (
                    <RefreshCw className="w-4 h-4 animate-spin" />
                  ) : (
                    <Plus className="w-4 h-4" />
                  )}
                  <span>Upload & Attach Lecture</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* â”€â”€ MODAL 1: EDIT COURSE â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€ */}
      {courseToEdit && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs animate-fadeIn">
          <div className="w-full max-w-xl bg-white rounded-3xl p-6 sm:p-8 shadow-2xl border border-[#E8DCCB] relative max-h-[92vh] overflow-y-auto">
            <button
              onClick={() => setCourseToEdit(null)}
              className="absolute top-5 right-5 text-gray-400 hover:text-gray-700 cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>

            <div className="flex items-center gap-3 mb-5">
              <div className="w-10 h-10 rounded-xl bg-emerald-100 text-emerald-800 flex items-center justify-center">
                <Pencil className="w-5 h-5" />
              </div>
              <div>
                <span className="text-[10px] font-bold uppercase tracking-wider text-emerald-800">
                  Course Editor
                </span>
                <h3 className="font-serif text-lg font-bold text-[#10233F]">
                  Update Course Program & Details
                </h3>
                <p className="text-xs text-gray-500">
                  Modify title, pricing, assigned faculty instructor, and curriculum specs.
                </p>
              </div>
            </div>

            <form onSubmit={handleUpdateCourse} className="space-y-4">
              <div>
                <label className="block text-xs font-bold uppercase text-[#10233F] mb-1">
                  Course Program Title *
                </label>
                <input
                  type="text"
                  required
                  value={editCourseTitle}
                  onChange={(e) => setEditCourseTitle(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-[#E8DCCB] text-xs text-[#10233F] focus:outline-none focus:border-[#89190E]"
                />
              </div>

              <div>
                <label className="block text-xs font-bold uppercase text-[#10233F] mb-1">
                  Headline / Catchphrase
                </label>
                <input
                  type="text"
                  value={editCourseHeadline}
                  onChange={(e) => setEditCourseHeadline(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-[#E8DCCB] text-xs text-[#10233F] focus:outline-none focus:border-[#89190E]"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold uppercase text-[#10233F] mb-1">
                    Academic Stream / Category
                  </label>
                  <select
                    value={editCourseCategory}
                    onChange={(e) => setEditCourseCategory(e.target.value as any)}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-[#E8DCCB] text-xs text-[#10233F] focus:outline-none focus:border-[#89190E]"
                  >
                    <option value="Judiciary">Judiciary (PCS-J / HJS)</option>
                    <option value="Law Entrance">Law Entrance (CLAT / AILET)</option>
                    <option value="Criminal Law">Criminal Law & CrPC / BNS</option>
                    <option value="Constitutional Law">Constitutional Law & Doctrines</option>
                    <option value="Cyber Law">Cyber Law & Digital Evidence</option>
                    <option value="Postgraduate">Postgraduate LL.M Specialization</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-bold uppercase text-[#10233F] mb-1">
                    Assign Faculty Instructor *
                  </label>
                  <select
                    value={editCourseTeacherId}
                    onChange={(e) => setEditCourseTeacherId(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-[#E8DCCB] text-xs font-bold text-[#89190E] focus:outline-none focus:border-[#89190E]"
                  >
                    <option value="">-- Choose Instructor --</option>
                    {teachers.map((t) => (
                      <option key={t.id} value={t.id}>
                        {t.name} ({t.designation || 'Faculty'})
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-3 gap-3">
                <div>
                  <label className="block text-xs font-bold uppercase text-[#10233F] mb-1">
                    Offer Price (₹)
                  </label>
                  <input
                    type="number"
                    value={editCoursePrice}
                    onChange={(e) => setEditCoursePrice(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-[#E8DCCB] text-xs font-bold text-[#89190E] focus:outline-none focus:border-[#89190E]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold uppercase text-[#10233F] mb-1">
                    Original Price (₹)
                  </label>
                  <input
                    type="number"
                    value={editCourseOriginalPrice}
                    onChange={(e) => setEditCourseOriginalPrice(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-[#E8DCCB] text-xs text-gray-500 focus:outline-none focus:border-[#89190E]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold uppercase text-[#10233F] mb-1">
                    Level
                  </label>
                  <select
                    value={editCourseLevel}
                    onChange={(e) => setEditCourseLevel(e.target.value as any)}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-[#E8DCCB] text-xs text-[#10233F] focus:outline-none focus:border-[#89190E]"
                  >
                    <option value="All Levels">All Levels</option>
                    <option value="Beginner">Beginner</option>
                    <option value="Intermediate">Intermediate</option>
                    <option value="Advanced">Advanced Judicial</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold uppercase text-[#10233F] mb-1">
                  Thumbnail Image URL
                </label>
                <input
                  type="url"
                  value={editCourseThumbnail}
                  onChange={(e) => setEditCourseThumbnail(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-[#E8DCCB] text-xs text-[#10233F] focus:outline-none focus:border-[#89190E]"
                />
              </div>

              {/* Mock Test / Study Material PDF Upload & Attachment */}
              <div className="p-4 rounded-2xl bg-gradient-to-br from-amber-50/80 via-white to-red-50/40 border border-amber-200/90 space-y-3">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2.5">
                    <div className="w-8 h-8 rounded-xl bg-[#89190E] text-white flex items-center justify-center shadow-xs">
                      <FileText className="w-4 h-4" />
                    </div>
                    <div>
                      <span className="text-[10px] font-bold uppercase tracking-wider text-[#89190E] block">
                        Mock Test & Curriculum Asset
                      </span>
                      <label className="block text-xs font-bold text-[#10233F]">
                        Attach Mock Test PDF (Question Paper / Syllabus)
                      </label>
                    </div>
                  </div>
                  {editCoursePdfUrl && (
                    <span className="inline-flex items-center gap-1 text-[10px] font-bold px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-800 border border-emerald-300">
                      <Check className="w-3 h-3 text-emerald-700" /> Attached
                    </span>
                  )}
                </div>

                <p className="text-[11px] text-gray-500 leading-relaxed">
                  Upload your Mock Test PDF here. When candidates enroll (e.g. paying ₹50), this PDF becomes instantly accessible in their Student Learning & Notes Portal to attempt and review.
                </p>

                {editCoursePdfUrl ? (
                  <div className="flex items-center justify-between p-3 rounded-xl bg-white border border-emerald-200 shadow-xs">
                    <div className="flex items-center gap-2.5 min-w-0">
                      <div className="w-9 h-9 rounded-lg bg-red-50 border border-red-200 text-red-700 flex items-center justify-center shrink-0">
                        <FileText className="w-5 h-5" />
                      </div>
                      <div className="min-w-0">
                        <p className="text-xs font-bold text-[#10233F] truncate">
                          {editCoursePdfName || 'Mock_Test_Paper.pdf'}
                        </p>
                        <p className="text-[10px] text-gray-400 font-mono">
                          {editCoursePdfSize || 'Official PDF Document'} • Ready for students
                        </p>
                      </div>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      <a
                        href={editCoursePdfUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg text-xs font-bold text-[#89190E] bg-[#89190E]/10 hover:bg-[#89190E]/20 transition-colors"
                      >
                        <Eye className="w-3.5 h-3.5" />
                        <span>Preview</span>
                      </a>
                      <button
                        type="button"
                        onClick={() => {
                          setEditCoursePdfUrl('');
                          setEditCoursePdfName('');
                          setEditCoursePdfSize('');
                        }}
                        className="p-1.5 rounded-lg text-gray-400 hover:text-red-600 hover:bg-red-50 transition-colors cursor-pointer"
                        title="Remove attached PDF"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                ) : (
                  <div className="space-y-2">
                    <label
                      htmlFor="edit-course-pdf-file"
                      className={`flex flex-col items-center justify-center p-4 border-2 border-dashed border-amber-300 hover:border-[#89190E] rounded-xl bg-white/90 hover:bg-amber-50/50 cursor-pointer transition-all ${
                        isUploadingEditPdf ? 'opacity-60 pointer-events-none' : ''
                      }`}
                    >
                      <input
                        id="edit-course-pdf-file"
                        type="file"
                        accept="application/pdf,.pdf"
                        className="hidden"
                        onChange={(e) => {
                          const file = e.target.files?.[0];
                          if (file) handleUploadCoursePdf(file, true);
                        }}
                      />
                      {isUploadingEditPdf ? (
                        <div className="flex items-center gap-2 text-xs font-bold text-[#89190E]">
                          <RefreshCw className="w-4 h-4 animate-spin" />
                          <span>Uploading & storing PDF in Cloud GridFS...</span>
                        </div>
                      ) : (
                        <div className="text-center">
                          <Upload className="w-5 h-5 text-[#89190E] mx-auto mb-1.5" />
                          <span className="text-xs font-bold text-[#10233F] block">
                            Click to Upload Mock Test PDF (.pdf)
                          </span>
                          <span className="text-[10px] text-gray-400">
                            Stored securely on MongoDB GridFS / Server uploads
                          </span>
                        </div>
                      )}
                    </label>

                    <div className="flex items-center gap-2 pt-1">
                      <span className="text-[10px] font-bold uppercase text-gray-400 shrink-0">
                        Or PDF URL:
                      </span>
                      <input
                        type="url"
                        value={editCoursePdfUrl}
                        onChange={(e) => {
                          setEditCoursePdfUrl(e.target.value);
                          if (e.target.value && !editCoursePdfName) {
                            setEditCoursePdfName(e.target.value.split('/').pop() || 'Mock_Test.pdf');
                          }
                        }}
                        placeholder="https://.../clat-pg-mock-test.pdf"
                        className="flex-1 px-3 py-1.5 rounded-lg border border-[#E8DCCB] text-xs bg-white text-[#10233F] focus:outline-none focus:border-[#89190E]"
                      />
                    </div>
                  </div>
                )}
              </div>

              {/* Feature as Live Popup Offer on Home Screen Toggle */}
              <div className="flex items-center justify-between p-3.5 rounded-2xl bg-gradient-to-r from-red-50 via-amber-50 to-orange-50 border border-amber-200 shadow-2xs">
                <div className="flex items-center gap-2.5 pr-2">
                  <div className="w-8 h-8 rounded-xl bg-[#89190E] text-white flex items-center justify-center shrink-0 shadow-xs">
                    <Sparkles className="w-4 h-4 text-amber-300" />
                  </div>
                  <div>
                    <span className="text-[10px] font-bold uppercase tracking-wider text-[#89190E] block">
                      Home Screen Placement
                    </span>
                    <label className="block text-xs font-bold text-[#10233F]">
                      Feature this Course as Live Offer Popup on Home Screen?
                    </label>
                    <p className="text-[10px] text-gray-500">
                      When enabled, this course will appear as the floating offer popup to visitors right after the splash screen finishes.
                    </p>
                  </div>
                </div>
                <label className="relative inline-flex items-center cursor-pointer shrink-0">
                  <input
                    type="checkbox"
                    checked={editCourseShowOnHomePopup}
                    onChange={(e) => setEditCourseShowOnHomePopup(e.target.checked)}
                    className="sr-only peer"
                  />
                  <div className="w-11 h-6 bg-gray-200 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-[#89190E]"></div>
                </label>
              </div>

              <div>
                <label className="block text-xs font-bold uppercase text-[#10233F] mb-1">
                  Course Synopsis & Description
                </label>
                <textarea
                  rows={3}
                  value={editCourseDesc}
                  onChange={(e) => setEditCourseDesc(e.target.value)}
                  className="w-full px-3.5 py-2 rounded-xl border border-[#E8DCCB] text-xs text-[#10233F] focus:outline-none focus:border-[#89190E]"
                />
              </div>

              <div className="pt-2 flex gap-3">
                <button
                  type="button"
                  onClick={() => setCourseToEdit(null)}
                  className="flex-1 py-2.5 rounded-xl border border-[#E8DCCB] text-xs font-bold text-gray-600 hover:bg-gray-50 cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isSubmittingEditCourse}
                  className="flex-1 py-2.5 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-bold flex items-center justify-center gap-2 shadow-xs cursor-pointer"
                >
                  {isSubmittingEditCourse ? (
                    <RefreshCw className="w-4 h-4 animate-spin" />
                  ) : (
                    <Check className="w-4 h-4" />
                  )}
                  <span>Save Course Updates</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* â”€â”€ MODAL 2: EDIT FACULTY â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€ */}
      {facultyToEdit && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs animate-fadeIn">
          <div className="w-full max-w-lg bg-white rounded-3xl p-6 sm:p-8 shadow-2xl border border-[#E8DCCB] relative max-h-[92vh] overflow-y-auto">
            <button
              onClick={() => setFacultyToEdit(null)}
              className="absolute top-5 right-5 text-gray-400 hover:text-gray-700 cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>

            <div className="flex items-center gap-3 mb-5">
              <div className="w-10 h-10 rounded-xl bg-emerald-100 text-emerald-800 flex items-center justify-center">
                <UserCheck className="w-5 h-5" />
              </div>
              <div>
                <span className="text-[10px] font-bold uppercase tracking-wider text-emerald-800">
                  Faculty Administration
                </span>
                <h3 className="font-serif text-lg font-bold text-[#10233F]">
                  Update Faculty Member Profile
                </h3>
                <p className="text-xs text-gray-500">
                  Edit name, login credentials, specialization, and department designation.
                </p>
              </div>
            </div>

            <form onSubmit={handleUpdateFaculty} className="space-y-4">
              <div>
                <label className="block text-xs font-bold uppercase text-[#10233F] mb-1">
                  Faculty Name *
                </label>
                <input
                  type="text"
                  required
                  value={editFacultyName}
                  onChange={(e) => setEditFacultyName(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-[#E8DCCB] text-xs text-[#10233F] focus:outline-none focus:border-[#89190E]"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold uppercase text-[#10233F] mb-1">
                    Official / Gmail Email *
                  </label>
                  <input
                    type="email"
                    required
                    value={editFacultyEmail}
                    onChange={(e) => setEditFacultyEmail(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-[#E8DCCB] text-xs text-[#10233F] focus:outline-none focus:border-[#89190E]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold uppercase text-[#10233F] mb-1">
                    Phone Number
                  </label>
                  <input
                    type="text"
                    value={editFacultyPhone}
                    onChange={(e) => setEditFacultyPhone(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-[#E8DCCB] text-xs text-[#10233F] focus:outline-none focus:border-[#89190E]"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold uppercase text-[#10233F] mb-1">
                  Specialization / Core Subjects
                </label>
                <input
                  type="text"
                  value={editFacultySpecialization}
                  onChange={(e) => setEditFacultySpecialization(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-[#E8DCCB] text-xs text-[#10233F] focus:outline-none focus:border-[#89190E]"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold uppercase text-[#10233F] mb-1">
                    Designation
                  </label>
                  <input
                    type="text"
                    value={editFacultyDesignation}
                    onChange={(e) => setEditFacultyDesignation(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-[#E8DCCB] text-xs text-[#10233F] focus:outline-none focus:border-[#89190E]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold uppercase text-[#10233F] mb-1">
                    Experience (Years)
                  </label>
                  <input
                    type="number"
                    value={editFacultyExp}
                    onChange={(e) => setEditFacultyExp(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-[#E8DCCB] text-xs text-[#10233F] focus:outline-none focus:border-[#89190E]"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold uppercase text-[#10233F] mb-1">
                  Login Password
                </label>
                <input
                  type="text"
                  value={editFacultyPassword}
                  onChange={(e) => setEditFacultyPassword(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-[#E8DCCB] text-xs font-mono text-[#89190E] focus:outline-none focus:border-[#89190E]"
                />
              </div>

              <div className="pt-2 flex gap-3">
                <button
                  type="button"
                  onClick={() => setFacultyToEdit(null)}
                  className="flex-1 py-2.5 rounded-xl border border-[#E8DCCB] text-xs font-bold text-gray-600 hover:bg-gray-50 cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isSubmittingEditFaculty}
                  className="flex-1 py-2.5 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-bold flex items-center justify-center gap-2 shadow-xs cursor-pointer"
                >
                  {isSubmittingEditFaculty ? (
                    <RefreshCw className="w-4 h-4 animate-spin" />
                  ) : (
                    <Check className="w-4 h-4" />
                  )}
                  <span>Save Faculty Updates</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* â”€â”€ MODAL 3: EDIT STUDENT â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€ */}
      {studentToEdit && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs animate-fadeIn">
          <div className="w-full max-w-lg bg-white rounded-3xl p-6 sm:p-8 shadow-2xl border border-[#E8DCCB] relative max-h-[92vh] overflow-y-auto">
            <button
              onClick={() => setStudentToEdit(null)}
              className="absolute top-5 right-5 text-gray-400 hover:text-gray-700 cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>

            <div className="flex items-center gap-3 mb-5">
              <div className="w-10 h-10 rounded-xl bg-emerald-100 text-emerald-800 flex items-center justify-center">
                <GraduationCap className="w-5 h-5" />
              </div>
              <div>
                <span className="text-[10px] font-bold uppercase tracking-wider text-emerald-800">
                  Student Database
                </span>
                <h3 className="font-serif text-lg font-bold text-[#10233F]">
                  Update Student Record & Password
                </h3>
                <p className="text-xs text-gray-500">
                  Modify registered student details, batch, and portal login credentials.
                </p>
              </div>
            </div>

            <form onSubmit={handleUpdateStudent} className="space-y-4">
              <div>
                <label className="block text-xs font-bold uppercase text-[#10233F] mb-1">
                  Student Full Name *
                </label>
                <input
                  type="text"
                  required
                  value={editStudentName}
                  onChange={(e) => setEditStudentName(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-[#E8DCCB] text-xs text-[#10233F] focus:outline-none focus:border-[#89190E]"
                />
              </div>

              <div>
                <label className="block text-xs font-bold uppercase text-[#10233F] mb-1">
                  10-Digit Mobile Number (Login ID)
                </label>
                <input
                  type="text"
                  disabled
                  value={editStudentPhone}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-gray-200 bg-gray-100 text-xs font-mono font-bold text-gray-500 cursor-not-allowed"
                />
                <span className="text-[10px] text-gray-400 mt-0.5 block">Mobile number is the unique key.</span>
              </div>

              <div>
                <label className="block text-xs font-bold uppercase text-[#10233F] mb-1">
                  Enrolled Stream / Course Batch *
                </label>
                <select
                  value={editStudentStream}
                  onChange={(e) => setEditStudentStream(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-[#E8DCCB] text-xs text-[#10233F] focus:outline-none focus:border-[#89190E]"
                >
                  <option value="PCS-J Punjab Judicial Services">PCS-J Punjab Judicial Services</option>
                  <option value="CLAT Foundation">CLAT Foundation (UG / PG)</option>
                  <option value="Delhi Judicial Services (DJS)">Delhi Judicial Services (DJS)</option>
                  <option value="Haryana Judicial Services (HCS-JB)">Haryana Judicial Services (HCS-JB)</option>
                  <option value="AILET & SLAT National Law Batch">AILET & SLAT National Law Batch</option>
                  <option value="LL.M Entrance & UGC-NET Law">LL.M Entrance & UGC-NET Law</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-bold uppercase text-[#10233F] mb-1">
                  Email Address
                </label>
                <input
                  type="email"
                  value={editStudentEmail}
                  onChange={(e) => setEditStudentEmail(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-[#E8DCCB] text-xs text-[#10233F] focus:outline-none focus:border-[#89190E]"
                />
              </div>

              <div>
                <label className="block text-xs font-bold uppercase text-[#10233F] mb-1">
                  Portal Login Password
                </label>
                <input
                  type="text"
                  value={editStudentPassword}
                  onChange={(e) => setEditStudentPassword(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-[#E8DCCB] text-xs font-mono text-[#89190E] focus:outline-none focus:border-[#89190E]"
                />
              </div>

              <div className="grid grid-cols-3 gap-3 pt-2 border-t border-gray-100">
                <div>
                  <label className="block text-xs font-bold uppercase text-[#10233F] mb-1">
                    Total Fee (₹)
                  </label>
                  <input
                    type="number"
                    min="0"
                    value={editStudentTotalFee}
                    onChange={(e) => {
                      const val = e.target.value;
                      setEditStudentTotalFee(val);
                      const t = Number(val) || 0;
                      const p = Number(editStudentPaidFee) || 0;
                      setEditStudentDueFee(String(Math.max(0, t - p)));
                    }}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-[#E8DCCB] text-xs font-mono font-bold text-[#10233F] focus:outline-none focus:border-[#89190E]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold uppercase text-[#10233F] mb-1">
                    Paid (₹)
                  </label>
                  <input
                    type="number"
                    min="0"
                    value={editStudentPaidFee}
                    onChange={(e) => {
                      const val = e.target.value;
                      setEditStudentPaidFee(val);
                      const t = Number(editStudentTotalFee) || 0;
                      const p = Number(val) || 0;
                      setEditStudentDueFee(String(Math.max(0, t - p)));
                    }}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-[#E8DCCB] text-xs font-mono font-bold text-emerald-700 focus:outline-none focus:border-[#89190E]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold uppercase text-[#10233F] mb-1">
                    Balance Due (₹)
                  </label>
                  <input
                    type="number"
                    min="0"
                    value={editStudentDueFee}
                    onChange={(e) => setEditStudentDueFee(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-[#E8DCCB] text-xs font-mono font-bold text-[#89190E] focus:outline-none focus:border-[#89190E]"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold uppercase text-[#10233F] mb-1">
                  Next Due Date
                </label>
                <input
                  type="text"
                  value={editStudentNextDueDate}
                  onChange={(e) => setEditStudentNextDueDate(e.target.value)}
                  placeholder="e.g. 15 Dec 2026"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-[#E8DCCB] text-xs text-[#10233F] focus:outline-none focus:border-[#89190E]"
                />
              </div>

              <div className="pt-2 flex gap-3">
                <button
                  type="button"
                  onClick={() => setStudentToEdit(null)}
                  className="flex-1 py-2.5 rounded-xl border border-[#E8DCCB] text-xs font-bold text-gray-600 hover:bg-gray-50 cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isSubmittingEditStudent}
                  className="flex-1 py-2.5 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-bold flex items-center justify-center gap-2 shadow-xs cursor-pointer"
                >
                  {isSubmittingEditStudent ? (
                    <RefreshCw className="w-4 h-4 animate-spin" />
                  ) : (
                    <Check className="w-4 h-4" />
                  )}
                  <span>Save Student Updates</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* â”€â”€ MODAL 4: EDIT RECEPTIONIST â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€ */}
      {receptionistToEdit && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs animate-fadeIn">
          <div className="w-full max-w-lg bg-white rounded-3xl p-6 sm:p-8 shadow-2xl border border-[#E8DCCB] relative max-h-[92vh] overflow-y-auto">
            <button
              onClick={() => setReceptionistToEdit(null)}
              className="absolute top-5 right-5 text-gray-400 hover:text-gray-700 cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>

            <div className="flex items-center gap-3 mb-5">
              <div className="w-10 h-10 rounded-xl bg-emerald-100 text-emerald-800 flex items-center justify-center">
                <Users className="w-5 h-5" />
              </div>
              <div>
                <span className="text-[10px] font-bold uppercase tracking-wider text-emerald-800">
                  Front Desk Staff
                </span>
                <h3 className="font-serif text-lg font-bold text-[#10233F]">
                  Update Receptionist Credentials
                </h3>
                <p className="text-xs text-gray-500">
                  Update receptionist staff login credentials and contact details.
                </p>
              </div>
            </div>

            <form onSubmit={handleUpdateReceptionist} className="space-y-4">
              <div>
                <label className="block text-xs font-bold uppercase text-[#10233F] mb-1">
                  Receptionist Full Name *
                </label>
                <input
                  type="text"
                  required
                  value={editReceptionistName}
                  onChange={(e) => setEditReceptionistName(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-[#E8DCCB] text-xs text-[#10233F] focus:outline-none focus:border-[#89190E]"
                />
              </div>

              <div>
                <label className="block text-xs font-bold uppercase text-[#10233F] mb-1">
                  10-Digit Mobile Number (Login ID) *
                </label>
                <input
                  type="text"
                  required
                  value={editReceptionistPhone}
                  onChange={(e) => setEditReceptionistPhone(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-[#E8DCCB] text-xs font-mono text-[#10233F] focus:outline-none focus:border-[#89190E]"
                />
              </div>

              <div>
                <label className="block text-xs font-bold uppercase text-[#10233F] mb-1">
                  Official Email Address
                </label>
                <input
                  type="email"
                  value={editReceptionistEmail}
                  onChange={(e) => setEditReceptionistEmail(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-[#E8DCCB] text-xs text-[#10233F] focus:outline-none focus:border-[#89190E]"
                />
              </div>

              <div>
                <label className="block text-xs font-bold uppercase text-[#10233F] mb-1">
                  Login Password
                </label>
                <input
                  type="text"
                  value={editReceptionistPassword}
                  onChange={(e) => setEditReceptionistPassword(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-[#E8DCCB] text-xs font-mono text-[#89190E] focus:outline-none focus:border-[#89190E]"
                />
              </div>

              <div className="pt-2 flex gap-3">
                <button
                  type="button"
                  onClick={() => setReceptionistToEdit(null)}
                  className="flex-1 py-2.5 rounded-xl border border-[#E8DCCB] text-xs font-bold text-gray-600 hover:bg-gray-50 cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isSubmittingEditReceptionist}
                  className="flex-1 py-2.5 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-bold flex items-center justify-center gap-2 shadow-xs cursor-pointer"
                >
                  {isSubmittingEditReceptionist ? (
                    <RefreshCw className="w-4 h-4 animate-spin" />
                  ) : (
                    <Check className="w-4 h-4" />
                  )}
                  <span>Save Receptionist Updates</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ── MODALS: MARKETING MANAGEMENT ──────────────────────────────── */}
      {/* 1. Add Marketing Member Modal */}
      {showAddMarketingModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs animate-fadeIn">
          <div className="w-full max-w-lg bg-white rounded-3xl p-6 sm:p-8 shadow-2xl border border-[#E8DCCB] relative">
            <button
              onClick={() => setShowAddMarketingModal(false)}
              className="absolute top-5 right-5 text-gray-400 hover:text-gray-700 cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>

            <div className="flex items-center gap-3 mb-5">
              <div className="w-10 h-10 rounded-xl bg-[#89190E]/10 text-[#89190E] flex items-center justify-center">
                <Share2 className="w-5 h-5" />
              </div>
              <div>
                <h3 className="font-serif text-lg font-bold text-[#10233F]">
                  Add Marketing Team Member
                </h3>
                <p className="text-xs text-gray-500">
                  Create marketing staff credentials to manage public blogs and assign leads.
                </p>
              </div>
            </div>

            <form onSubmit={handleCreateMarketingUser} className="space-y-4">
              <div>
                <label className="block text-xs font-bold uppercase text-[#10233F] mb-1">
                  Full Name *
                </label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Neha Sharma"
                  value={newMarketingName}
                  onChange={(e) => setNewMarketingName(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-[#E8DCCB] text-xs text-[#10233F] focus:outline-none focus:border-[#89190E]"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold uppercase text-[#10233F] mb-1">
                    10-Digit Mobile (Login ID) *
                  </label>
                  <input
                    type="tel"
                    required
                    placeholder="9888877771"
                    maxLength={10}
                    value={newMarketingPhone}
                    onChange={(e) => setNewMarketingPhone(e.target.value.replace(/\D/g, ''))}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-[#E8DCCB] text-xs font-mono font-bold text-[#10233F] focus:outline-none focus:border-[#89190E]"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold uppercase text-[#10233F] mb-1">
                    Designation
                  </label>
                  <input
                    type="text"
                    placeholder="Marketing Executive"
                    value={newMarketingDesignation}
                    onChange={(e) => setNewMarketingDesignation(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-[#E8DCCB] text-xs text-[#10233F] focus:outline-none focus:border-[#89190E]"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold uppercase text-[#10233F] mb-1">
                  Official Email Address
                </label>
                <input
                  type="email"
                  placeholder="marketing@msi-institutes.edu.in"
                  value={newMarketingEmail}
                  onChange={(e) => setNewMarketingEmail(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-[#E8DCCB] text-xs text-[#10233F] focus:outline-none focus:border-[#89190E]"
                />
              </div>

              <div>
                <label className="block text-xs font-bold uppercase text-[#10233F] mb-1">
                  Portal Password *
                </label>
                <input
                  type="text"
                  required
                  value={newMarketingPassword}
                  onChange={(e) => setNewMarketingPassword(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-[#E8DCCB] text-xs font-mono font-bold text-[#89190E] focus:outline-none focus:border-[#89190E]"
                />
              </div>

              <div className="pt-2 flex gap-3">
                <button
                  type="button"
                  onClick={() => setShowAddMarketingModal(false)}
                  className="flex-1 py-2.5 rounded-xl border border-[#E8DCCB] text-xs font-bold text-gray-600 hover:bg-gray-50 cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isSubmittingMarketing}
                  className="flex-1 py-2.5 rounded-xl bg-[#89190E] hover:bg-[#70140B] text-white text-xs font-bold flex items-center justify-center gap-2 shadow-xs cursor-pointer disabled:opacity-50"
                >
                  {isSubmittingMarketing ? (
                    <RefreshCw className="w-4 h-4 animate-spin" />
                  ) : (
                    <Check className="w-4 h-4" />
                  )}
                  <span>Create Account</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* 2. Delete Marketing Member Confirmation Modal */}
      {marketingUserToDelete && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs animate-fadeIn">
          <div className="w-full max-w-md bg-white rounded-3xl p-6 sm:p-8 shadow-2xl border border-red-200 text-center">
            <div className="w-12 h-12 rounded-full bg-red-100 text-red-600 flex items-center justify-center mx-auto mb-3">
              <AlertTriangle className="w-6 h-6" />
            </div>
            <h3 className="font-serif text-lg font-bold text-[#10233F] mb-1">
              Delete Marketing Member?
            </h3>
            <p className="text-xs text-gray-500 mb-5">
              Are you sure you want to permanently delete <strong>{marketingUserToDelete.name}</strong> ({marketingUserToDelete.phone})? They will immediately lose access to the marketing desk portal.
            </p>
            <div className="flex gap-3">
              <button
                type="button"
                onClick={() => setMarketingUserToDelete(null)}
                disabled={isDeletingMarketing}
                className="flex-1 py-2.5 rounded-xl border border-gray-200 text-xs font-bold text-gray-600 hover:bg-gray-50 cursor-pointer disabled:opacity-50"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleDeleteMarketingUser}
                disabled={isDeletingMarketing}
                className="flex-1 py-2.5 rounded-xl bg-red-600 hover:bg-red-700 text-white text-xs font-bold shadow-xs cursor-pointer disabled:opacity-50 flex items-center justify-center gap-2"
              >
                {isDeletingMarketing ? (
                  <>
                    <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                    <span>Deleting...</span>
                  </>
                ) : (
                  <span>Confirm Delete</span>
                )}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* 3. Bulk Delete Marketing Members Modal */}
      {showBulkDeleteMarketingModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs animate-fadeIn">
          <div className="w-full max-w-md bg-white rounded-3xl p-6 sm:p-8 shadow-2xl border border-red-200 text-center">
            <div className="w-12 h-12 rounded-full bg-red-100 text-red-600 flex items-center justify-center mx-auto mb-3">
              <Trash2 className="w-6 h-6" />
            </div>
            <h3 className="font-serif text-lg font-bold text-[#10233F] mb-1">
              Bulk Delete {selectedMarketingIds.length} Marketing Member(s)?
            </h3>
            <p className="text-xs text-gray-500 mb-5">
              Are you sure you want to permanently remove {selectedMarketingIds.length} selected marketing account(s)? This cannot be undone.
            </p>
            <div className="flex gap-3">
              <button
                type="button"
                onClick={() => setShowBulkDeleteMarketingModal(false)}
                disabled={isBulkDeletingMarketing}
                className="flex-1 py-2.5 rounded-xl border border-gray-200 text-xs font-bold text-gray-600 hover:bg-gray-50 cursor-pointer disabled:opacity-50"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleBulkDeleteMarketing}
                disabled={isBulkDeletingMarketing}
                className="flex-1 py-2.5 rounded-xl bg-red-600 hover:bg-red-700 text-white text-xs font-bold shadow-xs cursor-pointer disabled:opacity-50 flex items-center justify-center gap-2"
              >
                {isBulkDeletingMarketing ? (
                  <>
                    <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                    <span>Deleting...</span>
                  </>
                ) : (
                  <span>Delete Selected</span>
                )}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* 4. Marketing Credentials Created Modal */}
      {createdMarketingCredentials && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs animate-fadeIn">
          <div className="w-full max-w-md bg-white rounded-3xl p-6 sm:p-8 shadow-2xl border border-[#EFC988] text-center">
            <div className="w-12 h-12 rounded-full bg-emerald-100 text-emerald-600 flex items-center justify-center mx-auto mb-3">
              <Check className="w-6 h-6" />
            </div>
            <h3 className="font-serif text-lg font-bold text-[#10233F] mb-1">
              Marketing Account Created!
            </h3>
            <p className="text-xs text-gray-500 mb-5">
              Share these credentials with the marketing executive. They can sign in at the marketing desk.
            </p>

            <div className="bg-[#FFF9EF] p-4 rounded-2xl border border-[#E8DCCB] text-left text-xs space-y-2 mb-5">
              <div className="flex justify-between">
                <span className="text-gray-500">Staff Name:</span>
                <span className="font-bold text-[#10233F]">{createdMarketingCredentials.name}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-gray-500">Login Mobile:</span>
                <span className="font-mono font-bold text-[#10233F]">{createdMarketingCredentials.phone}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-gray-500">Password:</span>
                <span className="font-mono font-bold text-[#89190E] bg-white px-2 py-0.5 rounded border border-[#E8DCCB]">
                  {createdMarketingCredentials.pass}
                </span>
              </div>
            </div>

            <div className="flex gap-3">
              <button
                type="button"
                onClick={() => {
                  const text = `MSI Marketing Desk Login:\nName: ${createdMarketingCredentials.name}\nLogin Mobile: ${createdMarketingCredentials.phone}\nPassword: ${createdMarketingCredentials.pass}\nPortal: ${typeof window !== 'undefined' ? window.location.origin : ''}/marketing/login`;
                  navigator.clipboard.writeText(text);
                  showToast('WhatsApp credentials copied to clipboard!');
                }}
                className="flex-1 py-2.5 rounded-xl border border-[#89190E] text-[#89190E] hover:bg-[#89190E]/5 text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer"
              >
                <Copy className="w-3.5 h-3.5" />
                <span>Copy Credentials</span>
              </button>
              <button
                type="button"
                onClick={() => setCreatedMarketingCredentials(null)}
                className="flex-1 py-2.5 rounded-xl bg-[#10233F] hover:bg-[#071B37] text-white text-xs font-bold cursor-pointer"
              >
                Done
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ================================================================ */}
      {/* TAB: HOME POPUP MANAGER                                          */}
      {/* ================================================================ */}
      {activeTab === 'homePopup' && (
        <div className="p-6 sm:p-8">
          <HomePopupManager />
        </div>
      )}

      {/* ================================================================ */}
      {/* TAB: WEBSITE CONTENT -> PUBLIC YOUTUBE LIVE                      */}
      {/* ================================================================ */}
      {activeTab === 'publicLive' && (
        <div className="p-6 sm:p-8">
          <PublicLiveManager />
        </div>
      )}

      {/* ================================================================ */}
      {/* TAB: WEBSITE CONTENT -> TOP TICKER BAR                           */}
      {/* ================================================================ */}
      {activeTab === 'topTicker' && (
        <div className="p-6 sm:p-8">
          <TopTickerManager />
        </div>
      )}

      {/* ================================================================ */}
      {/* MODAL: LEAD REMARK & RECEPTIONIST CHANGE HISTORY                 */}
      {/* ================================================================ */}
      {leadAuditTarget && (
        <div
          className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4"
          onClick={() => setLeadAuditTarget(null)}
        >
          <div
            className="bg-white dark:bg-slate-900 rounded-2xl max-w-lg w-full p-6 border border-[#E8DCCB] dark:border-white/10 shadow-2xl max-h-[85vh] flex flex-col"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-3 pb-3 border-b border-slate-200 dark:border-white/10">
              <div>
                <h3 className="text-base font-serif font-bold text-[#10233F] dark:text-white">
                  Lead Remarks &amp; Change Trail
                </h3>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                  {leadAuditTarget.name} • {leadAuditTarget.mobile} • Assigned: <strong>{leadAuditTarget.agent}</strong>
                </p>
              </div>
              <button
                type="button"
                onClick={() => setLeadAuditTarget(null)}
                className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {leadAuditTarget.receptionistActionNote && (
              <div className="mt-3 px-3 py-2 rounded-xl bg-amber-50 dark:bg-amber-500/10 border border-amber-200 dark:border-amber-500/20 text-xs text-amber-900 dark:text-amber-200 font-semibold">
                {leadAuditTarget.receptionistActionNote}
              </div>
            )}

            <div className="mt-4 space-y-2.5 overflow-y-auto pr-1">
              {Array.isArray(leadAuditTarget.remarksHistory) && leadAuditTarget.remarksHistory.length > 0 ? (
                leadAuditTarget.remarksHistory.map((rem, idx) => (
                  <div
                    key={rem.id || idx}
                    className="p-3 rounded-xl bg-slate-50 dark:bg-white/5 border border-slate-200 dark:border-white/10 text-xs space-y-1"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-bold text-[#89190E] dark:text-[#EFC988]">
                        {rem.author || 'Staff'}
                      </span>
                      <span className="text-[10px] text-slate-400">{rem.timestamp}</span>
                    </div>
                    <p className="text-slate-700 dark:text-slate-200">{rem.text}</p>
                    <div className="flex items-center gap-2 pt-0.5 text-[10px] text-slate-500">
                      <span className="px-1.5 py-0.5 rounded bg-white dark:bg-white/10 border border-slate-200 dark:border-white/10 font-semibold">
                        Status: {rem.leadStatus}
                      </span>
                      {rem.outcome && (
                        <span className="px-1.5 py-0.5 rounded bg-white dark:bg-white/10 border border-slate-200 dark:border-white/10">
                          {rem.outcome}
                        </span>
                      )}
                    </div>
                  </div>
                ))
              ) : (
                <p className="text-xs text-slate-500 text-center py-6">No remarks logged yet.</p>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
