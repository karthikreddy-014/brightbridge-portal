import { escapeHtml, formatClockTime, formatTimeAgo } from '../api.js';
import { icon } from '../icons.js';

function getThreads(state) {
  const { user } = state;
  const { students, users, messages, classes } = state.data;
  const map = new Map();

  if (user.role === 'parent') {
    const myStudents = students.filter(s => (user.childIds || []).includes(s.id));
    const teachers = users.filter(u => u.role === 'teacher');
    for (const stu of myStudents) {
      for (const tch of teachers) {
        const key = `${stu.id}::${tch.id}`;
        const threadMsgs = messages
          .filter(m => m.studentId === stu.id && m.teacherId === tch.id)
          .sort((a, b) => new Date(a.timestamp) - new Date(b.timestamp));
        const unread = threadMsgs.filter(m => m.senderRole !== 'parent' && !m.readByParent).length;
        const last = threadMsgs[threadMsgs.length - 1] || null;
        const cls = classes.find(c => c.id === stu.classId);
        map.set(key, {
          key,
          student: stu,
          teacher: tch,
          partnerName: tch.name,
          partnerInitials: tch.avatarInitials,
          partnerColor: tch.avatarColor,
          subtitle: `${stu.name} · ${cls ? cls.name : ''}`,
          messages: threadMsgs,
          unread,
          last
        });
      }
    }
  } else {
    // Teacher sees conversations for students in their classes
    const myStudents = students.filter(s => (user.classIds || []).includes(s.classId));
    // Always show Priya Sharma's children first, then others with messages or first few classmates
    for (const stu of myStudents) {
      const threadMsgs = messages
        .filter(m => m.studentId === stu.id && m.teacherId === user.id)
        .sort((a, b) => new Date(a.timestamp) - new Date(b.timestamp));
      const unread = threadMsgs.filter(m => m.senderRole !== 'teacher' && !m.readByTeacher).length;
      const last = threadMsgs[threadMsgs.length - 1] || null;
      const cls = classes.find(c => c.id === stu.classId);
      const key = `${stu.id}::${user.id}`;
      map.set(key, {
        key,
        student: stu,
        teacher: user,
        partnerName: stu.parentName,
        partnerInitials: (stu.parentName || 'P').split(' ').map(w => w[0]).join('').slice(0, 2).toUpperCase(),
        partnerColor: stu.avatarColor,
        subtitle: `Parent of ${stu.name} (${cls ? cls.name : ''})`,
        messages: threadMsgs,
        unread,
        last
      });
    }
  }

  return Array.from(map.values()).sort((a, b) => {
    const tA = a.last ? new Date(a.last.timestamp).getTime() : 0;
    const tB = b.last ? new Date(b.last.timestamp).getTime() : 0;
    return tB - tA;
  });
}

export function getUnreadMessagesCount(state) {
  const { user } = state;
  if (!user) return 0;
  if (user.role === 'parent') {
    const childSet = new Set(user.childIds || []);
    return state.data.messages.filter(m => childSet.has(m.studentId) && m.senderRole !== 'parent' && !m.readByParent).length;
  }
  return state.data.messages.filter(m => m.teacherId === user.id && m.senderRole !== 'teacher' && !m.readByTeacher).length;
}

export function renderMessagesView(state) {
  const threads = getThreads(state);
  if (threads.length === 0) {
    return `<div class="card"><div class="empty-state">No conversations available yet.</div></div>`;
  }

  let active = threads.find(t => t.key === state.activeThreadKey) || threads[0];
  state.activeThreadKey = active.key;

  const isTeacher = state.user.role === 'teacher';
  const templates = isTeacher
    ? [
        'Great progress this week! Keep it up.',
        'Could we schedule a quick 15-min check-in after school?',
        'Friendly reminder about the upcoming homework due date.'
      ]
    : [
        'Thank you for the update! We will review this at home.',
        'Could you share extra practice tips for this topic?',
        'When is a good time for a brief call this week?'
      ];

  const subjectTags = ['General', 'Mathematics', 'Science', 'English Literature', 'Social Studies', 'Computer Science', 'Attendance'];

  return `
    <div class="messages-layout">
      <aside class="thread-list" aria-label="Conversations">
        <div class="thread-list-header">
          ${isTeacher ? 'Parent Conversations' : 'Teachers'} (${threads.length})
        </div>
        ${threads.map(t => `
          <button type="button" class="thread-item ${t.key === active.key ? 'active' : ''}"
            data-action="select-thread" data-thread-key="${escapeHtml(t.key)}"
            data-student-id="${escapeHtml(t.student.id)}" data-teacher-id="${escapeHtml(t.teacher.id)}">
            <span class="avatar" style="background:${escapeHtml(t.partnerColor)}">${escapeHtml(t.partnerInitials)}</span>
            <span class="thread-body-preview">
              <strong>
                <span>${escapeHtml(t.partnerName)}</span>
                ${t.unread > 0 ? `<span class="badge badge-rose">${t.unread}</span>` : `<span style="font-size:0.7rem;color:var(--ink-muted);font-weight:500">${t.last ? formatTimeAgo(t.last.timestamp) : ''}</span>`}
              </strong>
              <span class="thread-sub">${escapeHtml(t.subtitle)}</span>
              <p>${t.last ? escapeHtml(t.last.body) : 'Start a conversation…'}</p>
            </span>
          </button>
        `).join('')}
      </aside>

      <section class="chat-pane" aria-label="Message thread">
        <div class="chat-header">
          <div style="display:flex;align-items:center;gap:12px">
            <span class="avatar" style="background:${escapeHtml(active.partnerColor)}">${escapeHtml(active.partnerInitials)}</span>
            <div>
              <strong style="display:block;font-size:0.96rem">${escapeHtml(active.partnerName)}</strong>
              <span style="font-size:0.78rem;color:var(--ink-muted)">${escapeHtml(active.subtitle)}</span>
            </div>
          </div>
          <div style="display:flex;align-items:center;gap:8px">
            <label for="msg-tag-select" class="sr-only">Topic tag</label>
            <select id="msg-tag-select" class="context-select" style="font-size:0.78rem;padding:5px 9px">
              ${subjectTags.map(tag => `<option value="${escapeHtml(tag)}" ${state.messageTag === tag ? 'selected' : ''}>${escapeHtml(tag)}</option>`).join('')}
            </select>
          </div>
        </div>

        <div class="chat-messages" id="chat-messages-scroll">
          ${active.messages.length === 0 ? `
            <div class="empty-state" style="margin:auto">
              ${icon('message', 'icon-lg')}
              <p style="margin-top:8px">No messages yet. Send a quick note to ${escapeHtml(active.partnerName)} below.</p>
            </div>
          ` : active.messages.map(m => {
            const mine = m.senderRole === state.user.role;
            return `
              <div class="msg-bubble ${mine ? 'outgoing' : 'incoming'}">
                <div>${escapeHtml(m.body)}</div>
                <div class="msg-meta">
                  <span>${escapeHtml(m.tag || 'General')}</span>
                  <span>·</span>
                  <span>${formatClockTime(m.timestamp)}</span>
                  ${mine ? `<span>· ${(isTeacher ? m.readByParent : m.readByTeacher) ? 'Read' : 'Sent'}</span>` : ''}
                </div>
              </div>
            `;
          }).join('')}
        </div>

        <div class="chat-templates">
          ${templates.map(tpl => `
            <button type="button" class="template-chip" data-action="insert-template" data-template="${escapeHtml(tpl)}">${escapeHtml(tpl)}</button>
          `).join('')}
        </div>

        <form class="chat-composer" data-form="send-message"
          data-student-id="${escapeHtml(active.student.id)}"
          data-parent-id="${escapeHtml(active.student.parentId || 'par-1')}"
          data-teacher-id="${escapeHtml(active.teacher.id)}">
          <textarea id="msg-input" name="body" rows="1" placeholder="Write a message regarding ${escapeHtml(active.student.name)}…" required></textarea>
          <button type="submit" class="btn btn-primary">
            ${icon('send', 'icon-sm')} Send
          </button>
        </form>
      </section>
    </div>
  `;
}
