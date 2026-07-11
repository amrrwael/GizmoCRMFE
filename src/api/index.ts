import api from './client'
import type {
  AuthResponse, UserDto, ContactDto, DealDto, KanbanBoardDto,
  ActivityDto, DashboardDto, PagedResult, TimelineItemDto,
  UserRole, DealStage, ActivityType, ActivityStatus,
  TelegramChatDto, TelegramMessageDto, GmailAccountDto, EmailMessageDto,
  CallLogDto, IntegrationStatusDto,
} from '../types'

// ── Auth ──────────────────────────────────────────────────────────────────────

export const authApi = {
  login: (email: string, password: string) =>
    api.post<AuthResponse>('/auth/login', { email, password }).then(r => r.data),

  register: (data: { email: string; password: string; firstName: string; lastName: string; role: UserRole }) =>
    api.post<UserDto>('/auth/register', data).then(r => r.data),

  refresh: (accessToken: string, refreshToken: string) =>
    api.post<AuthResponse>('/auth/refresh', { accessToken, refreshToken }).then(r => r.data),

  logout: () => api.post('/auth/logout'),
}

// ── Users ─────────────────────────────────────────────────────────────────────

export const usersApi = {
  getAll: () => api.get<UserDto[]>('/users').then(r => r.data),
  getMe: () => api.get<UserDto>('/users/me').then(r => r.data),
  getById: (id: string) => api.get<UserDto>(`/users/${id}`).then(r => r.data),
  updateProfile: (id: string, firstName: string, lastName: string) =>
    api.put<UserDto>(`/users/${id}`, { firstName, lastName }).then(r => r.data),
  changeRole: (id: string, newRole: UserRole) =>
    api.patch<UserDto>(`/users/${id}/role`, { newRole }).then(r => r.data),
  deactivate: (id: string) => api.delete(`/users/${id}`),
  activate: (id: string) => api.patch(`/users/${id}/activate`),
}

// ── Contacts ──────────────────────────────────────────────────────────────────

export const contactsApi = {
  getAll: (params?: { page?: number; pageSize?: number; search?: string; tag?: string }) =>
    api.get<PagedResult<ContactDto>>('/contacts', { params }).then(r => r.data),

  getById: (id: string) => api.get<ContactDto>(`/contacts/${id}`).then(r => r.data),

  getTimeline: (id: string, params?: { page?: number; pageSize?: number }) =>
    api.get<PagedResult<TimelineItemDto>>(`/contacts/${id}/timeline`, { params }).then(r => r.data),

  create: (data: {
    firstName: string; lastName: string; email: string;
    phone?: string; company?: string; position?: string;
    notes?: string; tags?: string[];
  }) => api.post<ContactDto>('/contacts', data).then(r => r.data),

  update: (id: string, data: {
    firstName: string; lastName: string; email: string;
    phone?: string; company?: string; position?: string;
    notes?: string; tags?: string[];
  }) => api.put<ContactDto>(`/contacts/${id}`, data).then(r => r.data),

  assign: (id: string, assignedToId: string | null) =>
    api.patch<ContactDto>(`/contacts/${id}/assign`, { assignedToId }).then(r => r.data),

  delete: (id: string) => api.delete(`/contacts/${id}`),
}

// ── Deals ─────────────────────────────────────────────────────────────────────

export const dealsApi = {
  getAll: (params?: { page?: number; pageSize?: number; stage?: DealStage; ownerId?: string; search?: string }) =>
    api.get<PagedResult<DealDto>>('/deals', { params }).then(r => r.data),

  getKanban: () => api.get<KanbanBoardDto>('/deals/kanban').then(r => r.data),

  getById: (id: string) => api.get<DealDto>(`/deals/${id}`).then(r => r.data),

  create: (data: {
    title: string; value: number; contactId: string;
    ownerId?: string; expectedCloseDate?: string; description?: string;
  }) => api.post<DealDto>('/deals', data).then(r => r.data),

  update: (id: string, data: {
    title: string; value: number; expectedCloseDate?: string; description?: string;
  }) => api.put<DealDto>(`/deals/${id}`, data).then(r => r.data),

  moveStage: (id: string, stage: DealStage, lostReason?: string) =>
    api.patch<DealDto>(`/deals/${id}/stage`, { stage, lostReason }).then(r => r.data),

  reassign: (id: string, newOwnerId: string) =>
    api.patch<DealDto>(`/deals/${id}/owner`, { newOwnerId }).then(r => r.data),

  delete: (id: string) => api.delete(`/deals/${id}`),
}

// ── Activities ────────────────────────────────────────────────────────────────

export const activitiesApi = {
  getAll: (params?: {
    page?: number; pageSize?: number; assignedToId?: string;
    contactId?: string; dealId?: string; status?: ActivityStatus; onlyOverdue?: boolean;
  }) => api.get<PagedResult<ActivityDto>>('/activities', { params }).then(r => r.data),

  getOverdue: () => api.get<ActivityDto[]>('/activities/overdue').then(r => r.data),

  getById: (id: string) => api.get<ActivityDto>(`/activities/${id}`).then(r => r.data),

  create: (data: {
    type: ActivityType; title: string; description?: string;
    dueDate?: string; assignedToId?: string; contactId?: string;
    dealId?: string; reminderAt?: string;
  }) => api.post<ActivityDto>('/activities', data).then(r => r.data),

  update: (id: string, data: {
    title: string; description?: string; dueDate?: string;
    durationMinutes?: number; reminderAt?: string;
  }) => api.put<ActivityDto>(`/activities/${id}`, data).then(r => r.data),

  complete: (id: string, outcome?: string) =>
    api.patch<ActivityDto>(`/activities/${id}/complete`, { outcome }).then(r => r.data),

  cancel: (id: string) =>
    api.patch<ActivityDto>(`/activities/${id}/cancel`).then(r => r.data),

  delete: (id: string) => api.delete(`/activities/${id}`),
}

// ── Dashboard ─────────────────────────────────────────────────────────────────

export const dashboardApi = {
  get: () => api.get<DashboardDto>('/dashboard').then(r => r.data),
}

// ── Settings / Integrations ─────────────────────────────────────────────────

export const settingsApi = {
  getStatus: () => api.get<IntegrationStatusDto>('/settings/integrations/status').then(r => r.data),

  getCategory: (category: string) =>
    api.get<Record<string, string | null>>(`/settings/integrations/${category}`).then(r => r.data),

  save: (category: string, values: Record<string, string>) =>
    api.post('/settings/integrations', { category, values }).then(r => r.data),

  remove: (category: string, key: string) =>
    api.delete(`/settings/integrations/${category}/${key}`),
}

// ── Telegram ──────────────────────────────────────────────────────────────────

export const telegramApi = {
  getChats: () => api.get<TelegramChatDto[]>('/telegram/chats').then(r => r.data),

  getChatByContact: (contactId: string) =>
    api.get<TelegramChatDto>(`/telegram/chats/${contactId}`).then(r => r.data),

  getMessages: (contactId: string, page = 1, pageSize = 50) =>
    api.get<TelegramMessageDto[]>(`/telegram/messages/${contactId}`, { params: { page, pageSize } }).then(r => r.data),

  send: (contactId: string, message: string) =>
    api.post('/telegram/send', { contactId, message }).then(r => r.data),

  markRead: (messageId: string) => api.post(`/telegram/mark-read/${messageId}`),

  getUnreadCount: () => api.get<{ count: number }>('/telegram/unread-count').then(r => r.data),

  connect: (contactId: string, telegramUserId: string) =>
    api.post('/telegram/connect', { contactId, telegramUserId }).then(r => r.data),

  isConnected: (contactId: string) =>
    api.get<{ isConnected: boolean }>(`/telegram/is-connected/${contactId}`).then(r => r.data),

  setWebhook: (webhookUrl: string) =>
    api.post('/telegram/set-webhook', { webhookUrl }).then(r => r.data),
}

// ── Gmail ─────────────────────────────────────────────────────────────────────

export const gmailApi = {
  getConnectUrl: () => api.get<{ url: string }>('/gmail/connect-url').then(r => r.data),

  getAccounts: () => api.get<GmailAccountDto[]>('/gmail/accounts').then(r => r.data),

  disconnect: (accountId: string) => api.delete(`/gmail/accounts/${accountId}`),

  send: (data: { accountId: string; to: string; subject: string; body: string; contactId?: string; threadId?: string }) =>
    api.post('/gmail/send', data).then(r => r.data),

  sync: (accountId: string, maxResults = 25) =>
    api.post<EmailMessageDto[]>(`/gmail/accounts/${accountId}/sync`, null, { params: { maxResults } }).then(r => r.data),

  getMessages: (params?: { contactId?: string; page?: number; pageSize?: number }) =>
    api.get<EmailMessageDto[]>('/gmail/messages', { params }).then(r => r.data),

  getMessage: (id: string) => api.get<EmailMessageDto>(`/gmail/messages/${id}`).then(r => r.data),

  markRead: (id: string) => api.post(`/gmail/messages/${id}/read`),
}

// ── Calls ─────────────────────────────────────────────────────────────────────

export const callsApi = {
  isConfigured: () => api.get<{ configured: boolean }>('/calls/configured').then(r => r.data),

  getVoiceToken: () => api.get<{ token: string; identity: string }>('/calls/voice-token').then(r => r.data),

  clickToCall: (data: { contactId?: string; toNumber: string; agentPhoneNumber: string }) =>
    api.post<CallLogDto>('/calls/click-to-call', data).then(r => r.data),

  getHistory: (params?: { contactId?: string; page?: number; pageSize?: number }) =>
    api.get<CallLogDto[]>('/calls/history', { params }).then(r => r.data),
}
