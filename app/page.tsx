'use client';

import React, { useState, useEffect } from 'react';
import Navbar from '@/components/navbar/Navbar';
import HeroSlider from '@/components/home/HeroSlider';
import FeatureStrip from '@/components/home/FeatureStrip';
import StatsSection from '@/components/home/StatsSection';
import WhyMSISection from '@/components/home/WhyMSISection';
import RecruiterMarquee from '@/components/home/RecruiterMarquee';
import CampusExperienceTabs from '@/components/home/CampusExperienceTabs';
import AchieversTestimonials from '@/components/home/AchieversTestimonials';
import AdmissionsCountdownCTA from '@/components/home/AdmissionsCountdownCTA';
import TypewriterHeroBand from '@/components/home/TypewriterHeroBand';
import Footer from '@/components/footer/Footer';
import EnquiryModal from '@/components/modals/EnquiryModal';
import VideoModal from '@/components/modals/VideoModal';
import LiveMockBreakingTicker from '@/components/home/LiveMockBreakingTicker';
import FreeMockRegisterModal from '@/components/modals/FreeMockRegisterModal';
import HomePromoPopup from '@/components/home/HomePromoPopup';
import TiltCard from '@/components/ui/TiltCard';
import Reveal from '@/components/ui/Reveal';
import Image from 'next/image';
import Link from 'next/link';
import {
  GraduationCap,
  Award,
  BookOpen,
  CheckCircle2,
  ArrowRight,
  Shield,
  Sparkles,
  Layers,
  Cpu,
  Scale,
  Send,
  Phone,
  Clock,
} from 'lucide-react';
import { MSICourse, getStoredCourses, LMS_SYNC_EVENT } from '@/lib/lmsStore';

const DEFAULT_HOME_COURSES = [
  {
    id: 'pcs-j',
    num: '01',
    title: 'PCS J — Punjab & Haryana Judiciary',
    level: 'Civil Judge (Junior Division) / JMFC',
    badge: '#1 BESTSELLER',
    badgeVariant: 'crimson' as const,
    icon: Scale,
    accent: '#89190E',
    duration: '1-Year Regular / Weekend',
    stat: '100+ Selections',
    desc: 'Flagship judicial coaching with daily Bare Act deconstructions, procedural codes, and intensive evaluated Mains judgment drafting.',
    features: [
      'Comprehensive CPC, CrPC, BNSS 2023 & Evidence Mastery',
      'Daily High Court Judgment Drafting & Answer Checking',
      'Mock Interview Panels with Senior Advocates & Ex-Judges',
    ],
  },
  {
    id: 'clat-ailet',
    num: '02',
    title: 'CLAT & AILET — 5-Year Integrated Law',
    level: 'Class 11, 12 & Droppers Cohort',
    badge: 'TOP ENROLLED',
    badgeVariant: 'gold' as const,
    icon: GraduationCap,
    accent: '#10233F',
    duration: '1-Year / 2-Year / Crash',
    stat: 'AIR Top 100 Ranks',
    desc: 'Targeted preparation for all 24 National Law Universities with rigorous passage-based analytics, critical reasoning, and speed strategy.',
    features: [
      'Passage-First Speed Mapping & Logical Reasoning Drills',
      'Weekly Legal GK, Constitutional Updates & Current Affairs',
      '100+ Proctored All-India Simulated Mock Tests with AIR',
    ],
  },
  {
    id: 'pu-law',
    num: '03',
    title: 'PU Law Entrance — 3-Yr & 5-Yr LL.B',
    level: 'Panjab University & Regional Wings',
    badge: 'STATE RANKER CHOICE',
    badgeVariant: 'navy' as const,
    icon: Award,
    accent: '#89190E',
    duration: '3-Month Intensive & Crash',
    stat: 'Rank 12 PU State Top Ranker',
    desc: 'Specialized syllabus training for Department of Laws, Panjab University Chandigarh, UILS, and regional university centers.',
    features: [
      '15-Year Solved Sectional Previous Year Question Deconstructions',
      'Legal Aptitude, Indian Polity & Current Affairs Focus',
      'OMR Exam-Hall Simulation with High-Accuracy Elimination',
    ],
  },
];

export default function HomePage() {
  const [isEnquiryOpen, setIsEnquiryOpen] = useState(false);
  const [isVideoOpen, setIsVideoOpen] = useState(false);
  const [isFreeMockOpen, setIsFreeMockOpen] = useState(false);
  const [selectedCourse, setSelectedCourse] = useState('PCS J — Punjab Civil Judge Coaching');
  const [dynamicCourses, setDynamicCourses] = useState<MSICourse[]>([]);

  // Synchronize courses dynamically from local store & server disk
  useEffect(() => {
    const loadCourses = async () => {
      try {
        const stored = getStoredCourses();
        if (stored) {
          setDynamicCourses(stored);
        }
        const res = await fetch('/api/courses', { cache: 'no-store' });
        if (res.ok) {
          const data = await res.json();
          if (data.success && Array.isArray(data.courses)) {
            setDynamicCourses(data.courses);
          }
        }
      } catch (err) {
        console.warn('HomePage course sync skipped:', err);
      }
    };

    loadCourses();

    let bc: BroadcastChannel | null = null;
    try {
      if (typeof window !== 'undefined' && 'BroadcastChannel' in window) {
        bc = new BroadcastChannel('msi_sync_channel');
        bc.onmessage = (event) => {
          if (
            event.data?.type === 'COURSE_CREATED' ||
            event.data?.type === 'COURSE_PUBLISHED' ||
            event.data?.type === 'COURSE_DELETED' ||
            event.data?.type === 'COURSE_ASSIGNED'
          ) {
            loadCourses();
          }
        };
      }
    } catch (_) {}

    const handleSync = () => loadCourses();
    window.addEventListener(LMS_SYNC_EVENT, handleSync);
    window.addEventListener('storage', handleSync);
    window.addEventListener('msi_courses_sync', handleSync);

    const interval = setInterval(() => {
      loadCourses();
    }, 3500);

    return () => {
      if (bc) bc.close();
      clearInterval(interval);
      window.removeEventListener(LMS_SYNC_EVENT, handleSync);
      window.removeEventListener('storage', handleSync);
      window.removeEventListener('msi_courses_sync', handleSync);
    };
  }, []);

  // Format courses for home screen cards
  const displayCourses = React.useMemo(() => {
    if (!dynamicCourses || dynamicCourses.length === 0) {
      return DEFAULT_HOME_COURSES;
    }

    return dynamicCourses.map((c, idx) => {
      const badgeVariant: 'crimson' | 'gold' | 'navy' =
        idx % 3 === 0 ? 'crimson' : idx % 3 === 1 ? 'gold' : 'navy';
      const icon = idx % 2 === 0 ? Scale : GraduationCap;
      const accent = idx % 2 === 0 ? '#89190E' : '#10233F';
      const features =
        c.whatYouWillLearn && c.whatYouWillLearn.length > 0
          ? c.whatYouWillLearn.slice(0, 3)
          : [
              'Bare Act deconstruction & landmark ratio decidendi',
              'Evaluated Mains answer drafting & problem solving',
              'All-India simulated mock tests with rank analysis',
            ];

      return {
        id: c.id,
        num: String(idx + 1).padStart(2, '0'),
        title: c.title,
        level: `${c.level || 'All Levels'} • ${c.instructorName || 'MSI Faculty'}`,
        badge: c.badge ? c.badge.toUpperCase() : idx === 0 ? '#1 BESTSELLER' : 'HOT & NEW',
        badgeVariant,
        icon,
        accent,
        duration: c.totalDuration || 'Comprehensive',
        stat: `${c.totalLectures || 40}+ Lectures`,
        desc: c.headline || c.description,
        features,
        slug: c.slug,
      };
    });
  }, [dynamicCourses]);

  return (
    <div className="relative min-h-screen bg-[#FFF9EF] flex flex-col selection:bg-[#EFC988] selection:text-[#89190E]">
      {/* Floating Glassmorphism Navbar with Active State & Admissions Ticker */}
      <Navbar onOpenEnquiry={() => setIsEnquiryOpen(true)} />

      {/* Main Content Flow */}
      <main className="flex-grow">
        {/* Full-Width Auto-Slide Hero Carousel */}
        <HeroSlider
          onOpenVideo={() => setIsVideoOpen(true)}
          onOpenEnquiry={() => setIsEnquiryOpen(true)}
        />

        {/* Floating Feature Strip */}
        <FeatureStrip />

        {/* Animated Stats Counters on Navy Background */}
        <StatsSection />

        {/* Why Choose MSI — 8-Card Feature Grid */}
        <WhyMSISection />

        {/* ✦ ChainGPT-Inspired: Typewriter + Blueprint Grid + Chamfered CTAs */}
        <TypewriterHeroBand onOpenEnquiry={() => setIsEnquiryOpen(true)} />

        {/* Corporate Alliances & Infinite Recruiter Marquee */}
        <RecruiterMarquee />

        {/* Institute Life & Facilities Interactive Tabs */}
        <CampusExperienceTabs
          onOpenVideo={() => setIsVideoOpen(true)}
          onOpenEnquiry={() => setIsEnquiryOpen(true)}
        />

        {/* Achievers Hall of Fame & Testimonials */}
        <AchieversTestimonials />

        {/* Admissions Fast-Track Countdown CTA Banner */}
        <AdmissionsCountdownCTA
          onOpenEnquiry={() => setIsEnquiryOpen(true)}
        />
      </main>

      {/* Global Institutional Footer */}
      <Footer />

      {/* Interactive Modals */}
      <EnquiryModal
        isOpen={isEnquiryOpen}
        onClose={() => setIsEnquiryOpen(false)}
        initialCourse={selectedCourse}
      />
      <VideoModal
        isOpen={isVideoOpen}
        onClose={() => setIsVideoOpen(false)}
      />

      {/* CLAT PG Mock Test Limited Offer Floating Popup — REMOVED */}
      {/* <MockTestOfferPopup /> */}

      {/* Home Promotional Popup — Admin Managed */}
      <HomePromoPopup />

      {/* Free Mock Test Registration Modal */}
      <FreeMockRegisterModal
        isOpen={isFreeMockOpen}
        onClose={() => setIsFreeMockOpen(false)}
      />
    </div>
  );
}
