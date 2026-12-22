import { api, connectEvents, escapeHtml, formatTimeAgo } from './api.js';
import { icon } from './icons.js';
import { renderLoginView } from './views/login.js';
import { getUnreadMessagesCount, renderMessagesView } from './views/messages.js';
import {
  renderParentAttendance,
  renderParentDashboard,
  renderParentHomework,
  renderParentMarks,
  renderParentReports
} from './views/parent.js';
import {
  renderTeacherAttendance,
  renderTeacherDashboard,
  renderTeacherHomework,
  renderTeacherMarks,
  renderTeacherReports,
  renderTeacherStudents,
  renderTeachersView
} from './views/teacher.js';

const state = {
  data: null,
  user: null,
  view: 'dashboard',
  selectedStudentId: 'stu-1',
  selectedClassId: 'cls-8a',
  parentMarksSubject: 'all',
  teacherMarksSubject: 'all',
  teacherMarksStudent: 'all',
  parentHwFilter: 'all',
  selectedAttDate: null,
  selectedReportId: null,
  attendanceDate: '2026-12-21',
  attDraft: null,
  attDraftKey: null,
  studentSearch: '',
  expandedHwId: 'hw-1',
  activeThreadKey: null,
  messageTag: 'General',
  notifOpen: false,
  mobileMenuOpen: false,
  sseConnected: false,
  pendingLoginUserId: null,
  loginError: ''
};

const appEl = document.getElementById('app');
const modalRoot = document.getElementById('modal-root');
const toastRoot = document.getElementById('toast-root');

let disconnectEvents = null;

function showToast(title, message = '', tone = 'primary') {
  const el = document.createElement('div');
  el.className = `toast ${tone}`;
  el.innerHTML = `
    ${icon(tone === 'teal' ? 'checkCircle' : tone === 'rose' ? 'alert' : 'bell', 'icon-sm')}
    <div>
      <strong style="display:block;font-size:0.84rem">${escapeHtml(title)}</strong>
      ${message ? `<span style="opacity:0.9;font-size:0.79rem">${escapeHtml(message)}</span>` : ''}
    </div>
  `;
  toastRoot.appendChild(el);
  setTimeout(() => {
    el.style.opacity = '0';
    el.style.transform = 'translateY(8px)';
    el.style.transition = 'all 0.2s ease';
    setTimeout(() => el.remove(), 220);
  }, 4200);
}

function openModal(html, wide = false) {
  modalRoot.innerHTML = `
    <div class="modal-backdrop" data-modal-backdrop>
      <div class="modal-dialog ${wide ? 'wide' : ''}" role="dialog" aria-modal="true">
        ${html}
      </div>
    </div>
  `;
  const firstInput = modalRoot.querySelector('input, select, textarea');
  if (firstInput) firstInput.focus();
}

function closeModal() {
  modalRoot.innerHTML = '';
}

function getNavItems() {
  const unreadMsgs = getUnreadMessagesCount(state);
  if (state.user.role === 'parent') {
    const stu = state.data.students.find(s => s.id === state.selectedStudentId);
    const missingHw = stu
      ? state.data.homework.filter(h => h.classId === stu.classId && h.submissions && h.submissions[stu.id] === 'missing').length
      : 0;
    return [
      { id: 'dashboard', label: 'Overview', icon: 'dashboard' },
      { id: 'marks', label: 'Marks & Grades', icon: 'marks' },
      { id: 'attendance', label: 'Attendance', icon: 'calendar' },
      { id: 'homework', label: 'Homework', icon: 'homework', badge: missingHw || 0, badgeSoft: false },
      { id: 'reports', label: 'Reports', icon: 'report' },
      { id: 'messages', label: 'Messages', icon: 'message', badge: unreadMsgs || 0, badgeSoft: false }
    ];
  }
  return [
    { id: 'dashboard', label: 'Class Overview', icon: 'dashboard' },
    { id: 'students', label: 'Students', icon: 'users' },
    { id: 'teachers', label: 'Teachers', icon: 'users' },
    { id: 'marks', label: 'Manage Marks', icon: 'marks' },
    { id: 'attendance', label: 'Take Attendance', icon: 'calendar' },
    { id: 'homework', label: 'Homework Manager', icon: 'homework' },
    { id: 'reports', label: 'Performance Reports', icon: 'report' },
    { id: 'messages', label: 'Parent Messages', icon: 'message', badge: unreadMsgs || 0, badgeSoft: false }
  ];
}

function getViewMeta() {
  const labels = {
    parent: {
      dashboard: ['Academic Overview', 'Real-time progress & alerts'],
      marks: ['Marks & Grades', 'Assessment scores, class comparison & trends'],
      attendance: ['Attendance Record', 'Monthly calendar & teacher notes'],
      homework: ['Homework & Assignments', 'Track tasks & acknowledge updates'],
      reports: ['Performance Reports', 'Official term reports & action plans'],
      messages: ['Teacher Messages', 'Direct real-time parent-teacher chat']
    },
    teacher: {
      dashboard: ['Class Overview', 'Key stats & flagged students'],
      students: ['Student Directory', 'Add, edit, or manage enrolled students & guardians'],
      teachers: ['Teacher Directory', 'Add and manage teacher accounts'],
      marks: ['Manage Marks', 'Post & edit assessments with instant parent sync'],
      attendance: ['Take Attendance', 'Record daily roster & notify parents'],
      homework: ['Homework Manager', 'Assign tasks & track submissions'],
      reports: ['Performance Reports', 'Compose & publish term reports'],
      messages: ['Parent Messages', 'Direct real-time parent communication']
    }
  };
  return (labels[state.user.role] && labels[state.user.role][state.view]) || ['BrightBridge', ''];
}

function renderActiveView() {
  if (state.view === 'messages') return renderMessagesView(state);
  if (state.user.role === 'parent') {
    switch (state.view) {
      case 'marks': return renderParentMarks(state);
      case 'attendance': return renderParentAttendance(state);
      case 'homework': return renderParentHomework(state);
      case 'reports': return renderParentReports(state);
      default: return renderParentDashboard(state);
    }
  } else {
    switch (state.view) {
      case 'students': return renderTeacherStudents(state);
      case 'teachers': return renderTeachersView(state);
      case 'marks': return renderTeacherMarks(state);
      case 'attendance': return renderTeacherAttendance(state);
      case 'homework': return renderTeacherHomework(state);
      case 'reports': return renderTeacherReports(state);
      default: return renderTeacherDashboard(state);
    }
  }
}

function renderNotifPopover() {
  const list = state.data.notifications
    .filter(n => n.audienceRole === state.user.role)
    .slice(0, 12);
  return `
    <div class="notif-popover" role="region" aria-label="Notifications">
      <div class="notif-header">
        <strong style="font-size:0.9rem">Live Notifications</strong>
        <button type="button" class="btn-link" data-action="mark-all-read">Mark all read</button>
      </div>
      <div class="notif-list">
        ${list.length === 0 ? `<div class="empty-state">No notifications yet.</div>` :
          list.map(n => `
            <div class="notif-item ${n.read ? '' : 'unread'}">
              <span class="notif-icon" style="background:${n.category === 'marks' ? 'var(--primary-soft)' : n.category === 'attendance' ? 'var(--amber-soft)' : n.category === 'homework' ? 'var(--rose-soft)' : 'var(--teal-soft)'};color:${n.category === 'marks' ? 'var(--primary)' : n.category === 'attendance' ? 'var(--amber)' : n.category === 'homework' ? 'var(--rose)' : 'var(--teal)'}">
                ${icon(n.category === 'marks' ? 'marks' : n.category === 'attendance' ? 'calendar' : n.category === 'homework' ? 'homework' : n.category === 'report' ? 'report' : 'message', 'icon-sm')}
              </span>
              <div style="flex:1">
                <strong style="display:block;font-size:0.83rem">${escapeHtml(n.title)}</strong>
                <span style="color:var(--ink-secondary);font-size:0.8rem">${escapeHtml(n.message)}</span>
                <div class="activity-time">${formatTimeAgo(n.timestamp)}</div>
              </div>
            </div>
          `).join('')}
      </div>
    </div>
  `;
}

function renderApp() {
  if (!state.data) return;

  if (!state.user) {
    appEl.innerHTML = renderLoginView(state);
    return;
  }

  const navItems = getNavItems();
  const [pageTitle, pageSub] = getViewMeta();
  const unreadNotifs = state.data.notifications.filter(n => n.audienceRole === state.user.role && !n.read).length;

  appEl.innerHTML = `
    <div class="app-shell">
      <div class="sidebar-backdrop ${state.mobileMenuOpen ? 'open' : ''}" data-action="close-mobile-menu"></div>
      <aside class="sidebar ${state.mobileMenuOpen ? 'open' : ''}" aria-label="Main navigation">
        <div class="sidebar-header">
          <div class="brand-mark" style="font-size:1.05rem">
            <span class="brand-badge" style="width:32px;height:32px;border-radius:9px">${icon('brand', 'icon-sm')}</span>
            <span>BrightBridge</span>
          </div>
          <button type="button" class="icon-btn" style="display:${state.mobileMenuOpen ? 'inline-flex' : 'none'}" data-action="close-mobile-menu" aria-label="Close menu">${icon('close', 'icon-sm')}</button>
        </div>

        <div class="sidebar-role-pill">
          <span class="avatar" style="background:${escapeHtml(state.user.avatarColor)}">${escapeHtml(state.user.avatarInitials)}</span>
          <div class="sidebar-user-info">
            <strong>${escapeHtml(state.user.name)}</strong>
            <span>${state.user.role === 'parent' ? 'Parent Portal' : 'Teacher Portal'}</span>
          </div>
        </div>

        <nav class="sidebar-nav">
          <div class="nav-section-label">${state.user.role === 'parent' ? 'Student Progress' : 'Classroom Tools'}</div>
          ${navItems.map(item => `
            <button type="button" class="nav-item ${state.view === item.id ? 'active' : ''}"
              data-action="nav" data-view="${item.id}">
              ${icon(item.icon)}
              <span>${escapeHtml(item.label)}</span>
              ${item.badge > 0 ? `<span class="nav-badge ${item.badgeSoft ? 'soft' : ''}">${item.badge}</span>` : ''}
            </button>
          `).join('')}
        </nav>

        <div class="sidebar-footer">
          <button type="button" class="btn btn-outline btn-sm" style="width:100%;justify-content:flex-start" data-action="reset-demo">
            ${icon('refresh', 'icon-sm')} Reset Demo Data
          </button>
          <button type="button" class="btn btn-ghost btn-sm" style="width:100%;justify-content:flex-start" data-action="logout">
            ${icon('logout', 'icon-sm')} Switch Account
          </button>
        </div>
      </aside>

      <div class="main-wrap">
        <header class="topbar">
          <div class="topbar-left">
            <button type="button" class="mobile-menu-btn" data-action="open-mobile-menu" aria-label="Open navigation">
              ${icon('menu')}
            </button>
            <div class="page-title-block">
              <h1>${escapeHtml(pageTitle)}</h1>
              <span>${escapeHtml(pageSub)}</span>
            </div>
          </div>

          <div class="topbar-right">
            <div class="live-pill ${state.sseConnected ? '' : 'offline'}" title="${state.sseConnected ? 'Connected to real-time updates' : 'Reconnecting to live stream'}">
              <span class="live-dot"></span>
              <span class="live-label">${state.sseConnected ? 'Live Sync' : 'Reconnecting'}</span>
            </div>

            <div class="role-switcher" role="group" aria-label="Quick role switch">
              <button type="button" class="${state.user.role === 'parent' ? 'active' : ''}" data-action="quick-role" data-role="parent">Parent</button>
              <button type="button" class="${state.user.role === 'teacher' ? 'active' : ''}" data-action="quick-role" data-role="teacher">Teacher</button>
            </div>

            <div class="notif-anchor">
              <button type="button" class="icon-btn" data-action="toggle-notifs" aria-label="Notifications" aria-expanded="${state.notifOpen}">
                ${icon('bell')}
                ${unreadNotifs > 0 ? `<span class="notif-dot">${unreadNotifs > 9 ? '9+' : unreadNotifs}</span>` : ''}
              </button>
              ${state.notifOpen ? renderNotifPopover() : ''}
            </div>
          </div>
        </header>

        <main class="content">
          ${renderActiveView()}
        </main>
      </div>
    </div>
  `;

  if (state.view === 'messages') {
    const scrollBox = document.getElementById('chat-messages-scroll');
    if (scrollBox) scrollBox.scrollTop = scrollBox.scrollHeight;
  }
}

// --- Modals ---
function showStudentModal(existing = null) {
  const isEdit = Boolean(existing);
  const classId = isEdit ? existing.classId : state.selectedClassId;
  const cls = state.data.classes.find(c => c.id === classId);
  const suggestedRoll = !isEdit && cls
    ? `${cls.name.replace(/[^0-9A-Za-z]/g, '').slice(-2).toUpperCase()}-${String(state.data.students.filter(s => s.classId === classId).length + 1).padStart(2, '0')}`
    : '';

  openModal(`
    <form data-form="save-student" data-student-id="${isEdit ? escapeHtml(existing.id) : ''}">
      <div class="modal-header">
        <h3>${isEdit ? 'Edit Student Details' : 'Add New Student'}</h3>
        <button type="button" class="icon-btn" data-action="close-modal" aria-label="Close">${icon('close', 'icon-sm')}</button>
      </div>
      <div class="modal-body">
        <div class="form-grid">
          <div class="form-field full">
            <label for="stu-name">Full Name</label>
            <input id="stu-name" name="name" class="form-control" value="${isEdit ? escapeHtml(existing.name) : ''}" placeholder="e.g., Arjun Deshmukh" required />
          </div>
          <div class="form-field">
            <label for="stu-roll">Roll Number</label>
            <input id="stu-roll" name="rollNo" class="form-control" value="${isEdit ? escapeHtml(existing.rollNo) : escapeHtml(suggestedRoll)}" placeholder="e.g., 8A-07" required />
          </div>
          <div class="form-field">
            <label for="stu-class">Class</label>
            <select id="stu-class" name="classId" class="form-control" required>
              ${state.data.classes.map(c => `<option value="${escapeHtml(c.id)}" ${c.id === classId ? 'selected' : ''}>${escapeHtml(c.name)}</option>`).join('')}
            </select>
          </div>
          <div class="form-field">
            <label for="stu-dob">Date of Birth</label>
            <input id="stu-dob" name="dob" type="date" class="form-control" value="${isEdit ? escapeHtml(existing.dob || '') : ''}" />
          </div>
          <div class="form-field">
            <label for="stu-parent-name">Parent / Guardian Name</label>
            <input id="stu-parent-name" name="parentName" class="form-control" value="${isEdit ? escapeHtml(existing.parentName || '') : ''}" placeholder="e.g., Priya Sharma" required />
          </div>
          <div class="form-field">
            <label for="stu-parent-email">Parent Email</label>
            <input id="stu-parent-email" name="parentEmail" type="email" class="form-control" value="${isEdit ? escapeHtml(existing.parentEmail || '') : ''}" placeholder="parent@example.com" />
          </div>
          <div class="form-field">
            <label for="stu-parent-phone">Parent Phone</label>
            <input id="stu-parent-phone" name="parentPhone" type="tel" class="form-control" value="${isEdit ? escapeHtml(existing.parentPhone || '') : ''}" placeholder="+91 98200 00000" />
          </div>
        </div>
        ${!isEdit ? `<p style="margin:12px 0 0;font-size:0.79rem;color:var(--ink-muted)">Tip: Enter <code>priya.sharma@parent.brightbridge.edu</code> to link the student directly to the demo Parent Portal account.</p>` : ''}
      </div>
      <div class="modal-footer">
        <button type="button" class="btn btn-outline" data-action="close-modal">Cancel</button>
        <button type="submit" class="btn btn-primary">${isEdit ? 'Save Changes' : 'Add Student'}</button>
      </div>
    </form>
  `);
}

function showAddMarkModal() {
  const clsStudents = state.data.students.filter(s => s.classId === state.selectedClassId);
  openModal(`
    <form data-form="create-mark">
      <div class="modal-header">
        <h3>Add New Assessment Mark</h3>
        <button type="button" class="icon-btn" data-action="close-modal" aria-label="Close">${icon('close', 'icon-sm')}</button>
      </div>
      <div class="modal-body">
        <div class="form-grid">
          <div class="form-field">
            <label for="mk-student">Student</label>
            <select id="mk-student" name="studentId" class="form-control" required>
              ${clsStudents.map(s => `<option value="${escapeHtml(s.id)}">${escapeHtml(s.name)} (${escapeHtml(s.rollNo)})</option>`).join('')}
            </select>
          </div>
          <div class="form-field">
            <label for="mk-subject">Subject</label>
            <select id="mk-subject" name="subjectId" class="form-control" required>
              ${state.data.subjects.map(s => `<option value="${escapeHtml(s.id)}">${escapeHtml(s.name)}</option>`).join('')}
            </select>
          </div>
          <div class="form-field full">
            <label for="mk-assessment">Assessment Title</label>
            <input id="mk-assessment" name="assessment" class="form-control" placeholder="e.g., Unit Test 3: Algebraic Expressions" required />
          </div>
          <div class="form-field">
            <label for="mk-type">Type</label>
            <select id="mk-type" name="type" class="form-control">
              <option>Unit Test</option><option>Quiz</option><option>Exam</option><option>Lab</option><option>Assignment</option>
            </select>
          </div>
          <div class="form-field">
            <label for="mk-term">Term</label>
            <select id="mk-term" name="term" class="form-control">
              <option selected>Term 2</option><option>Term 1</option>
            </select>
          </div>
          <div class="form-field">
            <label for="mk-score">Score</label>
            <input id="mk-score" name="score" type="number" min="0" step="0.5" class="form-control" required placeholder="e.g., 42" />
          </div>
          <div class="form-field">
            <label for="mk-max">Max Marks</label>
            <input id="mk-max" name="maxScore" type="number" min="1" step="1" value="50" class="form-control" required />
          </div>
          <div class="form-field">
            <label for="mk-date">Date</label>
            <input id="mk-date" name="date" type="date" value="${escapeHtml(state.data.meta.currentDate)}" class="form-control" required />
          </div>
          <div class="form-field full">
            <label for="mk-remarks">Teacher Remarks (shown to parents)</label>
            <textarea id="mk-remarks" name="remarks" class="form-control" placeholder="Add constructive feedback or next steps…"></textarea>
          </div>
        </div>
      </div>
      <div class="modal-footer">
        <button type="button" class="btn btn-outline" data-action="close-modal">Cancel</button>
        <button type="submit" class="btn btn-primary">Save &amp; Notify Parent</button>
      </div>
    </form>
  `);
}

function showAddTeacherModal() {
  openModal(`
    <form data-form="create-teacher">
      <div class="modal-header">
        <h3>Add New Teacher</h3>
        <button type="button" class="icon-btn" data-action="close-modal" aria-label="Close">${icon('close', 'icon-sm')}</button>
      </div>
      <div class="modal-body">
        <div class="form-grid">
          <div class="form-field full">
            <label for="teacher-name">Full Name</label>
            <input id="teacher-name" name="name" class="form-control" placeholder="e.g., Anika Rao" required />
          </div>
          <div class="form-field">
            <label for="teacher-email">Email</label>
            <input id="teacher-email" name="email" type="email" class="form-control" placeholder="teacher@brightbridge.edu" required />
          </div>
          <div class="form-field">
            <label for="teacher-password">Password</label>
            <input id="teacher-password" name="password" type="password" class="form-control" minlength="8" required />
          </div>
          <div class="form-field full">
            <label for="teacher-title">Title / Subjects</label>
            <input id="teacher-title" name="title" class="form-control" placeholder="e.g., Grade 6A · English" />
          </div>
          <div class="form-field full">
            <label for="teacher-classes">Classes</label>
            <select id="teacher-classes" name="classIds" class="form-control" multiple>
              ${state.data.classes.map(c => `<option value="${escapeHtml(c.id)}">${escapeHtml(c.name)}</option>`).join('')}
            </select>
          </div>
        </div>
      </div>
      <div class="modal-footer">
        <button type="button" class="btn btn-outline" data-action="close-modal">Cancel</button>
        <button type="submit" class="btn btn-primary">Add Teacher</button>
      </div>
    </form>
  `);
}

function showAddHomeworkModal() {
  openModal(`
    <form data-form="create-hw">
      <div class="modal-header">
        <h3>Assign New Homework</h3>
        <button type="button" class="icon-btn" data-action="close-modal" aria-label="Close">${icon('close', 'icon-sm')}</button>
      </div>
      <div class="modal-body">
        <div class="form-grid">
          <div class="form-field">
            <label for="hw-class">Class</label>
            <select id="hw-class" name="classId" class="form-control" required>
              ${state.data.classes.map(c => `<option value="${escapeHtml(c.id)}" ${c.id === state.selectedClassId ? 'selected' : ''}>${escapeHtml(c.name)}</option>`).join('')}
            </select>
          </div>
          <div class="form-field">
            <label for="hw-subject">Subject</label>
            <select id="hw-subject" name="subjectId" class="form-control" required>
              ${state.data.subjects.map(s => `<option value="${escapeHtml(s.id)}">${escapeHtml(s.name)}</option>`).join('')}
            </select>
          </div>
          <div class="form-field full">
            <label for="hw-title">Homework Title</label>
            <input id="hw-title" name="title" class="form-control" placeholder="e.g., Practice Sheet #5: Linear Equations" required />
          </div>
          <div class="form-field">
            <label for="hw-due">Due Date</label>
            <input id="hw-due" name="dueDate" type="date" value="2026-12-26" class="form-control" required />
          </div>
          <div class="form-field">
            <label for="hw-priority">Priority</label>
            <select id="hw-priority" name="priority" class="form-control">
              <option value="medium" selected>Medium</option>
              <option value="high">High</option>
              <option value="low">Low</option>
            </select>
          </div>
          <div class="form-field full">
            <label for="hw-desc">Instructions</label>
            <textarea id="hw-desc" name="description" class="form-control" placeholder="Explain what students should complete and bring to class…" required></textarea>
          </div>
        </div>
      </div>
      <div class="modal-footer">
        <button type="button" class="btn btn-outline" data-action="close-modal">Cancel</button>
        <button type="submit" class="btn btn-primary">Assign &amp; Notify Parents</button>
      </div>
    </form>
  `);
}

function showNewReportModal(preselectStudentId) {
  const clsStudents = state.data.students.filter(s => s.classId === state.selectedClassId);
  const selectedId = preselectStudentId || (clsStudents[0] ? clsStudents[0].id : '');
  openModal(`
    <form data-form="create-report">
      <div class="modal-header">
        <h3>Compose Performance Report</h3>
        <button type="button" class="icon-btn" data-action="close-modal" aria-label="Close">${icon('close', 'icon-sm')}</button>
      </div>
      <div class="modal-body">
        <p style="margin:0 0 14px;font-size:0.84rem;color:var(--ink-secondary)">Subject grades and attendance percentages are automatically pulled from live records when published.</p>
        <div class="form-grid">
          <div class="form-field">
            <label for="rep-student">Student</label>
            <select id="rep-student" name="studentId" class="form-control" required>
              ${clsStudents.map(s => `<option value="${escapeHtml(s.id)}" ${s.id === selectedId ? 'selected' : ''}>${escapeHtml(s.name)}</option>`).join('')}
            </select>
          </div>
          <div class="form-field">
            <label for="rep-term">Report Term</label>
            <input id="rep-term" name="term" class="form-control" value="Term 2 Mid-Progress Report (2026–2027)" required />
          </div>
          <div class="form-field">
            <label for="rep-effort">Effort Rating</label>
            <select id="rep-effort" name="effortRating" class="form-control">
              <option>Excellent</option><option selected>Good</option><option>Satisfactory</option><option>Needs Focus</option>
            </select>
          </div>
          <div class="form-field">
            <label for="rep-conduct">Conduct Rating</label>
            <select id="rep-conduct" name="conductRating" class="form-control">
              <option selected>Excellent</option><option>Very Good</option><option>Good</option><option>Needs Guidance</option>
            </select>
          </div>
          <div class="form-field full">
            <label for="rep-strengths">Key Strengths (one per line)</label>
            <textarea id="rep-strengths" name="strengths" class="form-control" placeholder="Strong curiosity in Science labs&#10;Clear written communication"></textarea>
          </div>
          <div class="form-field full">
            <label for="rep-improvements">Areas for Improvement (one per line)</label>
            <textarea id="rep-improvements" name="improvements" class="form-control" placeholder="Review geometry proof steps&#10;Submit homework before deadline"></textarea>
          </div>
          <div class="form-field full">
            <label for="rep-plan">Recommended Action Plan</label>
            <input id="rep-plan" name="actionPlan" class="form-control" placeholder="e.g., 20 min daily practice + Thursday clinic" />
          </div>
          <div class="form-field full">
            <label for="rep-comment">Teacher’s Overall Comment</label>
            <textarea id="rep-comment" name="teacherComment" class="form-control" placeholder="Write a supportive summary for parents…" required></textarea>
          </div>
        </div>
      </div>
      <div class="modal-footer">
        <button type="button" class="btn btn-outline" data-action="close-modal">Cancel</button>
        <button type="submit" class="btn btn-primary">Publish to Parent Portal</button>
      </div>
    </form>
  `, true);
}

// --- Event Listeners ---
document.addEventListener('click', async evt => {
  if (evt.target.matches('[data-modal-backdrop]')) {
    closeModal();
    return;
  }

  // Close notif popover when clicking outside
  if (state.notifOpen && !evt.target.closest('.notif-anchor')) {
    state.notifOpen = false;
    renderApp();
  }

  const btn = evt.target.closest('[data-action]');
  if (!btn) return;
  const action = btn.dataset.action;

  try {
    if (action === 'select-login-user') {
      state.pendingLoginUserId = btn.dataset.userId;
      state.loginError = '';
      renderApp();
      return;
    }

    if (action === 'login-user') {
      const u = state.data.users.find(x => x.id === btn.dataset.userId);
      if (!u) return;
      state.user = u;
      state.view = 'dashboard';
      state.notifOpen = false;
      state.activeThreadKey = null;
      if (u.role === 'parent' && u.childIds && u.childIds.length) {
        state.selectedStudentId = u.childIds[0];
      }
      renderApp();
      return;
    }

    if (action === 'logout') {
      state.user = null;
      state.notifOpen = false;
      state.mobileMenuOpen = false;
      renderApp();
      return;
    }

    if (action === 'quick-role') {
      const targetRole = btn.dataset.role;
      const u = state.data.users.find(x => x.role === targetRole);
      if (!u) return;
      state.user = u;
      state.notifOpen = false;
      state.activeThreadKey = null;
      if (u.role === 'parent' && u.childIds && u.childIds.length) {
        state.selectedStudentId = u.childIds[0];
      }
      showToast(`Switched to ${u.name}`, `${targetRole === 'parent' ? 'Parent' : 'Teacher'} workspace active`, 'teal');
      renderApp();
      return;
    }

    if (action === 'nav') {
      state.view = btn.dataset.view;
      state.mobileMenuOpen = false;
      state.notifOpen = false;
      renderApp();
      return;
    }

    if (action === 'open-mobile-menu') { state.mobileMenuOpen = true; renderApp(); return; }
    if (action === 'close-mobile-menu') { state.mobileMenuOpen = false; renderApp(); return; }
    if (action === 'toggle-notifs') { state.notifOpen = !state.notifOpen; renderApp(); return; }
    if (action === 'close-modal') { closeModal(); return; }

    if (action === 'mark-all-read') {
      await api.markAllNotificationsRead(state.user.role);
      for (const n of state.data.notifications) {
        if (n.audienceRole === state.user.role) n.read = true;
      }
      renderApp();
      return;
    }

    if (action === 'select-student') {
      state.selectedStudentId = btn.dataset.studentId;
      state.selectedAttDate = null;
      state.selectedReportId = null;
      renderApp();
      return;
    }

    if (action === 'select-class') {
      state.selectedClassId = btn.dataset.classId;
      state.attDraft = null;
      state.selectedReportId = null;
      renderApp();
      return;
    }

    if (action === 'set-marks-subject') {
      state.parentMarksSubject = btn.dataset.subjectId;
      renderApp();
      return;
    }

    if (action === 'select-att-date') {
      state.selectedAttDate = btn.dataset.date;
      renderApp();
      return;
    }

    if (action === 'set-parent-hw-filter') {
      state.parentHwFilter = btn.dataset.filterValue;
      renderApp();
      return;
    }

    if (action === 'toggle-hw-ack') {
      const ack = btn.dataset.ack === 'true';
      const res = await api.ackHomework(btn.dataset.hwId, btn.dataset.studentId, ack);
      const hw = state.data.homework.find(h => h.id === btn.dataset.hwId);
      if (hw) hw.parentAck = res.homework.parentAck;
      showToast(ack ? 'Homework acknowledged' : 'Acknowledgement removed', '', 'teal');
      renderApp();
      return;
    }

    if (action === 'print-report') {
      window.print();
      return;
    }

    // Teacher actions
    if (action === 'open-add-student') { showStudentModal(null); return; }
    if (action === 'open-add-teacher') { showAddTeacherModal(); return; }
    if (action === 'open-edit-student') {
      const stu = state.data.students.find(s => s.id === btn.dataset.studentId);
      if (stu) showStudentModal(stu);
      return;
    }
    if (action === 'delete-student') {
      const id = btn.dataset.studentId;
      const name = btn.dataset.studentName || 'this student';
      if (!confirm(`Remove ${name} and their marks, attendance, and report records?`)) return;
      await api.deleteStudent(id);
      state.data.students = state.data.students.filter(s => s.id !== id);
      showToast('Student removed', `${name} was removed from the roster.`, 'primary');
      renderApp();
      return;
    }
    if (action === 'open-add-mark') { showAddMarkModal(); return; }
    if (action === 'open-add-hw') { showAddHomeworkModal(); return; }
    if (action === 'open-new-report') { showNewReportModal(btn.dataset.studentId); return; }

    if (action === 'save-mark') {
      const id = btn.dataset.markId;
      const scoreEl = document.querySelector(`[data-mark-score="${id}"]`);
      const remarkEl = document.querySelector(`[data-mark-remark="${id}"]`);
      const score = Number(scoreEl ? scoreEl.value : 0);
      const maxScore = Number(btn.dataset.max);
      if (score < 0 || score > maxScore || Number.isNaN(score)) {
        showToast('Invalid score', `Enter a value between 0 and ${maxScore}.`, 'rose');
        return;
      }
      const res = await api.updateMark(id, { score, maxScore, remarks: remarkEl ? remarkEl.value : '' });
      const idx = state.data.marks.findIndex(m => m.id === id);
      if (idx >= 0) state.data.marks[idx] = res.mark;
      showToast('Mark updated live', 'Parent notification sent.', 'teal');
      renderApp();
      return;
    }

    if (action === 'delete-mark') {
      const id = btn.dataset.markId;
      await api.deleteMark(id);
      state.data.marks = state.data.marks.filter(m => m.id !== id);
      showToast('Mark deleted', '', 'primary');
      renderApp();
      return;
    }

    if (action === 'set-att-status') {
      const sid = btn.dataset.studentId;
      const st = btn.dataset.status;
      if (!state.attDraft) state.attDraft = {};
      state.attDraft[sid] = { ...(state.attDraft[sid] || {}), status: st };
      renderApp();
      return;
    }

    if (action === 'mark-all-present') {
      const clsStudents = state.data.students.filter(s => s.classId === state.selectedClassId);
      state.attDraft = state.attDraft || {};
      for (const s of clsStudents) {
        state.attDraft[s.id] = { status: 'present', note: '' };
      }
      renderApp();
      return;
    }

    if (action === 'save-attendance') {
      const clsStudents = state.data.students.filter(s => s.classId === state.selectedClassId);
      const records = clsStudents.map(s => {
        const noteInput = document.querySelector(`[data-att-note="${s.id}"]`);
        return {
          studentId: s.id,
          status: (state.attDraft[s.id] && state.attDraft[s.id].status) || 'present',
          note: noteInput ? noteInput.value : (state.attDraft[s.id] ? state.attDraft[s.id].note : '')
        };
      });
      await api.saveAttendanceBatch({
        classId: state.selectedClassId,
        date: state.attendanceDate,
        records,
        teacherId: state.user.id
      });
      showToast('Attendance saved', 'Parents notified of absences & late arrivals.', 'teal');
      return;
    }

    if (action === 'toggle-expand-hw') {
      state.expandedHwId = state.expandedHwId === btn.dataset.hwId ? null : btn.dataset.hwId;
      renderApp();
      return;
    }

    if (action === 'delete-hw') {
      await api.deleteHomework(btn.dataset.hwId);
      state.data.homework = state.data.homework.filter(h => h.id !== btn.dataset.hwId);
      showToast('Homework removed', '', 'primary');
      renderApp();
      return;
    }

    if (action === 'message-student-parent') {
      state.view = 'messages';
      state.activeThreadKey = `${btn.dataset.studentId}::${state.user.id}`;
      await api.markThreadRead(btn.dataset.studentId, state.user.id, 'teacher');
      renderApp();
      return;
    }

    if (action === 'select-thread') {
      state.activeThreadKey = btn.dataset.threadKey;
      await api.markThreadRead(btn.dataset.studentId, btn.dataset.teacherId, state.user.role);
      // Update local read flags cleanly
      for (const m of state.data.messages) {
        if (m.studentId === btn.dataset.studentId && m.teacherId === btn.dataset.teacherId) {
          if (state.user.role === 'parent') m.readByParent = true;
          else m.readByTeacher = true;
        }
      }
      renderApp();
      return;
    }

    if (action === 'insert-template') {
      const input = document.getElementById('msg-input');
      if (input) {
        input.value = btn.dataset.template;
        input.focus();
      }
      return;
    }

    if (action === 'reset-demo') {
      const res = await api.resetDemo();
      state.data = res.store;
      state.attDraft = null;
      state.selectedReportId = null;
      showToast('Demo data reset', 'Fresh realistic academic records restored.', 'teal');
      renderApp();
      return;
    }
  } catch (err) {
    showToast('Action failed', err.message, 'rose');
  }
});

document.addEventListener('change', async evt => {
  const el = evt.target;
  if (el.id === 'msg-tag-select') {
    state.messageTag = el.value;
    return;
  }
  if (el.dataset.attNote) {
    state.attDraft = state.attDraft || {};
    state.attDraft[el.dataset.attNote] = {
      ...(state.attDraft[el.dataset.attNote] || { status: 'present' }),
      note: el.value
    };
    return;
  }
  if (el.dataset.filter === 'student-search') {
    state.studentSearch = el.value;
    renderApp();
    return;
  }
  if (el.dataset.filter === 'parent-marks-subject') {
    state.parentMarksSubject = el.value;
    renderApp();
    return;
  }
  if (el.dataset.filter === 'teacher-marks-subject') {
    state.teacherMarksSubject = el.value;
    renderApp();
    return;
  }
  if (el.dataset.filter === 'teacher-marks-student') {
    state.teacherMarksStudent = el.value;
    renderApp();
    return;
  }
  if (el.dataset.filter === 'attendance-date') {
    state.attendanceDate = el.value;
    state.attDraft = null;
    renderApp();
    return;
  }
  if (el.dataset.filter === 'select-report') {
    state.selectedReportId = el.value;
    renderApp();
    return;
  }
  if (el.dataset.actionChange === 'update-hw-sub') {
    try {
      const res = await api.updateHomeworkSubmission(el.dataset.hwId, el.dataset.studentId, el.value);
      const hw = state.data.homework.find(h => h.id === el.dataset.hwId);
      if (hw) hw.submissions = res.homework.submissions;
      showToast('Submission updated', `Marked ${el.value}. Parent notified.`, 'teal');
      renderApp();
    } catch (err) {
      showToast('Update failed', err.message, 'rose');
    }
  }
});

document.addEventListener('submit', async evt => {
  const form = evt.target.closest('form[data-form]');
  if (!form) return;
  evt.preventDefault();
  const kind = form.dataset.form;
  const fd = new FormData(form);

  try {
    if (kind === 'login') {
      const result = await api.login(form.dataset.userId, fd.get('password'));
      const u = state.data.users.find(x => x.id === result.user.id);
      if (!u) throw new Error('Account could not be loaded.');
      state.user = u;
      state.pendingLoginUserId = null;
      state.loginError = '';
      state.view = 'dashboard';
      if (u.role === 'parent' && u.childIds && u.childIds.length) {
        state.selectedStudentId = u.childIds[0];
      }
      renderApp();
      return;
    }

    if (kind === 'create-teacher') {
      const res = await api.createTeacher({
        name: fd.get('name'),
        email: fd.get('email'),
        password: fd.get('password'),
        title: fd.get('title'),
        classIds: fd.getAll('classIds')
      });
      state.data.users.push(res.user);
      closeModal();
      showToast('Teacher added', `${res.user.name} can now sign in.`, 'teal');
      renderApp();
      return;
    }

    if (kind === 'save-student') {
      const existingId = form.dataset.studentId;
      const payload = {
        name: fd.get('name'),
        rollNo: fd.get('rollNo'),
        classId: fd.get('classId'),
        dob: fd.get('dob'),
        parentName: fd.get('parentName'),
        parentEmail: fd.get('parentEmail'),
        parentPhone: fd.get('parentPhone')
      };
      if (existingId) {
        await api.updateStudent(existingId, payload);
        closeModal();
        showToast('Student updated', `${payload.name}'s details were saved.`, 'teal');
      } else {
        await api.createStudent(payload);
        state.selectedClassId = payload.classId;
        state.view = 'students';
        closeModal();
        showToast('Student added!', `${payload.name} is now enrolled across marks, attendance & homework.`, 'teal');
      }
      return;
    }

    if (kind === 'create-mark') {
      const score = Number(fd.get('score'));
      const maxScore = Number(fd.get('maxScore'));
      if (score < 0 || score > maxScore) {
        showToast('Invalid score', `Score must be between 0 and ${maxScore}.`, 'rose');
        return;
      }
      await api.createMark({
        studentId: fd.get('studentId'),
        subjectId: fd.get('subjectId'),
        assessment: fd.get('assessment'),
        type: fd.get('type'),
        term: fd.get('term'),
        score,
        maxScore,
        date: fd.get('date'),
        remarks: fd.get('remarks'),
        teacherId: state.user.id
      });
      closeModal();
      showToast('Assessment mark added', 'Synced live to parent dashboard.', 'teal');
      return;
    }

    if (kind === 'create-hw') {
      await api.createHomework({
        classId: fd.get('classId'),
        subjectId: fd.get('subjectId'),
        title: fd.get('title'),
        dueDate: fd.get('dueDate'),
        priority: fd.get('priority'),
        description: fd.get('description'),
        teacherId: state.user.id
      });
      closeModal();
      showToast('Homework assigned', 'Parents can now view & acknowledge it.', 'teal');
      return;
    }

    if (kind === 'create-report') {
      const strengths = String(fd.get('strengths') || '').split('\n').map(s => s.trim()).filter(Boolean);
      const improvements = String(fd.get('improvements') || '').split('\n').map(s => s.trim()).filter(Boolean);
      const res = await api.publishReport({
        studentId: fd.get('studentId'),
        term: fd.get('term'),
        effortRating: fd.get('effortRating'),
        conductRating: fd.get('conductRating'),
        strengths,
        improvements,
        actionPlan: fd.get('actionPlan'),
        teacherComment: fd.get('teacherComment'),
        teacherId: state.user.id
      });
      state.selectedReportId = res.report.id;
      state.view = 'reports';
      closeModal();
      showToast('Report published!', 'Now available in the Parent Portal.', 'teal');
      return;
    }

    if (kind === 'send-message') {
      const body = String(fd.get('body') || '').trim();
      if (!body) return;
      await api.sendMessage({
        studentId: form.dataset.studentId,
        parentId: form.dataset.parentId,
        teacherId: form.dataset.teacherId,
        senderId: state.user.id,
        senderRole: state.user.role,
        tag: state.messageTag,
        body
      });
      const input = document.getElementById('msg-input');
      if (input) input.value = '';
      return;
    }
  } catch (err) {
    if (kind === 'login') {
      state.loginError = err.message || 'Sign-in failed.';
      renderApp();
      return;
    }
    showToast('Could not save', err.message, 'rose');
  }
});

document.addEventListener('keydown', evt => {
  if (evt.key === 'Escape') {
    if (modalRoot.innerHTML) closeModal();
    else if (state.notifOpen) { state.notifOpen = false; renderApp(); }
  }
  if (evt.key === 'Enter' && !evt.shiftKey && evt.target.id === 'msg-input') {
    evt.preventDefault();
    const form = evt.target.closest('form');
    if (form) form.requestSubmit();
  }
});

// --- Real-time SSE sync ---
async function refreshData(toastInfo) {
  try {
    state.data = await api.bootstrap();
    if (toastInfo && state.user && toastInfo.audienceRole === state.user.role) {
      showToast(toastInfo.title, toastInfo.message, toastInfo.tone || 'primary');
    }
    renderApp();
  } catch (err) {
    console.error('Sync refresh error:', err);
  }
}

async function init() {
  try {
    state.data = await api.bootstrap();
    renderApp();

    if (disconnectEvents) disconnectEvents();
    disconnectEvents = connectEvents({
      'students:updated': payload => {
        const n = payload.notification;
        state.attDraft = null;
        refreshData(n ? { audienceRole: n.audienceRole, title: n.title, message: n.message, tone: 'teal' } : null);
      },
      'marks:updated': payload => {
        const n = payload.notification;
        refreshData(n ? { audienceRole: n.audienceRole, title: n.title, message: n.message, tone: 'primary' } : null);
      },
      'attendance:updated': payload => {
        const n = payload.notifications && payload.notifications[0];
        state.attDraft = null;
        refreshData(n ? { audienceRole: n.audienceRole, title: n.title, message: n.message, tone: 'teal' } : null);
      },
      'homework:updated': payload => {
        const n = payload.notification;
        refreshData(n ? { audienceRole: n.audienceRole, title: n.title, message: n.message, tone: 'primary' } : null);
      },
      'report:published': payload => {
        const n = payload.notification;
        refreshData(n ? { audienceRole: n.audienceRole, title: n.title, message: n.message, tone: 'teal' } : null);
      },
      'message:sent': payload => {
        const n = payload.notification;
        refreshData(n ? { audienceRole: n.audienceRole, title: n.title, message: n.message, tone: 'primary' } : null);
      },
      'messages:read': () => refreshData(null),
      'notifications:read': () => refreshData(null),
      'store:reset': () => refreshData(null)
    }, connected => {
      state.sseConnected = connected;
      const pill = document.querySelector('.live-pill');
      if (pill) {
        pill.classList.toggle('offline', !connected);
        const label = pill.querySelector('.live-label');
        if (label) label.textContent = connected ? 'Live Sync' : 'Reconnecting';
      }
    });
  } catch (err) {
    appEl.innerHTML = `
      <div class="boot-loader">
        <strong style="color:var(--rose)">Could not connect to BrightBridge server</strong>
        <p>${escapeHtml(err.message)}</p>
        <button type="button" class="btn btn-primary" onclick="location.reload()">Retry</button>
      </div>
    `;
  }
}

init();
