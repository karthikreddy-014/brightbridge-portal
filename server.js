'use strict';

const http = require('http');
const fs = require('fs');
const path = require('path');
const { URL } = require('url');
const { buildSeedData } = require('./data/seed');

const PORT = Number(process.env.PORT) || 3000;
const PUBLIC_DIR = path.join(__dirname, 'public');
const DATA_DIR = path.join(__dirname, 'data');
const STORE_PATH = path.join(DATA_DIR, 'store.json');

const MIME_TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.ico': 'image/x-icon',
  '.woff2': 'font/woff2'
};

// --- Persistence ---
function loadStore() {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
  if (!fs.existsSync(STORE_PATH)) {
    const seed = buildSeedData();
    fs.writeFileSync(STORE_PATH, JSON.stringify(seed, null, 2), 'utf8');
    return seed;
  }
  try {
    return JSON.parse(fs.readFileSync(STORE_PATH, 'utf8'));
  } catch (err) {
    console.error('Failed to read store.json, reseeding:', err.message);
    const seed = buildSeedData();
    fs.writeFileSync(STORE_PATH, JSON.stringify(seed, null, 2), 'utf8');
    return seed;
  }
}

let store = loadStore();

function saveStore() {
  const tmpPath = STORE_PATH + '.tmp';
  fs.writeFileSync(tmpPath, JSON.stringify(store, null, 2), 'utf8');
  fs.renameSync(tmpPath, STORE_PATH);
}

function nextId(prefix) {
  return `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`;
}

// --- Real-Time Server-Sent Events (SSE) Hub ---
const sseClients = new Set();

function broadcast(event, payload) {
  const frame = `event: ${event}\ndata: ${JSON.stringify(payload)}\n\n`;
  for (const res of sseClients) {
    try {
      res.write(frame);
    } catch {
      sseClients.delete(res);
    }
  }
}

setInterval(() => {
  for (const res of sseClients) {
    try {
      res.write(': keepalive\n\n');
    } catch {
      sseClients.delete(res);
    }
  }
}, 25000);

// --- HTTP helpers ---
function sendJson(res, status, data) {
  const body = JSON.stringify(data);
  res.writeHead(status, {
    'Content-Type': 'application/json; charset=utf-8',
    'Cache-Control': 'no-store'
  });
  res.end(body);
}

function publicStore(store) {
  const safeStore = JSON.parse(JSON.stringify(store));
  if (Array.isArray(safeStore.users)) {
    safeStore.users.forEach(user => delete user.password);
  }
  return safeStore;
}

function parseBody(req) {
  return new Promise((resolve, reject) => {
    let raw = '';
    req.on('data', chunk => {
      raw += chunk;
      if (raw.length > 2 * 1024 * 1024) {
        reject(new Error('Payload too large'));
        req.destroy();
      }
    });
    req.on('end', () => {
      if (!raw) return resolve({});
      try {
        resolve(JSON.parse(raw));
      } catch {
        reject(new Error('Invalid JSON'));
      }
    });
    req.on('error', reject);
  });
}

function addNotification({ audienceRole, studentId, category, title, message }) {
  const ntf = {
    id: nextId('ntf'),
    audienceRole,
    studentId: studentId || null,
    category,
    title,
    message,
    timestamp: new Date().toISOString(),
    read: false
  };
  store.notifications.unshift(ntf);
  if (store.notifications.length > 80) {
    store.notifications = store.notifications.slice(0, 80);
  }
  return ntf;
}

function getStudentName(studentId) {
  const s = store.students.find(x => x.id === studentId);
  return s ? s.name : 'Student';
}

function getSubjectName(subjectId) {
  const s = store.subjects.find(x => x.id === subjectId);
  return s ? s.name : subjectId;
}

// --- API Router ---
async function handleApi(req, res, urlObj) {
  const { pathname } = urlObj;
  const method = req.method;

  // SSE stream
  if (method === 'GET' && pathname === '/api/events') {
    res.writeHead(200, {
      'Content-Type': 'text/event-stream; charset=utf-8',
      'Cache-Control': 'no-cache, no-transform',
      Connection: 'keep-alive',
      'X-Accel-Buffering': 'no'
    });
    res.write(`event: connected\ndata: ${JSON.stringify({ ok: true, time: new Date().toISOString() })}\n\n`);
    sseClients.add(res);
    req.on('close', () => sseClients.delete(res));
    return;
  }

  // Bootstrap full state
  if (method === 'GET' && pathname === '/api/bootstrap') {
    return sendJson(res, 200, publicStore(store));
  }

  // Password sign-in
  if (method === 'POST' && pathname === '/api/login') {
    const body = await parseBody(req);
    const user = store.users.find(u => u.id === body.userId);
    if (!user || !body.password || user.password !== body.password) {
      return sendJson(res, 401, { error: 'Incorrect password. Please try again.' });
    }
    const safeUser = { ...user };
    delete safeUser.password;
    return sendJson(res, 200, { ok: true, user: safeUser });
  }

  if (method === 'POST' && pathname === '/api/teachers') {
    const body = await parseBody(req);
    const name = String(body.name || '').trim();
    const email = String(body.email || '').trim().toLowerCase();
    const password = String(body.password || '');
    if (!name || !email || password.length < 8) {
      return sendJson(res, 400, { error: 'Name, email, and a password of at least 8 characters are required.' });
    }
    if (store.users.some(user => String(user.email || '').toLowerCase() === email)) {
      return sendJson(res, 409, { error: 'A user with this email already exists.' });
    }
    const parts = name.split(/\s+/).filter(Boolean);
    const avatarInitials = parts.slice(0, 2).map(part => part[0]).join('').toUpperCase();
    const teacherNumber = store.users.filter(user => user.role === 'teacher').length + 1;
    const teacher = {
      id: `tch-${Date.now()}-${teacherNumber}`,
      role: 'teacher',
      name,
      title: String(body.title || '').trim(),
      email,
      password,
      phone: '',
      avatarInitials,
      avatarColor: '#7C3AED',
      classIds: Array.isArray(body.classIds) ? body.classIds : [],
      subjectIds: []
    };
    store.users.push(teacher);
    saveStore();
    broadcast('store:updated', { type: 'teacher', id: teacher.id });
    const safeTeacher = { ...teacher };
    delete safeTeacher.password;
    return sendJson(res, 201, { ok: true, user: safeTeacher });
  }

  // Reset demo data
  if (method === 'POST' && pathname === '/api/reset-demo') {
    store = buildSeedData();
    saveStore();
    broadcast('store:reset', { time: new Date().toISOString() });
    return sendJson(res, 200, { ok: true, store: publicStore(store) });
  }

  // --- Students ---
  if (method === 'POST' && pathname === '/api/students') {
    const body = await parseBody(req);
    const { name, rollNo, classId, parentName, parentEmail, parentPhone, dob } = body;
    if (!name || !rollNo || !classId || !parentName) {
      return sendJson(res, 400, { error: 'Student name, roll number, class, and parent name are required.' });
    }
    const cls = store.classes.find(c => c.id === classId);
    if (!cls) return sendJson(res, 404, { error: 'Class not found.' });

    const cleanName = String(name).trim();
    const cleanRoll = String(rollNo).trim();
    if (store.students.some(s => s.rollNo.toLowerCase() === cleanRoll.toLowerCase() && s.classId === classId)) {
      return sendJson(res, 400, { error: `Roll number ${cleanRoll} already exists in ${cls.name}.` });
    }

    const palette = ['#3B5BDB', '#0F9D8A', '#7C3AED', '#D97706', '#E11D48', '#0284C7', '#059669', '#9333EA', '#EA580C', '#0891B2'];
    const avatarColor = palette[store.students.length % palette.length];
    const parts = cleanName.split(/\s+/).filter(Boolean);
    const avatarInitials = (parts.length >= 2 ? parts[0][0] + parts[parts.length - 1][0] : cleanName.slice(0, 2)).toUpperCase();

    const cleanParentEmail = String(parentEmail || '').trim();
    const existingParent = cleanParentEmail
      ? store.users.find(u => u.role === 'parent' && u.email.toLowerCase() === cleanParentEmail.toLowerCase())
      : null;

    const student = {
      id: nextId('stu'),
      name: cleanName,
      rollNo: cleanRoll,
      classId,
      parentId: existingParent ? existingParent.id : nextId('par'),
      parentName: String(parentName).trim(),
      parentEmail: cleanParentEmail,
      parentPhone: String(parentPhone || '').trim(),
      avatarInitials,
      avatarColor,
      dob: dob || ''
    };

    store.students.push(student);

    if (existingParent) {
      existingParent.childIds = existingParent.childIds || [];
      if (!existingParent.childIds.includes(student.id)) existingParent.childIds.push(student.id);
    }

    // Add student as pending to existing homework in their class
    for (const hw of store.homework) {
      if (hw.classId === classId) {
        hw.submissions = hw.submissions || {};
        hw.submissions[student.id] = 'pending';
      }
    }

    const ntf = addNotification({
      audienceRole: 'teacher',
      studentId: student.id,
      category: 'general',
      title: 'New Student Enrolled',
      message: `${student.name} (${student.rollNo}) was added to ${cls.name}.`
    });
    saveStore();
    broadcast('students:updated', { action: 'create', student, notification: ntf });
    return sendJson(res, 201, { student, notification: ntf });
  }

  const stuMatch = pathname.match(/^\/api\/students\/([^/]+)$/);
  if (stuMatch && method === 'PUT') {
    const id = decodeURIComponent(stuMatch[1]);
    const idx = store.students.findIndex(s => s.id === id);
    if (idx === -1) return sendJson(res, 404, { error: 'Student not found.' });
    const body = await parseBody(req);
    const current = store.students[idx];
    const cleanName = body.name !== undefined ? String(body.name).trim() : current.name;
    const cleanRoll = body.rollNo !== undefined ? String(body.rollNo).trim() : current.rollNo;
    const newClassId = body.classId || current.classId;
    if (!cleanName || !cleanRoll) {
      return sendJson(res, 400, { error: 'Student name and roll number are required.' });
    }
    const parts = cleanName.split(/\s+/).filter(Boolean);
    const avatarInitials = (parts.length >= 2 ? parts[0][0] + parts[parts.length - 1][0] : cleanName.slice(0, 2)).toUpperCase();
    const updated = {
      ...current,
      name: cleanName,
      rollNo: cleanRoll,
      classId: newClassId,
      parentName: body.parentName !== undefined ? String(body.parentName).trim() : current.parentName,
      parentEmail: body.parentEmail !== undefined ? String(body.parentEmail).trim() : (current.parentEmail || ''),
      parentPhone: body.parentPhone !== undefined ? String(body.parentPhone).trim() : (current.parentPhone || ''),
      dob: body.dob !== undefined ? body.dob : (current.dob || ''),
      avatarInitials
    };
    store.students[idx] = updated;

    // Keep class references in sync if moved
    if (newClassId !== current.classId) {
      for (const m of store.marks) if (m.studentId === id) m.classId = newClassId;
      for (const a of store.attendance) if (a.studentId === id) a.classId = newClassId;
      for (const r of store.reports) if (r.studentId === id) r.classId = newClassId;
      for (const hw of store.homework) {
        if (hw.classId === newClassId) {
          hw.submissions = hw.submissions || {};
          if (!hw.submissions[id]) hw.submissions[id] = 'pending';
        }
      }
    }

    saveStore();
    broadcast('students:updated', { action: 'update', student: updated });
    return sendJson(res, 200, { student: updated });
  }

  if (stuMatch && method === 'DELETE') {
    const id = decodeURIComponent(stuMatch[1]);
    const idx = store.students.findIndex(s => s.id === id);
    if (idx === -1) return sendJson(res, 404, { error: 'Student not found.' });
    const [removed] = store.students.splice(idx, 1);

    // Clean up linked references
    for (const u of store.users) {
      if (u.childIds) u.childIds = u.childIds.filter(cid => cid !== id);
    }
    store.marks = store.marks.filter(m => m.studentId !== id);
    store.attendance = store.attendance.filter(a => a.studentId !== id);
    store.reports = store.reports.filter(r => r.studentId !== id);
    store.messages = store.messages.filter(m => m.studentId !== id);
    for (const hw of store.homework) {
      if (hw.submissions) delete hw.submissions[id];
      if (hw.parentAck) delete hw.parentAck[id];
    }

    saveStore();
    broadcast('students:updated', { action: 'delete', id: removed.id });
    return sendJson(res, 200, { ok: true, id: removed.id });
  }

  // --- Marks ---
  if (method === 'POST' && pathname === '/api/marks') {
    const body = await parseBody(req);
    const { studentId, subjectId, assessment, type, score, maxScore, date, term, teacherId, remarks } = body;
    if (!studentId || !subjectId || !assessment || score === undefined || !maxScore) {
      return sendJson(res, 400, { error: 'Missing required mark fields.' });
    }
    const stu = store.students.find(s => s.id === studentId);
    if (!stu) return sendJson(res, 404, { error: 'Student not found.' });
    const numScore = Number(score);
    const numMax = Number(maxScore);
    if (Number.isNaN(numScore) || Number.isNaN(numMax) || numMax <= 0 || numScore < 0 || numScore > numMax) {
      return sendJson(res, 400, { error: 'Score must be between 0 and max marks.' });
    }
    const mark = {
      id: nextId('mk'),
      studentId,
      classId: stu.classId,
      subjectId,
      assessment: String(assessment).trim(),
      type: type || 'Unit Test',
      score: numScore,
      maxScore: numMax,
      date: date || store.meta.currentDate,
      term: term || 'Term 2',
      teacherId: teacherId || 'tch-1',
      remarks: String(remarks || '').trim()
    };
    store.marks.push(mark);
    const pct = Math.round((numScore / numMax) * 100);
    const ntf = addNotification({
      audienceRole: 'parent',
      studentId,
      category: 'marks',
      title: `New ${getSubjectName(subjectId)} Score`,
      message: `${stu.name} scored ${numScore}/${numMax} (${pct}%) in ${mark.assessment}.`
    });
    saveStore();
    broadcast('marks:updated', { action: 'create', mark, notification: ntf });
    return sendJson(res, 201, { mark, notification: ntf });
  }

  const markMatch = pathname.match(/^\/api\/marks\/([^/]+)$/);
  if (markMatch && method === 'PUT') {
    const id = decodeURIComponent(markMatch[1]);
    const idx = store.marks.findIndex(m => m.id === id);
    if (idx === -1) return sendJson(res, 404, { error: 'Mark record not found.' });
    const body = await parseBody(req);
    const current = store.marks[idx];
    const numScore = body.score !== undefined ? Number(body.score) : current.score;
    const numMax = body.maxScore !== undefined ? Number(body.maxScore) : current.maxScore;
    if (Number.isNaN(numScore) || Number.isNaN(numMax) || numMax <= 0 || numScore < 0 || numScore > numMax) {
      return sendJson(res, 400, { error: 'Score must be between 0 and max marks.' });
    }
    const updated = {
      ...current,
      score: numScore,
      maxScore: numMax,
      assessment: body.assessment !== undefined ? String(body.assessment).trim() : current.assessment,
      remarks: body.remarks !== undefined ? String(body.remarks).trim() : current.remarks,
      date: body.date || current.date
    };
    store.marks[idx] = updated;
    const pct = Math.round((numScore / numMax) * 100);
    const ntf = addNotification({
      audienceRole: 'parent',
      studentId: updated.studentId,
      category: 'marks',
      title: `${getSubjectName(updated.subjectId)} Score Updated`,
      message: `${getStudentName(updated.studentId)}: ${numScore}/${numMax} (${pct}%) in ${updated.assessment}.`
    });
    saveStore();
    broadcast('marks:updated', { action: 'update', mark: updated, notification: ntf });
    return sendJson(res, 200, { mark: updated, notification: ntf });
  }

  if (markMatch && method === 'DELETE') {
    const id = decodeURIComponent(markMatch[1]);
    const idx = store.marks.findIndex(m => m.id === id);
    if (idx === -1) return sendJson(res, 404, { error: 'Mark record not found.' });
    const [removed] = store.marks.splice(idx, 1);
    saveStore();
    broadcast('marks:updated', { action: 'delete', id: removed.id });
    return sendJson(res, 200, { ok: true, id: removed.id });
  }

  // --- Attendance ---
  if (method === 'POST' && pathname === '/api/attendance/batch') {
    const body = await parseBody(req);
    const { classId, date, records, teacherId } = body;
    if (!classId || !date || !Array.isArray(records)) {
      return sendJson(res, 400, { error: 'Invalid attendance payload.' });
    }
    const validStatuses = new Set(['present', 'absent', 'late', 'excused']);
    const saved = [];
    const alerts = [];

    for (const r of records) {
      if (!r.studentId || !validStatuses.has(r.status)) continue;
      const idx = store.attendance.findIndex(a => a.studentId === r.studentId && a.date === date);
      const entry = {
        id: idx >= 0 ? store.attendance[idx].id : nextId('att'),
        studentId: r.studentId,
        classId,
        date,
        status: r.status,
        note: String(r.note || '').trim(),
        updatedBy: teacherId || 'tch-1'
      };
      if (idx >= 0) {
        store.attendance[idx] = entry;
      } else {
        store.attendance.push(entry);
      }
      saved.push(entry);

      if (r.status === 'absent' || r.status === 'late') {
        const label = r.status === 'absent' ? 'Absent' : 'Late Arrival';
        alerts.push(addNotification({
          audienceRole: 'parent',
          studentId: r.studentId,
          category: 'attendance',
          title: `${label} Recorded (${date})`,
          message: `${getStudentName(r.studentId)} was marked ${r.status}${entry.note ? ` — ${entry.note}` : ''}.`
        }));
      }
    }

    if (alerts.length === 0 && saved.length > 0) {
      const sampleStudent = saved.find(s => s.studentId === 'stu-1') || saved[0];
      alerts.push(addNotification({
        audienceRole: 'parent',
        studentId: sampleStudent.studentId,
        category: 'attendance',
        title: `Attendance Updated (${date})`,
        message: `Daily attendance for ${date} has been posted.`
      }));
    }

    saveStore();
    broadcast('attendance:updated', { classId, date, records: saved, notifications: alerts });
    return sendJson(res, 200, { ok: true, records: saved, notifications: alerts });
  }

  // --- Homework ---
  if (method === 'POST' && pathname === '/api/homework') {
    const body = await parseBody(req);
    const { classId, subjectId, title, description, dueDate, priority, teacherId } = body;
    if (!classId || !subjectId || !title || !dueDate) {
      return sendJson(res, 400, { error: 'Missing required homework fields.' });
    }
    const classStudents = store.students.filter(s => s.classId === classId);
    const submissions = {};
    for (const s of classStudents) submissions[s.id] = 'pending';

    const hw = {
      id: nextId('hw'),
      classId,
      subjectId,
      title: String(title).trim(),
      description: String(description || '').trim(),
      dueDate,
      assignedDate: store.meta.currentDate,
      priority: priority || 'medium',
      teacherId: teacherId || 'tch-1',
      submissions,
      parentAck: {}
    };
    store.homework.unshift(hw);
    const ntf = addNotification({
      audienceRole: 'parent',
      studentId: classStudents[0] ? classStudents[0].id : null,
      category: 'homework',
      title: `New ${getSubjectName(subjectId)} Homework`,
      message: `"${hw.title}" due ${hw.dueDate}.`
    });
    saveStore();
    broadcast('homework:updated', { action: 'create', homework: hw, notification: ntf });
    return sendJson(res, 201, { homework: hw, notification: ntf });
  }

  const hwSubMatch = pathname.match(/^\/api\/homework\/([^/]+)\/submission$/);
  if (hwSubMatch && method === 'PUT') {
    const id = decodeURIComponent(hwSubMatch[1]);
    const hw = store.homework.find(h => h.id === id);
    if (!hw) return sendJson(res, 404, { error: 'Homework not found.' });
    const body = await parseBody(req);
    const { studentId, status } = body;
    const valid = new Set(['pending', 'submitted', 'late', 'missing']);
    if (!studentId || !valid.has(status)) {
      return sendJson(res, 400, { error: 'Invalid submission status.' });
    }
    hw.submissions[studentId] = status;
    let ntf = null;
    if (status === 'missing' || status === 'submitted' || status === 'late') {
      ntf = addNotification({
        audienceRole: 'parent',
        studentId,
        category: 'homework',
        title: `Homework Status: ${status.toUpperCase()}`,
        message: `${getStudentName(studentId)} — "${hw.title}" marked ${status}.`
      });
    }
    saveStore();
    broadcast('homework:updated', { action: 'submission', homework: hw, studentId, status, notification: ntf });
    return sendJson(res, 200, { homework: hw, notification: ntf });
  }

  const hwAckMatch = pathname.match(/^\/api\/homework\/([^/]+)\/ack$/);
  if (hwAckMatch && method === 'PUT') {
    const id = decodeURIComponent(hwAckMatch[1]);
    const hw = store.homework.find(h => h.id === id);
    if (!hw) return sendJson(res, 404, { error: 'Homework not found.' });
    const body = await parseBody(req);
    const { studentId, acknowledged } = body;
    if (!studentId) return sendJson(res, 400, { error: 'Missing studentId.' });
    hw.parentAck = hw.parentAck || {};
    hw.parentAck[studentId] = Boolean(acknowledged);
    const ntf = acknowledged ? addNotification({
      audienceRole: 'teacher',
      studentId,
      category: 'homework',
      title: 'Homework Acknowledged',
      message: `Parent acknowledged "${hw.title}" for ${getStudentName(studentId)}.`
    }) : null;
    saveStore();
    broadcast('homework:updated', { action: 'ack', homework: hw, studentId, acknowledged: Boolean(acknowledged), notification: ntf });
    return sendJson(res, 200, { homework: hw, notification: ntf });
  }

  const hwDeleteMatch = pathname.match(/^\/api\/homework\/([^/]+)$/);
  if (hwDeleteMatch && method === 'DELETE') {
    const id = decodeURIComponent(hwDeleteMatch[1]);
    const idx = store.homework.findIndex(h => h.id === id);
    if (idx === -1) return sendJson(res, 404, { error: 'Homework not found.' });
    const [removed] = store.homework.splice(idx, 1);
    saveStore();
    broadcast('homework:updated', { action: 'delete', id: removed.id });
    return sendJson(res, 200, { ok: true, id: removed.id });
  }

  // --- Reports ---
  if (method === 'POST' && pathname === '/api/reports') {
    const body = await parseBody(req);
    const {
      studentId, term, teacherId, effortRating, conductRating,
      strengths, improvements, actionPlan, teacherComment
    } = body;
    const stu = store.students.find(s => s.id === studentId);
    if (!stu || !term || !teacherComment) {
      return sendJson(res, 400, { error: 'Student, term, and teacher comment are required.' });
    }

    // Compute live subject snapshot from current marks
    const stuMarks = store.marks.filter(m => m.studentId === studentId);
    const bySub = {};
    for (const m of stuMarks) {
      if (!bySub[m.subjectId]) bySub[m.subjectId] = [];
      bySub[m.subjectId].push((m.score / m.maxScore) * 100);
    }
    const toGrade = p => (p >= 92 ? 'A+' : p >= 85 ? 'A' : p >= 80 ? 'A-' : p >= 75 ? 'B+' : p >= 70 ? 'B' : p >= 65 ? 'C+' : p >= 60 ? 'C' : 'D');
    const subjectSnapshot = Object.entries(bySub).map(([subjectId, vals]) => {
      const pct = Math.round(vals.reduce((a, b) => a + b, 0) / vals.length);
      return { subjectId, pct, grade: toGrade(pct) };
    });
    const overallPct = subjectSnapshot.length
      ? Math.round(subjectSnapshot.reduce((a, b) => a + b.pct, 0) / subjectSnapshot.length)
      : 0;

    const stuAtt = store.attendance.filter(a => a.studentId === studentId);
    const attGood = stuAtt.filter(a => a.status === 'present' || a.status === 'excused').length;
    const attendancePct = stuAtt.length ? Math.round((attGood / stuAtt.length) * 100) : 100;

    const report = {
      id: nextId('rep'),
      studentId,
      classId: stu.classId,
      term: String(term).trim(),
      publishedDate: store.meta.currentDate,
      teacherId: teacherId || 'tch-1',
      overallGrade: toGrade(overallPct),
      overallPct,
      attendancePct,
      effortRating: effortRating || 'Good',
      conductRating: conductRating || 'Very Good',
      strengths: Array.isArray(strengths) ? strengths.filter(Boolean) : [],
      improvements: Array.isArray(improvements) ? improvements.filter(Boolean) : [],
      actionPlan: String(actionPlan || '').trim(),
      teacherComment: String(teacherComment).trim(),
      subjectSnapshot
    };
    store.reports.unshift(report);
    const ntf = addNotification({
      audienceRole: 'parent',
      studentId,
      category: 'report',
      title: 'New Performance Report Published',
      message: `${report.term} for ${stu.name} is now available (${report.overallGrade} · ${overallPct}%).`
    });
    saveStore();
    broadcast('report:published', { report, notification: ntf });
    return sendJson(res, 201, { report, notification: ntf });
  }

  // --- Messages ---
  if (method === 'POST' && pathname === '/api/messages') {
    const body = await parseBody(req);
    const { studentId, parentId, teacherId, senderId, senderRole, tag, body: text } = body;
    if (!studentId || !teacherId || !senderRole || !text || !String(text).trim()) {
      return sendJson(res, 400, { error: 'Missing required message fields.' });
    }
    const stu = store.students.find(s => s.id === studentId);
    const msg = {
      id: nextId('msg'),
      studentId,
      parentId: parentId || (stu ? stu.parentId : 'par-1'),
      teacherId,
      senderId: senderId || (senderRole === 'parent' ? 'par-1' : teacherId),
      senderRole,
      tag: tag || 'General',
      body: String(text).trim(),
      timestamp: new Date().toISOString(),
      readByParent: senderRole === 'parent',
      readByTeacher: senderRole === 'teacher'
    };
    store.messages.push(msg);
    const sender = store.users.find(u => u.id === msg.senderId);
    const ntf = addNotification({
      audienceRole: senderRole === 'teacher' ? 'parent' : 'teacher',
      studentId,
      category: 'message',
      title: `New Message from ${sender ? sender.name : (senderRole === 'teacher' ? 'Teacher' : 'Parent')}`,
      message: msg.body.length > 90 ? msg.body.slice(0, 87) + '...' : msg.body
    });
    saveStore();
    broadcast('message:sent', { message: msg, notification: ntf });
    return sendJson(res, 201, { message: msg, notification: ntf });
  }

  if (method === 'POST' && pathname === '/api/messages/read') {
    const body = await parseBody(req);
    const { studentId, teacherId, role } = body;
    let changed = 0;
    for (const m of store.messages) {
      if (m.studentId === studentId && m.teacherId === teacherId) {
        if (role === 'parent' && !m.readByParent) {
          m.readByParent = true;
          changed++;
        } else if (role === 'teacher' && !m.readByTeacher) {
          m.readByTeacher = true;
          changed++;
        }
      }
    }
    if (changed > 0) {
      saveStore();
      broadcast('messages:read', { studentId, teacherId, role });
    }
    return sendJson(res, 200, { ok: true, changed });
  }

  // --- Notifications ---
  if (method === 'POST' && pathname === '/api/notifications/read-all') {
    const body = await parseBody(req);
    const { role } = body;
    for (const n of store.notifications) {
      if (!role || n.audienceRole === role) n.read = true;
    }
    saveStore();
    broadcast('notifications:read', { role: role || 'all' });
    return sendJson(res, 200, { ok: true });
  }

  return sendJson(res, 404, { error: 'API route not found.' });
}

// --- Static file server ---
function serveStatic(req, res, pathname) {
  let filePath = pathname === '/' ? '/index.html' : pathname;
  const safePath = path.normalize(filePath).replace(/^(\.\.[/\\])+/, '');
  const fullPath = path.join(PUBLIC_DIR, safePath);

  if (!fullPath.startsWith(PUBLIC_DIR)) {
    res.writeHead(403);
    return res.end('Forbidden');
  }

  fs.stat(fullPath, (err, stats) => {
    if (err || !stats.isFile()) {
      const indexPath = path.join(PUBLIC_DIR, 'index.html');
      fs.readFile(indexPath, (iErr, content) => {
        if (iErr) {
          res.writeHead(404);
          return res.end('Not found');
        }
        res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' });
        res.end(content);
      });
      return;
    }
    const ext = path.extname(fullPath).toLowerCase();
    res.writeHead(200, { 'Content-Type': MIME_TYPES[ext] || 'application/octet-stream' });
    fs.createReadStream(fullPath).pipe(res);
  });
}

// --- Server ---
const server = http.createServer(async (req, res) => {
  try {
    const urlObj = new URL(req.url, `http://${req.headers.host || 'localhost'}`);
    if (urlObj.pathname.startsWith('/api/')) {
      return await handleApi(req, res, urlObj);
    }
    return serveStatic(req, res, urlObj.pathname);
  } catch (err) {
    console.error('Server error:', err);
    if (!res.headersSent) {
      sendJson(res, 500, { error: err.message || 'Internal server error' });
    }
  }
});

server.listen(PORT, () => {
  console.log(`BrightBridge Academic Portal running at http://localhost:${PORT}`);
});
