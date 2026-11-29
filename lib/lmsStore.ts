'use client';

// ============================================================================
// MSI LMS & Academic Experience Central Data Store
// Authentic Handbook Syllabus Synchronization:
// 1. Legal Reasoning for CLAT (MSI/LEGSTUDIES-/01) — Dr. Ekta Gahlawat
// 2. General Knowledge & Current Affairs (MSI/GKCA/01) — Mr. Anurag Dwivedi
// 3. Logical Reasoning for CLAT & AILET (MSI/LR/01) — Ms. Riya Hooda
// 4. English for CLAT (MSI/ENGCLAT-/01) — Ms. Shikha Singh
// 5. PCS J Comprehensive Foundation & Procedural Law (MSI/PCSJ/01) — Dr. Vikramaditya Sharma
// ============================================================================

export interface MSILecture {
  id: string;
  title: string;
  duration: string;
  durationSeconds: number;
  videoUrl: string;
  preview: boolean;
  summary: string;
  resources?: {
    title: string;
    type: 'pdf' | 'doc' | 'notes';
    size: string;
    downloadUrl: string;
  }[];
}

export interface MSISection {
  id: string;
  title: string;
  duration: string;
  lectures: MSILecture[];
}

export interface MSICourse {
  id: string;
  slug: string;
  title: string;
  headline: string;
  description: string;
  category: 'Judiciary' | 'Law Entrance' | 'Criminal Law' | 'Constitutional Law' | 'Cyber Law' | 'Postgraduate';
  department: 'law';
  badge?: 'Bestseller' | 'Highest Rated' | 'Hot & New' | 'Recommended';
  rating: number;
  reviewCount: number;
  totalDuration: string;
  totalLectures: number;
  level: 'All Levels' | 'Beginner' | 'Intermediate' | 'Advanced';
  thumbnail: string;
  price: number;
  originalPrice: number;
  isFreeForMsiStudents: boolean;
  instructorId: string;
  instructorName: string;
  instructorTitle: string;
  instructorAvatar: string;
  whatYouWillLearn: string[];
  requirements: string[];
  sections: MSISection[];
  updatedDate: string;
  language: string;
  isPublished: boolean;
  pdfUrl?: string;
  pdfOriginalName?: string;
  showOnHomeScreenPopup?: boolean;
  mockTestPdfs?: {
    title: string;
    pdfUrl: string;
    size?: string;
    uploadedAt?: string;
  }[];
}

export interface TeacherApprovalRecord {
  id: string;
  name: string;
  email: string;
  phone: string;
  avatarUrl: string;
  department: string;
  designation: string;
  qualifications: string;
  experienceYears: number;
  stream: 'Law' | 'JEE';
  bio: string;
  specialization: string;
  sampleLectureTitle: string;
  sampleLectureDuration: string;
  status: 'approved' | 'pending' | 'rejected' | 'suspended';
  applicationDate: string;
  approvedAt?: string;
  approvedBy?: string;
  rejectionReason?: string;
  assignedCourseIds: string[];
  rating: number;
  studentsCount: number;
  password?: string;
  temporaryPassword?: string;
  mustChangePassword?: boolean;
}

export interface CourseEnrollment {
  studentId: string;
  studentPhone?: string;
  studentName?: string;
  courseId: string;
  courseTitle?: string;
  enrolledAt: string;
  progressPercentage: number;
  completedLectureIds: string[];
  assignedBy: 'self' | 'super-admin' | 'teacher';
  assignedByName?: string;
  assignedByTeacherId?: string;
  assignedNote?: string;
  certificateIssued?: boolean;
  lastActiveLectureId?: string;
}

// ----------------------------------------------------------------------------
// Authentic Handbook Seed Courses
// ----------------------------------------------------------------------------

export const INITIAL_MSI_COURSES: MSICourse[] = [
  {
    "id": "crs-msi-pcsj",
    "slug": "pcs-j-foundation",
    "title": "PCS J Comprehensive Foundation & Procedural Law (MSI/PCSJ/01)",
    "headline": "Procedural Law, BNSS, BNS, BSA, CPC, CrPC & Judicial Services Preparation",
    "description": "Complete judicial foundation batch covering civil and criminal procedural laws, landmark High Court & Supreme Court precedents, answer-writing sessions, and interview guidance.",
    "category": "Judiciary",
    "department": "law",
    "badge": "Bestseller",
    "rating": 5,
    "reviewCount": 1420,
    "totalDuration": "180 total hours",
    "totalLectures": 64,
    "level": "All Levels",
    "thumbnail": "https://images.unsplash.com/photo-1589829545856-d10d557cf95f?auto=format&fit=crop&w=800&q=80",
    "price": 4999,
    "originalPrice": 19999,
    "isFreeForMsiStudents": true,
    "instructorId": "fac-law-vikram",
    "instructorName": "Dr. Vikramaditya Sharma",
    "instructorTitle": "Senior Professor of Procedural Law & Judicial Studies",
    "instructorAvatar": "/images/avatars/avatar-2.webp",
    "whatYouWillLearn": [
      "Complete mastery over BNSS, BNS, BSA and comparative criminal procedure",
      "Civil Procedure Code (CPC): Pleadings, Decrees, Execution & Injunctions",
      "Substantive and Procedural Answer Drafting for Judicial Services Mains",
      "Mock Judicial Interviews and Bare Act speed-referencing drills"
    ],
    "requirements": [
      "Law graduate (LL.B) or final year law student targeting State Judicial Services"
    ],
    "sections": [
      {
        "id": "sec-pcsj-1",
        "title": "Module 1: Criminal Procedure & New Criminal Laws (BNSS / BNS)",
        "duration": "40 hours",
        "lectures": [
          {
            "id": "lec-pcsj-1-1",
            "title": "01. Overview of BNSS: Structural Comparison with CrPC 1973",
            "duration": "55 mins",
            "durationSeconds": 3300,
            "videoUrl": "https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/BigBuckBunny.mp4",
            "preview": true,
            "summary": "Comprehensive analysis of key procedural transitions in the new criminal procedure code.",
            "resources": [
              {
                "title": "BNSS_Comparative_Table.pdf",
                "type": "pdf",
                "size": "3.1 MB",
                "downloadUrl": "#"
              }
            ]
          }
        ]
      }
    ],
    "updatedDate": "Academic Session 2026–27",
    "language": "English & Bilingual Legal Notes",
    "isPublished": true
  },
  {
    "id": "crs-msi-legstudies",
    "slug": "legal-reasoning-for-clat",
    "title": "Legal Reasoning for CLAT: Foundational Principles & Passage-Based Deduction (MSI/LEGSTUDIES-/01)",
    "headline": "Master Ratio Decidendi, Tortious Liability, Contract Enforceability, Constitutional Doctrines & Criminal Jurisprudence",
    "description": "Directly structured according to the official MSI Legal Reasoning Course Handout. Emphasizes passage-based analytical reasoning, principle-fact application, and legal deduction across Constitutional Law, Torts, Contracts, and Contemporary Statutes without rote memorization.",
    "category": "Law Entrance",
    "department": "law",
    "badge": "Bestseller",
    "rating": 4.9,
    "reviewCount": 2480,
    "totalDuration": "52 total hours",
    "totalLectures": 32,
    "level": "All Levels",
    "thumbnail": "https://images.unsplash.com/photo-1453733197781-704944b50302?auto=format&fit=crop&w=800&q=80",
    "price": 2499,
    "originalPrice": 8999,
    "isFreeForMsiStudents": true,
    "instructorId": "fac-law-ekta",
    "instructorName": "Dr. Ekta Gahlawat",
    "instructorTitle": "Faculty – Legal Studies, MSI Group of Institutes",
    "instructorAvatar": "/images/avatars/avatar-2.webp",
    "whatYouWillLearn": [
      "Extracting legal rules and distinguishing Ratio Decidendi from Obiter Dicta in judicial rulings",
      "Solving complex principle-fact scenarios strictly within boundary conditions without external assumptions",
      "Mastery over Constitutional Articles 12–32, Emergency Powers, Judicial Review & Basic Structure",
      "Law of Torts: Damnum Sine Injuria, General Defences, Strict vs Absolute Liability",
      "Law of Contract: Formation, Consideration, Capacity, Free Consent & Frustration"
    ],
    "requirements": [
      "Basic legal awareness at Class X–XII level; enrolled in CLAT / AILET foundation"
    ],
    "sections": [
      {
        "id": "sec-leg-1",
        "title": "Unit I: Introduction to Legal Reasoning & Methodology",
        "duration": "10 hours 45 mins",
        "lectures": [
          {
            "id": "lec-leg-1-1",
            "title": "01. Basics of Legal Reasoning: Principle-Fact Application & Ratio Decidendi",
            "duration": "45:10",
            "durationSeconds": 2710,
            "videoUrl": "https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/BigBuckBunny.mp4",
            "preview": true,
            "summary": "Foundational lecture on isolating legal premises and applying facts.",
            "resources": [
              {
                "title": "Principle_Fact_Methodology_Guide.pdf",
                "type": "pdf",
                "size": "2.4 MB",
                "downloadUrl": "#"
              }
            ]
          }
        ]
      }
    ],
    "updatedDate": "Academic Session 2026–27",
    "language": "English",
    "isPublished": true
  },
  {
    "id": "crs-msi-gkca",
    "slug": "general-knowledge-current-affairs",
    "title": "General Knowledge & Current Affairs Masterclass (MSI/GKCA/01)",
    "headline": "National & International Legal Affairs, Constitutional Amendments & Static GK",
    "description": "In-depth analysis of national and international legal developments, multilateral treaties, landmark statutory amendments, Supreme Court benches, and static GK for CLAT, AILET and Judiciary.",
    "category": "Law Entrance",
    "department": "law",
    "badge": "Hot & New",
    "rating": 4.8,
    "reviewCount": 1850,
    "totalDuration": "45 total hours",
    "totalLectures": 28,
    "level": "All Levels",
    "thumbnail": "https://images.unsplash.com/photo-1505664194779-8beaceb93744?auto=format&fit=crop&w=800&q=80",
    "price": 1999,
    "originalPrice": 6999,
    "isFreeForMsiStudents": true,
    "instructorId": "fac-law-anurag",
    "instructorName": "Mr. Anurag Dwivedi",
    "instructorTitle": "Senior Mentor – Current Legal Affairs & Public Policy",
    "instructorAvatar": "/images/avatars/avatar-2.webp",
    "whatYouWillLearn": [
      "Monthly roundup of landmark Supreme Court judgments and constitutional bench rulings",
      "National policies, statutory enactments, and international law developments",
      "Static GK: Indian Polity, Modern Indian History, Geography and International Bodies"
    ],
    "requirements": [
      "Daily newspaper reading and dedication to weekly legal current affairs briefs"
    ],
    "sections": [
      {
        "id": "sec-gkca-1",
        "title": "Module 1: Constitutional & Legal Affairs Digest",
        "duration": "15 hours",
        "lectures": [
          {
            "id": "lec-gkca-1-1",
            "title": "01. Key Judicial Appointments, Collegium Resolutions & High Court Decisions",
            "duration": "40 mins",
            "durationSeconds": 2400,
            "videoUrl": "https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/BigBuckBunny.mp4",
            "preview": true,
            "summary": "Comprehensive analysis of major legal appointments and high court rulings.",
            "resources": [
              {
                "title": "Monthly_Legal_Affairs_Digest.pdf",
                "type": "pdf",
                "size": "4.2 MB",
                "downloadUrl": "#"
              }
            ]
          }
        ]
      }
    ],
    "updatedDate": "Academic Session 2026–27",
    "language": "English & Hindi",
    "isPublished": true
  },
  {
    "id": "crs-msi-lr",
    "slug": "logical-reasoning-clat",
    "title": "Logical & Critical Reasoning for Law Entrances (MSI/LR/01)",
    "headline": "Critical Reasoning, Syllogisms, Statement-Assumption & Analytical Arguments",
    "description": "Passage-based critical reasoning techniques, identifying flaws in arguments, premise-conclusion evaluation, inference extraction, and analytical reasoning patterns.",
    "category": "Law Entrance",
    "department": "law",
    "badge": "Highest Rated",
    "rating": 4.9,
    "reviewCount": 1620,
    "totalDuration": "40 total hours",
    "totalLectures": 24,
    "level": "All Levels",
    "thumbnail": "https://images.unsplash.com/photo-1516321318423-f06f85e504b3?auto=format&fit=crop&w=800&q=80",
    "price": 1999,
    "originalPrice": 6999,
    "isFreeForMsiStudents": true,
    "instructorId": "fac-law-riya",
    "instructorName": "Ms. Riya Hooda",
    "instructorTitle": "Faculty – Analytical & Critical Reasoning",
    "instructorAvatar": "/images/avatars/avatar-2.webp",
    "whatYouWillLearn": [
      "Dissecting passage arguments into premises, assumptions, and conclusions",
      "Strengthening and weakening arguments with logical precision",
      "Identifying logical fallacies and paradox resolutions in law exam passages"
    ],
    "requirements": [
      "No prior logic background required; structured step-by-step methodology"
    ],
    "sections": [
      {
        "id": "sec-lr-1",
        "title": "Module 1: Critical Reasoning Core Methodology",
        "duration": "12 hours",
        "lectures": [
          {
            "id": "lec-lr-1-1",
            "title": "01. Anatomy of an Argument: Premises, Unstated Assumptions & Claims",
            "duration": "48 mins",
            "durationSeconds": 2880,
            "videoUrl": "https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/BigBuckBunny.mp4",
            "preview": true,
            "summary": "Core techniques to deconstruct passage arguments under exam time pressure.",
            "resources": [
              {
                "title": "Critical_Reasoning_Workbook.pdf",
                "type": "pdf",
                "size": "2.8 MB",
                "downloadUrl": "#"
              }
            ]
          }
        ]
      }
    ],
    "updatedDate": "Academic Session 2026–27",
    "language": "English",
    "isPublished": true
  },
  {
    "id": "crs-msi-engclat",
    "slug": "english-language-clat",
    "title": "English Language & Reading Comprehension for CLAT (MSI/ENGCLAT-/01)",
    "headline": "Tone Identification, Contextual Vocabulary, Central Idea & Speed Reading",
    "description": "Advanced reading comprehension modules tailored for CLAT and AILET aspirants. Comprehensive coverage of literary, philosophical, narrative, and legal extracts.",
    "category": "Law Entrance",
    "department": "law",
    "badge": "Recommended",
    "rating": 4.8,
    "reviewCount": 1390,
    "totalDuration": "38 total hours",
    "totalLectures": 22,
    "level": "All Levels",
    "thumbnail": "https://images.unsplash.com/photo-1456513080510-7bf3a84b82f8?auto=format&fit=crop&w=800&q=80",
    "price": 1999,
    "originalPrice": 5999,
    "isFreeForMsiStudents": true,
    "instructorId": "fac-law-shikha",
    "instructorName": "Ms. Shikha Singh",
    "instructorTitle": "Faculty – English & Verbal Ability",
    "instructorAvatar": "/images/avatars/avatar-2.webp",
    "whatYouWillLearn": [
      "Speed reading and active passage mapping under strict time constraints",
      "Detecting authorial tone, attitude, irony, and implicit assumptions",
      "Contextual vocabulary derivation without dictionary memorization"
    ],
    "requirements": [
      "Enrolled in CLAT / AILET entrance preparation batch"
    ],
    "sections": [
      {
        "id": "sec-eng-1",
        "title": "Module 1: Advanced Reading Comprehension & Speed Drills",
        "duration": "10 hours",
        "lectures": [
          {
            "id": "lec-eng-1-1",
            "title": "01. The Skim & Scan Strategy: Tracking Central Thesis in 450-Word Passages",
            "duration": "42 mins",
            "durationSeconds": 2520,
            "videoUrl": "https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/BigBuckBunny.mp4",
            "preview": true,
            "summary": "Timed speed-reading drills for editorial and literary extracts.",
            "resources": [
              {
                "title": "Speed_Reading_Passage_Bank.pdf",
                "type": "pdf",
                "size": "1.9 MB",
                "downloadUrl": "#"
              }
            ]
          }
        ]
      }
    ],
    "updatedDate": "Academic Session 2026–27",
    "language": "English",
    "isPublished": true
  },
  {
    "id": "crs-msi-775270",
    "slug": "supreme-court-constitutional-doctrines-case-law-2026",
    "title": "Supreme Court Constitutional Doctrines & Case Law 2026",
    "headline": "Landmark Judgments, Basic Structure, Privacy & Contemporary Constitutional Benches",
    "description": "Advanced analytical module covering landmark Supreme Court constitutional rulings, collegium jurisprudence, federal relations, and seminal decisions from 1950 to 2026.",
    "category": "Constitutional Law",
    "department": "law",
    "badge": "Hot & New",
    "rating": 5,
    "reviewCount": 950,
    "totalDuration": "30 total hours",
    "totalLectures": 18,
    "level": "Advanced",
    "thumbnail": "https://images.unsplash.com/photo-1589829545856-d10d557cf95f?auto=format&fit=crop&w=800&q=80",
    "price": 2999,
    "originalPrice": 9999,
    "isFreeForMsiStudents": true,
    "instructorId": "fac-law-ekta",
    "instructorName": "Dr. Ekta Gahlawat",
    "instructorTitle": "Faculty – Legal Studies, MSI Group of Institutes",
    "instructorAvatar": "/images/avatars/avatar-2.webp",
    "whatYouWillLearn": [
      "In-depth breakdown of Kesavananda Bharati, Minerva Mills, and modern Basic Structure cases",
      "Right to Privacy (Puttaswamy) and digital constitutionalism in India",
      "Article 14 Reasonable Classification & Manifest Arbitrariness Doctrine"
    ],
    "requirements": [
      "Foundational understanding of the Constitution of India"
    ],
    "sections": [
      {
        "id": "sec-const-1",
        "title": "Module 1: Foundational Jurisprudence & Basic Structure Evolution",
        "duration": "8 hours",
        "lectures": [
          {
            "id": "lec-const-1-1",
            "title": "01. The Basic Structure Doctrine: From Shankari Prasad to Kesavananda Bharati",
            "duration": "50 mins",
            "durationSeconds": 3000,
            "videoUrl": "https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/BigBuckBunny.mp4",
            "preview": true,
            "summary": "Comprehensive historical and jurisprudential analysis of constitutional amendments.",
            "resources": [
              {
                "title": "Constitutional_Doctrines_Handout.pdf",
                "type": "pdf",
                "size": "3.5 MB",
                "downloadUrl": "#"
              }
            ]
          }
        ]
      }
    ],
    "updatedDate": "Academic Session 2026–27",
    "language": "English",
    "isPublished": true
  },
  {
    "id": "crs-clat-pg-mock-2027",
    "slug": "clat-pg-mock-test-2027",
    "title": "CLAT PG MOCK TEST 2027",
    "headline": "All-India Benchmark Full-Length Mock Series for CLAT PG & LL.M Entrances",
    "description": "Comprehensive full-length mock tests aligned strictly with Consortium of NLUs examination patterns, detailed answer keys, percentile rankings, and question-by-question analysis.",
    "category": "Postgraduate",
    "department": "law",
    "badge": "Hot & New",
    "rating": 4.9,
    "reviewCount": 1100,
    "totalDuration": "25 total hours",
    "totalLectures": 10,
    "level": "All Levels",
    "thumbnail": "https://images.unsplash.com/photo-1589829545856-d10d557cf95f?auto=format&fit=crop&w=800&q=80",
    "price": 999,
    "originalPrice": 3999,
    "isFreeForMsiStudents": true,
    "instructorId": "fac-law-vikram",
    "instructorName": "Dr. Vikramaditya Sharma",
    "instructorTitle": "Senior Professor of Procedural Law & Judicial Studies",
    "instructorAvatar": "/images/avatars/avatar-2.webp",
    "whatYouWillLearn": [
      "Real-time simulation of the 120-question CLAT PG exam format",
      "Exhaustive coverage of Constitutional Law, Jurisprudence, IPC, Contracts, and Torts",
      "Detailed diagnostic report with weak-area identification"
    ],
    "requirements": [
      "LL.B degree or final year enrolled candidate preparing for CLAT PG / LL.M"
    ],
    "sections": [
      {
        "id": "sec-pg-1",
        "title": "Module 1: All-India Full Length Mock Tests & Explanatory Keys",
        "duration": "10 hours",
        "lectures": [
          {
            "id": "lec-pg-1-1",
            "title": "01. CLAT PG Mock Paper 1: Live Question-by-Question Solution & Analysis",
            "duration": "60 mins",
            "durationSeconds": 3600,
            "videoUrl": "https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/BigBuckBunny.mp4",
            "preview": true,
            "summary": "Faculty walkthrough of full mock paper with rationale for every option.",
            "resources": [
              {
                "title": "CLAT_PG_Mock_Paper_01_Solved.pdf",
                "type": "pdf",
                "size": "2.1 MB",
                "downloadUrl": "#"
              }
            ]
          }
        ]
      }
    ],
    "updatedDate": "Academic Session 2026–27",
    "language": "English",
    "isPublished": true
  },
  {
    "id": "crs-msi-923441",
    "slug": "mock-test",
    "title": "Official Mock Test & Past Year Analysis",
    "headline": "Comprehensive Judicial Practice & Model Questions",
    "description": "Official curriculum accredited by MSI Group of Institutes with verified past year analysis and practice sessions.",
    "category": "Judiciary",
    "department": "law",
    "badge": "Hot & New",
    "rating": 5,
    "reviewCount": 320,
    "totalDuration": "40 hours",
    "totalLectures": 12,
    "level": "All Levels",
    "thumbnail": "https://images.unsplash.com/photo-1453733197781-704944b50302?auto=format&fit=crop&w=800&q=80",
    "price": 1499,
    "originalPrice": 4999,
    "isFreeForMsiStudents": true,
    "instructorId": "fac-1795775200001",
    "instructorName": "Ankit",
    "instructorTitle": "Judicial Assistant & Mock Evaluator",
    "instructorAvatar": "/images/avatars/avatar-2.webp",
    "whatYouWillLearn": [
      "Strategic approach to solving complex judicial entrance questions",
      "Time management tips for multiple-choice and short-answer questions",
      "Comprehensive analysis of recent 5-year question trends"
    ],
    "requirements": [
      "Targeting Law Entrances or Judicial Services Examinations"
    ],
    "sections": [
      {
        "id": "sec-mock-1",
        "title": "Module 1: Mock Test Series & Past Paper Solutions",
        "duration": "15 hours",
        "lectures": [
          {
            "id": "lec-mock-1-1",
            "title": "01. Solved Model Paper 1: Discussion & Analysis",
            "duration": "45 mins",
            "durationSeconds": 2700,
            "videoUrl": "https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/BigBuckBunny.mp4",
            "preview": true,
            "summary": "Video breakdown of model test paper 1 with question explanations.",
            "resources": [
              {
                "title": "Model_Paper_01_Solutions.pdf",
                "type": "pdf",
                "size": "1.8 MB",
                "downloadUrl": "#"
              }
            ]
          }
        ]
      }
    ],
    "updatedDate": "Oct 2026",
    "language": "English & Bilingual Legal Notes",
    "isPublished": true
  }
];

// Alias mapping so legacy course links continue working seamlessly
export const LEGACY_COURSE_ID_MAP: Record<string, string> = {
  'crs-msi-clat': 'crs-msi-legstudies',
  'crs-msi-bnss': 'crs-msi-pcsj',
  'crs-msi-cyber': 'crs-msi-gkca'
};

// ----------------------------------------------------------------------------
// Authentic Faculty Directory (from MSI Handbooks)
// ----------------------------------------------------------------------------

export const INITIAL_TEACHERS: TeacherApprovalRecord[] = [
  {
    "id": "fac-law-shikha",
    "name": "Ms. Shikha Singh",
    "email": "Ss7487320@gmail.com",
    "phone": "+91 98144 23004",
    "avatarUrl": "/images/avatars/avatar-5.webp",
    "department": "English Language & Verbal Studies",
    "designation": "English Faculty, MSI Group of Institutes",
    "qualifications": "M.A. English Literature (Delhi University), UGC-NET Qualified",
    "experienceYears": 9,
    "stream": "Law",
    "bio": "Faculty for English for CLAT (MSI/ENGCLAT-/01, 44 Sessions). Specializes in editorial passage mapping, etymology-based vocabulary building, literary devices, and grammar error-spotting drills.",
    "specialization": "Reading Comprehension, Contextual Vocabulary, Figures of Speech, Legal Vocabulary",
    "sampleLectureTitle": "Passage Mapping for Legal Editorials & Rhetorical Devices",
    "sampleLectureDuration": "42 mins",
    "status": "approved",
    "applicationDate": "2026-01-18T00:00:00.000Z",
    "approvedAt": "2026-01-20T00:00:00.000Z",
    "approvedBy": "MSI Super Admin",
    "assignedCourseIds": [
      "crs-msi-engclat",
      "crs-msi-pcsj"
    ],
    "rating": 4.8,
    "studentsCount": 1290,
    "password": "Faculty@MSI2026",
    "temporaryPassword": "Faculty@MSI2026",
    "mustChangePassword": false
  },
  {
    "id": "fac-1793219999110",
    "name": "Ankit",
    "email": "ankit@gmail.com",
    "phone": "+91 98000 00000",
    "avatarUrl": "/images/avatars/avatar-2.webp",
    "department": "School of Law & Judicial Studies",
    "designation": "Professor of Law / Senior Jurist",
    "qualifications": "LL.M / Ph.D in Law",
    "experienceYears": 5,
    "stream": "Law",
    "bio": "Faculty specialist in Constitutional Law & Jurisprudence.",
    "specialization": "Constitutional Law & Jurisprudence",
    "sampleLectureTitle": "Constitutional Law & Jurisprudence — Landmark Case Briefs",
    "sampleLectureDuration": "45 mins",
    "status": "approved",
    "applicationDate": "2026-11-25T04:12:05.412Z",
    "approvedAt": "2026-11-25T04:12:05.412Z",
    "approvedBy": "MSI Super Admin",
    "assignedCourseIds": [
      "crs-msi-pcsj"
    ],
    "rating": 4.9,
    "studentsCount": 120,
    "password": "MSI@Faculty2026A",
    "temporaryPassword": "MSI@Faculty2026A",
    "mustChangePassword": false
  },
  {
    "id": "fac-1794671437303",
    "name": "rohit",
    "email": "rohit@gmail.com",
    "phone": "+91 98000 00000",
    "avatarUrl": "/images/avatars/avatar-2.webp",
    "department": "School of Law & Judicial Studies",
    "designation": "Professor of Law / Senior Jurist",
    "qualifications": "LL.M / Ph.D in Law",
    "experienceYears": 8,
    "stream": "Law",
    "bio": "Faculty specialist in Constitutional Law & Jurisprudence.",
    "specialization": "Constitutional Law & Jurisprudence",
    "sampleLectureTitle": "Constitutional Law & Jurisprudence — Landmark Case Briefs",
    "sampleLectureDuration": "45 mins",
    "status": "approved",
    "applicationDate": "2026-11-14T15:50:37.303Z",
    "approvedAt": "2026-11-14T15:50:37.303Z",
    "approvedBy": "MSI Super Admin",
    "assignedCourseIds": [
      "crs-msi-pcsj"
    ],
    "rating": 4.9,
    "studentsCount": 120,
    "password": "MSI@Faculty2026",
    "temporaryPassword": "MSI@Faculty2026",
    "mustChangePassword": false
  },
  {
    "id": "fac-harshit-01",
    "name": "Harshit Singh",
    "email": "harshit@gmail.com",
    "phone": "+91 97923 03434",
    "avatarUrl": "/images/avatars/avatar-1.webp",
    "department": "School of Law & Judicial Studies",
    "designation": "Professor of Law & Faculty Jurist",
    "qualifications": "LL.M. (Constitutional Law & Jurisprudence)",
    "experienceYears": 10,
    "stream": "Law",
    "bio": "Senior Faculty Member & Jurist at MSI Group of Institutes specializing in Judicial Examination & Legal Studies.",
    "specialization": "Constitutional Law & Judicial Services",
    "sampleLectureTitle": "Landmark Doctrine of Basic Structure & Judicial Review",
    "sampleLectureDuration": "45 mins",
    "status": "approved",
    "applicationDate": "2026-10-18T03:00:00.000Z",
    "approvedAt": "2026-10-18T03:00:00.000Z",
    "approvedBy": "MSI Super Admin",
    "assignedCourseIds": [
      "crs-msi-pcsj",
      "crs-msi-clat",
      "crs-msi-legstudies"
    ],
    "rating": 5,
    "studentsCount": 180,
    "password": "MSI@Faculty2026harshit",
    "temporaryPassword": "MSI@Faculty2026harshit",
    "mustChangePassword": false
  },
  {
    "id": "fac-law-ekta",
    "name": "Dr. Ekta Gahlawat",
    "email": "drektagahlawat@msi.edu.in",
    "phone": "+91 97923 03434",
    "avatarUrl": "/images/avatars/avatar-2.webp",
    "department": "School of Law & Legal Studies",
    "designation": "Faculty – Legal Studies, MSI Group of Institutes",
    "qualifications": "Ph.D. in Law, LL.M. (Constitutional Jurisprudence & Torts)",
    "experienceYears": 14,
    "stream": "Law",
    "bio": "Faculty for Legal Reasoning (MSI/LEGSTUDIES-/01). Specializes in passage-based analytical reasoning, principle-fact deduction, Constitutional Law, Torts, Contracts, and Criminal Jurisprudence for CLAT UG.",
    "specialization": "Legal Reasoning, Constitutional Law, Law of Torts, Law of Contracts",
    "sampleLectureTitle": "Principle-Fact Deduction & Ratio Decidendi Extraction",
    "sampleLectureDuration": "45 mins",
    "status": "approved",
    "applicationDate": "2025-01-10T00:00:00.000Z",
    "approvedAt": "2025-01-12T00:00:00.000Z",
    "approvedBy": "Governing Academic Directorate",
    "assignedCourseIds": [
      "crs-msi-legstudies",
      "crs-msi-pcsj"
    ],
    "rating": 4.9,
    "studentsCount": 1680,
    "password": "Faculty@MSI2026",
    "temporaryPassword": "Faculty@MSI2026",
    "mustChangePassword": false
  },
  {
    "id": "fac-law-anurag",
    "name": "Mr. Anurag Dwivedi",
    "email": "anurag.dwivedi@msigroup.edu.in",
    "phone": "+91 98144 23002",
    "avatarUrl": "/images/avatars/avatar-1.webp",
    "department": "General Knowledge & Current Affairs Directorate",
    "designation": "Faculty – General Knowledge & Current Affairs, MSI Group of Institutes",
    "qualifications": "M.A. International Relations (JNU), M.Phil. Public Policy",
    "experienceYears": 12,
    "stream": "Law",
    "bio": "Lead faculty for GK & Current Affairs (MSI/GKCA/01, 180 Sessions). Leads daily editorial analysis, constitutional developments, multilateral geopolitics, macroeconomic policies, and the complete static GK addendum.",
    "specialization": "Constitutional Developments, Geopolitics, Union Budget, Static GK (History & Polity)",
    "sampleLectureTitle": "Supreme Court Constitution-Bench Reasoning & Global South Diplomacy",
    "sampleLectureDuration": "48 mins",
    "status": "approved",
    "applicationDate": "2025-01-12T00:00:00.000Z",
    "approvedAt": "2025-01-14T00:00:00.000Z",
    "approvedBy": "Governing Academic Directorate",
    "assignedCourseIds": [
      "crs-msi-gkca"
    ],
    "rating": 4.9,
    "studentsCount": 2150,
    "password": "Faculty@MSI2026",
    "temporaryPassword": "Faculty@MSI2026",
    "mustChangePassword": false
  },
  {
    "id": "fac-law-riya",
    "name": "Ms. Riya Hooda",
    "email": "msifaculty009@gmail.com",
    "phone": "+91 98144 23003",
    "avatarUrl": "/images/avatars/avatar-4.webp",
    "department": "Aptitude & Critical Reasoning Division",
    "designation": "Faculty – Logical Reasoning, MSI Group of Institutes",
    "qualifications": "M.Sc. Mathematics, Certified Analytical Reasoning Specialist",
    "experienceYears": 10,
    "stream": "Law",
    "bio": "Lead mentor for Logical Reasoning (MSI/LR/01, 126 Sessions). Pioneer of the assumption-negation method, multi-parameter puzzle solving, Euler diagram syllogisms, and speed-accuracy optimization for CLAT & AILET.",
    "specialization": "Critical Reasoning, Analytical Puzzles, Syllogisms, Coding-Decoding",
    "sampleLectureTitle": "Assumption-Negation Technique & Argument Structure Breakdown",
    "sampleLectureDuration": "44 mins",
    "status": "approved",
    "applicationDate": "2025-01-15T00:00:00.000Z",
    "approvedAt": "2025-01-16T00:00:00.000Z",
    "approvedBy": "Governing Academic Directorate",
    "assignedCourseIds": [
      "crs-msi-lr"
    ],
    "rating": 4.8,
    "studentsCount": 1420,
    "password": "Faculty@MSI2026",
    "temporaryPassword": "Faculty@MSI2026",
    "mustChangePassword": false
  },
  {
    "id": "fac-law-vikram",
    "name": "Dr. Vikramaditya Sharma",
    "email": "dr.vikramaditya@msi-institutes.edu.in",
    "phone": "+91 98112 34567",
    "avatarUrl": "/images/faculty/faculty-1.webp",
    "department": "School of Law & Judicial Services",
    "designation": "Senior Professor of Procedural Law & Judicial Studies",
    "qualifications": "Ph.D. in Constitutional Jurisprudence (Delhi University), LL.M (Gold Medalist)",
    "experienceYears": 18,
    "stream": "Law",
    "bio": "Former judicial advisor with 18+ years experience guiding top rankers in PCS-J, Delhi Judicial Services, and CLAT UG/PG. Course director for PCS J Master Foundation (MSI/PCSJ/01).",
    "specialization": "Procedural Laws (CPC, CrPC, BNSS 2023), Judgment Writing, Constitutional Law",
    "sampleLectureTitle": "Framing of Issues in Civil Suits & Res Judicata Principles",
    "sampleLectureDuration": "52 mins",
    "status": "approved",
    "applicationDate": "2025-01-12T00:00:00.000Z",
    "approvedAt": "2025-01-15T00:00:00.000Z",
    "approvedBy": "Governing Board / Super Admin",
    "assignedCourseIds": [
      "crs-msi-pcsj"
    ],
    "rating": 4.9,
    "studentsCount": 1840,
    "password": "Faculty@MSI2026",
    "temporaryPassword": "Faculty@MSI2026",
    "mustChangePassword": false
  },
  {
    "id": "fac-470931",
    "applicationDate": "2026-10-28T20:47:50.931Z",
    "approvedAt": "2026-10-28T20:47:50.931Z",
    "approvedBy": "MSI Super Admin",
    "assignedCourseIds": [
      "crs-msi-pcsj"
    ],
    "avatarUrl": "/images/avatars/avatar-2.webp",
    "bio": "Distinguished faculty member at MSI Group of Institutes.",
    "department": "School of Law & Judicial Studies",
    "designation": "Professor of Law / Senior Jurist",
    "email": "nandinigoel.0207@gmail.com",
    "experienceYears": 8,
    "mustChangePassword": false,
    "name": "Prof Nandini",
    "password": "MSI@Faculty2026N",
    "phone": "+91 98000 00000",
    "qualifications": "LL.M. (Constitutional Law & Jurisprudence)",
    "rating": 5,
    "sampleLectureDuration": "45 mins",
    "sampleLectureTitle": "Introduction to Judicial Services",
    "specialization": "Constitutional Law & Jurisprudence",
    "status": "approved",
    "stream": "Law",
    "studentsCount": 120,
    "temporaryPassword": "MSI@Faculty2026N"
  }
];

export const INITIAL_ENROLLMENTS: CourseEnrollment[] = [
  {
    studentId: 'msi-stu-001', // Aarav Sharma
    courseId: 'crs-msi-legstudies',
    enrolledAt: '10 July 2025',
    progressPercentage: 82,
    completedLectureIds: ['lec-leg-1-1', 'lec-leg-1-2', 'lec-leg-2-1', 'lec-leg-3-1'],
    assignedBy: 'super-admin',
    assignedByName: 'Dr. Ekta Gahlawat (Legal Studies)',
    assignedNote: 'Assigned under CLAT Foundation Batch 2026–27 Section A.',
    certificateIssued: false,
    lastActiveLectureId: 'lec-leg-1-3'
  },
  {
    studentId: 'msi-stu-002', // Meera Sen
    courseId: 'crs-msi-legstudies',
    enrolledAt: '20 June 2025',
    progressPercentage: 92,
    completedLectureIds: ['lec-leg-1-1', 'lec-leg-1-2', 'lec-leg-2-1', 'lec-leg-2-2', 'lec-leg-3-1'],
    assignedBy: 'super-admin',
    assignedByName: 'Super Admin Office',
    assignedNote: 'Enrolled under MSI Merit Scholarship Cohort 2026–27.',
    certificateIssued: true,
    lastActiveLectureId: 'lec-leg-2-2'
  }
];



// ----------------------------------------------------------------------------
// LocalStorage Keys & Synchronization Event (v2 for fresh handbook data)
// ----------------------------------------------------------------------------

const STORAGE_KEY_COURSES = 'msi_courses_v2';
const STORAGE_KEY_TEACHERS = 'msi_teachers_v2';
const STORAGE_KEY_ENROLLMENTS = 'msi_enrollments_v2';
const STORAGE_KEY_DELETED_COURSES = 'msi_deleted_course_ids';
const STORAGE_KEY_DELETED_TEACHERS = 'msi_deleted_teacher_ids';
export const LMS_SYNC_EVENT = 'msi_lms_store_updated';

// Trigger event when store changes
export function notifyLmsStoreChange() {
  if (typeof window !== 'undefined') {
    window.dispatchEvent(new CustomEvent(LMS_SYNC_EVENT));
  }
}

const BASE_DELETED_COURSE_IDS: string[] = [];

export function getDeletedCourseIds(): string[] {
  if (typeof window === 'undefined') return [...BASE_DELETED_COURSE_IDS];
  try {
    const unmarkRaw = localStorage.getItem('msi_unmarked_courses');
    const unmarked: string[] = unmarkRaw ? JSON.parse(unmarkRaw) : [];
    const raw = localStorage.getItem(STORAGE_KEY_DELETED_COURSES);
    const stored: string[] = raw ? JSON.parse(raw) : [...BASE_DELETED_COURSE_IDS];
    const combined = Array.from(new Set([...BASE_DELETED_COURSE_IDS, ...stored]));
    return combined.filter((id) => !unmarked.includes(id.toLowerCase().trim()));
  } catch {
    return [...BASE_DELETED_COURSE_IDS];
  }
}

export function markCourseDeletedLocally(courseId: string) {
  if (typeof window === 'undefined') return;
  try {
    const list = getDeletedCourseIds();
    const clean = courseId.trim().toLowerCase();
    if (!list.includes(clean)) {
      list.push(clean);
      localStorage.setItem(STORAGE_KEY_DELETED_COURSES, JSON.stringify(list));
    }
    // Remove from unmarked list
    const unmarkRaw = localStorage.getItem('msi_unmarked_courses');
    if (unmarkRaw) {
      const unmarked: string[] = JSON.parse(unmarkRaw);
      const filtered = unmarked.filter((id) => id !== clean);
      localStorage.setItem('msi_unmarked_courses', JSON.stringify(filtered));
    }
  } catch (_) {}
}

export function unmarkCourseDeletedLocally(courseId: string) {
  if (typeof window === 'undefined') return;
  try {
    const clean = courseId.trim().toLowerCase();
    const raw = localStorage.getItem(STORAGE_KEY_DELETED_COURSES);
    const stored: string[] = raw ? JSON.parse(raw) : [...BASE_DELETED_COURSE_IDS];
    const updated = stored.filter((id) => id.toLowerCase().trim() !== clean);
    localStorage.setItem(STORAGE_KEY_DELETED_COURSES, JSON.stringify(updated));

    const unmarkRaw = localStorage.getItem('msi_unmarked_courses');
    const unmarked: string[] = unmarkRaw ? JSON.parse(unmarkRaw) : [];
    if (!unmarked.includes(clean)) {
      unmarked.push(clean);
      localStorage.setItem('msi_unmarked_courses', JSON.stringify(unmarked));
    }
  } catch (_) {}
}

export function unmarkTeacherDeletedLocally(id?: string, email?: string, phone?: string) {
  if (typeof window === 'undefined') return;
  try {
    const toRemove = [
      (id || '').toLowerCase().trim(),
      (email || '').toLowerCase().trim(),
      (phone || '').replace(/\D/g, '').slice(-10),
    ].filter(Boolean);

    const raw = localStorage.getItem(STORAGE_KEY_DELETED_TEACHERS);
    const stored: string[] = raw ? JSON.parse(raw) : [...BASE_DELETED_TEACHER_IDS];
    const updated = stored.filter((item) => !toRemove.includes(item.toLowerCase().trim()));
    localStorage.setItem(STORAGE_KEY_DELETED_TEACHERS, JSON.stringify(updated));

    const unmarkRaw = localStorage.getItem('msi_unmarked_teachers');
    const unmarked: string[] = unmarkRaw ? JSON.parse(unmarkRaw) : [];
    for (const item of toRemove) {
      if (!unmarked.includes(item)) unmarked.push(item);
    }
    localStorage.setItem('msi_unmarked_teachers', JSON.stringify(unmarked));
  } catch (_) {}
}

const BASE_DELETED_TEACHER_IDS = [
  'fac-law-shikha',
  'ss7487320@gmail.com',
  'test-dummy',
  'fac-1792779313911',
  'deleteme@msi.edu.in'
];

export function getDeletedTeacherIds(): string[] {
  if (typeof window === 'undefined') return [...BASE_DELETED_TEACHER_IDS];
  try {
    const unmarkRaw = localStorage.getItem('msi_unmarked_teachers');
    const unmarked: string[] = unmarkRaw ? JSON.parse(unmarkRaw) : [];
    const raw = localStorage.getItem(STORAGE_KEY_DELETED_TEACHERS);
    const stored: string[] = raw ? JSON.parse(raw) : [...BASE_DELETED_TEACHER_IDS];
    const combined = Array.from(new Set([...BASE_DELETED_TEACHER_IDS, ...stored]));
    return combined.filter((item) => !unmarked.includes(item.toLowerCase().trim()));
  } catch {
    return [...BASE_DELETED_TEACHER_IDS];
  }
}

export function markTeacherDeletedLocally(teacherId: string, email?: string, phone?: string) {
  if (typeof window === 'undefined') return;
  try {
    const list = getDeletedTeacherIds();
    const toAdd = [
      teacherId.trim().toLowerCase(),
      ...(email ? [email.trim().toLowerCase()] : []),
    ].filter(Boolean);

    let changed = false;
    for (const item of toAdd) {
      if (!list.includes(item)) {
        list.push(item);
        changed = true;
      }
    }
    if (changed) {
      localStorage.setItem(STORAGE_KEY_DELETED_TEACHERS, JSON.stringify(list));
    }

    // Remove from unmarked list
    const unmarkRaw = localStorage.getItem('msi_unmarked_teachers');
    if (unmarkRaw) {
      const unmarked: string[] = JSON.parse(unmarkRaw);
      const filtered = unmarked.filter((item) => !toAdd.includes(item));
      localStorage.setItem('msi_unmarked_teachers', JSON.stringify(filtered));
    }
  } catch (_) {}
}

// ----------------------------------------------------------------------------
// Store Accessor Functions
// ----------------------------------------------------------------------------

// Courses
export function getStoredCourses(): MSICourse[] {
  if (typeof window === 'undefined') return INITIAL_MSI_COURSES;
  try {
    const deleted = getDeletedCourseIds();
    const isDeleted = (c: MSICourse) =>
      deleted.includes(c.id.toLowerCase().trim()) ||
      (c.slug && deleted.includes(c.slug.toLowerCase().trim()));

    let raw = localStorage.getItem(STORAGE_KEY_COURSES);
    if (!raw) {
      const initial = INITIAL_MSI_COURSES.filter((c) => !isDeleted(c));
      localStorage.setItem(STORAGE_KEY_COURSES, JSON.stringify(initial));
      return initial;
    }
    const courses: MSICourse[] = JSON.parse(raw);
    let changed = false;
    const activeCourses = courses.filter((c) => !isDeleted(c));
    if (activeCourses.length !== courses.length) {
      changed = true;
    }

    const updated = activeCourses.map((course) => {
      const seed = INITIAL_MSI_COURSES.find((s) => s.id === course.id);
      let courseModified = false;
      let newSections = course.sections;

      if (course.sections && course.sections.length > 0) {
        newSections = course.sections.map((sec) => {
          const newLectures = sec.lectures.map((lec) => {
            if (
              (lec.id === 'lec-leg-1-1' || lec.id === 'lec-pcsj-1-1') &&
              (!lec.videoUrl || lec.videoUrl.includes('BigBuckBunny'))
            ) {
              changed = true;
              courseModified = true;
              return {
                ...lec,
                title: `${lec.title} (Bunny Stream HD)`,
                videoUrl: 'https://player.mediadelivery.net/embed/782652/175638d1-0e6d-4d8c-beaa-23f879ef5afc',
              };
            }
            return lec;
          });
          return { ...sec, lectures: newLectures };
        });
      }

      if (seed && (!course.thumbnail || course.thumbnail.trim() === '')) {
        changed = true;
        courseModified = true;
        return { ...course, thumbnail: seed.thumbnail, sections: newSections };
      }
      return courseModified ? { ...course, sections: newSections } : course;
    });
    if (changed) {
      localStorage.setItem(STORAGE_KEY_COURSES, JSON.stringify(updated));
    }
    return updated;
  } catch {
    return INITIAL_MSI_COURSES;
  }
}

export function saveStoredCourses(courses: MSICourse[], emitEvent = true) {
  if (typeof window === 'undefined') return;
  try {
    const deleted = getDeletedCourseIds();
    const isDeleted = (c: MSICourse) =>
      deleted.includes(c.id.toLowerCase().trim()) ||
      (c.slug && deleted.includes(c.slug.toLowerCase().trim()));
    const valid = courses.filter((c) => !isDeleted(c));
    localStorage.setItem(STORAGE_KEY_COURSES, JSON.stringify(valid));
    if (emitEvent) {
      notifyLmsStoreChange();
    }
  } catch (err) {
    console.error(err);
  }
}

/**
 * Synchronize local storage courses with server disk data/courses.json
 */
export async function syncCoursesFromServer(): Promise<MSICourse[]> {
  if (typeof window === 'undefined') return getStoredCourses();
  try {
    const res = await fetch('/api/courses', { cache: 'no-store' });
    const data = await res.json();
    if (data.success && Array.isArray(data.courses)) {
      if (Array.isArray(data.deletedIds)) {
        localStorage.setItem(STORAGE_KEY_DELETED_COURSES, JSON.stringify(data.deletedIds));
      }
      const validCourses = data.courses;
      saveStoredCourses(validCourses, false);
      return validCourses;
    }
  } catch (err) {
    console.warn('Could not sync courses from server:', err);
  }
  return getStoredCourses();
}

// Teachers
export function getStoredTeachers(): TeacherApprovalRecord[] {
  if (typeof window === 'undefined') return INITIAL_TEACHERS;
  try {
    const deleted = getDeletedTeacherIds();
    const isDeleted = (t: TeacherApprovalRecord) => {
      const tId = (t.id || '').toLowerCase().trim();
      const tEmail = (t.email || '').toLowerCase().trim();
      return (
        (tId && deleted.includes(tId)) ||
        (tEmail && deleted.includes(tEmail))
      );
    };

    const raw = localStorage.getItem(STORAGE_KEY_TEACHERS);
    if (!raw) {
      const initial = INITIAL_TEACHERS.filter((t) => !isDeleted(t));
      localStorage.setItem(STORAGE_KEY_TEACHERS, JSON.stringify(initial));
      // Trigger background sync from server
      syncTeachersFromServer().catch(() => {});
      return initial;
    }
    const teachers: TeacherApprovalRecord[] = JSON.parse(raw);
    let changed = false;
    const active = teachers.filter((t) => !isDeleted(t));
    if (active.length !== teachers.length) {
      changed = true;
    }

    // Merge any missing initial teachers so faculty count never shrinks
    for (const initT of INITIAL_TEACHERS) {
      if (!isDeleted(initT) && !active.some((t) => t.id === initT.id || t.email.toLowerCase() === initT.email.toLowerCase())) {
        active.push(initT);
        changed = true;
      }
    }

    const updated = active.map((t) => {
      const isEkta = t.id === 'fac-law-ekta' || t.email.toLowerCase().includes('ekta');
      const needsPhone = isEkta && (!t.phone || !t.phone.includes('9792303434'));
      const needsPass = !t.password;
      if (needsPhone || needsPass) {
        changed = true;
        return {
          ...t,
          phone: isEkta ? '9792303434' : t.phone,
          password: t.password || 'Faculty@MSI2026',
          temporaryPassword: t.temporaryPassword || 'Faculty@MSI2026',
        };
      }
      return t;
    });
    if (changed) {
      localStorage.setItem(STORAGE_KEY_TEACHERS, JSON.stringify(updated));
    }
    return updated;
  } catch {
    return INITIAL_TEACHERS;
  }
}

export function saveStoredTeachers(teachers: TeacherApprovalRecord[], emitEvent = true) {
  if (typeof window === 'undefined') return;
  try {
    const deleted = getDeletedTeacherIds();
    const isDeleted = (t: TeacherApprovalRecord) => {
      const tId = (t.id || '').toLowerCase().trim();
      const tEmail = (t.email || '').toLowerCase().trim();
      return (
        (tId && deleted.includes(tId)) ||
        (tEmail && deleted.includes(tEmail))
      );
    };
    const valid = teachers.filter((t) => !isDeleted(t));
    localStorage.setItem(STORAGE_KEY_TEACHERS, JSON.stringify(valid));
    if (emitEvent) {
      notifyLmsStoreChange();
    }
  } catch (err) {
    console.error(err);
  }
}

/**
 * Synchronize local storage teachers with server data/teachers.json.
 * The server disk is the single source of truth; deleted records on server are permanently purged.
 */
export async function syncTeachersFromServer(): Promise<TeacherApprovalRecord[]> {
  if (typeof window === 'undefined') return INITIAL_TEACHERS;
  try {
    const res = await fetch('/api/admin/faculty', { cache: 'no-store' });
    const data = await res.json();
    if (data.success && Array.isArray(data.teachers)) {
      if (Array.isArray(data.deletedTeachers)) {
        const deletedEntries: string[] = [];
        data.deletedTeachers.forEach((dt: any) => {
          if (dt.id) deletedEntries.push(dt.id.toLowerCase().trim());
          if (dt.email) deletedEntries.push(dt.email.toLowerCase().trim());
        });
        localStorage.setItem(STORAGE_KEY_DELETED_TEACHERS, JSON.stringify(Array.from(new Set(deletedEntries))));
      }
      const authoritativeTeachers = data.teachers;
      saveStoredTeachers(authoritativeTeachers, false);
      return authoritativeTeachers;
    }
  } catch (err) {
    console.warn('Could not sync teachers from server:', err);
  }
  return getStoredTeachers();
}

/**
 * Convert a stored TeacherApprovalRecord into a full TeacherProfile for dashboard rendering
 */
export function buildTeacherProfileFromRecord(rec: TeacherApprovalRecord) {
  return {
    id: rec.id,
    name: rec.name,
    title: rec.designation || 'Professor of Law & Faculty Jurist',
    department: rec.department || 'School of Law & Judicial Studies',
    email: rec.email,
    phone: rec.phone || '+91 98000 00000',
    avatarUrl: rec.avatarUrl || '/images/avatars/avatar-2.webp',
    stream: (rec.stream as 'Law' | 'JEE') || 'Law',
    cabin: 'Academic Block A, Jurists Chamber #104',
    assignedCourseCodes: rec.assignedCourseIds || [],
    assignedSubjects: [rec.specialization || 'Jurisprudence & Judicial Practice'],
  };
}

// Enrollments
export function getStoredEnrollments(): CourseEnrollment[] {
  if (typeof window === 'undefined') return INITIAL_ENROLLMENTS;
  try {
    const raw = localStorage.getItem(STORAGE_KEY_ENROLLMENTS);
    if (!raw) {
      localStorage.setItem(STORAGE_KEY_ENROLLMENTS, JSON.stringify(INITIAL_ENROLLMENTS));
      return INITIAL_ENROLLMENTS;
    }
    return JSON.parse(raw);
  } catch {
    return INITIAL_ENROLLMENTS;
  }
}

export function saveStoredEnrollments(enrollments: CourseEnrollment[], emitEvent = true) {
  if (typeof window === 'undefined') return;
  try {
    localStorage.setItem(STORAGE_KEY_ENROLLMENTS, JSON.stringify(enrollments));
    if (emitEvent) {
      notifyLmsStoreChange();
    }
  } catch (err) {
    console.error(err);
  }
}

/**
 * Synchronize enrollments with server disk
 */
export async function syncEnrollmentsFromServer(): Promise<CourseEnrollment[]> {
  if (typeof window === 'undefined') return getStoredEnrollments();
  try {
    const res = await fetch('/api/admin/enrollments', { cache: 'no-store' });
    const data = await res.json();
    if (data.success && Array.isArray(data.enrollments)) {
      saveStoredEnrollments(data.enrollments, false);
      return data.enrollments;
    }
  } catch (err) {
    console.warn('Could not sync enrollments from server:', err);
  }
  return getStoredEnrollments();
}

// ----------------------------------------------------------------------------
// Core Business Logic Actions
// ----------------------------------------------------------------------------

/**
 * Super Admin Approves a Teacher Application
 */
export function approveTeacherAction(teacherId: string, approvedByName = 'Super Admin Officer') {
  const teachers = getStoredTeachers();
  const updated = teachers.map((t) => {
    if (t.id === teacherId) {
      return {
        ...t,
        status: 'approved' as const,
        approvedAt: new Date().toLocaleDateString('en-US', { day: 'numeric', month: 'short', year: 'numeric' }),
        approvedBy: approvedByName,
        rejectionReason: undefined
      };
    }
    return t;
  });
  saveStoredTeachers(updated);
  return updated;
}

/**
 * Super Admin Rejects a Teacher Application
 */
export function rejectTeacherAction(teacherId: string, reason: string) {
  const teachers = getStoredTeachers();
  const updated = teachers.map((t) => {
    if (t.id === teacherId) {
      return {
        ...t,
        status: 'rejected' as const,
        rejectionReason: reason || 'Application requires additional credential verification.'
      };
    }
    return t;
  });
  saveStoredTeachers(updated);
  return updated;
}

/**
 * Super Admin Assigns Courses to a Teacher
 */
export function assignCoursesToTeacherAction(teacherId: string, courseIds: string[]) {
  const teachers = getStoredTeachers();
  const updatedTeachers = teachers.map((t) => {
    if (t.id === teacherId) {
      return {
        ...t,
        assignedCourseIds: courseIds
      };
    }
    return t;
  });
  saveStoredTeachers(updatedTeachers);

  // Also update instructor on the course if relevant
  const teacher = teachers.find((t) => t.id === teacherId);
  if (teacher) {
    const courses = getStoredCourses();
    const updatedCourses = courses.map((c) => {
      if (courseIds.includes(c.id)) {
        return {
          ...c,
          instructorId: teacher.id,
          instructorName: teacher.name,
          instructorTitle: teacher.designation,
          instructorAvatar: teacher.avatarUrl
        };
      }
      return c;
    });
    saveStoredCourses(updatedCourses);

    // Auto-enroll registered students under this faculty's assigned courses
    const targetStudents = [
      { id: 'msi-stu-001', name: 'Aarav Sharma', phone: '9811234567' },
      { id: 'msi-stu-002', name: 'Meera Sen', phone: '9814423001' },
      { id: 'staff-harshit', name: 'Harshit', phone: '9792303434' },
      { id: 'msi-stu-ankit', name: 'Ankit Sir', phone: '9876543210' }
    ];

    if (typeof window !== 'undefined') {
      const activePhone = localStorage.getItem('msi_active_student_phone');
      const activeName = localStorage.getItem('msi_active_student_name');
      if (activePhone) {
        const clean = activePhone.replace(/\D/g, '').slice(-10);
        if (!targetStudents.some((s) => s.phone === clean)) {
          targetStudents.push({
            id: `msi-stu-${clean.slice(-4)}`,
            name: activeName || `Student ${clean.slice(-4)}`,
            phone: clean
          });
        }
      }
    }

    courseIds.forEach((cid) => {
      targetStudents.forEach((stu) => {
        enrollStudentAction(
          stu.id,
          cid,
          'super-admin',
          teacher.name,
          `Assigned under faculty ${teacher.name} curriculum.`,
          stu.phone,
          stu.name
        );
      });
    });
  }

  notifyLmsStoreChange();
  return updatedTeachers;
}

/**
 * Student Self-Enrolls or is Assigned to a Course (by Super Admin or Faculty)
 */
export function enrollStudentAction(
  studentIdOrParams:
    | string
    | {
        studentId?: string;
        studentPhone?: string;
        studentName?: string;
        courseId: string;
        courseTitle?: string;
        assignedBy?: 'self' | 'super-admin' | 'teacher';
        assignedByName?: string;
        assignedByTeacherId?: string;
        assignedNote?: string;
        progressPercentage?: number;
        completedLectureIds?: string[];
      },
  courseIdArg?: string,
  assignedByArg: 'self' | 'super-admin' | 'teacher' = 'self',
  assignedByNameArg?: string,
  assignedNoteArg?: string,
  studentPhoneArg?: string,
  studentNameArg?: string,
  assignedByTeacherIdArg?: string,
  courseTitleArg?: string
): CourseEnrollment {
  let studentId: string;
  let courseId: string;
  let assignedBy: 'self' | 'super-admin' | 'teacher';
  let assignedByName: string | undefined;
  let assignedNote: string | undefined;
  let studentPhone: string | undefined;
  let studentName: string | undefined;
  let assignedByTeacherId: string | undefined;
  let courseTitle: string | undefined;

  if (typeof studentIdOrParams === 'object') {
    studentPhone = studentIdOrParams.studentPhone;
    studentName = studentIdOrParams.studentName;
    studentId =
      studentIdOrParams.studentId ||
      (studentPhone ? `msi-stu-${studentPhone.replace(/\D/g, '').slice(-4)}` : 'msi-stu-001');
    courseId = studentIdOrParams.courseId;
    assignedBy = studentIdOrParams.assignedBy || 'self';
    assignedByName = studentIdOrParams.assignedByName;
    assignedNote = studentIdOrParams.assignedNote;
    assignedByTeacherId = studentIdOrParams.assignedByTeacherId;
    courseTitle = studentIdOrParams.courseTitle;
  } else {
    studentId = studentIdOrParams;
    courseId = courseIdArg || '';
    assignedBy = assignedByArg;
    assignedByName = assignedByNameArg;
    assignedNote = assignedNoteArg;
    studentPhone = studentPhoneArg;
    studentName = studentNameArg;
    assignedByTeacherId = assignedByTeacherIdArg;
    courseTitle = courseTitleArg;
  }

  const enrollments = getStoredEnrollments();
  const cleanPhone = (studentPhone || '').replace(/\D/g, '').slice(-10);
  const existing = enrollments.find(
    (e) =>
      (e.studentId === studentId || (cleanPhone && (e.studentPhone || '').replace(/\D/g, '').slice(-10) === cleanPhone)) &&
      e.courseId === courseId
  );
  if (existing) {
    if (assignedBy !== 'self' && existing.assignedBy === 'self') {
      existing.assignedBy = assignedBy;
      existing.assignedByName = assignedByName;
      existing.assignedByTeacherId = assignedByTeacherId;
      existing.assignedNote = assignedNote;
      if (courseTitle) existing.courseTitle = courseTitle;
      saveStoredEnrollments(enrollments);
      try {
        fetch('/api/admin/enrollments', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(existing),
        }).catch(() => {});
      } catch (_) {}
    }
    return existing;
  }

  const newEnrollment: CourseEnrollment = {
    studentId,
    studentPhone: cleanPhone || studentPhone,
    studentName,
    courseId,
    courseTitle,
    enrolledAt: new Date().toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' }),
    progressPercentage: 0,
    completedLectureIds: [],
    assignedBy,
    assignedByName,
    assignedByTeacherId,
    assignedNote,
    certificateIssued: false,
  };

  const updated = [...enrollments, newEnrollment];
  saveStoredEnrollments(updated);

  try {
    fetch('/api/admin/enrollments', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(newEnrollment),
    }).catch(() => {});
  } catch (_) {}

  try {
    if (typeof window !== 'undefined' && 'BroadcastChannel' in window) {
      const bc = new BroadcastChannel('msi_sync_channel');
      bc.postMessage({
        type: 'STUDENT_ENROLLED',
        studentId,
        studentPhone: cleanPhone,
        courseId,
        assignedBy,
        assignedByName,
      });
      bc.close();
    }
  } catch (_) {}

  return newEnrollment;
}

/**
 * Super Admin or Teacher Assigns a Course to a Student
 */
export function assignCourseToStudentAction(
  studentId: string,
  courseId: string,
  assignedBy: 'super-admin' | 'teacher',
  assignedByName: string,
  assignedNote: string
) {
  return enrollStudentAction(studentId, courseId, assignedBy, assignedByName, assignedNote);
}

/**
 * Update Student's Lecture Progress
 */
export function toggleLectureCompletionAction(
  studentId: string,
  courseId: string,
  lectureId: string
) {
  const enrollments = getStoredEnrollments();
  const courses = getStoredCourses();
  const course = courses.find((c) => c.id === courseId);

  const updated = enrollments.map((enr) => {
    if (enr.studentId === studentId && enr.courseId === courseId) {
      const alreadyCompleted = enr.completedLectureIds.includes(lectureId);
      const newCompleted = alreadyCompleted
        ? enr.completedLectureIds.filter((id) => id !== lectureId)
        : [...enr.completedLectureIds, lectureId];

      const totalLecs = course ? course.sections.reduce((acc, s) => acc + s.lectures.length, 0) : 1;
      const progress = Math.min(100, Math.round((newCompleted.length / Math.max(1, totalLecs)) * 100));

      return {
        ...enr,
        completedLectureIds: newCompleted,
        progressPercentage: progress,
        lastActiveLectureId: lectureId,
        certificateIssued: progress >= 100 ? true : enr.certificateIssued
      };
    }
    return enr;
  });

  saveStoredEnrollments(updated);
  return updated;
}

/**
 * Helper to match teacher by ID, email, or partial name (e.g. "Ekta Gehlot", "Ekta Gahlawat", "vikram", etc.)
 */
export function findTeacherByIdOrName(teachers: TeacherApprovalRecord[], query: string): TeacherApprovalRecord | undefined {
  if (!query) return undefined;
  const q = query.trim().toLowerCase();
  return teachers.find((t) => {
    const name = t.name.toLowerCase();
    const email = t.email.toLowerCase();
    const id = t.id.toLowerCase();
    if (id === q || email === q || name === q) return true;
    if (name.includes(q) || q.includes(name)) return true;
    // Specific aliases (e.g., user said "Ekta Gehlot" or "Ekta Gahlawat")
    if (
      (q.includes('ekta') || q.includes('gehlot') || q.includes('gahlawat')) &&
      (name.includes('ekta') || name.includes('gahlawat') || email.includes('ekta'))
    ) {
      return true;
    }
    return false;
  });
}

/**
 * Super Admin assigns a specific course to a faculty by name or ID,
 * and auto-enrolls registered students so it immediately reflects in both portals.
 */
export function assignCourseToFacultyAction(
  courseId: string,
  facultyIdentifier: string,
  autoEnrollStudents: boolean = true
) {
  const teachers = getStoredTeachers();
  const teacher = findTeacherByIdOrName(teachers, facultyIdentifier);
  if (!teacher) {
    console.warn(`[LMS] Teacher not found for identifier: ${facultyIdentifier}`);
    return null;
  }

  // 1. Update teacher's assignedCourseIds
  const updatedTeachers = teachers.map((t) => {
    if (t.id === teacher.id) {
      const existing = t.assignedCourseIds || [];
      const assigned = existing.includes(courseId) ? existing : [...existing, courseId];
      return {
        ...t,
        assignedCourseIds: assigned
      };
    }
    return t;
  });
  saveStoredTeachers(updatedTeachers);

  // 2. Update course instructor details
  const courses = getStoredCourses();
  const updatedCourses = courses.map((c) => {
    if (c.id === courseId) {
      return {
        ...c,
        instructorId: teacher.id,
        instructorName: teacher.name,
        instructorTitle: teacher.designation || teacher.department,
        instructorAvatar: teacher.avatarUrl || '/images/avatars/avatar-2.webp'
      };
    }
    return c;
  });
  saveStoredCourses(updatedCourses);

  // 3. Auto-enroll registered students under this faculty
  if (autoEnrollStudents) {
    const targetStudents = [
      { id: 'msi-stu-001', name: 'Aarav Sharma', phone: '9811234567' },
      { id: 'msi-stu-002', name: 'Meera Sen', phone: '9814423001' },
      { id: 'staff-harshit', name: 'Harshit', phone: '9792303434' },
      { id: 'msi-stu-ankit', name: 'Ankit Sir', phone: '9876543210' }
    ];

    if (typeof window !== 'undefined') {
      const activePhone = localStorage.getItem('msi_active_student_phone');
      const activeName = localStorage.getItem('msi_active_student_name');
      if (activePhone) {
        const clean = activePhone.replace(/\D/g, '').slice(-10);
        if (!targetStudents.some((s) => s.phone === clean)) {
          targetStudents.push({
            id: `msi-stu-${clean.slice(-4)}`,
            name: activeName || `Student ${clean.slice(-4)}`,
            phone: clean
          });
        }
      }
    }

    targetStudents.forEach((stu) => {
      enrollStudentAction(
        stu.id,
        courseId,
        'super-admin',
        teacher.name,
        `Assigned under faculty ${teacher.name} curriculum.`,
        stu.phone,
        stu.name
      );
    });
  }

  notifyLmsStoreChange();
  return { teacher, updatedCourses };
}

/**
 * Add a lecture (Lecture 1, Lecture 2, etc.) to a course
 */
export function addLectureToCourseAction(
  courseId: string,
  lectureData: {
    title: string;
    duration?: string;
    videoUrl?: string;
    summary?: string;
    preview?: boolean;
    sectionTitle?: string;
    resources?: {
      title: string;
      type: 'pdf' | 'doc' | 'notes';
      size: string;
      downloadUrl: string;
    }[];
  }
) {
  const courses = getStoredCourses();
  let addedLecture: MSILecture | null = null;

  const updatedCourses = courses.map((course) => {
    if (course.id === courseId) {
      const sections = course.sections && course.sections.length > 0
        ? course.sections.map((s) => ({ ...s, lectures: [...s.lectures] }))
        : [
            {
              id: `sec-${Date.now()}-1`,
              title: lectureData.sectionTitle || 'Module 1: Core Curriculum & Lectures',
              duration: '1 hour',
              lectures: []
            }
          ];

      const targetSection = sections[0];
      const lectureIndex = targetSection.lectures.length + 1;

      // Ensure title has "Lecture X:" if not provided
      let finalTitle = lectureData.title.trim();
      if (!/^lecture\s*\d+/i.test(finalTitle)) {
        finalTitle = `Lecture ${lectureIndex}: ${finalTitle}`;
      }

      addedLecture = {
        id: `lec-${courseId}-${Date.now()}`,
        title: finalTitle,
        duration: lectureData.duration?.trim() || '45 mins',
        durationSeconds: 2700,
        videoUrl: lectureData.videoUrl?.trim() || 'https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/BigBuckBunny.mp4',
        preview: lectureData.preview ?? true,
        summary: lectureData.summary?.trim() || 'Classroom recording with landmark case law briefs.',
        resources: lectureData.resources && lectureData.resources.length > 0
          ? lectureData.resources
          : [
              {
                title: `${finalTitle} Handout & Bare Act Notes`,
                type: 'pdf' as const,
                size: '2.4 MB',
                downloadUrl: '#'
              }
            ]
      };

      targetSection.lectures.push(addedLecture);

      const totalLecs = sections.reduce((acc, s) => acc + s.lectures.length, 0);

      return {
        ...course,
        sections,
        totalLectures: totalLecs,
        updatedDate: new Date().toLocaleDateString('en-US', { month: 'short', year: 'numeric' })
      };
    }
    return course;
  });

  saveStoredCourses(updatedCourses);
  notifyLmsStoreChange();
  return { updatedCourses, addedLecture };
}

/**
 * Delete a lecture from a course
 */
export function deleteLectureFromCourseAction(courseId: string, lectureId: string) {
  const courses = getStoredCourses();
  const updatedCourses = courses.map((course) => {
    if (course.id === courseId) {
      const sections = course.sections.map((sec) => ({
        ...sec,
        lectures: sec.lectures.filter((l) => l.id !== lectureId)
      }));
      const totalLecs = sections.reduce((acc, s) => acc + s.lectures.length, 0);
      return {
        ...course,
        sections,
        totalLectures: totalLecs,
        updatedDate: new Date().toLocaleDateString('en-US', { month: 'short', year: 'numeric' })
      };
    }
    return course;
  });

  saveStoredCourses(updatedCourses);
  notifyLmsStoreChange();
}

/**
 * Permanently delete a course from local store
 */
export function deleteCourseAction(courseId: string) {
  markCourseDeletedLocally(courseId);
  const clean = courseId.trim().toLowerCase();
  const courses = getStoredCourses();
  const updatedCourses = courses.filter(
    (c) => c.id !== courseId && c.id.toLowerCase() !== clean && (!c.slug || c.slug.toLowerCase() !== clean)
  );
  saveStoredCourses(updatedCourses);

  // Also remove enrollments for this course
  const enrollments = getStoredEnrollments();
  const updatedEnrollments = enrollments.filter(
    (e) => e.courseId !== courseId && e.courseId.toLowerCase() !== clean
  );
  saveStoredEnrollments(updatedEnrollments);

  // Also unassign from teachers in local store
  const teachers = getStoredTeachers();
  const updatedTeachers = teachers.map((t) => ({
    ...t,
    assignedCourseIds: (t.assignedCourseIds || []).filter(
      (cid) => cid !== courseId && cid.toLowerCase() !== clean
    ),
  }));
  saveStoredTeachers(updatedTeachers);

  notifyLmsStoreChange();
  return updatedCourses;
}

/**
 * Permanently delete a teacher from local store and clear active session if matching
 */
export function deleteTeacherAction(teacherId: string, email?: string, phone?: string) {
  markTeacherDeletedLocally(teacherId, email, phone);
  const cleanId = teacherId.trim().toLowerCase();
  const cleanEmail = (email || '').trim().toLowerCase();
  const cleanPhone = (phone || '').replace(/\D/g, '').slice(-10);

  const teachers = getStoredTeachers();
  const updatedTeachers = teachers.filter((t) => {
    const tId = (t.id || '').toLowerCase().trim();
    const tEmail = (t.email || '').toLowerCase().trim();
    const matchId = cleanId && tId === cleanId;
    const matchEmail = cleanEmail && tEmail === cleanEmail;
    return !matchId && !matchEmail;
  });
  saveStoredTeachers(updatedTeachers);

  // If currently active teacher matches, clear session immediately
  if (typeof window !== 'undefined') {
    const storedId = (localStorage.getItem('msi_active_teacher_id') || '').toLowerCase().trim();
    const storedEmail = (localStorage.getItem('msi_active_teacher_email') || '').toLowerCase().trim();
    const storedPhone = (localStorage.getItem('msi_active_teacher_phone') || '').replace(/\D/g, '').slice(-10);
    if (
      (storedId && storedId === cleanId) ||
      (cleanEmail && storedEmail === cleanEmail) ||
      (cleanPhone.length >= 10 && storedPhone === cleanPhone)
    ) {
      localStorage.removeItem('msi_teacher_user');
      localStorage.removeItem('msi_teacher_logged_in');
      localStorage.removeItem('msi_active_teacher_id');
      localStorage.removeItem('msi_active_teacher_name');
      localStorage.removeItem('msi_active_teacher_email');
      localStorage.removeItem('msi_active_teacher_phone');
    }
  }

  notifyLmsStoreChange();
  return updatedTeachers;
}
