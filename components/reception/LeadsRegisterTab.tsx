'use client';

import React, { useState, useEffect, useMemo } from 'react';
import {
  Phone,
  PhoneCall,
  UserPlus,
  Search,
  Filter,
  Calendar,
  Clock,
  CheckCircle2,
  AlertTriangle,
  X,
  SlidersHorizontal,
  ChevronLeft,
  ChevronRight,
  Shield,
  MessageSquare,
  AlertCircle,
  Inbox,
  Eye,
  RotateCcw,
  History,
  Building,
  UserCheck,
  Check,
  Send,
  Sparkles,
  Columns,
  LayoutGrid,
  List,
  ArrowRight,
} from 'lucide-react';
import {
  Lead,
  LeadStatus,
  LeadSource,
  CallOutcome,
  INITIAL_LEADS,
  COURSES_LIST,
  SOURCES_LIST,
  COUNSELORS_LIST,
  RemarkEntry,
} from './data/leadsMockData';
import { ReceptionStaff } from './data/receptionMockData';

interface LeadsRegisterTabProps {
  currentStaff?: ReceptionStaff;
}

export default function LeadsRegisterTab({ currentStaff }: LeadsRegisterTabProps) {
  // Leads state persisted in localStorage
  const [leads, setLeads] = useState<Lead[]>(INITIAL_LEADS);
  const [showImportNotice, setShowImportNotice] = useState(false);

  // Filter States
  const [activeTabFilter, setActiveTabFilter] = useState<
    'all' | 'new' | 'followup' | 'due-today' | 'overdue' | 'converted' | 'dead'
  >('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [sourceFilter, setSourceFilter] = useState('All Sources');
  const [courseFilter, setCourseFilter] = useState('All Courses');
  const [counselorFilter, setCounselorFilter] = useState('All Counselors');
  const [layoutCompact, setLayoutCompact] = useState(true);

  // View Mode: Table Register vs Columns / Kanban Pipeline Board
  const [viewMode, setViewMode] = useState<'table' | 'columns'>('table');

  // Pagination
  const [currentPage, setCurrentPage] = useState(1);
  const pageSize = 7;

  // Modal 1: Log Remark & Schedule Modal
  const [selectedLeadForRemark, setSelectedLeadForRemark] = useState<Lead | null>(null);
  const [selectedOutcome, setSelectedOutcome] = useState<CallOutcome>('Needs More Info');
  const [remarkText, setRemarkText] = useState('');
  const [modalStatus, setModalStatus] = useState<LeadStatus>('Follow-up');
  const [nextDate, setNextDate] = useState('2026-10-25');
  const [nextTime, setNextTime] = useState('11:30 AM');

  // Modal 2: Add New Lead Modal
  const [showAddLeadModal, setShowAddLeadModal] = useState(false);
  const [newLeadName, setNewLeadName] = useState('');
  const [newLeadMobile, setNewLeadMobile] = useState('');
  const [newLeadLocation, setNewLeadLocation] = useState('');
  const [newLeadCourse, setNewLeadCourse] = useState(COURSES_LIST[1] || 'CLAT 2027 (2-Yr Class)');
  const [newLeadSource, setNewLeadSource] = useState<LeadSource>('Walk-in Desk');
  const [newLeadNotes, setNewLeadNotes] = useState('');
  const [addLeadError, setAddLeadError] = useState('');

  // Modal 3: View Audit Trail Modal
  const [auditLead, setAuditLead] = useState<Lead | null>(null);

  // Toast feedback
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  const showToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => {
      setToastMessage(null);
    }, 3800);
  };

  // Fetch leads from backend disk API + fallback to localStorage
  const fetchBackendLeads = async () => {
    try {
      const res = await fetch('/api/admin/leads');
      const data = await res.json();
      if (data.success && Array.isArray(data.leads)) {
        setLeads(data.leads);
        try {
          localStorage.setItem('msi_reception_leads_data', JSON.stringify(data.leads));
        } catch (_) {}
      }
    } catch (err) {
      console.warn('Backend leads fetch failed, using local:', err);
    }
  };

  // Load leads on initial render
  useEffect(() => {
    try {
      const saved = localStorage.getItem('msi_reception_leads_data');
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed)) {
          setLeads(parsed);
        }
      }
    } catch (err) {
      console.warn('Could not read leads from localStorage:', err);
    }
    fetchBackendLeads();

    // Auto-poll every 6 seconds to keep telecalling desk fresh
    const pollTimer = setInterval(() => {
      fetchBackendLeads();
    }, 6000);

    // Real-time synchronization with Super Admin and other browser tabs
    let bc: BroadcastChannel | null = null;
    try {
      if (typeof window !== 'undefined' && 'BroadcastChannel' in window) {
        bc = new BroadcastChannel('msi_sync_channel');
        bc.onmessage = (event) => {
          if (
            event.data?.type === 'LEAD_CREATED' ||
            event.data?.type === 'LEAD_UPDATED' ||
            event.data?.type === 'LEAD_STATUS_CHANGED'
          ) {
            fetchBackendLeads();
          }
        };
      }
    } catch (_) {}

    const handleSync = () => fetchBackendLeads();
    window.addEventListener('focus', handleSync);
    window.addEventListener('msi_leads_sync', handleSync);
    window.addEventListener('storage', handleSync);
    return () => {
      clearInterval(pollTimer);
      if (bc) bc.close();
      window.removeEventListener('focus', handleSync);
      window.removeEventListener('msi_leads_sync', handleSync);
      window.removeEventListener('storage', handleSync);
    };
  }, []);

  // Save leads helper with disk persistence & real-time broadcast
  const persistLeads = async (updated: Lead[], updatedLead?: Lead) => {
    setLeads(updated);
    try {
      localStorage.setItem('msi_reception_leads_data', JSON.stringify(updated));
    } catch (err) {
      console.warn('Could not write leads to localStorage:', err);
    }
    try {
      window.dispatchEvent(new Event('msi_leads_sync'));
    } catch (_) {}

    if (typeof window !== 'undefined' && 'BroadcastChannel' in window) {
      try {
        const bc = new BroadcastChannel('msi_sync_channel');
        bc.postMessage({ type: 'LEAD_UPDATED', lead: updatedLead });
        bc.close();
      } catch (_) {}
    }

    if (updatedLead) {
      try {
        await fetch('/api/admin/leads', {
          method: 'PATCH',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            id: updatedLead.id,
            updates: {
              status: updatedLead.status,
              latestRemark: updatedLead.latestRemark,
              fullRemark: updatedLead.fullRemark,
              nextFollowupDate: updatedLead.nextFollowupDate,
              nextFollowupTime: updatedLead.nextFollowupTime,
              isOverdue: updatedLead.isOverdue,
              overdueText: updatedLead.overdueText,
              dueText: updatedLead.dueText,
              lastUpdatedBy: updatedLead.lastUpdatedBy,
              lastUpdatedRole: updatedLead.lastUpdatedRole,
              lastUpdatedAt: updatedLead.lastUpdatedAt,
              receptionistActionNote: updatedLead.receptionistActionNote,
              remarksHistory: updatedLead.remarksHistory,
            },
          }),
        });
      } catch (err) {
        console.warn('Failed to sync updated lead to disk:', err);
      }
    }
  };

  // Strictly isolate leads so each receptionist ONLY sees leads assigned to them
  const assignedLeadsForStaff = useMemo(() => {
    if (!currentStaff) return [];
    const staffId = String(currentStaff.id || '').toLowerCase().trim();
    const staffName = String(currentStaff.name || '').toLowerCase().trim();
    const staffPhone = String(currentStaff.phone || '').replace(/\D/g, '').slice(-10);
    const staffEmail = String(currentStaff.email || '').toLowerCase().trim();

    return leads.filter((lead) => {
      const lId = String(lead.assignedReceptionistId || '').toLowerCase().trim();
      const lTo = String(lead.assignedTo || '').toLowerCase().trim();
      const lName = String(lead.assignedReceptionistName || '').toLowerCase().trim();
      const lAgent = String(lead.agent || '').toLowerCase().trim();
      const lPhone = String(lead.assignedReceptionistPhone || '').replace(/\D/g, '').slice(-10);
      const lEmail = String(lead.assignedReceptionistEmail || '').toLowerCase().trim();

      // Only show leads that were explicitly assigned to this receptionist (or created by them)
      const isExplicitlyAssigned = Boolean(lId || lTo || lName || lPhone || lEmail || lead.assignedAt);
      if (!isExplicitlyAssigned) return false;

      if (staffId && (lId === staffId || lTo === staffId)) return true;
      if (staffPhone && lPhone && lPhone === staffPhone) return true;
      if (staffEmail && lEmail && lEmail === staffEmail) return true;
      if (staffName && (lName === staffName || lAgent === staffName || lAgent === `${staffName} (reception)`)) {
        return true;
      }
      return false;
    });
  }, [leads, currentStaff]);

  // Metric Ribbon Calculations (scoped strictly to this receptionist's assigned leads)
  const metrics = useMemo(() => {
    const total = assignedLeadsForStaff.length;
    const newCount = assignedLeadsForStaff.filter((l) => l.status === 'New').length;
    const unassignedCount = assignedLeadsForStaff.filter((l) => l.agent === 'System' || l.agent === 'Super Admin').length;
    const followupCount = assignedLeadsForStaff.filter((l) => l.status === 'Follow-up').length;
    const convertedCount = assignedLeadsForStaff.filter((l) => l.status === 'Converted').length;
    const deadCount = assignedLeadsForStaff.filter((l) => l.status === 'Dead').length;
    const overdueCount = assignedLeadsForStaff.filter((l) => l.isOverdue).length;
    const dueTodayCount = assignedLeadsForStaff.filter(
      (l) => l.status === 'Follow-up' && (l.dueText?.includes('Due') || l.nextFollowupTime?.includes('Today'))
    ).length;

    return {
      total,
      newCount,
      unassignedCount,
      followupCount,
      convertedCount,
      deadCount,
      overdueCount,
      dueTodayCount: dueTodayCount + overdueCount,
    };
  }, [assignedLeadsForStaff]);

  // Filtering Logic
  const filteredLeads = useMemo(() => {
    return assignedLeadsForStaff.filter((lead) => {
      // Tab filter
      if (activeTabFilter === 'new' && lead.status !== 'New') return false;
      if (activeTabFilter === 'followup' && lead.status !== 'Follow-up') return false;
      if (activeTabFilter === 'converted' && lead.status !== 'Converted') return false;
      if (activeTabFilter === 'dead' && lead.status !== 'Dead') return false;
      if (activeTabFilter === 'overdue' && !lead.isOverdue) return false;
      if (activeTabFilter === 'due-today') {
        const isDue = lead.dueText?.includes('Due') || lead.nextFollowupTime?.includes('Today') || lead.isOverdue;
        if (!isDue) return false;
      }

      // Search Query
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase();
        const matchesName = lead.name.toLowerCase().includes(q);
        const matchesId = lead.id.toLowerCase().includes(q);
        const matchesMobile = lead.mobile.includes(q);
        const matchesRemark = lead.latestRemark?.toLowerCase().includes(q) || false;
        const matchesCourse = lead.targetCourse.toLowerCase().includes(q);
        if (!matchesName && !matchesId && !matchesMobile && !matchesRemark && !matchesCourse) {
          return false;
        }
      }

      // Source Dropdown
      if (sourceFilter !== 'All Sources') {
        if (!lead.source.includes(sourceFilter) && sourceFilter !== lead.source) {
          return false;
        }
      }

      // Course Dropdown
      if (courseFilter !== 'All Courses') {
        if (lead.targetCourse !== courseFilter) return false;
      }

      // Counselor Dropdown
      if (counselorFilter !== 'All Counselors') {
        if (counselorFilter === 'My Leads (Harshit)') {
          if (!lead.agent.toLowerCase().includes('harshit') && !lead.agent.toLowerCase().includes('priya')) {
            return false;
          }
        } else if (counselorFilter === 'Super Admin') {
          if (!lead.agent.toLowerCase().includes('admin')) return false;
        } else if (counselorFilter === 'System / Unassigned') {
          if (lead.agent !== 'System') return false;
        }
      }

      return true;
    });
  }, [assignedLeadsForStaff, activeTabFilter, searchQuery, sourceFilter, courseFilter, counselorFilter]);

  // Paginated leads
  const totalPages = Math.ceil(filteredLeads.length / pageSize) || 1;
  const paginatedLeads = useMemo(() => {
    const start = (currentPage - 1) * pageSize;
    return filteredLeads.slice(start, start + pageSize);
  }, [filteredLeads, currentPage]);

  // Open Log Remark Modal
  const handleOpenRemarkModal = (lead: Lead) => {
    setSelectedLeadForRemark(lead);
    setModalStatus(lead.status);
    setSelectedOutcome(lead.status === 'Dead' ? 'Not Interested' : 'Needs More Info');
    setRemarkText(lead.fullRemark || lead.latestRemark || '');
    setNextDate(lead.nextFollowupDate || new Date().toISOString().split('T')[0]);
    setNextTime('11:30 AM');
  };

  // Save Remark Handler
  const handleSaveRemark = (scheduleFollowup: boolean) => {
    if (!selectedLeadForRemark) return;

    // Automatic status deduction: if remark contains "dead", outcome is "Not Interested", etc., auto-set to Dead!
    let finalStatus: LeadStatus = modalStatus;
    const lowerRemark = (remarkText || '').toLowerCase().trim();
    if (
      lowerRemark.includes('dead') ||
      lowerRemark.includes('not interested') ||
      lowerRemark.includes('drop') ||
      lowerRemark.includes('cancel') ||
      selectedOutcome === 'Not Interested' ||
      selectedOutcome === 'Wrong Number'
    ) {
      finalStatus = 'Dead';
    } else if (
      lowerRemark.includes('convert') ||
      lowerRemark.includes('enrolled') ||
      lowerRemark.includes('admitted') ||
      lowerRemark.includes('admission') ||
      lowerRemark.includes('joined')
    ) {
      finalStatus = 'Converted';
    }

    const authorName = currentStaff?.name ? `${currentStaff.name} (Reception)` : 'Reception Desk';
    const cleanAuthor = currentStaff?.name || 'Reception Desk';
    const nowTimestamp = new Date().toLocaleDateString('en-US', {
      day: 'numeric',
      month: 'short',
      hour: '2-digit',
      minute: '2-digit',
    });

    const finalRemarkText = remarkText.trim() || `Outcome: ${selectedOutcome}`;
    const newRemarkRecord: RemarkEntry = {
      id: `rem-${Date.now()}`,
      outcome: selectedOutcome,
      text: finalRemarkText,
      timestamp: nowTimestamp,
      author: authorName,
      leadStatus: finalStatus,
      nextFollowupDate: scheduleFollowup ? nextDate : undefined,
      nextFollowupTime: scheduleFollowup ? nextTime : undefined,
    };

    const updated = leads.map((l) => {
      if (l.id === selectedLeadForRemark.id) {
        return {
          ...l,
          status: finalStatus,
          latestRemark: finalRemarkText,
          fullRemark: finalRemarkText,
          nextFollowupDate: scheduleFollowup ? nextDate : undefined,
          nextFollowupTime: scheduleFollowup ? `${nextDate ? 'On Date ' : ''}${nextTime}` : l.nextFollowupTime,
          isOverdue: false,
          overdueText: undefined,
          dueText: scheduleFollowup ? `Scheduled for ${nextDate}` : undefined,
          lastUpdatedBy: cleanAuthor,
          lastUpdatedRole: 'Reception',
          lastUpdatedAt: new Date().toISOString(),
          receptionistActionNote: `Updated by ${cleanAuthor} (${finalStatus}): ${finalRemarkText}`,
          remarksHistory: [newRemarkRecord, ...(l.remarksHistory || [])],
        };
      }
      return l;
    });

    const updatedTarget = updated.find((l) => l.id === selectedLeadForRemark.id);
    persistLeads(updated, updatedTarget);
    setSelectedLeadForRemark(null);
    showToast(
      `✓ Remark saved & Lead "${selectedLeadForRemark.name}" status updated to ${finalStatus}!`
    );
  };

  // Quick 1-Click Status Switcher: Instantly transforms color and moves to column
  const handleQuickStatusChange = async (lead: Lead, newStatus: LeadStatus, e?: React.MouseEvent) => {
    if (e) e.stopPropagation();
    if (lead.status === newStatus) return;

    const nowTime = new Date().toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' });
    const authorName = currentStaff?.name ? `${currentStaff.name} (Reception)` : 'Reception Desk';
    const remarkText = `Status transitioned to ${newStatus} at Reception Desk.`;

    const newRemarkRecord: RemarkEntry = {
      id: `rem-${Date.now()}`,
      outcome: newStatus === 'Converted' ? 'Needs More Info' : newStatus === 'Dead' ? 'Not Interested' : 'Needs More Info',
      text: remarkText,
      timestamp: nowTime,
      author: authorName,
      leadStatus: newStatus,
    };

    const cleanAuthor = currentStaff?.name || 'Reception Desk';
    const updatedLead: Lead = {
      ...lead,
      status: newStatus,
      latestRemark: remarkText,
      fullRemark: remarkText,
      isOverdue: false,
      lastUpdatedBy: cleanAuthor,
      lastUpdatedRole: 'Reception',
      lastUpdatedAt: new Date().toISOString(),
      receptionistActionNote: `Status changed to ${newStatus} by ${cleanAuthor}`,
      remarksHistory: [newRemarkRecord, ...(lead.remarksHistory || [])],
    };

    const updatedLeads = leads.map((l) => (l.id === lead.id ? updatedLead : l));
    await persistLeads(updatedLeads, updatedLead);
    showToast(`âœ“ Lead "${lead.name}" moved to ${newStatus} section!`);
  };

  // Add New Lead Submit
  const handleAddLeadSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newLeadName.trim()) {
      setAddLeadError('Please enter the prospect full name');
      return;
    }
    const cleanMobile = newLeadMobile.replace(/\D/g, '');
    if (cleanMobile.length < 10) {
      setAddLeadError('Please enter a valid 10-digit mobile number');
      return;
    }

    const newId = `#MSI-LD-${Math.floor(1000 + Math.random() * 9000)}`;
    const nowFormatted = 'Today, ' + new Date().toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' });

    const newLeadRecord: Lead = {
      id: newId,
      name: newLeadName.trim(),
      mobile: `+91 ${cleanMobile.slice(-10)}`,
      location: newLeadLocation.trim() || 'Front Desk Walk-in',
      targetCourse: newLeadCourse,
      source: newLeadSource,
      receivedDate: nowFormatted,
      status: 'New',
      latestRemark: newLeadNotes.trim() || 'Direct inquiry registered at reception counter.',
      fullRemark: newLeadNotes.trim() || 'Direct inquiry registered at reception counter.',
      agent: currentStaff?.name || 'Reception Desk',
      assignedTo: currentStaff?.id || currentStaff?.name || 'Reception Desk',
      assignedReceptionistId: currentStaff?.id || '',
      assignedReceptionistName: currentStaff?.name || '',
      assignedReceptionistPhone: String(currentStaff?.phone || '').replace(/\D/g, '').slice(-10),
      assignedReceptionistEmail: String(currentStaff?.email || '').toLowerCase().trim(),
      isOverdue: false,
      remarksHistory: [
        {
          id: `rem-${Date.now()}`,
          outcome: 'Needs More Info',
          text: newLeadNotes.trim() || 'Initial registration at front desk counter.',
          timestamp: nowFormatted,
          author: currentStaff?.name || 'Reception Desk',
          leadStatus: 'New',
        },
      ],
    };

    const updated = [newLeadRecord, ...leads];
    persistLeads(updated);
    fetch('/api/admin/leads', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        name: newLeadRecord.name,
        mobile: newLeadRecord.mobile,
        location: newLeadRecord.location,
        targetCourse: newLeadRecord.targetCourse,
        source: newLeadRecord.source,
        notes: newLeadRecord.latestRemark,
        agent: newLeadRecord.agent,
        assignedTo: newLeadRecord.assignedTo,
        assignedReceptionistId: newLeadRecord.assignedReceptionistId,
        assignedReceptionistName: newLeadRecord.assignedReceptionistName,
        assignedReceptionistPhone: newLeadRecord.assignedReceptionistPhone,
        assignedReceptionistEmail: newLeadRecord.assignedReceptionistEmail,
      }),
    }).catch(() => {});

    // Reset Form & Close
    setNewLeadName('');
    setNewLeadMobile('');
    setNewLeadLocation('');
    setNewLeadNotes('');
    setAddLeadError('');
    setShowAddLeadModal(false);
    showToast(`Lead registered successfully! Assigned Lead ID: ${newId}`);
  };

  // Helper for source badge styling
  const renderSourceBadge = (source: string) => {
    if (source.includes('Super Admin')) {
      return (
        <span className="inline-flex items-center gap-1 rounded-full bg-purple-100 text-purple-900 px-2 py-0.5 text-[11px] font-medium">
          <Shield className="w-3 h-3 text-purple-700" />
          <span>{source}</span>
        </span>
      );
    }
    if (source.includes('Website')) {
      return (
        <span className="inline-flex items-center gap-1 rounded-full bg-blue-100 text-blue-900 px-2 py-0.5 text-[11px] font-medium">
          <span className="w-1.5 h-1.5 rounded-full bg-blue-600" />
          <span>{source}</span>
        </span>
      );
    }
    if (source.includes('Walk-in')) {
      return (
        <span className="inline-flex items-center gap-1 rounded-full bg-amber-100 text-amber-900 px-2 py-0.5 text-[11px] font-medium">
          <Building className="w-3 h-3 text-amber-700" />
          <span>{source}</span>
        </span>
      );
    }
    if (source.includes('Ads')) {
      return (
        <span className="inline-flex items-center gap-1 rounded-full bg-rose-100 text-rose-900 px-2 py-0.5 text-[11px] font-medium">
          <Sparkles className="w-3 h-3 text-rose-700" />
          <span>{source}</span>
        </span>
      );
    }
    return (
      <span className="inline-flex items-center gap-1 rounded-full bg-slate-100 text-slate-800 px-2 py-0.5 text-[11px] font-medium">
        <Phone className="w-3 h-3 text-slate-600" />
        <span>{source}</span>
      </span>
    );
  };

  // Helper for status badge styling (Matching Super Admin)
  const renderStatusBadge = (status: LeadStatus) => {
    switch (status) {
      case 'New':
        return (
          <span className="inline-flex items-center gap-1.5 rounded-full bg-blue-100 text-blue-800 border border-blue-300 px-2.5 py-0.5 text-xs font-bold shadow-2xs">
            <span className="h-1.5 w-1.5 rounded-full bg-blue-600" />
            <span>New</span>
          </span>
        );
      case 'Follow-up':
        return (
          <span className="inline-flex items-center gap-1.5 rounded-full bg-amber-100 text-amber-800 border border-amber-300 px-2.5 py-0.5 text-xs font-bold shadow-2xs">
            <span className="h-2 w-2 rounded-full bg-amber-600 animate-pulse" />
            <span>Follow-up</span>
          </span>
        );
      case 'Converted':
        return (
          <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-100 text-emerald-800 border border-emerald-300 px-2.5 py-0.5 text-xs font-bold shadow-2xs">
            <Check className="w-3.5 h-3.5 stroke-[2.5]" />
            <span>Converted</span>
          </span>
        );
      case 'Dead':
        return (
          <span className="inline-flex items-center gap-1.5 rounded-full bg-red-100 text-red-800 border border-red-300 px-2.5 py-0.5 text-xs font-bold shadow-2xs">
            <span className="h-2 w-2 rounded-full bg-red-600" />
            <span>Dead</span>
          </span>
        );
    }
  };

  return (
    <div className="flex flex-col w-full space-y-5 animate-in fade-in duration-200">
      {/* Toast Feedback */}
      {toastMessage && (
        <div className="fixed top-20 right-6 z-50 bg-[#10233F] text-white px-4 py-3 rounded-xl shadow-xl flex items-center space-x-3 border border-[#EFC988]/40 animate-in slide-in-from-top-4 duration-300">
          <CheckCircle2 className="w-5 h-5 text-emerald-400 shrink-0" />
          <span className="text-xs sm:text-sm font-medium">{toastMessage}</span>
          <button
            type="button"
            onClick={() => setToastMessage(null)}
            className="text-slate-400 hover:text-white ml-2"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* 1. Incoming Import Notice Banner */}
      {showImportNotice && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl bg-[#FFF3DD] border border-[#EFC988] px-4 py-3 shadow-xs">
          <div className="flex items-center gap-3 min-w-0">
            <span className="flex h-7 w-7 items-center justify-center rounded-full bg-[#fed795] text-[#795c26] shrink-0">
              <Inbox className="w-4 h-4 font-bold" />
            </span>
            <div className="flex flex-wrap items-center gap-x-2 text-xs sm:text-sm text-[#10233F]">
              <span className="font-bold text-[#89190E]">New Import Batch:</span>
              <span>
                14 Leads imported from Super Admin{' '}
                <code className="rounded bg-white/80 border border-[#EFC988] px-1.5 py-0.5 font-mono text-xs font-bold text-[#89190E]">
                  #MSI-IMP-2410
                </code>
              </span>
              <span className="text-[#526174] text-xs">â€¢ 25 minutes ago</span>
            </div>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => {
                setSourceFilter('Super Admin');
                setActiveTabFilter('all');
                showToast('Filtered batch: Showing leads imported from Super Admin (#2410)');
              }}
              className="flex items-center gap-1 rounded-lg px-2.5 py-1 text-xs font-bold text-[#89190E] bg-white/70 hover:bg-white border border-[#89190E]/20 transition-colors"
            >
              <Eye className="w-3.5 h-3.5" />
              <span>Filter This Batch</span>
            </button>
            <button
              type="button"
              onClick={() => setShowImportNotice(false)}
              className="flex h-6 w-6 items-center justify-center rounded-full text-[#526174] hover:bg-black/5 hover:text-[#10233F] transition-colors"
              title="Dismiss notice"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>
      )}

      {/* 2. Screen Header Area */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div className="flex flex-col gap-1">
          <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-slate-400">
            <span>Telecalling &amp; Leads</span>
            <span>/</span>
            <span className="text-indigo-600 dark:text-indigo-400 font-bold">Lead Register</span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-bold text-slate-900 dark:text-white tracking-tight">
            Lead Register
          </h1>
          <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400">
            Manage enquiries, call prospects, record remarks and schedule follow-ups in one place.
          </p>
        </div>
        <div className="flex items-center gap-2.5 self-start md:self-auto flex-wrap">
          {/* View Mode Toggle: Table Register vs Columns / Pipeline Kanban */}
          <div className="inline-flex rounded-xl glass-card p-1 shadow-sm">
            <button
              type="button"
              onClick={() => setViewMode('table')}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                viewMode === 'table'
                  ? 'bg-indigo-600 text-white shadow-xs'
                  : 'text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              <SlidersHorizontal className="w-3.5 h-3.5" />
              <span>Table View</span>
            </button>
            <button
              type="button"
              onClick={() => setViewMode('columns')}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                viewMode === 'columns'
                  ? 'bg-indigo-600 text-white shadow-xs'
                  : 'text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              <Columns className="w-3.5 h-3.5" />
              <span>Columns (Kanban) View</span>
            </button>
          </div>

          {viewMode === 'table' && (
            <button
              type="button"
              onClick={() => setLayoutCompact(!layoutCompact)}
              className="flex items-center gap-1.5 rounded-xl glass-card px-3.5 py-2 text-xs font-semibold text-slate-700 dark:text-slate-300 shadow-sm hover:bg-slate-100 dark:hover:bg-white/10 transition-colors cursor-pointer"
            >
              <SlidersHorizontal className="w-4 h-4 text-indigo-500" />
              <span>{layoutCompact ? 'Compact View' : 'Standard View'}</span>
            </button>
          )}

          <button
            type="button"
            onClick={() => setShowAddLeadModal(true)}
            className="flex items-center gap-1.5 rounded-xl bg-gradient-to-r from-indigo-600 to-violet-600 hover:from-indigo-700 hover:to-violet-700 px-4 py-2 text-xs font-bold text-white shadow-md transition-all cursor-pointer"
          >
            <UserPlus className="w-4 h-4" />
            <span>+ Add Lead</span>
          </button>
        </div>
      </div>

      {/* 3. Compact Metric Quick-Filter Ribbon (6 Sleek Stat Cards) */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
        {/* Total Active */}
        <button
          type="button"
          onClick={() => {
            setActiveTabFilter('all');
            setSourceFilter('All Sources');
            setCourseFilter('All Courses');
          }}
          className={`group flex flex-col items-start rounded-2xl glass-card p-3.5 text-left shadow-sm transition-all hover:border-indigo-500/40 hover:scale-[1.01] cursor-pointer ${
            activeTabFilter === 'all' ? 'border-indigo-600 ring-2 ring-indigo-600/30' : ''
          }`}
        >
          <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 group-hover:text-indigo-600 dark:group-hover:text-indigo-400">
            Total Leads
          </span>
          <div className="mt-1 flex items-baseline gap-2">
            <span className="text-2xl font-bold font-mono text-slate-900 dark:text-white">{metrics.total}</span>
            <span className="text-[11px] text-indigo-600 dark:text-indigo-400 font-bold">Active Pool</span>
          </div>
          <div className="mt-2 h-1.5 w-full rounded-full bg-slate-100 dark:bg-white/10 overflow-hidden">
            <div className="h-full w-full bg-indigo-500"></div>
          </div>
        </button>

        {/* New / Uncalled */}
        <button
          type="button"
          onClick={() => setActiveTabFilter('new')}
          className={`group flex flex-col items-start rounded-2xl glass-card p-3.5 text-left shadow-sm transition-all hover:border-blue-400 hover:scale-[1.01] cursor-pointer ${
            activeTabFilter === 'new' ? 'border-blue-500 ring-2 ring-blue-500/30' : ''
          }`}
        >
          <div className="flex w-full items-center justify-between">
            <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 group-hover:text-blue-500">
              New / Uncalled
            </span>
            <span className="h-2 w-2 rounded-full bg-blue-500" />
          </div>
          <div className="mt-1 flex items-baseline gap-2">
            <span className="text-2xl font-bold font-mono text-blue-600 dark:text-blue-400">{metrics.newCount}</span>
            <span className="text-[11px] text-slate-400 font-medium">Unassigned ({metrics.unassignedCount})</span>
          </div>
          <div className="mt-2 h-1.5 w-full rounded-full bg-slate-100 dark:bg-white/10 overflow-hidden">
            <div
              className="h-full bg-blue-500 rounded-full"
              style={{ width: `${Math.min(100, (metrics.newCount / (metrics.total || 1)) * 100)}%` }}
            ></div>
          </div>
        </button>

        {/* Follow-up */}
        <button
          type="button"
          onClick={() => setActiveTabFilter('followup')}
          className={`group flex flex-col items-start rounded-2xl glass-card p-3.5 text-left shadow-sm transition-all hover:border-amber-400 hover:scale-[1.01] cursor-pointer ${
            activeTabFilter === 'followup' ? 'border-amber-500 ring-2 ring-amber-500/30 bg-amber-500/10' : ''
          }`}
        >
          <div className="flex w-full items-center justify-between">
            <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 group-hover:text-amber-500">
              Follow-up
            </span>
            <span className="h-2 w-2 rounded-full bg-amber-500" />
          </div>
          <div className="mt-1 flex items-baseline gap-2">
            <span className="text-2xl font-bold font-mono text-amber-600 dark:text-amber-400">{metrics.followupCount}</span>
            <span className="text-[11px] text-amber-500 font-medium">In Pipeline</span>
          </div>
          <div className="mt-2 h-1.5 w-full rounded-full bg-slate-100 dark:bg-white/10 overflow-hidden">
            <div
              className="h-full bg-amber-500 rounded-full"
              style={{ width: `${Math.min(100, (metrics.followupCount / (metrics.total || 1)) * 100)}%` }}
            ></div>
          </div>
        </button>

        {/* Converted */}
        <button
          type="button"
          onClick={() => setActiveTabFilter('converted')}
          className={`group flex flex-col items-start rounded-2xl glass-card p-3.5 text-left shadow-sm transition-all hover:border-emerald-400 hover:scale-[1.01] cursor-pointer ${
            activeTabFilter === 'converted' ? 'border-emerald-500 ring-2 ring-emerald-500/30 bg-emerald-500/10' : ''
          }`}
        >
          <div className="flex w-full items-center justify-between">
            <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 group-hover:text-emerald-500">
              Converted
            </span>
            <span className="h-2 w-2 rounded-full bg-emerald-500" />
          </div>
          <div className="mt-1 flex items-baseline gap-2">
            <span className="text-2xl font-bold font-mono text-emerald-600 dark:text-emerald-400">{metrics.convertedCount}</span>
            <span className="text-[11px] text-emerald-500 font-medium">Admitted</span>
          </div>
          <div className="mt-2 h-1.5 w-full rounded-full bg-slate-100 dark:bg-white/10 overflow-hidden">
            <div
              className="h-full bg-emerald-500 rounded-full"
              style={{ width: `${Math.min(100, (metrics.convertedCount / (metrics.total || 1)) * 100)}%` }}
            ></div>
          </div>
        </button>

        {/* Dead / Inactive */}
        <button
          type="button"
          onClick={() => setActiveTabFilter('dead')}
          className={`group flex flex-col items-start rounded-2xl glass-card p-3.5 text-left shadow-sm transition-all hover:border-rose-400 hover:scale-[1.01] cursor-pointer ${
            activeTabFilter === 'dead' ? 'border-rose-500 ring-2 ring-rose-500/30 bg-rose-500/10' : ''
          }`}
        >
          <div className="flex w-full items-center justify-between">
            <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 group-hover:text-rose-500">
              Dead / Inactive
            </span>
            <span className="h-2 w-2 rounded-full bg-rose-500" />
          </div>
          <div className="mt-1 flex items-baseline gap-2">
            <span className="text-2xl font-bold font-mono text-rose-600 dark:text-rose-400">{metrics.deadCount}</span>
            <span className="text-[11px] text-rose-500 font-medium">Closed</span>
          </div>
          <div className="mt-2 h-1.5 w-full rounded-full bg-slate-100 dark:bg-white/10 overflow-hidden">
            <div
              className="h-full bg-rose-500 rounded-full"
              style={{ width: `${Math.min(100, (metrics.deadCount / (metrics.total || 1)) * 100)}%` }}
            ></div>
          </div>
        </button>

        {/* Action Required / Overdue */}
        <button
          type="button"
          onClick={() => setActiveTabFilter('due-today')}
          className={`group flex flex-col items-start rounded-2xl p-3.5 text-left shadow-sm border transition-all cursor-pointer hover:scale-[1.01] ${
            activeTabFilter === 'due-today' || activeTabFilter === 'overdue'
              ? 'bg-rose-500/20 border-rose-500 ring-2 ring-rose-500/40 text-rose-600 dark:text-rose-400'
              : 'glass-card border-rose-500/30 text-rose-600 dark:text-rose-400 hover:bg-rose-500/10'
          }`}
        >
          <div className="flex w-full items-center justify-between">
            <span className="text-[11px] font-bold uppercase text-rose-600 dark:text-rose-400">Action Required</span>
            <AlertCircle className="w-3.5 h-3.5 text-rose-500 animate-pulse" />
          </div>
          <div className="mt-1 flex items-baseline gap-2">
            <span className="text-2xl font-bold font-mono text-rose-600 dark:text-rose-400">{metrics.dueTodayCount} Due</span>
            <span className="text-[11px] font-bold text-rose-500">{metrics.overdueCount} Overdue</span>
          </div>
          <div className="mt-2 flex items-center gap-1 text-[11px] font-medium text-rose-600 dark:text-rose-400">
            <span>Requires call action</span>
          </div>
        </button>
      </div>

      {/* 4. Primary Workspace Card */}
      <div className="flex flex-col rounded-2xl bg-white border border-[#E5E9F0] shadow-xs overflow-hidden">
        {/* View Tabs Ribbon */}
        <div className="flex items-center justify-between overflow-x-auto bg-[#F8F9FB] px-4 pt-2 border-b border-[#E5E9F0]">
          <div className="flex items-center gap-1">
            <button
              type="button"
              onClick={() => {
                setActiveTabFilter('all');
                setCurrentPage(1);
              }}
              className={`border-b-2 px-3.5 py-2.5 text-xs font-bold rounded-t-lg transition-colors flex items-center gap-1.5 ${
                activeTabFilter === 'all'
                  ? 'border-[#89190E] text-[#89190E] bg-white shadow-2xs'
                  : 'border-transparent text-[#526174] hover:text-[#10233F] hover:bg-slate-200/50'
              }`}
            >
              <span>All Leads</span>
              <span className="rounded-full bg-slate-200 text-[#10233F] px-1.5 py-0.2 text-[10px] font-mono">
                {metrics.total}
              </span>
            </button>

            <button
              type="button"
              onClick={() => {
                setActiveTabFilter('new');
                setCurrentPage(1);
              }}
              className={`border-b-2 px-3.5 py-2.5 text-xs font-bold rounded-t-lg transition-colors flex items-center gap-1.5 ${
                activeTabFilter === 'new'
                  ? 'border-[#89190E] text-[#89190E] bg-white shadow-2xs'
                  : 'border-transparent text-[#526174] hover:text-[#10233F] hover:bg-slate-200/50'
              }`}
            >
              <span>New</span>
              <span className="rounded-full bg-slate-200 text-[#10233F] px-1.5 py-0.2 text-[10px] font-mono">
                {metrics.newCount}
              </span>
            </button>

            <button
              type="button"
              onClick={() => {
                setActiveTabFilter('followup');
                setCurrentPage(1);
              }}
              className={`border-b-2 px-3.5 py-2.5 text-xs font-bold rounded-t-lg transition-colors flex items-center gap-1.5 ${
                activeTabFilter === 'followup'
                  ? 'border-[#89190E] text-[#89190E] bg-white shadow-2xs'
                  : 'border-transparent text-[#526174] hover:text-[#10233F] hover:bg-slate-200/50'
              }`}
            >
              <span>Follow-up</span>
              <span className="rounded-full bg-amber-100 text-amber-900 px-1.5 py-0.2 text-[10px] font-mono font-bold">
                {metrics.followupCount}
              </span>
            </button>

            <button
              type="button"
              onClick={() => {
                setActiveTabFilter('due-today');
                setCurrentPage(1);
              }}
              className={`border-b-2 px-3.5 py-2.5 text-xs font-bold rounded-t-lg transition-colors flex items-center gap-1.5 ${
                activeTabFilter === 'due-today'
                  ? 'border-[#89190E] text-[#89190E] bg-white shadow-2xs'
                  : 'border-transparent text-amber-900 bg-amber-50/50 hover:bg-amber-100/50'
              }`}
            >
              <span>Due Today</span>
              <span className="rounded-full bg-amber-200 text-amber-950 px-1.5 py-0.2 text-[10px] font-mono font-bold">
                {metrics.dueTodayCount}
              </span>
            </button>

            <button
              type="button"
              onClick={() => {
                setActiveTabFilter('overdue');
                setCurrentPage(1);
              }}
              className={`border-b-2 px-3.5 py-2.5 text-xs font-bold rounded-t-lg transition-colors flex items-center gap-1.5 ${
                activeTabFilter === 'overdue'
                  ? 'border-[#BA1A1A] text-[#BA1A1A] bg-white shadow-2xs'
                  : 'border-transparent text-[#BA1A1A] bg-rose-50/50 hover:bg-rose-100/50'
              }`}
            >
              <span>Overdue</span>
              <span className="rounded-full bg-[#BA1A1A] text-white px-1.5 py-0.2 text-[10px] font-mono font-bold">
                {metrics.overdueCount}
              </span>
            </button>

            <button
              type="button"
              onClick={() => {
                setActiveTabFilter('converted');
                setCurrentPage(1);
              }}
              className={`border-b-2 px-3.5 py-2.5 text-xs font-bold rounded-t-lg transition-colors flex items-center gap-1.5 ${
                activeTabFilter === 'converted'
                  ? 'border-emerald-600 text-emerald-800 bg-white shadow-2xs'
                  : 'border-transparent text-[#526174] hover:text-[#10233F] hover:bg-slate-200/50'
              }`}
            >
              <span>Converted</span>
              <span className="rounded-full bg-emerald-100 text-emerald-800 px-1.5 py-0.2 text-[10px] font-mono">
                {metrics.convertedCount}
              </span>
            </button>

            <button
              type="button"
              onClick={() => {
                setActiveTabFilter('dead');
                setCurrentPage(1);
              }}
              className={`border-b-2 px-3.5 py-2.5 text-xs font-bold rounded-t-lg transition-colors flex items-center gap-1.5 ${
                activeTabFilter === 'dead'
                  ? 'border-slate-600 text-slate-800 bg-white shadow-2xs'
                  : 'border-transparent text-[#526174] hover:text-[#10233F] hover:bg-slate-200/50'
              }`}
            >
              <span>Dead</span>
              <span className="rounded-full bg-slate-200 text-[#10233F] px-1.5 py-0.2 text-[10px] font-mono">
                {metrics.deadCount}
              </span>
            </button>
          </div>

          <div className="hidden lg:flex items-center gap-2 pb-2">
            <span className="text-[11px] font-semibold text-[#526174]">Showing:</span>
            <span className="text-xs font-mono font-bold text-[#10233F]">
              {filteredLeads.length} leads
            </span>
          </div>
        </div>

        {/* Filter & Tool Bar */}
        <div className="flex flex-wrap items-center justify-between gap-3 p-3.5 sm:p-4 bg-white border-b border-[#E5E9F0]">
          {/* Search Input */}
          <div className="relative flex-1 min-w-[260px] max-w-md">
            <Search className="w-4 h-4 text-[#526174] absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => {
                setSearchQuery(e.target.value);
                setCurrentPage(1);
              }}
              placeholder="Search by name, mobile (+91), Lead ID or remark..."
              className="w-full h-9.5 pl-9 pr-3 rounded-xl bg-[#F8F9FB] border border-[#E5E9F0] text-xs text-[#10233F] placeholder-[#526174]/70 focus:outline-none focus:bg-white focus:ring-2 focus:ring-[#89190E]/30 focus:border-[#89190E]"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery('')}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>

          {/* Filter Dropdowns */}
          <div className="flex flex-wrap items-center gap-2">
            {/* Source */}
            <select
              value={sourceFilter}
              onChange={(e) => {
                setSourceFilter(e.target.value);
                setCurrentPage(1);
              }}
              className="h-9 px-3 rounded-xl bg-[#F8F9FB] border border-[#E5E9F0] text-xs text-[#10233F] focus:outline-none focus:ring-1 focus:ring-[#89190E] cursor-pointer"
            >
              {SOURCES_LIST.map((s) => (
                <option key={s} value={s}>
                  {s}
                </option>
              ))}
            </select>

            {/* Course */}
            <select
              value={courseFilter}
              onChange={(e) => {
                setCourseFilter(e.target.value);
                setCurrentPage(1);
              }}
              className="h-9 px-3 rounded-xl bg-[#F8F9FB] border border-[#E5E9F0] text-xs text-[#10233F] focus:outline-none focus:ring-1 focus:ring-[#89190E] cursor-pointer max-w-[170px] truncate"
            >
              {COURSES_LIST.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>

            {/* Counselor */}
            <select
              value={counselorFilter}
              onChange={(e) => {
                setCounselorFilter(e.target.value);
                setCurrentPage(1);
              }}
              className="h-9 px-3 rounded-xl bg-[#F8F9FB] border border-[#E5E9F0] text-xs text-[#10233F] focus:outline-none focus:ring-1 focus:ring-[#89190E] cursor-pointer"
            >
              {COUNSELORS_LIST.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>

            {/* Reset */}
            {(searchQuery || sourceFilter !== 'All Sources' || courseFilter !== 'All Courses' || counselorFilter !== 'All Counselors') && (
              <button
                type="button"
                onClick={() => {
                  setSearchQuery('');
                  setSourceFilter('All Sources');
                  setCourseFilter('All Courses');
                  setCounselorFilter('All Counselors');
                  setActiveTabFilter('all');
                }}
                className="flex items-center gap-1 h-9 px-2.5 rounded-xl text-xs font-bold text-[#89190E] hover:bg-rose-50 transition-colors"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>Reset</span>
              </button>
            )}
          </div>
        </div>

        {/* 5. Dual View: Table Register View VS Columns Pipeline Kanban Board */}
        {viewMode === 'table' ? (
          <>
            <div className="relative w-full overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="bg-[#F8F9FB] text-[11px] uppercase tracking-wider text-[#526174] font-bold border-b border-[#E5E9F0] select-none">
                <th className="w-10 px-3 py-3 text-center">#</th>
                <th className="px-3 py-3">Lead ID</th>
                <th className="px-3 py-3 min-w-[200px]">Prospect Name</th>
                <th className="px-3 py-3 min-w-[160px]">Contact Info</th>
                <th className="px-3 py-3 min-w-[170px]">Course Target</th>
                <th className="px-3 py-3 min-w-[140px]">Source</th>
                <th className="px-3 py-3 min-w-[110px]">Received</th>
                <th className="px-3 py-3 min-w-[120px]">Status</th>
                <th className="px-3 py-3 min-w-[240px]">Latest Remark</th>
                <th className="px-3 py-3 min-w-[160px]">Next Follow-up</th>
                <th className="px-3 py-3 min-w-[110px]">Agent</th>
                <th className="px-4 py-3 text-right min-w-[130px] sticky right-0 bg-[#F8F9FB] shadow-[-4px_0_6px_-2px_rgba(0,0,0,0.05)]">
                  Actions
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E5E9F0] text-[#10233F]">
              {paginatedLeads.length === 0 ? (
                <tr>
                  <td colSpan={12} className="px-6 py-12 text-center text-[#526174]">
                    <div className="flex flex-col items-center justify-center space-y-2">
                      <Search className="w-8 h-8 text-slate-300" />
                      <p className="font-semibold text-sm">No leads match your active filters.</p>
                      <button
                        type="button"
                        onClick={() => {
                          setSearchQuery('');
                          setSourceFilter('All Sources');
                          setCourseFilter('All Courses');
                          setActiveTabFilter('all');
                        }}
                        className="text-xs text-[#89190E] font-bold underline cursor-pointer"
                      >
                        Clear filters to see all leads
                      </button>
                    </div>
                  </td>
                </tr>
              ) : (
                paginatedLeads.map((lead, index) => {
                  const initials = lead.name
                    .split(' ')
                    .map((n) => n[0])
                    .join('')
                    .slice(0, 2)
                    .toUpperCase();

                  const isUrgent = lead.isOverdue;

                  // Full row color styling: Bold pastel backgrounds that visibly cover the entire row
                  const rowClass =
                    lead.status === 'Dead'
                      ? 'border-l-[6px] border-l-red-600 bg-red-100/90 hover:bg-red-200/90 border-b border-red-300 text-red-950 font-medium'
                      : lead.status === 'Converted'
                      ? 'border-l-[6px] border-l-emerald-600 bg-emerald-100/90 hover:bg-emerald-200/90 border-b border-emerald-300 text-emerald-950 font-medium'
                      : lead.status === 'Follow-up'
                      ? 'border-l-[6px] border-l-amber-500 bg-amber-100/90 hover:bg-amber-200/90 border-b border-amber-300 text-amber-950 font-medium'
                      : 'border-l-[6px] border-l-blue-500 bg-blue-50/70 hover:bg-blue-100/70 border-b border-blue-200 text-[#10233F]';

                  const stickyActionBg =
                    lead.status === 'Dead'
                      ? 'bg-red-100 group-hover:bg-red-200/90'
                      : lead.status === 'Converted'
                      ? 'bg-emerald-100 group-hover:bg-emerald-200/90'
                      : lead.status === 'Follow-up'
                      ? 'bg-amber-100 group-hover:bg-amber-200/90'
                      : 'bg-blue-50 group-hover:bg-blue-100/90';

                  return (
                    <tr key={lead.id} className={`group transition-colors ${rowClass}`}>
                      {/* # */}
                      <td className="px-3 py-2.5 text-center font-mono text-[#334155] font-semibold text-[11px]">
                        {(currentPage - 1) * pageSize + index + 1}
                      </td>

                      {/* Lead ID */}
                      <td className="px-3 py-2.5 font-mono font-bold text-[#89190E]">
                        <span className="rounded-md bg-white/90 border border-slate-300/80 px-1.5 py-0.5 shadow-2xs">
                          {lead.id}
                        </span>
                      </td>

                      {/* Prospect Name */}
                      <td className="px-3 py-2.5">
                        <div className="flex items-center gap-2.5">
                          <span
                            className={`flex h-7 w-7 items-center justify-center rounded-full text-xs font-bold shrink-0 shadow-2xs text-white ${
                              lead.status === 'Converted'
                                ? 'bg-emerald-600'
                                : lead.status === 'Dead'
                                ? 'bg-red-600'
                                : lead.status === 'Follow-up'
                                ? 'bg-amber-500 font-bold'
                                : 'bg-blue-600'
                            }`}
                          >
                            {initials}
                          </span>
                          <div className="flex flex-col min-w-0">
                            <span className="font-bold text-xs truncate text-[#10233F]">
                              {lead.name}
                            </span>
                            <span className="text-[11px] text-[#334155] font-medium truncate flex items-center gap-1">
                              {lead.location}
                            </span>
                          </div>
                        </div>
                      </td>

                      {/* Contact Info (with 1-click Softphone Call Link) */}
                      <td className="px-3 py-2.5 font-mono">
                        <div className="flex items-center gap-1.5">
                          <span className="font-bold text-xs text-[#10233F]">{lead.mobile}</span>
                          <a
                            href={`tel:${lead.mobile.replace(/\s+/g, '')}`}
                            title="1-Click Call Softphone"
                            className="flex h-6 w-6 items-center justify-center rounded-md text-[#765a24] bg-white/90 hover:bg-white border border-slate-200 shadow-2xs transition-colors"
                          >
                            <PhoneCall className="w-3.5 h-3.5" />
                          </a>
                        </div>
                      </td>

                      {/* Course Target */}
                      <td className="px-3 py-2.5">
                        <span className="inline-block rounded-md bg-white/90 border border-slate-300/80 px-2 py-0.5 text-[11px] font-bold text-[#89190E] shadow-2xs">
                          {lead.targetCourse}
                        </span>
                      </td>

                      {/* Source */}
                      <td className="px-3 py-2.5">{renderSourceBadge(lead.source)}</td>

                      {/* Received Date */}
                      <td className="px-3 py-2.5 font-mono text-[11px] text-[#334155] font-medium">
                        {lead.receivedDate}
                      </td>

                      {/* Status Column with 1-Click Status Buttons (User Request) */}
                      <td className="px-3 py-2.5">
                        <div className="flex flex-col gap-1.5">
                          <div>{renderStatusBadge(lead.status)}</div>
                          <div className="inline-flex rounded-lg border border-slate-200/90 bg-white/95 p-0.5 shadow-2xs">
                            <button
                              type="button"
                              onClick={(e) => handleQuickStatusChange(lead, 'New', e)}
                              title="Move to New Column (Blue)"
                              className={`px-1.5 py-0.5 rounded text-[10px] font-bold transition-all cursor-pointer ${
                                lead.status === 'New'
                                  ? 'bg-blue-600 text-white shadow-2xs'
                                  : 'text-blue-700 hover:bg-blue-50'
                              }`}
                            >
                              New
                            </button>
                            <button
                              type="button"
                              onClick={(e) => handleQuickStatusChange(lead, 'Follow-up', e)}
                              title="Move to Follow-up Column (Amber)"
                              className={`px-1.5 py-0.5 rounded text-[10px] font-bold transition-all cursor-pointer ${
                                lead.status === 'Follow-up'
                                  ? 'bg-amber-500 text-white shadow-2xs'
                                  : 'text-amber-800 hover:bg-amber-50'
                              }`}
                            >
                              Follow
                            </button>
                            <button
                              type="button"
                              onClick={(e) => handleQuickStatusChange(lead, 'Converted', e)}
                              title="Move to Converted Column (Green)"
                              className={`px-1.5 py-0.5 rounded text-[10px] font-bold transition-all cursor-pointer ${
                                lead.status === 'Converted'
                                  ? 'bg-emerald-600 text-white shadow-2xs'
                                  : 'text-emerald-800 hover:bg-emerald-50'
                              }`}
                            >
                              Convert
                            </button>
                            <button
                              type="button"
                              onClick={(e) => handleQuickStatusChange(lead, 'Dead', e)}
                              title="Move to Dead Column (Red)"
                              className={`px-1.5 py-0.5 rounded text-[10px] font-bold transition-all cursor-pointer ${
                                lead.status === 'Dead'
                                  ? 'bg-red-600 text-white shadow-2xs'
                                  : 'text-red-700 hover:bg-red-50'
                              }`}
                            >
                              Dead
                            </button>
                          </div>
                        </div>
                      </td>

                      {/* Latest Remark with Hover Popover */}
                      <td className="px-3 py-2.5">
                        <div className="relative group/tip">
                          <p className="max-w-[220px] truncate text-xs text-[#1E293B] font-medium">
                            {lead.latestRemark}
                          </p>
                          {lead.fullRemark && lead.fullRemark !== lead.latestRemark && (
                            <div className="pointer-events-none absolute bottom-full left-0 z-30 hidden w-64 rounded-xl bg-[#10233F] p-2.5 text-xs text-white shadow-xl group-hover/tip:block mb-1">
                              {lead.fullRemark}
                            </div>
                          )}
                        </div>
                      </td>

                      {/* Next Follow-up */}
                      <td className="px-3 py-2.5 font-mono">
                        {lead.isOverdue ? (
                          <div>
                            <div className="flex items-center gap-1 text-[#BA1A1A] font-bold text-xs">
                              <Clock className="w-3.5 h-3.5 shrink-0" />
                              <span>{lead.nextFollowupTime || 'Overdue'}</span>
                            </div>
                            <span className="text-[10px] font-bold text-[#BA1A1A] uppercase tracking-wider block">
                              {lead.overdueText || 'Overdue'}
                            </span>
                          </div>
                        ) : lead.dueText ? (
                          <div>
                            <div className="flex items-center gap-1 text-amber-950 font-bold text-xs">
                              <Calendar className="w-3.5 h-3.5 text-amber-800 shrink-0" />
                              <span>{lead.nextFollowupTime || 'Today'}</span>
                            </div>
                            <span className="text-[10px] text-amber-900 font-bold block">
                              {lead.dueText}
                            </span>
                          </div>
                        ) : lead.status === 'Converted' ? (
                          <span className="inline-flex items-center gap-1 text-emerald-900 font-bold text-xs">
                            <Check className="w-3.5 h-3.5 stroke-[2.5]" />
                            <span>Enrolled</span>
                          </span>
                        ) : (
                          <span className="text-slate-600 font-medium text-xs">
                            {lead.nextFollowupTime || '--'}
                          </span>
                        )}
                      </td>

                      {/* Agent */}
                      <td className="px-3 py-2.5 font-mono text-[11px] text-[#334155] font-semibold truncate">
                        {lead.agent}
                      </td>

                      {/* Actions (Sticky Right Column) */}
                      <td
                        className={`px-4 py-2.5 text-right sticky right-0 shadow-[-4px_0_6px_-2px_rgba(0,0,0,0.05)] transition-colors ${stickyActionBg}`}
                      >
                        <div className="flex items-center justify-end gap-1">
                          <button
                            type="button"
                            onClick={() => handleOpenRemarkModal(lead)}
                            title="Log Telecall Remark"
                            className="flex h-7 w-7 items-center justify-center rounded-lg bg-[#89190E] text-white hover:bg-[#660100] transition-colors shadow-2xs"
                          >
                            <MessageSquare className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              handleOpenRemarkModal(lead);
                            }}
                            title="Schedule Follow-up"
                            className="flex h-7 w-7 items-center justify-center rounded-lg bg-slate-100 text-[#10233F] hover:bg-slate-200 transition-colors"
                          >
                            <Calendar className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => setAuditLead(lead)}
                            title="View History & Audit Trail"
                            className="flex h-7 w-7 items-center justify-center rounded-lg bg-slate-100 text-[#10233F] hover:bg-slate-200 transition-colors"
                          >
                            <History className="w-3.5 h-3.5" />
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

        {/* Table Pagination & Audit Footer */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-3.5 sm:p-4 bg-[#F8F9FB] border-t border-[#E5E9F0]">
          <div className="flex flex-col gap-0.5">
            <span className="text-xs text-[#526174]">
              Showing <span className="font-bold text-[#10233F]">{paginatedLeads.length}</span> of{' '}
              <span className="font-bold text-[#10233F]">{filteredLeads.length}</span> leads
              {totalPages > 1 && ` (Page ${currentPage} of ${totalPages})`}
            </span>
            <span className="text-[11px] text-[#526174]/80">
              Terminal Counter 01 â€¢ Reception Desk ({currentStaff?.name || 'Harshit'})
            </span>
          </div>

          {totalPages > 1 && (
            <div className="flex items-center gap-1 self-start sm:self-auto">
              <button
                type="button"
                disabled={currentPage === 1}
                onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
                className="flex h-8 items-center gap-1 rounded-lg bg-white border border-[#E5E9F0] px-2.5 text-xs text-[#10233F] hover:bg-slate-50 disabled:opacity-40 disabled:cursor-not-allowed"
              >
                <ChevronLeft className="w-3.5 h-3.5" />
                <span>Prev</span>
              </button>

              {Array.from({ length: totalPages }, (_, i) => i + 1).map((pg) => (
                <button
                  key={pg}
                  type="button"
                  onClick={() => setCurrentPage(pg)}
                  className={`h-8 w-8 rounded-lg text-xs font-mono font-bold transition-colors ${
                    currentPage === pg
                      ? 'bg-[#89190E] text-white shadow-2xs'
                      : 'bg-white border border-[#E5E9F0] text-[#10233F] hover:bg-slate-50'
                  }`}
                >
                  {pg}
                </button>
              ))}

              <button
                type="button"
                disabled={currentPage === totalPages}
                onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))}
                className="flex h-8 items-center gap-1 rounded-lg bg-white border border-[#E5E9F0] px-2.5 text-xs text-[#10233F] hover:bg-slate-50 disabled:opacity-40 disabled:cursor-not-allowed"
              >
                <span>Next</span>
                <ChevronRight className="w-3.5 h-3.5" />
              </button>
            </div>
          )}
        </div>
        </>
        ) : (
          /* ========================================================================= */
          /* 6. COLUMNS / PIPELINE KANBAN BOARD VIEW (User Request: Move between columns with color) */
          /* ========================================================================= */
          <div className="p-4 sm:p-6 bg-[#F8F9FB] min-h-[580px]">
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 items-start">
              {[
                {
                  status: 'New' as LeadStatus,
                  title: 'New Inquiries',
                  subtitle: 'Uncontacted leads',
                  headerBg: 'bg-blue-600',
                  badgeBg: 'bg-blue-100 text-blue-800 border-blue-300',
                  columnBorder: 'border-blue-200',
                  columnBg: 'bg-blue-50/20',
                  count: metrics.newCount,
                },
                {
                  status: 'Follow-up' as LeadStatus,
                  title: 'Follow-up Pipeline',
                  subtitle: 'Active prospects',
                  headerBg: 'bg-amber-500',
                  badgeBg: 'bg-amber-100 text-amber-800 border-amber-300',
                  columnBorder: 'border-amber-200',
                  columnBg: 'bg-amber-50/20',
                  count: metrics.followupCount,
                },
                {
                  status: 'Converted' as LeadStatus,
                  title: 'Converted / Admitted',
                  subtitle: 'Enrolled students',
                  headerBg: 'bg-emerald-600',
                  badgeBg: 'bg-emerald-100 text-emerald-800 border-emerald-300',
                  columnBorder: 'border-emerald-200',
                  columnBg: 'bg-emerald-50/20',
                  count: metrics.convertedCount,
                },
                {
                  status: 'Dead' as LeadStatus,
                  title: 'Dead / Closed',
                  subtitle: 'Not interested / lost',
                  headerBg: 'bg-red-600',
                  badgeBg: 'bg-red-100 text-red-800 border-red-300',
                  columnBorder: 'border-red-200',
                  columnBg: 'bg-red-50/20',
                  count: metrics.deadCount,
                },
              ].map((col) => {
                const colLeads = filteredLeads.filter((l) => l.status === col.status);

                return (
                  <div
                    key={col.status}
                    className={`flex flex-col rounded-2xl border-2 ${col.columnBorder} ${col.columnBg} p-3.5 shadow-xs transition-all`}
                  >
                    {/* Column Header */}
                    <div className="flex items-center justify-between pb-3 mb-3 border-b border-slate-200">
                      <div className="flex items-center gap-2">
                        <span className={`w-3 h-3 rounded-full ${col.headerBg}`} />
                        <div>
                          <h3 className="text-xs sm:text-sm font-bold text-[#10233F]">
                            {col.title}
                          </h3>
                          <p className="text-[10px] text-[#526174]">{col.subtitle}</p>
                        </div>
                      </div>
                      <span className={`px-2 py-0.5 rounded-full text-xs font-mono font-bold ${col.badgeBg}`}>
                        {colLeads.length}
                      </span>
                    </div>

                    {/* Column Cards Container */}
                    <div className="space-y-3 min-h-[220px]">
                      {colLeads.length === 0 ? (
                        <div className="py-10 text-center px-4 rounded-xl border border-dashed border-slate-200 bg-white/60">
                          <p className="text-xs font-medium text-slate-400">No leads in this column</p>
                          <p className="text-[10px] text-slate-400 mt-1">
                            Click status buttons on any lead to move it here
                          </p>
                        </div>
                      ) : (
                        colLeads.map((lead) => {
                          const initials = lead.name
                            .split(' ')
                            .map((n) => n[0])
                            .join('')
                            .slice(0, 2)
                            .toUpperCase();

                          return (
                            <div
                              key={lead.id}
                              className={`p-3.5 rounded-xl border bg-white shadow-2xs hover:shadow-md transition-all space-y-2.5 group ${
                                lead.status === 'Follow-up'
                                  ? 'border-amber-300 hover:border-amber-400'
                                  : lead.status === 'Converted'
                                  ? 'border-emerald-300 hover:border-emerald-400'
                                  : lead.status === 'Dead'
                                  ? 'border-red-300 hover:border-red-400'
                                  : 'border-blue-300 hover:border-blue-400'
                              }`}
                            >
                              {/* Card Header: Initials, Name, ID, Source */}
                              <div className="flex items-start justify-between gap-2">
                                <div className="flex items-center gap-2 min-w-0">
                                  <span
                                    className={`flex h-7 w-7 items-center justify-center rounded-full text-xs font-bold shrink-0 text-white shadow-2xs ${
                                      lead.status === 'Converted'
                                        ? 'bg-emerald-600'
                                        : lead.status === 'Dead'
                                        ? 'bg-red-600'
                                        : lead.status === 'Follow-up'
                                        ? 'bg-amber-500 font-bold'
                                        : 'bg-blue-600'
                                    }`}
                                  >
                                    {initials}
                                  </span>
                                  <div className="min-w-0">
                                    <h4 className="text-xs font-bold text-[#10233F] truncate">{lead.name}</h4>
                                    <span className="text-[10px] font-mono text-[#89190E] font-semibold">{lead.id}</span>
                                  </div>
                                </div>
                                {renderSourceBadge(lead.source)}
                              </div>

                              {/* Contact & Location */}
                              <div className="space-y-1 text-xs">
                                <div className="flex items-center justify-between font-mono">
                                  <span className="font-bold text-[#10233F]">{lead.mobile}</span>
                                  <a
                                    href={`tel:${lead.mobile.replace(/\s+/g, '')}`}
                                    title="Direct Softphone Dial"
                                    className="flex h-6 w-6 items-center justify-center rounded-md text-[#765a24] bg-white hover:bg-slate-50 border border-slate-200 shadow-2xs"
                                  >
                                    <PhoneCall className="w-3 h-3" />
                                  </a>
                                </div>
                                <div className="flex items-center justify-between text-[11px] text-[#526174]">
                                  <span className="truncate">{lead.location}</span>
                                  <span className="font-mono text-[10px] text-slate-400">{lead.receivedDate}</span>
                                </div>
                              </div>

                              {/* Target Course Badge */}
                              <div className="inline-block rounded-md bg-white border border-slate-200 px-2 py-0.5 text-[11px] font-bold text-[#89190E] truncate max-w-full">
                                {lead.targetCourse}
                              </div>

                              {/* Latest Remark Box */}
                              {lead.latestRemark && (
                                <div className="p-2 rounded-lg bg-slate-50 border border-slate-200/80 text-[11px] text-[#334155] leading-relaxed line-clamp-2">
                                  {lead.latestRemark}
                                </div>
                              )}

                              {/* Next Followup if scheduled */}
                              {lead.nextFollowupTime && (
                                <div className="flex items-center gap-1.5 text-[11px] font-bold text-amber-900 bg-amber-50 px-2 py-1 rounded-md border border-amber-200">
                                  <Calendar className="w-3 h-3 text-amber-700" />
                                  <span>Next Call: {lead.nextFollowupTime}</span>
                                </div>
                              )}

                              {/* Move to Column Section (Direct 1-Click Status Buttons) */}
                              <div className="pt-2 border-t border-slate-200/60">
                                <div className="flex items-center justify-between mb-1.5">
                                  <span className="text-[10px] font-extrabold uppercase tracking-wider text-slate-500">
                                    Move to Column:
                                  </span>
                                  <span className="text-[10px] text-slate-400 font-medium">1-click move</span>
                                </div>
                                <div className="grid grid-cols-4 gap-1">
                                  <button
                                    type="button"
                                    onClick={() => handleQuickStatusChange(lead, 'New')}
                                    className={`py-1 rounded text-[10px] font-bold text-center cursor-pointer transition-all ${
                                      lead.status === 'New'
                                        ? 'bg-blue-600 text-white shadow-2xs ring-2 ring-blue-300'
                                        : 'bg-blue-50 text-blue-700 hover:bg-blue-100 border border-blue-200'
                                    }`}
                                  >
                                    New
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => handleQuickStatusChange(lead, 'Follow-up')}
                                    className={`py-1 rounded text-[10px] font-bold text-center cursor-pointer transition-all ${
                                      lead.status === 'Follow-up'
                                        ? 'bg-amber-500 text-white shadow-2xs ring-2 ring-amber-300'
                                        : 'bg-amber-50 text-amber-800 hover:bg-amber-100 border border-amber-200'
                                    }`}
                                  >
                                    Follow
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => handleQuickStatusChange(lead, 'Converted')}
                                    className={`py-1 rounded text-[10px] font-bold text-center cursor-pointer transition-all ${
                                      lead.status === 'Converted'
                                        ? 'bg-emerald-600 text-white shadow-2xs ring-2 ring-emerald-300'
                                        : 'bg-emerald-50 text-emerald-800 hover:bg-emerald-100 border border-emerald-200'
                                    }`}
                                  >
                                    Convert
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => handleQuickStatusChange(lead, 'Dead')}
                                    className={`py-1 rounded text-[10px] font-bold text-center cursor-pointer transition-all ${
                                      lead.status === 'Dead'
                                        ? 'bg-red-600 text-white shadow-2xs ring-2 ring-red-300'
                                        : 'bg-red-50 text-red-700 hover:bg-red-100 border border-red-200'
                                    }`}
                                  >
                                    Dead
                                  </button>
                                </div>
                              </div>

                              {/* Card Actions Footer */}
                              <div className="pt-2 border-t border-slate-100 flex items-center justify-between text-[11px]">
                                <span className="text-slate-400 font-mono text-[10px] truncate max-w-[100px]">{lead.agent}</span>
                                <div className="flex items-center gap-1">
                                  <button
                                    type="button"
                                    onClick={() => handleOpenRemarkModal(lead)}
                                    title="Log Telecall Remark"
                                    className="flex items-center gap-1 px-2 py-1 rounded bg-[#89190E] text-white hover:bg-[#660100] font-bold text-[10px]"
                                  >
                                    <MessageSquare className="w-3 h-3" />
                                    <span>Remark</span>
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => setAuditLead(lead)}
                                    title="View Audit History"
                                    className="p-1 rounded bg-slate-100 text-slate-700 hover:bg-slate-200"
                                  >
                                    <History className="w-3 h-3" />
                                  </button>
                                </div>
                              </div>
                            </div>
                          );
                        })
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}
      </div>

      {/* ========================================================================= */}
      {/* MODAL 1: Interactive Log Telecall Remark & Schedule Follow-up Dialog     */}
      {/* ========================================================================= */}
      {selectedLeadForRemark && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4 animate-in fade-in duration-200"
          onClick={() => setSelectedLeadForRemark(null)}
        >
          <div
            className="relative flex flex-col w-full max-w-2xl rounded-2xl bg-white shadow-2xl overflow-hidden border border-[#EFC988] max-h-[90vh]"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Academic Gold Accent Strip */}
            <div className="h-1.5 w-full bg-linear-to-r from-[#765a24] via-[#EFC988] to-[#765a24]"></div>

            {/* Modal Header */}
            <div className="flex items-start justify-between p-5 bg-[#F8F9FB] border-b border-[#E5E9F0]">
              <div className="flex flex-col gap-1">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="rounded-md bg-[#FFF3DD] border border-[#EFC988] px-2 py-0.5 font-mono text-xs font-bold text-[#89190E]">
                    {selectedLeadForRemark.id}
                  </span>
                  <span className="rounded-full bg-blue-100 text-blue-900 px-2.5 py-0.5 text-xs font-semibold">
                    {selectedLeadForRemark.source}
                  </span>
                  <span className="rounded-md bg-[#fed795]/60 text-[#795c26] px-2 py-0.5 text-xs font-semibold">
                    {selectedLeadForRemark.targetCourse}
                  </span>
                </div>
                <h2 className="text-lg sm:text-xl font-serif font-bold text-[#10233F]">
                  Log Telecall Remark â€¢ {selectedLeadForRemark.name}
                </h2>
                <div className="text-xs text-[#526174] flex items-center gap-2 font-mono">
                  <span>Contact: {selectedLeadForRemark.mobile}</span>
                  <span>â€¢</span>
                  {selectedLeadForRemark.isOverdue ? (
                    <span className="text-[#BA1A1A] font-bold">
                      {selectedLeadForRemark.overdueText || 'Overdue Follow-up'}
                    </span>
                  ) : (
                    <span>Slot: {selectedLeadForRemark.nextFollowupTime || 'Open'}</span>
                  )}
                </div>
              </div>
              <button
                type="button"
                onClick={() => setSelectedLeadForRemark(null)}
                className="flex h-8 w-8 items-center justify-center rounded-full text-slate-400 hover:bg-slate-200 hover:text-[#10233F] transition-colors"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Modal Body Form */}
            <div className="flex flex-col gap-4 p-5 overflow-y-auto">
              {/* Call Outcome Pills */}
              <div className="flex flex-col gap-1.5">
                <label className="text-[11px] font-bold uppercase tracking-wider text-[#526174]">
                  Call Outcome
                </label>
                <div className="flex flex-wrap gap-1.5">
                  {(
                    [
                      'Needs More Info',
                      'Needs More Info',
                      'Callback Requested',
                      'No Answer / Switched Off',
                      'Number Busy',
                      'Wrong Number',
                      'Not Interested',
                    ] as CallOutcome[]
                  ).map((outcome) => {
                    const isSelected = selectedOutcome === outcome;
                    return (
                      <button
                        key={outcome}
                        type="button"
                        onClick={() => {
                          setSelectedOutcome(outcome);
                          if (outcome === 'Not Interested' || outcome === 'Wrong Number') {
                            setModalStatus('Dead');
                          } else if (outcome.includes('Interested') && !outcome.includes('Not')) {
                            setModalStatus('Converted');
                          } else {
                            setModalStatus('Follow-up');
                          }
                        }}
                        className={`flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-semibold transition-all ${
                          isSelected
                            ? 'bg-[#89190E] text-white shadow-xs'
                            : 'bg-[#F8F9FB] border border-[#E5E9F0] text-[#526174] hover:bg-slate-100 hover:text-[#10233F]'
                        }`}
                      >
                        {isSelected && <Check className="w-3.5 h-3.5" />}
                        <span>{outcome}</span>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Call Remarks Textarea */}
              <div className="flex flex-col gap-1">
                <div className="flex items-center justify-between">
                  <label className="text-[11px] font-bold uppercase tracking-wider text-[#526174]">
                    Call Remarks &amp; Student Conversation Summary
                  </label>
                  <span className="text-[11px] text-[#765a24] font-medium">
                    Recorded under {currentStaff?.name || 'Reception Desk'}
                  </span>
                </div>
                <textarea
                  value={remarkText}
                  onChange={(e) => {
                    const val = e.target.value;
                    setRemarkText(val);
                    const lower = val.toLowerCase();
                    if (lower.includes('dead') || lower.includes('not interested') || lower.includes('drop') || lower.includes('cancel')) {
                      setModalStatus('Dead');
                    } else if (lower.includes('convert') || lower.includes('admitted') || lower.includes('admission') || lower.includes('enrolled') || lower.includes('joined')) {
                      setModalStatus('Converted');
                    } else if (lower.includes('follow') || lower.includes('callback') || lower.includes('call later')) {
                      setModalStatus('Follow-up');
                    }
                  }}
                  placeholder="Type conversation points, candidate queries, parent feedback..."
                  rows={4}
                  className="w-full rounded-xl bg-[#F8F9FB] border border-[#E5E9F0] p-3 text-xs sm:text-sm text-[#10233F] placeholder-[#526174]/70 focus:outline-none focus:bg-white focus:ring-2 focus:ring-[#89190E]/30 focus:border-[#89190E]"
                />
              </div>

              {/* Status & Next Follow-up Grid */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-1">
                {/* Update Lead Status Radio Group */}
                <div className="flex flex-col gap-1.5">
                  <label className="text-[11px] font-bold uppercase tracking-wider text-[#526174]">
                    Update Lead Status
                  </label>
                  <div className="grid grid-cols-2 gap-2">
                    <label
                      className={`flex items-center gap-2 rounded-xl p-2.5 cursor-pointer border transition-colors ${
                        modalStatus === 'New'
                          ? 'bg-slate-100 border-slate-400 font-bold text-slate-900'
                          : 'bg-[#F8F9FB] border-[#E5E9F0] text-[#526174] hover:bg-slate-50'
                      }`}
                    >
                      <input
                        type="radio"
                        name="modal_lead_status"
                        checked={modalStatus === 'New'}
                        onChange={() => setModalStatus('New')}
                        className="accent-slate-700"
                      />
                      <span className="text-xs">New / Open</span>
                    </label>

                    <label
                      className={`flex items-center gap-2 rounded-xl p-2.5 cursor-pointer border transition-colors ${
                        modalStatus === 'Follow-up'
                          ? 'bg-amber-100/70 border-amber-400 font-bold text-amber-950'
                          : 'bg-[#F8F9FB] border-[#E5E9F0] text-[#526174] hover:bg-slate-50'
                      }`}
                    >
                      <input
                        type="radio"
                        name="modal_lead_status"
                        checked={modalStatus === 'Follow-up'}
                        onChange={() => setModalStatus('Follow-up')}
                        className="accent-amber-600"
                      />
                      <span className="text-xs">Follow-up</span>
                    </label>

                    <label
                      className={`flex items-center gap-2 rounded-xl p-2.5 cursor-pointer border transition-colors ${
                        modalStatus === 'Converted'
                          ? 'bg-emerald-100/70 border-emerald-400 font-bold text-emerald-950'
                          : 'bg-[#F8F9FB] border-[#E5E9F0] text-[#526174] hover:bg-slate-50'
                      }`}
                    >
                      <input
                        type="radio"
                        name="modal_lead_status"
                        checked={modalStatus === 'Converted'}
                        onChange={() => setModalStatus('Converted')}
                        className="accent-emerald-600"
                      />
                      <span className="text-xs">Converted</span>
                    </label>

                    <label
                      className={`flex items-center gap-2 rounded-xl p-2.5 cursor-pointer border transition-colors ${
                        modalStatus === 'Dead'
                          ? 'bg-rose-100/70 border-rose-400 font-bold text-rose-950'
                          : 'bg-[#F8F9FB] border-[#E5E9F0] text-[#526174] hover:bg-slate-50'
                      }`}
                    >
                      <input
                        type="radio"
                        name="modal_lead_status"
                        checked={modalStatus === 'Dead'}
                        onChange={() => setModalStatus('Dead')}
                        className="accent-rose-600"
                      />
                      <span className="text-xs">Dead / Drop</span>
                    </label>
                  </div>
                </div>

                {/* Schedule Next Follow-up Slot */}
                <div className="flex flex-col gap-1.5">
                  <label className="text-[11px] font-bold uppercase tracking-wider text-[#526174]">
                    Next Follow-up Date &amp; Slot
                  </label>
                  <div className="flex items-center gap-2">
                    <input
                      type="date"
                      value={nextDate}
                      onChange={(e) => setNextDate(e.target.value)}
                      className="w-full h-9.5 px-3 rounded-xl bg-[#F8F9FB] border border-[#E5E9F0] text-xs text-[#10233F] focus:outline-none focus:ring-1 focus:ring-[#89190E]"
                    />
                    <input
                      type="text"
                      value={nextTime}
                      onChange={(e) => setNextTime(e.target.value)}
                      placeholder="11:30 AM"
                      className="w-full h-9.5 px-3 rounded-xl bg-[#F8F9FB] border border-[#E5E9F0] text-xs text-[#10233F] focus:outline-none focus:ring-1 focus:ring-[#89190E]"
                    />
                  </div>
                  <div className="mt-1 flex items-center gap-1.5 text-[11px] text-[#765a24] font-medium">
                    <Calendar className="w-3.5 h-3.5" />
                    <span>Auto-reminder notification triggers at Reception Desk</span>
                  </div>
                </div>
              </div>

              {/* Security & Ledger Notice */}
              <div className="flex items-start gap-2.5 rounded-xl bg-[#F8F9FB] border border-[#E5E9F0] p-3 text-xs text-[#526174]">
                <Shield className="w-4 h-4 text-[#765a24] shrink-0 mt-0.5" />
                <span>
                  Remarks are recorded into the MSI intake ledger with receptionist credentials and
                  timestamp. Once committed, remarks are preserved for audit trail.
                </span>
              </div>
            </div>

            {/* Modal Footer */}
            <div className="flex flex-wrap items-center justify-between gap-2.5 p-4 bg-[#F8F9FB] border-t border-[#E5E9F0]">
              <button
                type="button"
                onClick={() => setSelectedLeadForRemark(null)}
                className="rounded-xl px-4 py-2 text-xs font-semibold text-[#526174] hover:bg-slate-200 transition-colors"
              >
                Discard &amp; Cancel
              </button>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => handleSaveRemark(false)}
                  className="rounded-xl bg-white border border-[#E5E9F0] px-3.5 py-2 text-xs font-bold text-[#10233F] shadow-xs hover:bg-slate-50 transition-colors"
                >
                  Save Remark Only
                </button>
                <button
                  type="button"
                  onClick={() => handleSaveRemark(true)}
                  className="flex items-center gap-1.5 rounded-xl bg-[#89190E] hover:bg-[#660100] px-4 py-2 text-xs font-bold text-white shadow-sm transition-colors"
                >
                  <CheckCircle2 className="w-4 h-4" />
                  <span>Save &amp; Schedule Follow-up</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* MODAL 2: Interactive + Add New Lead Front Desk Modal                      */}
      {/* ========================================================================= */}
      {showAddLeadModal && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4 animate-in fade-in duration-200"
          onClick={() => setShowAddLeadModal(false)}
        >
          <div
            className="relative flex flex-col w-full max-w-lg rounded-2xl bg-white shadow-2xl overflow-hidden border border-[#EFC988] max-h-[92vh]"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Academic Gold Accent Strip */}
            <div className="h-1.5 w-full bg-linear-to-r from-[#765a24] via-[#EFC988] to-[#765a24]"></div>

            {/* Modal Header */}
            <div className="flex items-start justify-between p-5 bg-[#F8F9FB] border-b border-[#E5E9F0]">
              <div>
                <div className="flex items-center gap-2 text-[11px] font-bold uppercase tracking-wider text-[#89190E]">
                  <span>Front Desk Intake</span>
                  <span>â€¢</span>
                  <span>Reception Station</span>
                </div>
                <h2 className="text-xl font-serif font-bold text-[#10233F] mt-0.5">
                  Capture New Lead Enquiry
                </h2>
                <p className="text-xs text-[#526174]">
                  Register candidate contact, target law course, and initial enquiry notes.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setShowAddLeadModal(false)}
                className="flex h-8 w-8 items-center justify-center rounded-full text-slate-400 hover:bg-slate-200 hover:text-[#10233F] transition-colors"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Modal Body Form */}
            <form onSubmit={handleAddLeadSubmit} className="flex flex-col gap-4 p-5 overflow-y-auto">
              {addLeadError && (
                <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs font-semibold flex items-center gap-2">
                  <AlertCircle className="w-4 h-4 shrink-0" />
                  <span>{addLeadError}</span>
                </div>
              )}

              {/* Prospect Full Name */}
              <div className="flex flex-col gap-1">
                <label className="text-xs font-bold text-[#10233F]">
                  Candidate Full Name <span className="text-[#89190E]">*</span>
                </label>
                <input
                  type="text"
                  required
                  value={newLeadName}
                  onChange={(e) => setNewLeadName(e.target.value)}
                  placeholder="e.g. Ananya Sharma"
                  className="h-10 px-3.5 rounded-xl bg-[#F8F9FB] border border-[#E5E9F0] text-xs text-[#10233F] focus:outline-none focus:bg-white focus:ring-2 focus:ring-[#89190E]/30 focus:border-[#89190E]"
                />
              </div>

              {/* Mobile & Location Grid */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="flex flex-col gap-1">
                  <label className="text-xs font-bold text-[#10233F]">
                    Mobile Number <span className="text-[#89190E]">*</span>
                  </label>
                  <div className="relative">
                    <span className="absolute left-3 top-1/2 -translate-y-1/2 font-mono text-xs text-[#526174]">
                      +91
                    </span>
                    <input
                      type="tel"
                      required
                      maxLength={10}
                      value={newLeadMobile}
                      onChange={(e) => setNewLeadMobile(e.target.value.replace(/\D/g, ''))}
                      placeholder="9876543210"
                      className="w-full h-10 pl-11 pr-3 rounded-xl bg-[#F8F9FB] border border-[#E5E9F0] text-xs font-mono text-[#10233F] focus:outline-none focus:bg-white focus:ring-2 focus:ring-[#89190E]/30 focus:border-[#89190E]"
                    />
                  </div>
                </div>

                <div className="flex flex-col gap-1">
                  <label className="text-xs font-bold text-[#10233F]">City / Sector / Area</label>
                  <input
                    type="text"
                    value={newLeadLocation}
                    onChange={(e) => setNewLeadLocation(e.target.value)}
                    placeholder="e.g. Sector 15, Chandigarh"
                    className="h-10 px-3.5 rounded-xl bg-[#F8F9FB] border border-[#E5E9F0] text-xs text-[#10233F] focus:outline-none focus:bg-white focus:ring-2 focus:ring-[#89190E]/30 focus:border-[#89190E]"
                  />
                </div>
              </div>

              {/* Course & Source Grid */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="flex flex-col gap-1">
                  <label className="text-xs font-bold text-[#10233F]">Target Course</label>
                  <select
                    value={newLeadCourse}
                    onChange={(e) => setNewLeadCourse(e.target.value)}
                    className="h-10 px-3 rounded-xl bg-[#F8F9FB] border border-[#E5E9F0] text-xs text-[#10233F] focus:outline-none focus:ring-1 focus:ring-[#89190E]"
                  >
                    {COURSES_LIST.filter((c) => c !== 'All Courses').map((c) => (
                      <option key={c} value={c}>
                        {c}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="flex flex-col gap-1">
                  <label className="text-xs font-bold text-[#10233F]">Enquiry Source</label>
                  <select
                    value={newLeadSource}
                    onChange={(e) => setNewLeadSource(e.target.value as LeadSource)}
                    className="h-10 px-3 rounded-xl bg-[#F8F9FB] border border-[#E5E9F0] text-xs text-[#10233F] focus:outline-none focus:ring-1 focus:ring-[#89190E]"
                  >
                    <option value="Walk-in Desk">Walk-in Desk</option>
                    <option value="Phone Enquiry">Phone Enquiry</option>
                    <option value="Website Enquiry">Website Enquiry</option>
                    <option value="Alumni Referral">Alumni Referral</option>
                    <option value="Super Admin (#2410)">Super Admin (#2410)</option>
                  </select>
                </div>
              </div>

              {/* Notes */}
              <div className="flex flex-col gap-1">
                <label className="text-xs font-bold text-[#10233F]">
                  Initial Inquiry Remarks / Student Interest
                </label>
                <textarea
                  value={newLeadNotes}
                  onChange={(e) => setNewLeadNotes(e.target.value)}
                  placeholder="e.g. Walked in for 2-year classroom course. Parents requested demo lecture schedule."
                  rows={3}
                  className="w-full rounded-xl bg-[#F8F9FB] border border-[#E5E9F0] p-3 text-xs text-[#10233F] placeholder-[#526174]/70 focus:outline-none focus:bg-white focus:ring-2 focus:ring-[#89190E]/30 focus:border-[#89190E]"
                />
              </div>

              {/* Footer Buttons */}
              <div className="flex items-center justify-end gap-2 pt-2 border-t border-[#E5E9F0]">
                <button
                  type="button"
                  onClick={() => setShowAddLeadModal(false)}
                  className="rounded-xl px-4 py-2 text-xs font-semibold text-[#526174] hover:bg-slate-200 transition-colors"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="flex items-center gap-1.5 rounded-xl bg-[#89190E] hover:bg-[#660100] px-5 py-2.5 text-xs font-bold text-white shadow-sm transition-colors"
                >
                  <CheckCircle2 className="w-4 h-4" />
                  <span>Register Lead</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* MODAL 3: Audit Trail & Historical Telecall Logs                          */}
      {/* ========================================================================= */}
      {auditLead && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4 animate-in fade-in duration-200"
          onClick={() => setAuditLead(null)}
        >
          <div
            className="relative flex flex-col w-full max-w-lg rounded-2xl bg-white shadow-2xl overflow-hidden border border-[#EFC988] max-h-[85vh]"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Header */}
            <div className="flex items-start justify-between p-5 bg-[#F8F9FB] border-b border-[#E5E9F0]">
              <div>
                <div className="flex items-center gap-2">
                  <span className="font-mono text-xs font-bold text-[#89190E] bg-[#FFF3DD] border border-[#EFC988] px-2 py-0.5 rounded-md">
                    {auditLead.id}
                  </span>
                  <span className="text-xs text-[#526174]">â€¢ Intake Audit Trail</span>
                </div>
                <h3 className="text-lg font-serif font-bold text-[#10233F] mt-1">
                  Telecall History: {auditLead.name}
                </h3>
                <span className="text-xs font-mono text-[#526174]">{auditLead.mobile}</span>
              </div>
              <button
                type="button"
                onClick={() => setAuditLead(null)}
                className="flex h-8 w-8 items-center justify-center rounded-full text-slate-400 hover:bg-slate-200 hover:text-[#10233F]"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* History Timeline */}
            <div className="p-5 overflow-y-auto space-y-4">
              {auditLead.remarksHistory && auditLead.remarksHistory.length > 0 ? (
                auditLead.remarksHistory.map((rem, i) => (
                  <div key={rem.id || i} className="flex items-start gap-3 relative pb-3">
                    <span className="flex h-6 w-6 items-center justify-center rounded-full bg-[#FFF3DD] border border-[#EFC988] text-[#89190E] text-xs font-bold shrink-0 mt-0.5">
                      {i + 1}
                    </span>
                    <div className="flex-1 bg-[#F8F9FB] border border-[#E5E9F0] rounded-xl p-3 text-xs space-y-1">
                      <div className="flex items-center justify-between">
                        <span className="font-bold text-[#10233F]">{rem.outcome}</span>
                        <span className="text-[10px] text-[#526174] font-mono">{rem.timestamp}</span>
                      </div>
                      <p className="text-[#526174]">{rem.text}</p>
                      <div className="flex items-center justify-between text-[10px] text-[#765a24] pt-1">
                        <span>Staff: {rem.author}</span>
                        {rem.nextFollowupTime && (
                          <span className="font-mono">Next: {rem.nextFollowupTime}</span>
                        )}
                      </div>
                    </div>
                  </div>
                ))
              ) : (
                <div className="text-center py-8 text-[#526174] text-xs">
                  <p>No previous call history logged yet for this lead.</p>
                </div>
              )}
            </div>

            {/* Footer */}
            <div className="p-4 bg-[#F8F9FB] border-t border-[#E5E9F0] flex justify-end">
              <button
                type="button"
                onClick={() => setAuditLead(null)}
                className="rounded-xl px-4 py-2 text-xs font-semibold text-[#10233F] bg-white border border-[#E5E9F0] hover:bg-slate-50 transition-colors"
              >
                Close Trail
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
