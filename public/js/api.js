// API client, SSE real-time stream, and safe formatting utilities

export function escapeHtml(value) {
  return String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

export function formatShortDate(dateStr) {
  if (!dateStr) return '—';
  const parts = dateStr.split('-').map(Number);
  if (parts.length !== 3) return dateStr;
  const d = new Date(Date.UTC(parts[0], parts[1] - 1, parts[2]));
  return d.toLocaleDateString('en-US', { month: 'short', day: 'numeric', timeZone: 'UTC' });
}

export function formatFullDate(dateStr) {
  if (!dateStr) return '—';
  const parts = dateStr.split('-').map(Number);
  if (parts.length !== 3) return dateStr;
  const d = new Date(Date.UTC(parts[0], parts[1] - 1, parts[2]));
  return d.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric', timeZone: 'UTC' });
}

export function formatTimeAgo(isoStr, refDateStr = '2026-12-21T23:30:00Z') {
  if (!isoStr) return '';
  const ts = new Date(isoStr).getTime();
  const now = Math.max(Date.now(), new Date(refDateStr).getTime());
  const diffSec = Math.floor((now - ts) / 1000);
  if (diffSec < 60) return 'Just now';
  if (diffSec < 3600) return `${Math.floor(diffSec / 60)}m ago`;
  if (diffSec < 86400) return `${Math.floor(diffSec / 3600)}h ago`;
  const days = Math.floor(diffSec / 86400);
  if (days < 7) return `${days}d ago`;
  return new Date(isoStr).toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
}

export function formatClockTime(isoStr) {
  if (!isoStr) return '';
  return new Date(isoStr).toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' });
}

export function pctToGrade(pct) {
  if (pct >= 92) return 'A+';
  if (pct >= 85) return 'A';
  if (pct >= 80) return 'A-';
  if (pct >= 75) return 'B+';
  if (pct >= 70) return 'B';
  if (pct >= 65) return 'C+';
  if (pct >= 60) return 'C';
  return 'D';
}

export function pctTone(pct) {
  if (pct >= 85) return 'teal';
  if (pct >= 75) return 'primary';
  if (pct >= 65) return 'amber';
  return 'rose';
}

async function request(path, options = {}) {
  const res = await fetch(path, {
    headers: { 'Content-Type': 'application/json', ...(options.headers || {}) },
    ...options
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(data.error || `Request failed (${res.status})`);
  }
  return data;
}

export const api = {
  login: (userId, password) => request('/api/login', {
    method: 'POST',
    body: JSON.stringify({ userId, password })
  }),
  createTeacher: payload => request('/api/teachers', { method: 'POST', body: JSON.stringify(payload) }),
  bootstrap: () => request('/api/bootstrap'),
  resetDemo: () => request('/api/reset-demo', { method: 'POST' }),
  createStudent: payload => request('/api/students', { method: 'POST', body: JSON.stringify(payload) }),
  updateStudent: (id, payload) => request(`/api/students/${encodeURIComponent(id)}`, { method: 'PUT', body: JSON.stringify(payload) }),
  deleteStudent: id => request(`/api/students/${encodeURIComponent(id)}`, { method: 'DELETE' }),
  createMark: payload => request('/api/marks', { method: 'POST', body: JSON.stringify(payload) }),
  updateMark: (id, payload) => request(`/api/marks/${encodeURIComponent(id)}`, { method: 'PUT', body: JSON.stringify(payload) }),
  deleteMark: id => request(`/api/marks/${encodeURIComponent(id)}`, { method: 'DELETE' }),
  saveAttendanceBatch: payload => request('/api/attendance/batch', { method: 'POST', body: JSON.stringify(payload) }),
  createHomework: payload => request('/api/homework', { method: 'POST', body: JSON.stringify(payload) }),
  deleteHomework: id => request(`/api/homework/${encodeURIComponent(id)}`, { method: 'DELETE' }),
  updateHomeworkSubmission: (id, studentId, status) =>
    request(`/api/homework/${encodeURIComponent(id)}/submission`, {
      method: 'PUT',
      body: JSON.stringify({ studentId, status })
    }),
  ackHomework: (id, studentId, acknowledged) =>
    request(`/api/homework/${encodeURIComponent(id)}/ack`, {
      method: 'PUT',
      body: JSON.stringify({ studentId, acknowledged })
    }),
  publishReport: payload => request('/api/reports', { method: 'POST', body: JSON.stringify(payload) }),
  sendMessage: payload => request('/api/messages', { method: 'POST', body: JSON.stringify(payload) }),
  markThreadRead: (studentId, teacherId, role) =>
    request('/api/messages/read', { method: 'POST', body: JSON.stringify({ studentId, teacherId, role }) }),
  markAllNotificationsRead: role =>
    request('/api/notifications/read-all', { method: 'POST', body: JSON.stringify({ role }) })
};

export function connectEvents(handlers, onStatus) {
  let es = null;
  let closed = false;

  function open() {
    if (closed) return;
    es = new EventSource('/api/events');
    es.addEventListener('connected', () => onStatus && onStatus(true));
    es.onerror = () => {
      onStatus && onStatus(false);
    };
    for (const [eventName, fn] of Object.entries(handlers)) {
      es.addEventListener(eventName, evt => {
        try {
          fn(JSON.parse(evt.data));
        } catch {
          fn({});
        }
      });
    }
  }

  open();
  return () => {
    closed = true;
    if (es) es.close();
  };
}
