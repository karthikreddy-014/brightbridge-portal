import { escapeHtml } from '../api.js';
import { icon } from '../icons.js';

export function renderLoginView(state) {
  const { users, students } = state.data;
  const parent = users.find(u => u.role === 'parent');
  const teachers = users.filter(u => u.role === 'teacher');
  const selectedUser = users.find(u => u.id === state.pendingLoginUserId);
  const parentChildren = parent
    ? students.filter(s => (parent.childIds || []).includes(s.id)).map(s => s.name).join(' & ')
    : '';

  return `
    <div class="login-shell">
      <section class="login-hero">
        <div class="brand-mark">
          <span class="brand-badge">${icon('brand', 'icon-lg')}</span>
          <span>BrightBridge Academy</span>
        </div>

        <div class="login-hero-copy">
          <div class="hero-eyebrow">${icon('spark', 'icon-sm')} Real-Time Academic Visibility</div>
          <h1>Every child’s progress, always within reach.</h1>
          <p>
            One centralized portal where teachers post marks, attendance, homework, and term reports—and parents get instant updates, actionable insights, and direct messaging to help their children thrive.
          </p>

          <div class="hero-highlights">
            <div class="hero-stat">
              <strong>Live Updates</strong>
              <span>Instant parent notifications when teachers update records</span>
            </div>
            <div class="hero-stat">
              <strong>Actionable Insights</strong>
              <span>Auto-flags weak subjects, absences &amp; overdue work</span>
            </div>
            <div class="hero-stat">
              <strong>Performance Reports</strong>
              <span>Structured term reports ready to review or print</span>
            </div>
            <div class="hero-stat">
              <strong>Direct Messaging</strong>
              <span>Real-time threaded chat between parents &amp; teachers</span>
            </div>
          </div>
        </div>

        <div class="login-hero-footer">
          ${icon('checkCircle', 'icon-sm')}
          <span>Academic Year ${escapeHtml(state.data.meta.academicYear)} · Live Sync Ready</span>
        </div>
      </section>

      <section class="login-panel">
        <div class="login-card">
          <h2>Choose a workspace</h2>
          <p>Select an account, then enter your password to continue.</p>

          <div class="role-choice-grid">
            ${parent ? `
              <button type="button" class="role-card ${state.pendingLoginUserId === parent.id ? 'selected' : ''}" data-action="select-login-user" data-user-id="${escapeHtml(parent.id)}">
                <span class="role-card-icon" style="background:${escapeHtml(parent.avatarColor)}">${escapeHtml(parent.avatarInitials)}</span>
                <span class="role-card-body">
                  <strong>${escapeHtml(parent.name)}</strong>
                  <span>Parent of ${escapeHtml(parentChildren)}</span>
                  <span class="role-meta">Parent Portal · Real-time Monitoring</span>
                </span>
                ${icon('arrowRight', 'icon-sm')}
              </button>
            ` : ''}

            ${teachers.map((t, i) => `
              <button type="button" class="role-card ${i === 0 ? 'teacher-teal' : 'teacher-violet'} ${state.pendingLoginUserId === t.id ? 'selected' : ''}" data-action="select-login-user" data-user-id="${escapeHtml(t.id)}">
                <span class="role-card-icon" style="background:${escapeHtml(t.avatarColor)}">${escapeHtml(t.avatarInitials)}</span>
                <span class="role-card-body">
                  <strong>${escapeHtml(t.name)}</strong>
                  <span>${escapeHtml(t.title || 'Faculty')}</span>
                  <span class="role-meta">Teacher Portal · Update Records</span>
                </span>
                ${icon('arrowRight', 'icon-sm')}
              </button>
            `).join('')}
          </div>

          ${selectedUser ? `
            <form class="login-password-form" data-form="login" data-user-id="${escapeHtml(selectedUser.id)}">
              <label for="login-password">Password for ${escapeHtml(selectedUser.name)}</label>
              <input id="login-password" name="password" type="password" autocomplete="current-password" required>
              ${state.loginError ? `<div class="login-error" role="alert">${escapeHtml(state.loginError)}</div>` : ''}
              <button type="submit" class="btn primary">Sign in</button>
            </form>
          ` : ''}

          <div class="login-tip">
            ${icon('refresh', 'icon-sm')}
            <span><strong>Pro tip:</strong> Open this portal in two browser tabs—one as Parent and one as Teacher—to see marks, attendance, homework, reports, and messages sync live in real time.</span>
          </div>
        </div>
      </section>
    </div>
  `;
}
