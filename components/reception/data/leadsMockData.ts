export type LeadStatus = 'New' | 'Follow-up' | 'Converted' | 'Dead';

export type LeadSource =
  | 'Super Admin (#2410)'
  | 'Website Enquiry'
  | 'Website Form'
  | 'Walk-in Desk'
  | 'Walk-in (Counter)'
  | 'Google Ads'
  | 'Social Ads'
  | 'Phone Enquiry'
  | 'Alumni Referral';

export type CallOutcome =
  | 'Connected — Interested'
  | 'Needs More Info'
  | 'Callback Requested'
  | 'No Answer / Switched Off'
  | 'Number Busy'
  | 'Wrong Number'
  | 'Not Interested';

export interface RemarkEntry {
  id: string;
  outcome: CallOutcome;
  text: string;
  timestamp: string;
  author: string;
  leadStatus: LeadStatus;
  nextFollowupDate?: string;
  nextFollowupTime?: string;
}

export interface Lead {
  id: string;
  name: string;
  location: string;
  mobile: string;
  targetCourse: string;
  source: LeadSource;
  receivedDate: string;
  status: LeadStatus;
  latestRemark: string;
  fullRemark?: string;
  nextFollowupDate?: string;
  nextFollowupTime?: string;
  isOverdue?: boolean;
  overdueText?: string;
  dueText?: string;
  agent: string;
  assignedTo?: string;
  assignedReceptionistId?: string;
  assignedReceptionistName?: string;
  assignedReceptionistPhone?: string;
  assignedReceptionistEmail?: string;
  assignedAt?: string;
  assignedBy?: string;
  lastUpdatedBy?: string;
  lastUpdatedRole?: string;
  lastUpdatedAt?: string;
  receptionistActionNote?: string;
  remarksHistory: RemarkEntry[];
}

export const INITIAL_LEADS: Lead[] = [];

import { MSI_COURSE_MENU_OPTIONS } from '@/lib/constants';

export const COURSES_LIST = [
  'All Courses',
  ...MSI_COURSE_MENU_OPTIONS,
];

export const SOURCES_LIST = [
  'All Sources',
  'Super Admin (#2410)',
  'Website Enquiry',
  'Walk-in Desk',
  'Walk-in (Counter)',
  'Google Ads',
  'Social Ads',
  'Phone Enquiry',
  'Alumni Referral',
];

export const COUNSELORS_LIST = [
  'All Counselors',
  'My Leads (Harshit)',
  'Super Admin',
  'System / Unassigned',
];
