import { escapeHtml, formatFullDate, formatShortDate, formatTimeAgo, pctToGrade, pctTone } from '../api.js';
import { renderDonutRing, renderSubjectComparisonChart, renderTrendLineChart } from '../charts.js';
import { icon } from '../icons.js';
import { getUnreadMessagesCount } from './messages.js';

export function computeStudentAnalytics(data, studentId) {
  const student = data.students.find(s => s.id === studentId);
  if (!student) return null;

  const stuMarks = data.marks.filter(m => m.studentId === studentId);
  const classMarks = data.marks.filter(m => m.classId === student.classId);

  const subjectStats = data.subjects.map(sub => {
    const sList = stuMarks
      .filter(m => m.subjectId === sub.id)
      .sort((a, b) => a.date.localeCompare(b.date));
    const cList = classMarks.filter(m => m.subjectId === sub.id);
    const studentPct = sList.length
      ? Math.round(sList.reduce((acc, m) => acc + (m.score / m.maxScore) * 100, 0) / sList.length)
      : 0;
    const classAvgPct = cList.length
      ? Math.round(cList.reduce((acc, m) => acc + (m.score / m.maxScore) * 100, 0) / cList.length)
      : 0;
    let delta = null;
    if (sList.length >= 2) {
      const prev = (sList[sList.length - 2].score / sList[sList.length - 2].maxScore) * 100;
      const curr = (sList[sList.length - 1].score / sList[sList.length - 1].maxScore) * 100;
      delta = Math.round(curr - prev);
    }
    return {
      ...sub,
      studentPct,
      classAvgPct,
      grade: sList.length ? pctToGrade(studentPct) : '—',
      delta,
      count: sList.length,
      latestRemark: sList.length ? sList[sList.length - 1].remarks : ''
    };
  }).filter(s => s.count > 0);

  const overallPct = subjectStats.length
    ? Math.round(subjectStats.reduce((a, b) => a + b.studentPct, 0) / subjectStats.length)
    : 0;

  const att = data.attendance.filter(a => a.studentId === studentId);
  const counts = { present: 0, absent: 0, late: 0, excused: 0 };
  for (const r of att) counts[r.status] = (counts[r.status] || 0) + 1;
  const goodAtt = counts.present + counts.excused;
  const attendancePct = att.length ? Math.round((goodAtt / att.length) * 100) : 100;

  const classHw = data.homework.filter(h => h.classId === student.classId);
  const hwStats = { total: classHw.length, submitted: 0, pending: 0, missing: 0, late: 0 };
  for (const h of classHw) {
    const st = (h.submissions && h.submissions[studentId]) || 'pending';
    hwStats[st] = (hwStats[st] || 0) + 1;
  }

  // Actionable insights for parents
  const insights = [];
  for (const sub of subjectStats) {
    if (sub.studentPct < 75) {
      insights.push({
        level: sub.studentPct < 65 ? 'danger' : 'warn',
        title: `Focus needed in ${sub.name} (${sub.studentPct}%)`,
        detail: sub.latestRemark || `Currently below the 75% benchmark (class avg ${sub.classAvgPct}%).`,
        actionView: 'marks',
        actionLabel: 'View marks'
      });
    } else if (sub.delta !== null && sub.delta <= -8) {
      insights.push({
        level: 'warn',
        title: `${sub.name} trend dipped (${sub.delta}%)`,
        detail: sub.latestRemark || 'Recent score dropped compared to the previous assessment.',
        actionView: 'marks',
        actionLabel: 'Inspect trend'
      });
    }
  }
  if (hwStats.missing > 0) {
    insights.push({
      level: 'danger',
      title: `${hwStats.missing} missing homework assignment${hwStats.missing > 1 ? 's' : ''}`,
      detail: 'Please check the Homework tab to review overdue tasks and acknowledge with the teacher.',
      actionView: 'homework',
      actionLabel: 'Open homework'
    });
  }
  if (counts.late >= 2 || counts.absent >= 2) {
    insights.push({
      level: 'warn',
      title: `Attendance note: ${counts.absent} absent, ${counts.late} late`,
      detail: 'Morning punctuality and regular attendance help keep up with daily warm-up quizzes.',
      actionView: 'attendance',
      actionLabel: 'View calendar'
    });
  }
  const topSub = [...subjectStats].sort((a, b) => b.studentPct - a.studentPct)[0];
  if (topSub && topSub.studentPct >= 85) {
    insights.push({
      level: 'good',
      title: `Strong strength in ${topSub.name} (${topSub.studentPct}%)`,
      detail: topSub.latestRemark || `Consistently outperforming class average (${topSub.classAvgPct}%).`,
      actionView: 'reports',
      actionLabel: 'View report'
    });
  }

  return { student, stuMarks, subjectStats, overallPct, att, counts, attendancePct, classHw, hwStats, insights };
}

function renderChildSelector(state) {
  const children = state.data.students.filter(s => (state.user.childIds || []).includes(s.id));
  return `
    <div class="student-chips" role="tablist" aria-label="Select child">
      ${children.map(c => {
        const cls = state.data.classes.find(x => x.id === c.classId);
        const active = c.id === state.selectedStudentId;
        return `
          <button type="button" class="student-chip ${active ? 'active' : ''}" role="tab" aria-selected="${active}"
            data-action="select-student" data-student-id="${escapeHtml(c.id)}">
            <span class="avatar avatar-sm" style="background:${escapeHtml(c.avatarColor)}">${escapeHtml(c.avatarInitials)}</span>
            <span>${escapeHtml(c.name)} <small style="font-weight:500;opacity:0.75">· ${cls ? escapeHtml(cls.name) : ''}</small></span>
          </button>
        `;
      }).join('')}
    </div>
  `;
}

export function renderParentDashboard(state) {
  const analytics = computeStudentAnalytics(state.data, state.selectedStudentId);
  if (!analytics) return `<div class="card empty-state">Select a student to view progress.</div>`;
  const { student, subjectStats, overallPct, attendancePct, counts, hwStats, insights } = analytics;
  const cls = state.data.classes.find(c => c.id === student.classId);
  const unreadMsgs = getUnreadMessagesCount(state);

  const feed = state.data.notifications
    .filter(n => n.audienceRole === 'parent' && (!n.studentId || n.studentId === student.id))
    .slice(0, 5);

  const toneIcon = cat => {
    if (cat === 'marks') return { bg: 'var(--primary-soft)', color: 'var(--primary)', name: 'marks' };
    if (cat === 'attendance') return { bg: 'var(--amber-soft)', color: 'var(--amber)', name: 'calendar' };
    if (cat === 'homework') return { bg: 'var(--rose-soft)', color: 'var(--rose)', name: 'homework' };
    if (cat === 'report') return { bg: 'var(--teal-soft)', color: 'var(--teal)', name: 'report' };
    return { bg: 'var(--violet-soft)', color: 'var(--violet)', name: 'message' };
  };

  return `
    <div class="welcome-bar">
      <div>
        <h2>Good evening, ${escapeHtml(state.user.name.split(' ')[0])}</h2>
        <p>Live academic snapshot for <strong>${escapeHtml(student.name)}</strong> (${cls ? escapeHtml(cls.name) : ''}, Roll ${escapeHtml(student.rollNo)}) · Updated in real time.</p>
      </div>
      ${renderChildSelector(state)}
    </div>

    <div class="kpi-grid">
      <div class="kpi-card">
        <div class="kpi-top">
          <span>Overall Average</span>
          <span class="kpi-icon" style="background:var(--primary-soft);color:var(--primary)">${icon('award')}</span>
        </div>
        <div class="kpi-value tabular">${overallPct}% <span class="badge badge-${pctTone(overallPct)}" style="vertical-align:middle;font-size:0.78rem">${pctToGrade(overallPct)}</span></div>
        <div class="kpi-foot">Across ${subjectStats.length} active subjects</div>
      </div>

      <div class="kpi-card">
        <div class="kpi-top">
          <span>Attendance Rate</span>
          <span class="kpi-icon" style="background:var(--teal-soft);color:var(--teal)">${icon('calendar')}</span>
        </div>
        <div class="kpi-value tabular">${attendancePct}%</div>
        <div class="kpi-foot">${counts.present} present · ${counts.late} late · ${counts.absent} absent</div>
      </div>

      <div class="kpi-card">
        <div class="kpi-top">
          <span>Homework Status</span>
          <span class="kpi-icon" style="background:${hwStats.missing > 0 ? 'var(--rose-soft)' : 'var(--amber-soft)'};color:${hwStats.missing > 0 ? 'var(--rose)' : 'var(--amber)'}">${icon('homework')}</span>
        </div>
        <div class="kpi-value tabular">${hwStats.submitted}/${hwStats.total}</div>
        <div class="kpi-foot">
          ${hwStats.missing > 0 ? `<span class="badge badge-rose">${hwStats.missing} missing</span>` : ''}
          ${hwStats.pending} upcoming
        </div>
      </div>

      <div class="kpi-card">
        <div class="kpi-top">
          <span>Teacher Messages</span>
          <span class="kpi-icon" style="background:var(--violet-soft);color:var(--violet)">${icon('message')}</span>
        </div>
        <div class="kpi-value tabular">${unreadMsgs}</div>
        <div class="kpi-foot">
          ${unreadMsgs > 0 ? `<button type="button" class="btn-link" data-action="nav" data-view="messages" style="padding:0">Read unread notes →</button>` : 'All caught up'}
        </div>
      </div>
    </div>

    <div class="grid-asymmetric">
      <section class="card">
        <div class="card-header">
          <div>
            <h3 class="card-title">Subject Performance vs. Class Average</h3>
            <p class="card-subtitle">Hover any bar to inspect exact percentages</p>
          </div>
          <button type="button" class="btn btn-outline btn-sm" data-action="nav" data-view="marks">Detailed Marks</button>
        </div>
        ${renderSubjectComparisonChart(subjectStats)}
      </section>

      <section class="card">
        <div class="card-header">
          <div>
            <h3 class="card-title">Areas Needing Attention</h3>
            <p class="card-subtitle">Automatically flagged from marks, homework &amp; attendance</p>
          </div>
        </div>
        <div class="insight-list">
          ${insights.length === 0 ? `<div class="insight-item good">${icon('checkCircle')}<div><strong>Everything is on track!</strong><span>No immediate alerts for ${escapeHtml(student.name)}.</span></div></div>` :
            insights.map(ins => `
              <div class="insight-item ${ins.level}">
                ${icon(ins.level === 'good' ? 'checkCircle' : 'alert', 'icon-sm')}
                <div style="flex:1">
                  <strong>${escapeHtml(ins.title)}</strong>
                  <span>${escapeHtml(ins.detail)}</span>
                  <div style="margin-top:4px">
                    <button type="button" class="btn-link" style="padding:0;font-size:0.78rem" data-action="nav" data-view="${escapeHtml(ins.actionView)}">${escapeHtml(ins.actionLabel)} →</button>
                  </div>
                </div>
              </div>
            `).join('')}
        </div>
      </section>
    </div>

    <div class="grid-2">
      <section class="card">
        <div class="card-header">
          <div>
            <h3 class="card-title">Real-Time Updates Feed</h3>
            <p class="card-subtitle">Latest changes posted by ${escapeHtml(student.name)}’s teachers</p>
          </div>
        </div>
        <div class="activity-list">
          ${feed.length === 0 ? `<div class="empty-state">No recent updates yet.</div>` :
            feed.map(n => {
              const t = toneIcon(n.category);
              return `
                <div class="activity-item">
                  <span class="notif-icon" style="background:${t.bg};color:${t.color}">${icon(t.name, 'icon-sm')}</span>
                  <div style="flex:1">
                    <strong style="display:block;font-size:0.86rem">${escapeHtml(n.title)}</strong>
                    <span style="color:var(--ink-secondary);font-size:0.82rem">${escapeHtml(n.message)}</span>
                    <div class="activity-time">${formatTimeAgo(n.timestamp)}</div>
                  </div>
                </div>
              `;
            }).join('')}
        </div>
      </section>

      <section class="card">
        <div class="card-header">
          <div>
            <h3 class="card-title">Quick Attendance &amp; Support</h3>
            <p class="card-subtitle">December 2026 summary</p>
          </div>
          <button type="button" class="btn btn-outline btn-sm" data-action="nav" data-view="attendance">Open Calendar</button>
        </div>
        <div style="display:flex;align-items:center;gap:24px;flex-wrap:wrap;padding:6px 0">
          ${renderDonutRing(attendancePct, attendancePct >= 90 ? '#0D9488' : attendancePct >= 80 ? '#D97706' : '#E11D48', 'Attendance')}
          <div style="flex:1;min-width:190px;display:flex;flex-direction:column;gap:9px;font-size:0.86rem">
            <div style="display:flex;justify-content:space-between"><span>Present days</span><strong class="tabular" style="color:var(--teal)">${counts.present}</strong></div>
            <div style="display:flex;justify-content:space-between"><span>Excused absences</span><strong class="tabular" style="color:var(--sky)">${counts.excused}</strong></div>
            <div style="display:flex;justify-content:space-between"><span>Late arrivals</span><strong class="tabular" style="color:var(--amber)">${counts.late}</strong></div>
            <div style="display:flex;justify-content:space-between"><span>Unexcused absences</span><strong class="tabular" style="color:var(--rose)">${counts.absent}</strong></div>
            <button type="button" class="btn btn-primary btn-sm" style="margin-top:6px" data-action="nav" data-view="messages">
              ${icon('message', 'icon-sm')} Message Teacher
            </button>
          </div>
        </div>
      </section>
    </div>
  `;
}

export function renderParentMarks(state) {
  const analytics = computeStudentAnalytics(state.data, state.selectedStudentId);
  if (!analytics) return '';
  const { student, stuMarks, subjectStats } = analytics;
  const subFilter = state.parentMarksSubject || 'all';
  const filtered = stuMarks
    .filter(m => subFilter === 'all' || m.subjectId === subFilter)
    .sort((a, b) => b.date.localeCompare(a.date));

  const trendPoints = [...filtered]
    .sort((a, b) => a.date.localeCompare(b.date))
    .map(m => {
      const sub = state.data.subjects.find(s => s.id === m.subjectId);
      return {
        label: `${sub ? sub.short : ''}: ${m.assessment}`,
        date: m.date,
        pct: Math.round((m.score / m.maxScore) * 100)
      };
    });

  const activeSubject = subFilter === 'all' ? null : state.data.subjects.find(s => s.id === subFilter);

  return `
    <div class="toolbar">
      ${renderChildSelector(state)}
      <div class="toolbar-group">
        <label for="parent-marks-subject" class="sr-only">Filter by subject</label>
        <select id="parent-marks-subject" class="context-select" data-filter="parent-marks-subject">
          <option value="all" ${subFilter === 'all' ? 'selected' : ''}>All Subjects</option>
          ${state.data.subjects.map(s => `<option value="${escapeHtml(s.id)}" ${subFilter === s.id ? 'selected' : ''}>${escapeHtml(s.name)}</option>`).join('')}
        </select>
      </div>
    </div>

    <div class="grid-asymmetric-rev section-gap">
      <section class="card">
        <div class="card-header">
          <div>
            <h3 class="card-title">Subject Averages</h3>
            <p class="card-subtitle">Click a subject to filter trend &amp; table</p>
          </div>
        </div>
        <div style="display:flex;flex-direction:column;gap:10px">
          ${subjectStats.map(s => `
            <button type="button" data-action="set-marks-subject" data-subject-id="${escapeHtml(s.id)}"
              style="text-align:left;padding:11px 13px;border-radius:10px;border:1px solid ${subFilter === s.id ? 'var(--primary)' : 'var(--border)'};background:${subFilter === s.id ? 'var(--primary-soft)' : 'var(--surface)'};display:flex;flex-direction:column;gap:6px">
              <div style="display:flex;justify-content:space-between;align-items:center">
                <span style="display:flex;align-items:center;gap:8px;font-weight:650;font-size:0.88rem">
                  <span class="subject-dot" style="background:${escapeHtml(s.color)}"></span>
                  ${escapeHtml(s.name)}
                </span>
                <span style="display:flex;align-items:center;gap:6px">
                  ${s.delta !== null ? `<span class="badge ${s.delta >= 0 ? 'badge-teal' : 'badge-amber'}">${s.delta >= 0 ? '↑' : '↓'} ${Math.abs(s.delta)}%</span>` : ''}
                  <strong class="tabular">${s.studentPct}%</strong>
                  <span class="badge badge-${pctTone(s.studentPct)}">${s.grade}</span>
                </span>
              </div>
              <div class="progress-bar-track">
                <div class="progress-bar-fill" style="width:${s.studentPct}%;background:${s.studentPct < 75 ? 'var(--amber)' : escapeHtml(s.color)}"></div>
              </div>
              <span style="font-size:0.75rem;color:var(--ink-muted)">Class average: ${s.classAvgPct}% · ${s.count} assessments</span>
            </button>
          `).join('')}
        </div>
      </section>

      <section class="card">
        <div class="card-header">
          <div>
            <h3 class="card-title">${activeSubject ? `${escapeHtml(activeSubject.name)} Progress Trend` : 'Overall Assessment Trend'}</h3>
            <p class="card-subtitle">${escapeHtml(student.name)}’s scores over time</p>
          </div>
          ${subFilter !== 'all' ? `<button type="button" class="btn btn-ghost btn-sm" data-action="set-marks-subject" data-subject-id="all">Show All</button>` : ''}
        </div>
        ${renderTrendLineChart(trendPoints, activeSubject ? activeSubject.color : '#3B5BDB')}
      </section>
    </div>

    <section class="card card-flush">
      <div class="card-header">
        <div>
          <h3 class="card-title">Assessment Records (${filtered.length})</h3>
          <p class="card-subtitle">Marks and remarks published directly by teachers</p>
        </div>
      </div>
      <div class="table-wrap">
        <table class="data-table">
          <thead>
            <tr>
              <th>Date</th>
              <th>Subject</th>
              <th>Assessment</th>
              <th>Type</th>
              <th>Score</th>
              <th>Percentage</th>
              <th>Teacher Remarks</th>
            </tr>
          </thead>
          <tbody>
            ${filtered.length === 0 ? `<tr><td colspan="7" class="empty-state">No assessments recorded for this filter.</td></tr>` :
              filtered.map(m => {
                const sub = state.data.subjects.find(s => s.id === m.subjectId);
                const pct = Math.round((m.score / m.maxScore) * 100);
                return `
                  <tr>
                    <td class="tabular" style="white-space:nowrap">${formatShortDate(m.date)}</td>
                    <td><span style="display:inline-flex;align-items:center;gap:7px;font-weight:600"><span class="subject-dot" style="background:${sub ? sub.color : '#64748B'}"></span>${sub ? escapeHtml(sub.short) : m.subjectId}</span></td>
                    <td><strong>${escapeHtml(m.assessment)}</strong></td>
                    <td><span class="badge badge-neutral">${escapeHtml(m.type)}</span></td>
                    <td class="tabular"><strong>${m.score}</strong> / ${m.maxScore}</td>
                    <td><span class="badge badge-${pctTone(pct)} tabular">${pct}% · ${pctToGrade(pct)}</span></td>
                    <td style="color:var(--ink-secondary);max-width:290px">${escapeHtml(m.remarks || '—')}</td>
                  </tr>
                `;
              }).join('')}
          </tbody>
        </table>
      </div>
    </section>
  `;
}

export function renderParentAttendance(state) {
  const analytics = computeStudentAnalytics(state.data, state.selectedStudentId);
  if (!analytics) return '';
  const { student, att, counts, attendancePct } = analytics;

  const byDate = new Map(att.map(r => [r.date, r]));
  // December 2026 starts on Tuesday (index 2 if Sun=0)
  const year = 2026;
  const month = 11; // Dec
  const firstDow = new Date(Date.UTC(year, month, 1)).getUTCDay();
  const daysInMonth = 31;

  const cells = [];
  for (let i = 0; i < firstDow; i++) cells.push(`<div class="calendar-day empty"></div>`);
  for (let day = 1; day <= daysInMonth; day++) {
    const dateStr = `${year}-12-${String(day).padStart(2, '0')}`;
    const dow = new Date(Date.UTC(year, month, day)).getUTCDay();
    const isWeekend = dow === 0 || dow === 6;
    const rec = byDate.get(dateStr);
    const isSelected = state.selectedAttDate === dateStr;
    if (rec) {
      cells.push(`
        <button type="button" class="calendar-day status-${rec.status} ${isSelected ? 'selected' : ''}"
          data-action="select-att-date" data-date="${dateStr}">
          <span class="calendar-day-num tabular">${day}</span>
          <span class="calendar-day-label">${rec.status}</span>
        </button>
      `);
    } else {
      cells.push(`
        <div class="calendar-day ${isWeekend ? 'weekend' : ''}">
          <span class="calendar-day-num tabular">${day}</span>
          ${isWeekend ? `<span class="calendar-day-label" style="opacity:0.6">Off</span>` : ''}
        </div>
      `);
    }
  }

  const selectedRec = state.selectedAttDate ? byDate.get(state.selectedAttDate) : null;
  const recentLogs = [...att]
    .filter(r => r.status !== 'present' || r.note)
    .sort((a, b) => b.date.localeCompare(a.date));

  return `
    <div class="toolbar">
      ${renderChildSelector(state)}
      <div class="legend-row">
        <span class="legend-chip"><span class="legend-swatch" style="background:var(--teal)"></span>Present</span>
        <span class="legend-chip"><span class="legend-swatch" style="background:var(--amber)"></span>Late</span>
        <span class="legend-chip"><span class="legend-swatch" style="background:var(--rose)"></span>Absent</span>
        <span class="legend-chip"><span class="legend-swatch" style="background:var(--sky)"></span>Excused</span>
      </div>
    </div>

    <div class="grid-asymmetric">
      <section class="card">
        <div class="card-header">
          <div>
            <h3 class="card-title">December 2026 Attendance</h3>
            <p class="card-subtitle">Click any school day to see teacher notes</p>
          </div>
          <span class="badge badge-${attendancePct >= 90 ? 'teal' : 'amber'} tabular">${attendancePct}% On-time / Excused</span>
        </div>
        <div class="calendar-grid">
          ${['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map(d => `<div class="calendar-dow">${d}</div>`).join('')}
          ${cells.join('')}
        </div>
        ${selectedRec ? `
          <div class="insight-item ${selectedRec.status === 'absent' ? 'danger' : selectedRec.status === 'late' ? 'warn' : 'good'}" style="margin-top:16px">
            ${icon('calendar', 'icon-sm')}
            <div>
              <strong>${formatFullDate(selectedRec.date)} — <span style="text-transform:capitalize">${selectedRec.status}</span></strong>
              <span>${escapeHtml(selectedRec.note || 'No additional remarks logged for this date.')}</span>
            </div>
          </div>
        ` : ''}
      </section>

      <div style="display:flex;flex-direction:column;gap:18px">
        <section class="card">
          <div class="card-header"><h3 class="card-title">Monthly Summary</h3></div>
          <div style="display:flex;align-items:center;gap:20px;flex-wrap:wrap">
            ${renderDonutRing(attendancePct, attendancePct >= 90 ? '#0D9488' : '#D97706', 'Rate')}
            <div style="flex:1;min-width:140px;display:flex;flex-direction:column;gap:8px;font-size:0.86rem">
              <div style="display:flex;justify-content:space-between"><span>Present</span><strong class="tabular">${counts.present}</strong></div>
              <div style="display:flex;justify-content:space-between"><span>Excused</span><strong class="tabular">${counts.excused}</strong></div>
              <div style="display:flex;justify-content:space-between"><span>Late</span><strong class="tabular">${counts.late}</strong></div>
              <div style="display:flex;justify-content:space-between"><span>Absent</span><strong class="tabular">${counts.absent}</strong></div>
            </div>
          </div>
        </section>

        <section class="card">
          <div class="card-header"><h3 class="card-title">Absences &amp; Tardies Log</h3></div>
          <div class="activity-list">
            ${recentLogs.length === 0 ? `<div class="empty-state">Perfect attendance — no absences or late marks!</div>` :
              recentLogs.map(r => `
                <div class="activity-item">
                  <span class="badge badge-${r.status === 'absent' ? 'rose' : r.status === 'late' ? 'amber' : 'primary'}" style="text-transform:capitalize">${r.status}</span>
                  <div style="flex:1">
                    <strong style="display:block;font-size:0.84rem">${formatFullDate(r.date)}</strong>
                    <span style="color:var(--ink-secondary);font-size:0.81rem">${escapeHtml(r.note || 'Logged by homeroom teacher')}</span>
                  </div>
                </div>
              `).join('')}
          </div>
        </section>
      </div>
    </div>
  `;
}

export function renderParentHomework(state) {
  const analytics = computeStudentAnalytics(state.data, state.selectedStudentId);
  if (!analytics) return '';
  const { student, classHw } = analytics;
  const filter = state.parentHwFilter || 'all';

  const items = classHw
    .map(h => {
      const status = (h.submissions && h.submissions[student.id]) || 'pending';
      const ack = Boolean(h.parentAck && h.parentAck[student.id]);
      const subject = state.data.subjects.find(s => s.id === h.subjectId);
      const teacher = state.data.users.find(u => u.id === h.teacherId);
      return { ...h, status, ack, subject, teacher };
    })
    .filter(h => {
      if (filter === 'all') return true;
      if (filter === 'action') return h.status === 'pending' || h.status === 'missing';
      return h.status === filter;
    })
    .sort((a, b) => a.dueDate.localeCompare(b.dueDate));

  const badgeMap = {
    submitted: 'badge-teal',
    pending: 'badge-primary',
    late: 'badge-amber',
    missing: 'badge-rose'
  };

  return `
    <div class="toolbar">
      ${renderChildSelector(state)}
      <div class="filter-tabs" role="tablist">
        ${[
          ['all', 'All'],
          ['action', 'Needs Action'],
          ['submitted', 'Submitted'],
          ['missing', 'Missing']
        ].map(([k, lbl]) => `
          <button type="button" class="filter-tab ${filter === k ? 'active' : ''}"
            data-action="set-parent-hw-filter" data-filter-value="${k}">${lbl}</button>
        `).join('')}
      </div>
    </div>

    ${items.length === 0 ? `<div class="card empty-state">No homework assignments in this category.</div>` : `
      <div class="hw-grid">
        ${items.map(h => `
          <article class="hw-card">
            <div class="hw-card-head">
              <span style="display:inline-flex;align-items:center;gap:7px;font-size:0.78rem;font-weight:700;color:${h.subject ? escapeHtml(h.subject.color) : 'var(--ink-muted)'}">
                <span class="subject-dot" style="background:${h.subject ? escapeHtml(h.subject.color) : '#64748B'}"></span>
                ${h.subject ? escapeHtml(h.subject.name) : h.subjectId}
              </span>
              <span class="badge ${badgeMap[h.status] || 'badge-neutral'}" style="text-transform:capitalize">${h.status}</span>
            </div>
            <div>
              <h3>${escapeHtml(h.title)}</h3>
              <p style="margin-top:5px">${escapeHtml(h.description)}</p>
            </div>
            <div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap;font-size:0.78rem;color:var(--ink-muted)">
              <span class="badge badge-${h.priority === 'high' ? 'rose' : h.priority === 'medium' ? 'amber' : 'neutral'}" style="text-transform:capitalize">${h.priority} priority</span>
              <span>Due ${formatFullDate(h.dueDate)}</span>
              ${h.teacher ? `<span>· ${escapeHtml(h.teacher.name)}</span>` : ''}
            </div>
            <div class="hw-meta">
              <span style="font-size:0.78rem">${h.ack ? '✓ You acknowledged this task' : 'Not yet acknowledged'}</span>
              <button type="button" class="btn ${h.ack ? 'btn-outline' : 'btn-teal'} btn-sm"
                data-action="toggle-hw-ack" data-hw-id="${escapeHtml(h.id)}"
                data-student-id="${escapeHtml(student.id)}" data-ack="${h.ack ? 'false' : 'true'}">
                ${h.ack ? 'Acknowledged' : 'Mark Seen'}
              </button>
            </div>
          </article>
        `).join('')}
      </div>
    `}
  `;
}

export function renderParentReports(state) {
  const student = state.data.students.find(s => s.id === state.selectedStudentId);
  const reports = state.data.reports.filter(r => r.studentId === state.selectedStudentId);
  const active = reports.find(r => r.id === state.selectedReportId) || reports[0];

  return `
    <div class="toolbar no-print">
      ${renderChildSelector(state)}
      <div class="toolbar-group">
        ${reports.length > 1 ? `
          <select class="context-select" data-filter="select-report">
            ${reports.map(r => `<option value="${escapeHtml(r.id)}" ${active && r.id === active.id ? 'selected' : ''}>${escapeHtml(r.term)}</option>`).join('')}
          </select>
        ` : ''}
        ${active ? `
          <button type="button" class="btn btn-primary btn-sm" data-action="print-report">
            ${icon('printer', 'icon-sm')} Print / Save PDF
          </button>
        ` : ''}
      </div>
    </div>

    ${!active ? `
      <div class="card empty-state">No performance reports have been published for ${student ? escapeHtml(student.name) : 'this student'} yet.</div>
    ` : renderReportCardHtml(state.data, active)}
  `;
}

export function renderReportCardHtml(data, report) {
  const stu = data.students.find(s => s.id === report.studentId);
  const cls = data.classes.find(c => c.id === report.classId);
  const teacher = data.users.find(u => u.id === report.teacherId);

  return `
    <article class="report-card-paper">
      <div class="report-banner">
        <div>
          <span class="badge badge-primary" style="margin-bottom:8px">${escapeHtml(data.meta.schoolName)} · Official Academic Report</span>
          <h2 style="margin:0 0 4px;font-size:1.55rem;letter-spacing:-0.02em">${escapeHtml(stu ? stu.name : 'Student')}</h2>
          <p style="margin:0;color:var(--ink-secondary);font-size:0.9rem">
            ${escapeHtml(report.term)} · ${cls ? escapeHtml(cls.name) : ''} · Roll ${stu ? escapeHtml(stu.rollNo) : ''} · Published ${formatFullDate(report.publishedDate)}
          </p>
        </div>
        <div style="display:flex;align-items:center;gap:14px">
          <div style="text-align:right;font-size:0.84rem;color:var(--ink-secondary)">
            <div>Attendance: <strong class="tabular" style="color:var(--ink)">${report.attendancePct}%</strong></div>
            <div>Effort: <strong style="color:var(--ink)">${escapeHtml(report.effortRating)}</strong></div>
            <div>Conduct: <strong style="color:var(--ink)">${escapeHtml(report.conductRating)}</strong></div>
          </div>
          <div class="grade-medal">
            <strong>${escapeHtml(report.overallGrade)}</strong>
            <span class="tabular">${report.overallPct}% AVG</span>
          </div>
        </div>
      </div>

      <h3 style="margin:0 0 12px;font-size:0.98rem">Subject Breakdown</h3>
      <div class="table-wrap" style="border:1px solid var(--border);border-radius:10px;margin-bottom:20px">
        <table class="data-table">
          <thead>
            <tr><th>Subject</th><th>Score</th><th>Grade</th><th>Standing</th></tr>
          </thead>
          <tbody>
            ${(report.subjectSnapshot || []).map(row => {
              const sub = data.subjects.find(s => s.id === row.subjectId);
              const standing = row.pct >= 85 ? 'Exceeds Expectations' : row.pct >= 75 ? 'On Track' : 'Needs Support';
              return `
                <tr>
                  <td><strong style="display:inline-flex;align-items:center;gap:8px"><span class="subject-dot" style="background:${sub ? sub.color : '#64748B'}"></span>${sub ? escapeHtml(sub.name) : row.subjectId}</strong></td>
                  <td class="tabular"><strong>${row.pct}%</strong></td>
                  <td><span class="badge badge-${pctTone(row.pct)}">${escapeHtml(row.grade)}</span></td>
                  <td style="color:var(--ink-secondary)">${standing}</td>
                </tr>
              `;
            }).join('')}
          </tbody>
        </table>
      </div>

      <div class="report-lists">
        <div class="report-box strengths">
          <h4 style="color:#065F56">Key Strengths</h4>
          <ul>
            ${(report.strengths || []).map(s => `<li>${escapeHtml(s)}</li>`).join('') || '<li>Steady engagement in class activities.</li>'}
          </ul>
        </div>
        <div class="report-box improvements">
          <h4 style="color:#92400E">Areas for Improvement</h4>
          <ul>
            ${(report.improvements || []).map(s => `<li>${escapeHtml(s)}</li>`).join('') || '<li>Maintain current revision habits.</li>'}
          </ul>
        </div>
      </div>

      ${report.actionPlan ? `
        <div class="insight-item" style="background:var(--primary-soft);border-color:var(--primary-border);margin-bottom:16px">
          ${icon('spark', 'icon-sm')}
          <div>
            <strong style="color:var(--primary)">Recommended Action Plan</strong>
            <span>${escapeHtml(report.actionPlan)}</span>
          </div>
        </div>
      ` : ''}

      <div style="padding:16px 18px;border-radius:10px;background:var(--surface-subtle);border:1px solid var(--border)">
        <strong style="font-size:0.8rem;text-transform:uppercase;letter-spacing:0.04em;color:var(--ink-muted)">Teacher’s Overall Comment</strong>
        <p style="margin:6px 0 10px;font-size:0.92rem;line-height:1.6">${escapeHtml(report.teacherComment)}</p>
        <span style="font-size:0.8rem;color:var(--ink-secondary);font-weight:600">— ${teacher ? escapeHtml(teacher.name) : 'Class Teacher'}</span>
      </div>
    </article>
  `;
}
