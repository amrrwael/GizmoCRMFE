// ── Enums (match C# backend exactly) ─────────────────────────────────────────

export enum UserRole { Admin = 1, Manager = 2, Sales = 3 }
export enum DealStage { Lead = 1, Qualified = 2, Proposal = 3, Negotiation = 4, Won = 5, Lost = 6 }
export enum ActivityType { Call = 1, Meeting = 2, Task = 3, Email = 4, Note = 5 }
export enum ActivityStatus { Pending = 1, InProgress = 2, Completed = 3, Cancelled = 4 }
export enum CallDirection { Outbound = 1, Inbound = 2 }
export enum CallStatus { Queued = 1, Ringing = 2, InProgress = 3, Completed = 4, Busy = 5, Failed = 6, NoAnswer = 7, Canceled = 8 }

// ── Auth ──────────────────────────────────────────────────────────────────────

export interface AuthResponse {
  accessToken: string
  refreshToken: string
  expiresAt: string
  user: UserDto
}

export interface UserDto {
  id: string
  email: string
  firstName: string
  lastName: string
  fullName: string
  role: UserRole
  isActive: boolean
  lastLoginAt: string | null
}

// ── Contacts ──────────────────────────────────────────────────────────────────

export interface ContactDto {
  id: string
  firstName: string
  lastName: string
  fullName: string
  email: string
  phone: string | null
  company: string | null
  position: string | null
  notes: string | null
  avatarUrl: string | null
  tags: string[]
  assignedToId: string | null
  assignedToName: string | null
  dealCount: number
  activityCount: number
  createdAt: string
  updatedAt: string | null
}

// ── Deals ─────────────────────────────────────────────────────────────────────

export interface DealDto {
  id: string
  title: string
  value: number
  stage: DealStage
  stageName: string
  probability: number
  ownerId: string
  ownerName: string
  contactId: string
  contactName: string
  expectedCloseDate: string | null
  description: string | null
  lostReason: string | null
  closedAt: string | null
  isOpen: boolean
  activityCount: number
  createdAt: string
  updatedAt: string | null
}

export interface KanbanColumnDto {
  stage: DealStage
  label: string
  deals: DealDto[]
  totalValue: number
  count: number
}

export interface KanbanBoardDto {
  lead: KanbanColumnDto
  qualified: KanbanColumnDto
  proposal: KanbanColumnDto
  negotiation: KanbanColumnDto
  won: KanbanColumnDto
  lost: KanbanColumnDto
}

// ── Activities ────────────────────────────────────────────────────────────────

export interface ActivityDto {
  id: string
  type: ActivityType
  typeName: string
  status: ActivityStatus
  statusName: string
  title: string
  description: string | null
  dueDate: string | null
  completedAt: string | null
  outcome: string | null
  durationMinutes: number | null
  assignedToId: string
  assignedToName: string
  contactId: string | null
  contactName: string | null
  dealId: string | null
  dealTitle: string | null
  hasReminder: boolean
  reminderAt: string | null
  isOverdue: boolean
  createdAt: string
  updatedAt: string | null
}

// ── Timeline ──────────────────────────────────────────────────────────────────

export interface TimelineItemDto {
  id: string
  itemType: 'Activity' | 'Deal'
  title: string
  description: string | null
  actorName: string | null
  timestamp: string
}

// ── Dashboard ─────────────────────────────────────────────────────────────────

export interface DashboardDto {
  summary: SummaryDto
  dealsByStage: StageCountDto[]
  topSalesReps: UserPerformanceDto[]
  recentActivities: RecentActivityDto[]
  upcomingActivities: UpcomingActivityDto[]
  totalPipelineValue: number
  wonRevenueThisMonth: number
  overdueActivitiesCount: number
}

export interface SummaryDto {
  totalContacts: number
  totalDeals: number
  openDeals: number
  totalActivities: number
  pendingActivities: number
}

export interface StageCountDto {
  stage: DealStage
  label: string
  count: number
  totalValue: number
}

export interface UserPerformanceDto {
  userId: string
  fullName: string
  totalDeals: number
  wonDeals: number
  wonValue: number
  winRate: number
}

export interface RecentActivityDto {
  id: string
  type: string
  title: string
  actorName: string
  timestamp: string
}

export interface UpcomingActivityDto {
  id: string
  title: string
  type: ActivityType
  dueDate: string
  assignedTo: string
  contactName: string | null
}

// ── Shared ────────────────────────────────────────────────────────────────────

export interface PagedResult<T> {
  items: T[]
  totalCount: number
  page: number
  pageSize: number
  totalPages: number
}

export interface ApiError {
  status: number
  title: string
  errors?: Record<string, string[]>
}

// ── Telegram ──────────────────────────────────────────────────────────────────

export interface TelegramChatDto {
  id: string
  contactId: string | null
  contact: ContactDto | null
  telegramChatId: string | null
  telegramUserId: string | null
  firstName: string | null
  lastName: string | null
  username: string | null
  isActive: boolean
  lastMessageAt: string | null
  unreadCount: number
  messages: TelegramMessageDto[]
}

export interface TelegramMessageDto {
  id: string
  contactId: string | null
  telegramChatId: string
  content: string
  isFromContact: boolean
  isRead: boolean
  createdAt: string
}

// ── Gmail ─────────────────────────────────────────────────────────────────────

export interface GmailAccountDto {
  id: string
  emailAddress: string
  isActive: boolean
  lastSyncedAt: string | null
}

export interface EmailMessageDto {
  id: string
  gmailAccountId: string
  contactId: string | null
  gmailMessageId: string | null
  gmailThreadId: string | null
  subject: string
  snippet: string
  bodyText: string
  fromAddress: string
  toAddress: string
  isFromContact: boolean
  isRead: boolean
  receivedAt: string
}

// ── Calls ─────────────────────────────────────────────────────────────────────

export interface CallLogDto {
  id: string
  contactId: string | null
  fromNumber: string
  toNumber: string
  direction: CallDirection
  status: CallStatus
  providerCallSid: string | null
  durationSeconds: number
  startedAt: string | null
  endedAt: string | null
  createdAt: string
}

// ── Integration settings ─────────────────────────────────────────────────────

export interface IntegrationStatusDto {
  telegram: boolean
  gmail: boolean
  calls: boolean
}
