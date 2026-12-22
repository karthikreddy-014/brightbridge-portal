import { escapeHtml, formatFullDate, formatShortDate, pctToGrade, pctTone } from '../api.js';
import { icon } from '../icons.js';
import { computeStudentAnalytics, renderReportCardHtml } from './parent.js';

function renderClassSelector(state) {
  const classes = state.data.classes;
  return `
    <div class="filter-tabs" role="tablist" aria-label="Select class">
      ${classes.map(c => `
        <button type="button" class="filter-tab ${state.selectedClassId === c.id ? 'active' : ''}"
          data-action="select-class" data-class-id="${escapeHtml(c.id)}">
          ${escapeHtml(c.name)}
        </button>
      `).join('')}
    </div>
  `;
}

export function renderTeachersView(state) {
  const teachers = state.data.users.filter(u => u.role === 'teacher');
  return `
    <div class="toolbar">
      <div>
        <h3 class="card-title">Teacher Accounts (${teachers.length})</h3>
        <p class="card-subtitle">Create teacher accounts for the sign-in screen.</p>
      </div>
      <button type="button" class="btn btn-primary" data-action="open-add-teacher">${icon('plus', 'icon-sm')} Add Teacher</button>
    </div>
    <div class="card">
      <div class="table-wrap">
        <table>
          <thead><tr><th>Teacher</th><th>Email</th><th>Title</th><th>Classes</th></tr></thead>
          <tbody>
            ${teachers.map(t => `
              <tr>
                <td><strong>${escapeHtml(t.name)}</strong></td>
                <td>${escapeHtml(t.email || '—')}</td>
                <td>${escapeHtml(t.title || '—')}</td>
                <td>${(t.classIds || []).map(id => {
                  const cls = state.data.classes.find(c => c.id === id);
                  return cls ? escapeHtml(cls.name) : '';
                }).filter(Boolean).join(', ') || '—'}</td>
              </tr>
            `).join('')}
          </tbody>
        </table>
      </div>
    </div>
  `;
}

export function renderTeacherDashboard(state) {
  const cls = state.data.classes.find(c => c.id === state.selectedClassId) || state.data.classes[0];
  const classStudents = state.data.students.filter(s => s.classId === cls.id);
  const studentAnalytics = classStudents.map(s => computeStudentAnalytics(state.data, s.id));

  const avgClassScore = studentAnalytics.length
    ? Math.round(studentAnalytics.reduce((a, b) => a + b.overallPct, 0) / studentAnalytics.length)
    : 0;
  const avgAtt = studentAnalytics.length
    ? Math.round(studentAnalytics.reduce((a, b) => a + b.attendancePct, 0) / studentAnalytics.length)
    : 100;

  const classHw = state.data.homework.filter(h => h.classId === cls.id);
  const missingCount = classHw.reduce((acc, h) => {
    return acc + classStudents.filter(s => (h.submissions && h.submissions[s.id]) === 'missing').length;
  }, 0);

  const attentionList = studentAnalytics
    .map(a => {
      const reasons = [];
      if (a.overallPct < 75) reasons.push(`Avg ${a.overallPct}%`);
      if (a.counts.absent >= 2) reasons.push(`${a.counts.absent} absences`);
      if (a.hwStats.missing > 0) reasons.push(`${a.hwStats.missing} missing HW`);
      const weakSub = [...a.subjectStats].sort((x, y) => x.studentPct - y.studentPct)[0];
      if (weakSub && weakSub.studentPct < 70 && !reasons.some(r => r.startsWith('Avg'))) {
        reasons.push(`${weakSub.short} ${weakSub.studentPct}%`);
      }
      return { ...a, reasons };
    })
    .filter(a => a.reasons.length > 0)
    .sort((a, b) => b.reasons.length - a.reasons.length);

  return `
    <div class="welcome-bar">
      <div>
        <h2>Welcome, ${escapeHtml(state.user.name)}</h2>
        <p>${escapeHtml(cls.name)} · ${escapeHtml(cls.room)} · ${classStudents.length} students enrolled · Changes sync live to parents.</p>
      </div>
      ${renderClassSelector(state)}
    </div>

    <div class="kpi-grid">
      <div class="kpi-card">
        <div class="kpi-top">
          <span>Students in ${escapeHtml(cls.name)}</span>
          <span class="kpi-icon" style="background:var(--primary-soft);color:var(--primary)">${icon('users')}</span>
        </div>
        <div class="kpi-value tabular">${classStudents.length}</div>
        <div class="kpi-foot">${attentionList.length} flagged for follow-up</div>
      </div>

      <div class="kpi-card">
        <div class="kpi-top">
          <span>Class Average</span>
          <span class="kpi-icon" style="background:var(--teal-soft);color:var(--teal)">${icon('marks')}</span>
        </div>
        <div class="kpi-value tabular">${avgClassScore}%</div>
        <div class="kpi-foot">Overall grade: ${pctToGrade(avgClassScore)}</div>
      </div>

      <div class="kpi-card">
        <div class="kpi-top">
          <span>Attendance Average</span>
          <span class="kpi-icon" style="background:var(--amber-soft);color:var(--amber)">${icon('calendar')}</span>
        </div>
        <div class="kpi-value tabular">${avgAtt}%</div>
        <div class="kpi-foot">December 2026 school days</div>
      </div>

      <div class="kpi-card">
        <div class="kpi-top">
          <span>Missing Homework</span>
          <span class="kpi-icon" style="background:${missingCount > 0 ? 'var(--rose-soft)' : 'var(--teal-soft)'};color:${missingCount > 0 ? 'var(--rose)' : 'var(--teal)'}">${icon('homework')}</span>
        </div>
        <div class="kpi-value tabular">${missingCount}</div>
        <div class="kpi-foot">Across ${classHw.length} active assignments</div>
      </div>
    </div>

    <div class="card section-gap" style="padding:16px 20px">
      <div style="display:flex;align-items:center;justify-content:space-between;gap:12px;flex-wrap:wrap">
        <strong style="font-size:0.9rem">Quick Actions</strong>
        <div class="toolbar-group">
          <button type="button" class="btn btn-outline btn-sm" data-action="open-add-student">${icon('plus', 'icon-sm')} Add Student</button>
          <button type="button" class="btn btn-primary btn-sm" data-action="open-add-mark">${icon('plus', 'icon-sm')} Add Mark</button>
          <button type="button" class="btn btn-teal btn-sm" data-action="nav" data-view="attendance">${icon('calendar', 'icon-sm')} Take Attendance</button>
          <button type="button" class="btn btn-outline btn-sm" data-action="open-add-hw">${icon('homework', 'icon-sm')} Assign Homework</button>
          <button type="button" class="btn btn-outline btn-sm" data-action="open-new-report">${icon('report', 'icon-sm')} Publish Report</button>
        </div>
      </div>
    </div>

    <div class="grid-asymmetric">
      <section class="card card-flush">
        <div class="card-header">
          <div>
            <h3 class="card-title">Class Roster &amp; Progress</h3>
            <p class="card-subtitle">Live snapshot across marks, attendance, and homework</p>
          </div>
          <button type="button" class="btn btn-outline btn-sm" data-action="nav" data-view="marks">Manage Marks</button>
        </div>
        <div class="table-wrap">
          <table class="data-table">
            <thead>
              <tr><th>Student</th><th>Avg</th><th>Attendance</th><th>Homework</th><th>Action</th></tr>
            </thead>
            <tbody>
              ${studentAnalytics.map(a => `
                <tr>
                  <td>
                    <div style="display:flex;align-items:center;gap:10px">
                      <span class="avatar avatar-sm" style="background:${escapeHtml(a.student.avatarColor)}">${escapeHtml(a.student.avatarInitials)}</span>
                      <div>
                        <strong style="display:block;font-size:0.87rem">${escapeHtml(a.student.name)}</strong>
                        <span style="font-size:0.74rem;color:var(--ink-muted)">Roll ${escapeHtml(a.student.rollNo)}</span>
                      </div>
                    </div>
                  </td>
                  <td><span class="badge badge-${pctTone(a.overallPct)} tabular">${a.overallPct}% · ${pctToGrade(a.overallPct)}</span></td>
                  <td class="tabular">${a.attendancePct}%</td>
                  <td>
                    ${a.hwStats.missing > 0
                      ? `<span class="badge badge-rose">${a.hwStats.missing} missing</span>`
                      : `<span class="badge badge-teal">${a.hwStats.submitted}/${a.hwStats.total} done</span>`}
                  </td>
                  <td>
                    <button type="button" class="btn-link" data-action="message-student-parent"
                      data-student-id="${escapeHtml(a.student.id)}">Message Parent</button>
                  </td>
                </tr>
              `).join('')}
            </tbody>
          </table>
        </div>
      </section>

      <section class="card">
        <div class="card-header">
          <div>
            <h3 class="card-title">Students Needing Attention</h3>
            <p class="card-subtitle">Auto-flagged from grades, absences &amp; overdue work</p>
          </div>
        </div>
        <div class="insight-list">
          ${attentionList.length === 0
            ? `<div class="insight-item good">${icon('checkCircle', 'icon-sm')}<div><strong>All students on track</strong><span>No flags in ${escapeHtml(cls.name)}.</span></div></div>`
            : attentionList.map(a => `
              <div class="insight-item ${a.overallPct < 65 || a.counts.absent >= 3 ? 'danger' : 'warn'}">
                ${icon('alert', 'icon-sm')}
                <div style="flex:1">
                  <strong>${escapeHtml(a.student.name)}</strong>
                  <span>${a.reasons.map(r => escapeHtml(r)).join(' · ')}</span>
                  <div style="margin-top:5px;display:flex;gap:12px">
                    <button type="button" class="btn-link" style="padding:0;font-size:0.76rem"
                      data-action="message-student-parent" data-student-id="${escapeHtml(a.student.id)}">Notify parent →</button>
                    <button type="button" class="btn-link" style="padding:0;font-size:0.76rem"
                      data-action="open-new-report" data-student-id="${escapeHtml(a.student.id)}">Write report</button>
                  </div>
                </div>
              </div>
            `).join('')}
        </div>
      </section>
    </div>
  `;
}

export function renderTeacherMarks(state) {
  const cls = state.data.classes.find(c => c.id === state.selectedClassId) || state.data.classes[0];
  const subFilter = state.teacherMarksSubject || 'all';
  const stuFilter = state.teacherMarksStudent || 'all';
  const classStudents = state.data.students.filter(s => s.classId === cls.id);

  const rows = state.data.marks
    .filter(m => m.classId === cls.id)
    .filter(m => subFilter === 'all' || m.subjectId === subFilter)
    .filter(m => stuFilter === 'all' || m.studentId === stuFilter)
    .sort((a, b) => b.date.localeCompare(a.date));

  return `
    <div class="toolbar">
      <div class="toolbar-group">
        ${renderClassSelector(state)}
        <select class="context-select" data-filter="teacher-marks-subject" aria-label="Filter subject">
          <option value="all" ${subFilter === 'all' ? 'selected' : ''}>All Subjects</option>
          ${state.data.subjects.map(s => `<option value="${escapeHtml(s.id)}" ${subFilter === s.id ? 'selected' : ''}>${escapeHtml(s.name)}</option>`).join('')}
        </select>
        <select class="context-select" data-filter="teacher-marks-student" aria-label="Filter student">
          <option value="all" ${stuFilter === 'all' ? 'selected' : ''}>All Students</option>
          ${classStudents.map(s => `<option value="${escapeHtml(s.id)}" ${stuFilter === s.id ? 'selected' : ''}>${escapeHtml(s.name)}</option>`).join('')}
        </select>
      </div>
      <button type="button" class="btn btn-primary" data-action="open-add-mark">
        ${icon('plus', 'icon-sm')} Add Assessment Mark
      </button>
    </div>

    <section class="card card-flush">
      <div class="card-header">
        <div>
          <h3 class="card-title">Marks Register — ${escapeHtml(cls.name)} (${rows.length} entries)</h3>
          <p class="card-subtitle">Edit scores or remarks inline and click Save to push live updates to parents</p>
        </div>
      </div>
      <div class="table-wrap">
        <table class="data-table">
          <thead>
            <tr>
              <th>Student</th>
              <th>Subject</th>
              <th>Assessment</th>
              <th>Date</th>
              <th>Score</th>
              <th>Remarks</th>
              <th>Actions</th>
            </tr>
          </thead>
          <tbody>
            ${rows.length === 0 ? `<tr><td colspan="7" class="empty-state">No marks found for this filter.</td></tr>` :
              rows.map(m => {
                const stu = state.data.students.find(s => s.id === m.studentId);
                const sub = state.data.subjects.find(s => s.id === m.subjectId);
                const pct = Math.round((m.score / m.maxScore) * 100);
                return `
                  <tr data-mark-row="${escapeHtml(m.id)}">
                    <td><strong>${stu ? escapeHtml(stu.name) : m.studentId}</strong></td>
                    <td><span style="display:inline-flex;align-items:center;gap:6px;font-weight:600"><span class="subject-dot" style="background:${sub ? sub.color : '#64748B'}"></span>${sub ? escapeHtml(sub.short) : m.subjectId}</span></td>
                    <td>
                      <span style="font-weight:600;display:block">${escapeHtml(m.assessment)}</span>
                      <span style="font-size:0.74rem;color:var(--ink-muted)">${escapeHtml(m.type)} · ${escapeHtml(m.term)}</span>
                    </td>
                    <td class="tabular" style="white-space:nowrap">${formatShortDate(m.date)}</td>
                    <td style="white-space:nowrap">
                      <input type="number" class="inline-score-input tabular" min="0" max="${m.maxScore}" value="${m.score}" data-mark-score="${escapeHtml(m.id)}" aria-label="Score for ${escapeHtml(stu ? stu.name : '')}" />
                      <span style="color:var(--ink-muted);font-size:0.82rem"> / ${m.maxScore}</span>
                      <span class="badge badge-${pctTone(pct)} tabular" style="margin-left:4px">${pct}%</span>
                    </td>
                    <td>
                      <input type="text" class="inline-note-input" value="${escapeHtml(m.remarks || '')}" placeholder="Add remark…" data-mark-remark="${escapeHtml(m.id)}" aria-label="Remark" />
                    </td>
                    <td style="white-space:nowrap">
                      <button type="button" class="btn btn-teal btn-sm" data-action="save-mark" data-mark-id="${escapeHtml(m.id)}" data-max="${m.maxScore}">Save</button>
                      <button type="button" class="btn btn-danger-soft btn-sm" data-action="delete-mark" data-mark-id="${escapeHtml(m.id)}" title="Delete mark" aria-label="Delete mark">${icon('trash', 'icon-sm')}</button>
                    </td>
                  </tr>
                `;
              }).join('')}
          </tbody>
        </table>
      </div>
    </section>
  `;
}

export function renderTeacherAttendance(state) {
  const cls = state.data.classes.find(c => c.id === state.selectedClassId) || state.data.classes[0];
  const date = state.attendanceDate || state.data.meta.currentDate;
  const classStudents = state.data.students.filter(s => s.classId === cls.id);

  // Build draft map if not initialized for current class+date
  const draftKey = `${cls.id}::${date}`;
  if (!state.attDraft || state.attDraftKey !== draftKey) {
    state.attDraftKey = draftKey;
    state.attDraft = {};
    for (const stu of classStudents) {
      const existing = state.data.attendance.find(a => a.studentId === stu.id && a.date === date);
      state.attDraft[stu.id] = {
        status: existing ? existing.status : 'present',
        note: existing ? existing.note : ''
      };
    }
  }

  const statuses = ['present', 'late', 'absent', 'excused'];
  const summary = { present: 0, late: 0, absent: 0, excused: 0 };
  for (const stu of classStudents) {
    const s = (state.attDraft[stu.id] && state.attDraft[stu.id].status) || 'present';
    summary[s] = (summary[s] || 0) + 1;
  }

  return `
    <div class="toolbar">
      <div class="toolbar-group">
        ${renderClassSelector(state)}
        <label for="att-date-picker" class="sr-only">Attendance Date</label>
        <input id="att-date-picker" type="date" class="context-select" value="${escapeHtml(date)}" data-filter="attendance-date" />
        <button type="button" class="btn btn-outline btn-sm" data-action="mark-all-present">Mark All Present</button>
      </div>
      <button type="button" class="btn btn-primary" data-action="save-attendance">
        ${icon('check', 'icon-sm')} Save &amp; Notify Parents
      </button>
    </div>

    <div class="kpi-grid" style="grid-template-columns:repeat(4,minmax(0,1fr));margin-bottom:16px">
      <div class="kpi-card" style="padding:14px 18px"><span style="font-size:0.78rem;color:var(--ink-muted)">Present</span><strong class="tabular" style="font-size:1.45rem;color:var(--teal)">${summary.present}</strong></div>
      <div class="kpi-card" style="padding:14px 18px"><span style="font-size:0.78rem;color:var(--ink-muted)">Late</span><strong class="tabular" style="font-size:1.45rem;color:var(--amber)">${summary.late}</strong></div>
      <div class="kpi-card" style="padding:14px 18px"><span style="font-size:0.78rem;color:var(--ink-muted)">Absent</span><strong class="tabular" style="font-size:1.45rem;color:var(--rose)">${summary.absent}</strong></div>
      <div class="kpi-card" style="padding:14px 18px"><span style="font-size:0.78rem;color:var(--ink-muted)">Excused</span><strong class="tabular" style="font-size:1.45rem;color:var(--sky)">${summary.excused}</strong></div>
    </div>

    <section class="card card-flush">
      <div class="card-header">
        <div>
          <h3 class="card-title">Daily Roster — ${escapeHtml(cls.name)} · ${formatFullDate(date)}</h3>
          <p class="card-subtitle">Marking a student Absent or Late automatically sends a real-time parent alert on save</p>
        </div>
      </div>
      <div class="table-wrap">
        <table class="data-table">
          <thead>
            <tr><th>Roll</th><th>Student</th><th>Status</th><th>Note (visible to parent)</th></tr>
          </thead>
          <tbody>
            ${classStudents.map(stu => {
              const cur = state.attDraft[stu.id] || { status: 'present', note: '' };
              return `
                <tr>
                  <td class="tabular" style="color:var(--ink-muted);font-weight:600">${escapeHtml(stu.rollNo)}</td>
                  <td>
                    <div style="display:flex;align-items:center;gap:10px">
                      <span class="avatar avatar-sm" style="background:${escapeHtml(stu.avatarColor)}">${escapeHtml(stu.avatarInitials)}</span>
                      <strong>${escapeHtml(stu.name)}</strong>
                    </div>
                  </td>
                  <td>
                    <div class="status-toggle-group" role="group" aria-label="Attendance status for ${escapeHtml(stu.name)}">
                      ${statuses.map(st => `
                        <button type="button" class="status-toggle ${cur.status === st ? `active-${st}` : ''}"
                          data-action="set-att-status" data-student-id="${escapeHtml(stu.id)}" data-status="${st}">
                          ${st.charAt(0).toUpperCase() + st.slice(1)}
                        </button>
                      `).join('')}
                    </div>
                  </td>
                  <td>
                    <input type="text" class="inline-note-input" placeholder="e.g., Bus delay, sick leave…"
                      value="${escapeHtml(cur.note || '')}" data-att-note="${escapeHtml(stu.id)}" />
                  </td>
                </tr>
              `;
            }).join('')}
          </tbody>
        </table>
      </div>
    </section>
  `;
}

export function renderTeacherHomework(state) {
  const cls = state.data.classes.find(c => c.id === state.selectedClassId) || state.data.classes[0];
  const classStudents = state.data.students.filter(s => s.classId === cls.id);
  const hwList = state.data.homework
    .filter(h => h.classId === cls.id)
    .sort((a, b) => a.dueDate.localeCompare(b.dueDate));

  return `
    <div class="toolbar">
      ${renderClassSelector(state)}
      <button type="button" class="btn btn-primary" data-action="open-add-hw">
        ${icon('plus', 'icon-sm')} Assign New Homework
      </button>
    </div>

    ${hwList.length === 0 ? `<div class="card empty-state">No homework assigned to ${escapeHtml(cls.name)} yet.</div>` : `
      <div style="display:flex;flex-direction:column;gap:16px">
        ${hwList.map(h => {
          const sub = state.data.subjects.find(s => s.id === h.subjectId);
          const submittedCount = classStudents.filter(s => (h.submissions && h.submissions[s.id]) === 'submitted').length;
          const pct = classStudents.length ? Math.round((submittedCount / classStudents.length) * 100) : 0;
          const isOpen = state.expandedHwId === h.id;
          return `
            <article class="card">
              <div style="display:flex;align-items:flex-start;justify-content:space-between;gap:16px;flex-wrap:wrap">
                <div style="flex:1;min-width:240px">
                  <div style="display:flex;align-items:center;gap:8px;margin-bottom:6px;flex-wrap:wrap">
                    <span class="badge" style="background:${sub ? sub.color + '1A' : 'var(--surface-subtle)'};color:${sub ? sub.color : 'var(--ink-secondary)'}">${sub ? escapeHtml(sub.name) : h.subjectId}</span>
                    <span class="badge badge-${h.priority === 'high' ? 'rose' : h.priority === 'medium' ? 'amber' : 'neutral'}" style="text-transform:capitalize">${h.priority}</span>
                    <span style="font-size:0.79rem;color:var(--ink-muted)">Due ${formatFullDate(h.dueDate)}</span>
                  </div>
                  <h3 style="margin:0 0 4px;font-size:1.05rem">${escapeHtml(h.title)}</h3>
                  <p style="margin:0;color:var(--ink-secondary);font-size:0.87rem">${escapeHtml(h.description)}</p>
                </div>

                <div style="min-width:200px;display:flex;flex-direction:column;gap:8px">
                  <div style="display:flex;justify-content:space-between;font-size:0.8rem;font-weight:600">
                    <span>Submissions</span>
                    <span class="tabular">${submittedCount}/${classStudents.length} (${pct}%)</span>
                  </div>
                  <div class="progress-bar-track"><div class="progress-bar-fill" style="width:${pct}%"></div></div>
                  <div style="display:flex;gap:8px;justify-content:flex-end">
                    <button type="button" class="btn btn-outline btn-sm" data-action="toggle-expand-hw" data-hw-id="${escapeHtml(h.id)}">
                      ${isOpen ? 'Hide Roster' : 'Track Submissions'}
                    </button>
                    <button type="button" class="btn btn-danger-soft btn-sm" data-action="delete-hw" data-hw-id="${escapeHtml(h.id)}" aria-label="Delete homework">${icon('trash', 'icon-sm')}</button>
                  </div>
                </div>
              </div>

              ${isOpen ? `
                <div style="margin-top:16px;padding-top:16px;border-top:1px solid var(--border)" class="table-wrap">
                  <table class="data-table">
                    <thead>
                      <tr><th>Student</th><th>Parent Seen?</th><th>Submission Status</th></tr>
                    </thead>
                    <tbody>
                      ${classStudents.map(stu => {
                        const st = (h.submissions && h.submissions[stu.id]) || 'pending';
                        const ack = Boolean(h.parentAck && h.parentAck[stu.id]);
                        return `
                          <tr>
                            <td><strong>${escapeHtml(stu.name)}</strong> <small style="color:var(--ink-muted)">(${escapeHtml(stu.rollNo)})</small></td>
                            <td>${ack ? `<span class="badge badge-teal">✓ Acknowledged</span>` : `<span class="badge badge-neutral">Pending</span>`}</td>
                            <td>
                              <select class="context-select" style="padding:5px 9px;font-size:0.8rem"
                                data-action-change="update-hw-sub" data-hw-id="${escapeHtml(h.id)}" data-student-id="${escapeHtml(stu.id)}">
                                ${['pending', 'submitted', 'late', 'missing'].map(opt => `<option value="${opt}" ${st === opt ? 'selected' : ''}>${opt.charAt(0).toUpperCase() + opt.slice(1)}</option>`).join('')}
                              </select>
                            </td>
                          </tr>
                        `;
                      }).join('')}
                    </tbody>
                  </table>
                </div>
              ` : ''}
            </article>
          `;
        }).join('')}
      </div>
    `}
  `;
}

export function renderTeacherReports(state) {
  const cls = state.data.classes.find(c => c.id === state.selectedClassId) || state.data.classes[0];
  const classReports = state.data.reports.filter(r => r.classId === cls.id);
  const active = classReports.find(r => r.id === state.selectedReportId) || classReports[0];

  return `
    <div class="toolbar no-print">
      <div class="toolbar-group">
        ${renderClassSelector(state)}
        ${classReports.length > 0 ? `
          <select class="context-select" data-filter="select-report">
            ${classReports.map(r => {
              const s = state.data.students.find(x => x.id === r.studentId);
              return `<option value="${escapeHtml(r.id)}" ${active && r.id === active.id ? 'selected' : ''}>${escapeHtml(s ? s.name : '')} — ${escapeHtml(r.term)}</option>`;
            }).join('')}
          </select>
        ` : ''}
      </div>
      <div class="toolbar-group">
        ${active ? `<button type="button" class="btn btn-outline btn-sm" data-action="print-report">${icon('printer', 'icon-sm')} Print</button>` : ''}
        <button type="button" class="btn btn-primary btn-sm" data-action="open-new-report">${icon('plus', 'icon-sm')} Compose &amp; Publish Report</button>
      </div>
    </div>

    ${!active
      ? `<div class="card empty-state">No reports published for ${escapeHtml(cls.name)} yet. Click “Compose &amp; Publish Report” to generate one automatically from live marks &amp; attendance.</div>`
      : renderReportCardHtml(state.data, active)}
  `;
}

export function renderTeacherStudents(state) {
  const cls = state.data.classes.find(c => c.id === state.selectedClassId) || state.data.classes[0];
  const query = (state.studentSearch || '').trim().toLowerCase();
  const classStudents = state.data.students
    .filter(s => s.classId === cls.id)
    .filter(s => {
      if (!query) return true;
      return (
        s.name.toLowerCase().includes(query) ||
        s.rollNo.toLowerCase().includes(query) ||
        (s.parentName || '').toLowerCase().includes(query)
      );
    })
    .sort((a, b) => a.rollNo.localeCompare(b.rollNo));

  return `
    <div class="toolbar">
      <div class="toolbar-group">
        ${renderClassSelector(state)}
        <label for="student-search-input" class="sr-only">Search students</label>
        <input id="student-search-input" type="search" class="context-select" placeholder="Search name, roll no, or parent…"
          value="${escapeHtml(state.studentSearch || '')}" data-filter="student-search" style="min-width:240px;font-weight:500" />
      </div>
      <button type="button" class="btn btn-primary" data-action="open-add-student">
        ${icon('plus', 'icon-sm')} Add Student
      </button>
    </div>

    <section class="card card-flush">
      <div class="card-header">
        <div>
          <h3 class="card-title">Student Directory — ${escapeHtml(cls.name)} (${classStudents.length})</h3>
          <p class="card-subtitle">Add, update, or remove student records and guardian contact details</p>
        </div>
      </div>
      <div class="table-wrap">
        <table class="data-table">
          <thead>
            <tr>
              <th>Roll No</th>
              <th>Student</th>
              <th>Date of Birth</th>
              <th>Parent / Guardian</th>
              <th>Contact</th>
              <th>Actions</th>
            </tr>
          </thead>
          <tbody>
            ${classStudents.length === 0 ? `<tr><td colspan="6" class="empty-state">No students match this view. Click “+ Add Student” to enroll one.</td></tr>` :
              classStudents.map(stu => `
                <tr>
                  <td class="tabular" style="font-weight:650;color:var(--ink-secondary)">${escapeHtml(stu.rollNo)}</td>
                  <td>
                    <div style="display:flex;align-items:center;gap:10px">
                      <span class="avatar avatar-sm" style="background:${escapeHtml(stu.avatarColor)}">${escapeHtml(stu.avatarInitials)}</span>
                      <strong>${escapeHtml(stu.name)}</strong>
                    </div>
                  </td>
                  <td class="tabular" style="white-space:nowrap;color:var(--ink-secondary)">${stu.dob ? formatFullDate(stu.dob) : '—'}</td>
                  <td>${escapeHtml(stu.parentName || '—')}</td>
                  <td style="font-size:0.82rem;color:var(--ink-secondary)">
                    ${stu.parentEmail ? `<div>${escapeHtml(stu.parentEmail)}</div>` : ''}
                    ${stu.parentPhone ? `<div class="tabular">${escapeHtml(stu.parentPhone)}</div>` : ''}
                    ${!stu.parentEmail && !stu.parentPhone ? '—' : ''}
                  </td>
                  <td style="white-space:nowrap">
                    <button type="button" class="btn btn-outline btn-sm" data-action="open-edit-student" data-student-id="${escapeHtml(stu.id)}" title="Edit student">${icon('edit', 'icon-sm')} Edit</button>
                    <button type="button" class="btn btn-danger-soft btn-sm" data-action="delete-student" data-student-id="${escapeHtml(stu.id)}" data-student-name="${escapeHtml(stu.name)}" title="Remove student" aria-label="Remove ${escapeHtml(stu.name)}">${icon('trash', 'icon-sm')}</button>
                  </td>
                </tr>
              `).join('')}
          </tbody>
        </table>
      </div>
    </section>
  `;
}
