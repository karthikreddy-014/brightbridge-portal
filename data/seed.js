'use strict';

function buildSeedData() {
  const classes = [
    { id: 'cls-8a', name: 'Grade 8A', section: 'Section A', room: 'Room 204', homeroomTeacherId: 'tch-1', academicYear: '2026–2027' },
    { id: 'cls-5b', name: 'Grade 5B', section: 'Section B', room: 'Room 112', homeroomTeacherId: 'tch-2', academicYear: '2026–2027' }
  ];

  const subjects = [
    { id: 'math', name: 'Mathematics', color: '#3B5BDB', short: 'Math' },
    { id: 'sci', name: 'Science', color: '#0F9D8A', short: 'Sci' },
    { id: 'eng', name: 'English Literature', color: '#7C3AED', short: 'Eng' },
    { id: 'hist', name: 'Social Studies', color: '#D97706', short: 'Hist' },
    { id: 'cs', name: 'Computer Science', color: '#0284C7', short: 'CS' }
  ];

  const users = [
    {
      id: 'par-1',
      role: 'parent',
      name: 'Priya Sharma',
      email: 'priya.sharma@parent.brightbridge.edu',
      password: 'BrightBridge123!',
      phone: '+91 98204 51209',
      avatarInitials: 'PS',
      avatarColor: '#3B5BDB',
      childIds: ['stu-1', 'stu-2']
    },
    {
      id: 'tch-1',
      role: 'teacher',
      name: 'Ms. Rachel Mehta',
      title: 'Homeroom 8A · Mathematics & CS',
      email: 'r.mehta@brightbridge.edu',
      password: 'BrightBridge123!',
      phone: '+91 98201 33410',
      avatarInitials: 'RM',
      avatarColor: '#0F9D8A',
      classIds: ['cls-8a', 'cls-5b'],
      subjectIds: ['math', 'cs']
    },
    {
      id: 'tch-2',
      role: 'teacher',
      name: 'Mr. David Chen',
      title: 'Homeroom 5B · Science & English',
      email: 'd.chen@brightbridge.edu',
      password: 'BrightBridge123!',
      phone: '+91 98201 77824',
      avatarInitials: 'DC',
      avatarColor: '#7C3AED',
      classIds: ['cls-8a', 'cls-5b'],
      subjectIds: ['sci', 'eng', 'hist']
    }
  ];

  const students = [
    { id: 'stu-1', name: 'Aarav Sharma', rollNo: '8A-01', classId: 'cls-8a', parentId: 'par-1', parentName: 'Priya Sharma', avatarInitials: 'AS', avatarColor: '#3B5BDB', dob: '2013-04-12' },
    { id: 'stu-2', name: 'Ananya Sharma', rollNo: '5B-04', classId: 'cls-5b', parentId: 'par-1', parentName: 'Priya Sharma', avatarInitials: 'AN', avatarColor: '#0F9D8A', dob: '2016-08-29' },
    { id: 'stu-3', name: 'Rohan Patel', rollNo: '8A-02', classId: 'cls-8a', parentId: 'par-2', parentName: 'Meera Patel', avatarInitials: 'RP', avatarColor: '#D97706', dob: '2013-01-19' },
    { id: 'stu-4', name: 'Maya Nair', rollNo: '8A-03', classId: 'cls-8a', parentId: 'par-3', parentName: 'Suresh Nair', avatarInitials: 'MN', avatarColor: '#7C3AED', dob: '2013-06-05' },
    { id: 'stu-5', name: 'Kabir Verma', rollNo: '8A-04', classId: 'cls-8a', parentId: 'par-4', parentName: 'Neha Verma', avatarInitials: 'KV', avatarColor: '#E11D48', dob: '2013-09-22' },
    { id: 'stu-6', name: 'Diya Krishnan', rollNo: '8A-05', classId: 'cls-8a', parentId: 'par-5', parentName: 'Arvind Krishnan', avatarInitials: 'DK', avatarColor: '#0284C7', dob: '2013-03-14' },
    { id: 'stu-7', name: 'Vivaan Rao', rollNo: '8A-06', classId: 'cls-8a', parentId: 'par-6', parentName: 'Sunita Rao', avatarInitials: 'VR', avatarColor: '#059669', dob: '2013-11-02' },
    { id: 'stu-8', name: 'Zoya Khan', rollNo: '5B-01', classId: 'cls-5b', parentId: 'par-7', parentName: 'Farhan Khan', avatarInitials: 'ZK', avatarColor: '#9333EA', dob: '2016-02-18' },
    { id: 'stu-9', name: 'Ishaan Gupta', rollNo: '5B-02', classId: 'cls-5b', parentId: 'par-8', parentName: 'Kavita Gupta', avatarInitials: 'IG', avatarColor: '#EA580C', dob: '2016-05-09' },
    { id: 'stu-10', name: 'Saanvi Joshi', rollNo: '5B-03', classId: 'cls-5b', parentId: 'par-9', parentName: 'Amit Joshi', avatarInitials: 'SJ', avatarColor: '#0891B2', dob: '2016-10-30' }
  ];

  // Assessments / Marks (rich trend data across Sep–Dec 2026)
  const marks = [
    // Aarav Sharma (8A) - strong in CS & English, improving in Science, needs attention in Math
    { id: 'mk-1', studentId: 'stu-1', classId: 'cls-8a', subjectId: 'math', assessment: 'Unit Test 1: Integers', type: 'Unit Test', score: 78, maxScore: 100, date: '2026-09-18', term: 'Term 1', teacherId: 'tch-1', remarks: 'Good conceptual grasp; double-check negative signs.' },
    { id: 'mk-2', studentId: 'stu-1', classId: 'cls-8a', subjectId: 'math', assessment: 'Quiz: Linear Equations', type: 'Quiz', score: 14, maxScore: 20, date: '2026-10-21', term: 'Term 1', teacherId: 'tch-1', remarks: 'Missed steps in word problems. Practice sheet assigned.' },
    { id: 'mk-3', studentId: 'stu-1', classId: 'cls-8a', subjectId: 'math', assessment: 'Mid-Term Exam', type: 'Exam', score: 66, maxScore: 100, date: '2026-11-12', term: 'Term 1', teacherId: 'tch-1', remarks: 'Struggled with geometry proofs and time management.' },
    { id: 'mk-4', studentId: 'stu-1', classId: 'cls-8a', subjectId: 'math', assessment: 'Unit Test 2: Quadrilaterals', type: 'Unit Test', score: 68, maxScore: 100, date: '2026-12-09', term: 'Term 2', teacherId: 'tch-1', remarks: 'Slight improvement; recommend 20 min daily practice on theorems.' },

    { id: 'mk-5', studentId: 'stu-1', classId: 'cls-8a', subjectId: 'sci', assessment: 'Lab Report: Cell Structure', type: 'Lab', score: 41, maxScore: 50, date: '2026-09-25', term: 'Term 1', teacherId: 'tch-2', remarks: 'Accurate diagrams and neat observation table.' },
    { id: 'mk-6', studentId: 'stu-1', classId: 'cls-8a', subjectId: 'sci', assessment: 'Mid-Term Exam', type: 'Exam', score: 79, maxScore: 100, date: '2026-11-14', term: 'Term 1', teacherId: 'tch-2', remarks: 'Solid understanding of Force & Pressure.' },
    { id: 'mk-7', studentId: 'stu-1', classId: 'cls-8a', subjectId: 'sci', assessment: 'Quiz: Light & Reflection', type: 'Quiz', score: 17, maxScore: 20, date: '2026-12-11', term: 'Term 2', teacherId: 'tch-2', remarks: 'Strong progress! Confident with ray diagrams.' },

    { id: 'mk-8', studentId: 'stu-1', classId: 'cls-8a', subjectId: 'eng', assessment: 'Essay: Persuasive Writing', type: 'Assignment', score: 45, maxScore: 50, date: '2026-10-08', term: 'Term 1', teacherId: 'tch-2', remarks: 'Expressive vocabulary and clear thesis.' },
    { id: 'mk-9', studentId: 'stu-1', classId: 'cls-8a', subjectId: 'eng', assessment: 'Mid-Term Exam', type: 'Exam', score: 88, maxScore: 100, date: '2026-11-16', term: 'Term 1', teacherId: 'tch-2', remarks: 'Excellent reading comprehension and analysis.' },
    { id: 'mk-10', studentId: 'stu-1', classId: 'cls-8a', subjectId: 'eng', assessment: 'Poetry Analysis', type: 'Unit Test', score: 46, maxScore: 50, date: '2026-12-14', term: 'Term 2', teacherId: 'tch-2', remarks: 'Consistently thoughtful literary interpretations.' },

    { id: 'mk-11', studentId: 'stu-1', classId: 'cls-8a', subjectId: 'hist', assessment: 'Unit Test 1: Modern India', type: 'Unit Test', score: 74, maxScore: 100, date: '2026-10-14', term: 'Term 1', teacherId: 'tch-2', remarks: 'Good timelines; expand analytical answers.' },
    { id: 'mk-12', studentId: 'stu-1', classId: 'cls-8a', subjectId: 'hist', assessment: 'Mid-Term Exam', type: 'Exam', score: 72, maxScore: 100, date: '2026-11-18', term: 'Term 1', teacherId: 'tch-2', remarks: 'Needs more detail on constitutional amendments.' },

    { id: 'mk-13', studentId: 'stu-1', classId: 'cls-8a', subjectId: 'cs', assessment: 'Python Loops Practical', type: 'Lab', score: 48, maxScore: 50, date: '2026-10-28', term: 'Term 1', teacherId: 'tch-1', remarks: 'Clean, well-commented code. Helped peers debug.' },
    { id: 'mk-14', studentId: 'stu-1', classId: 'cls-8a', subjectId: 'cs', assessment: 'Mid-Term Exam', type: 'Exam', score: 94, maxScore: 100, date: '2026-11-20', term: 'Term 1', teacherId: 'tch-1', remarks: 'Top scorer in Grade 8A!' },

    // Classmates 8A for realistic class averages & teacher management
    { id: 'mk-15', studentId: 'stu-3', classId: 'cls-8a', subjectId: 'math', assessment: 'Mid-Term Exam', type: 'Exam', score: 82, maxScore: 100, date: '2026-11-12', term: 'Term 1', teacherId: 'tch-1', remarks: 'Accurate work throughout.' },
    { id: 'mk-16', studentId: 'stu-4', classId: 'cls-8a', subjectId: 'math', assessment: 'Mid-Term Exam', type: 'Exam', score: 91, maxScore: 100, date: '2026-11-12', term: 'Term 1', teacherId: 'tch-1', remarks: 'Outstanding problem-solving.' },
    { id: 'mk-17', studentId: 'stu-5', classId: 'cls-8a', subjectId: 'math', assessment: 'Mid-Term Exam', type: 'Exam', score: 54, maxScore: 100, date: '2026-11-12', term: 'Term 1', teacherId: 'tch-1', remarks: 'Needs extra support session on algebra.' },
    { id: 'mk-18', studentId: 'stu-6', classId: 'cls-8a', subjectId: 'math', assessment: 'Mid-Term Exam', type: 'Exam', score: 85, maxScore: 100, date: '2026-11-12', term: 'Term 1', teacherId: 'tch-1', remarks: 'Very consistent performer.' },
    { id: 'mk-19', studentId: 'stu-7', classId: 'cls-8a', subjectId: 'math', assessment: 'Mid-Term Exam', type: 'Exam', score: 77, maxScore: 100, date: '2026-11-12', term: 'Term 1', teacherId: 'tch-1', remarks: 'Shows steady effort.' },

    { id: 'mk-20', studentId: 'stu-3', classId: 'cls-8a', subjectId: 'sci', assessment: 'Mid-Term Exam', type: 'Exam', score: 75, maxScore: 100, date: '2026-11-14', term: 'Term 1', teacherId: 'tch-2', remarks: 'Review chemical equations.' },
    { id: 'mk-21', studentId: 'stu-4', classId: 'cls-8a', subjectId: 'sci', assessment: 'Mid-Term Exam', type: 'Exam', score: 93, maxScore: 100, date: '2026-11-14', term: 'Term 1', teacherId: 'tch-2', remarks: 'Exemplary scientific writing.' },
    { id: 'mk-22', studentId: 'stu-5', classId: 'cls-8a', subjectId: 'sci', assessment: 'Mid-Term Exam', type: 'Exam', score: 61, maxScore: 100, date: '2026-11-14', term: 'Term 1', teacherId: 'tch-2', remarks: 'Needs revision on Force laws.' },
    { id: 'mk-23', studentId: 'stu-6', classId: 'cls-8a', subjectId: 'sci', assessment: 'Mid-Term Exam', type: 'Exam', score: 84, maxScore: 100, date: '2026-11-14', term: 'Term 1', teacherId: 'tch-2', remarks: 'Good lab intuition.' },
    { id: 'mk-24', studentId: 'stu-7', classId: 'cls-8a', subjectId: 'sci', assessment: 'Mid-Term Exam', type: 'Exam', score: 76, maxScore: 100, date: '2026-11-14', term: 'Term 1', teacherId: 'tch-2', remarks: 'Participating more in class.' },

    { id: 'mk-25', studentId: 'stu-3', classId: 'cls-8a', subjectId: 'eng', assessment: 'Mid-Term Exam', type: 'Exam', score: 78, maxScore: 100, date: '2026-11-16', term: 'Term 1', teacherId: 'tch-2', remarks: 'Good structure.' },
    { id: 'mk-26', studentId: 'stu-4', classId: 'cls-8a', subjectId: 'eng', assessment: 'Mid-Term Exam', type: 'Exam', score: 90, maxScore: 100, date: '2026-11-16', term: 'Term 1', teacherId: 'tch-2', remarks: 'Very strong essay.' },
    { id: 'mk-27', studentId: 'stu-5', classId: 'cls-8a', subjectId: 'eng', assessment: 'Mid-Term Exam', type: 'Exam', score: 67, maxScore: 100, date: '2026-11-16', term: 'Term 1', teacherId: 'tch-2', remarks: 'Grammar review advised.' },
    { id: 'mk-28', studentId: 'stu-6', classId: 'cls-8a', subjectId: 'eng', assessment: 'Mid-Term Exam', type: 'Exam', score: 86, maxScore: 100, date: '2026-11-16', term: 'Term 1', teacherId: 'tch-2', remarks: 'Creative expression.' },
    { id: 'mk-29', studentId: 'stu-7', classId: 'cls-8a', subjectId: 'eng', assessment: 'Mid-Term Exam', type: 'Exam', score: 74, maxScore: 100, date: '2026-11-16', term: 'Term 1', teacherId: 'tch-2', remarks: 'Good oral participation.' },

    { id: 'mk-30', studentId: 'stu-3', classId: 'cls-8a', subjectId: 'hist', assessment: 'Mid-Term Exam', type: 'Exam', score: 80, maxScore: 100, date: '2026-11-18', term: 'Term 1', teacherId: 'tch-2', remarks: 'Strong map work.' },
    { id: 'mk-31', studentId: 'stu-4', classId: 'cls-8a', subjectId: 'hist', assessment: 'Mid-Term Exam', type: 'Exam', score: 89, maxScore: 100, date: '2026-11-18', term: 'Term 1', teacherId: 'tch-2', remarks: 'Insightful answers.' },
    { id: 'mk-32', studentId: 'stu-5', classId: 'cls-8a', subjectId: 'hist', assessment: 'Mid-Term Exam', type: 'Exam', score: 59, maxScore: 100, date: '2026-11-18', term: 'Term 1', teacherId: 'tch-2', remarks: 'Review key dates & events.' },
    { id: 'mk-33', studentId: 'stu-6', classId: 'cls-8a', subjectId: 'hist', assessment: 'Mid-Term Exam', type: 'Exam', score: 82, maxScore: 100, date: '2026-11-18', term: 'Term 1', teacherId: 'tch-2', remarks: 'Well-structured responses.' },
    { id: 'mk-34', studentId: 'stu-7', classId: 'cls-8a', subjectId: 'hist', assessment: 'Mid-Term Exam', type: 'Exam', score: 76, maxScore: 100, date: '2026-11-18', term: 'Term 1', teacherId: 'tch-2', remarks: 'Steady progress.' },

    { id: 'mk-35', studentId: 'stu-3', classId: 'cls-8a', subjectId: 'cs', assessment: 'Mid-Term Exam', type: 'Exam', score: 84, maxScore: 100, date: '2026-11-20', term: 'Term 1', teacherId: 'tch-1', remarks: 'Good logic.' },
    { id: 'mk-36', studentId: 'stu-4', classId: 'cls-8a', subjectId: 'cs', assessment: 'Mid-Term Exam', type: 'Exam', score: 88, maxScore: 100, date: '2026-11-20', term: 'Term 1', teacherId: 'tch-1', remarks: 'Neat syntax.' },
    { id: 'mk-37', studentId: 'stu-5', classId: 'cls-8a', subjectId: 'cs', assessment: 'Mid-Term Exam', type: 'Exam', score: 70, maxScore: 100, date: '2026-11-20', term: 'Term 1', teacherId: 'tch-1', remarks: 'Practice debugging loops.' },
    { id: 'mk-38', studentId: 'stu-6', classId: 'cls-8a', subjectId: 'cs', assessment: 'Mid-Term Exam', type: 'Exam', score: 90, maxScore: 100, date: '2026-11-20', term: 'Term 1', teacherId: 'tch-1', remarks: 'Excellent project.' },
    { id: 'mk-39', studentId: 'stu-7', classId: 'cls-8a', subjectId: 'cs', assessment: 'Mid-Term Exam', type: 'Exam', score: 79, maxScore: 100, date: '2026-11-20', term: 'Term 1', teacherId: 'tch-1', remarks: 'Solid fundamentals.' },

    // Ananya Sharma (5B) - all-rounder
    { id: 'mk-40', studentId: 'stu-2', classId: 'cls-5b', subjectId: 'math', assessment: 'Unit Test 1: Fractions', type: 'Unit Test', score: 44, maxScore: 50, date: '2026-10-05', term: 'Term 1', teacherId: 'tch-1', remarks: 'Confident with equivalent fractions.' },
    { id: 'mk-41', studentId: 'stu-2', classId: 'cls-5b', subjectId: 'math', assessment: 'Mid-Term Exam', type: 'Exam', score: 89, maxScore: 100, date: '2026-11-12', term: 'Term 1', teacherId: 'tch-1', remarks: 'Wonderful neatness and accuracy.' },
    { id: 'mk-42', studentId: 'stu-2', classId: 'cls-5b', subjectId: 'sci', assessment: 'Mid-Term Exam', type: 'Exam', score: 92, maxScore: 100, date: '2026-11-14', term: 'Term 1', teacherId: 'tch-2', remarks: 'Enthusiastic about plant biology project.' },
    { id: 'mk-43', studentId: 'stu-2', classId: 'cls-5b', subjectId: 'eng', assessment: 'Story Writing', type: 'Assignment', score: 46, maxScore: 50, date: '2026-11-25', term: 'Term 1', teacherId: 'tch-2', remarks: 'Imaginative storytelling!' },
    { id: 'mk-44', studentId: 'stu-2', classId: 'cls-5b', subjectId: 'hist', assessment: 'Map Quiz: Rivers of India', type: 'Quiz', score: 15, maxScore: 20, date: '2026-12-08', term: 'Term 2', teacherId: 'tch-2', remarks: 'Review eastern coastal rivers.' },
    { id: 'mk-45', studentId: 'stu-2', classId: 'cls-5b', subjectId: 'cs', assessment: 'Scratch Animation', type: 'Lab', score: 47, maxScore: 50, date: '2026-12-10', term: 'Term 2', teacherId: 'tch-1', remarks: 'Creative interactive sprite sequence.' },

    // Classmates 5B
    { id: 'mk-46', studentId: 'stu-8', classId: 'cls-5b', subjectId: 'math', assessment: 'Mid-Term Exam', type: 'Exam', score: 84, maxScore: 100, date: '2026-11-12', term: 'Term 1', teacherId: 'tch-1', remarks: 'Good effort.' },
    { id: 'mk-47', studentId: 'stu-9', classId: 'cls-5b', subjectId: 'math', assessment: 'Mid-Term Exam', type: 'Exam', score: 71, maxScore: 100, date: '2026-11-12', term: 'Term 1', teacherId: 'tch-1', remarks: 'Practice multiplication drills.' },
    { id: 'mk-48', studentId: 'stu-10', classId: 'cls-5b', subjectId: 'math', assessment: 'Mid-Term Exam', type: 'Exam', score: 86, maxScore: 100, date: '2026-11-12', term: 'Term 1', teacherId: 'tch-1', remarks: 'Quick thinker.' },
    { id: 'mk-49', studentId: 'stu-8', classId: 'cls-5b', subjectId: 'sci', assessment: 'Mid-Term Exam', type: 'Exam', score: 80, maxScore: 100, date: '2026-11-14', term: 'Term 1', teacherId: 'tch-2', remarks: 'Good curiosity.' },
    { id: 'mk-50', studentId: 'stu-9', classId: 'cls-5b', subjectId: 'sci', assessment: 'Mid-Term Exam', type: 'Exam', score: 74, maxScore: 100, date: '2026-11-14', term: 'Term 1', teacherId: 'tch-2', remarks: 'Neat notebook.' },
    { id: 'mk-51', studentId: 'stu-10', classId: 'cls-5b', subjectId: 'sci', assessment: 'Mid-Term Exam', type: 'Exam', score: 88, maxScore: 100, date: '2026-11-14', term: 'Term 1', teacherId: 'tch-2', remarks: 'Strong participation.' }
  ];

  // Generate December 2026 school days attendance (Mon-Fri up to 2026-12-21)
  const schoolDays = [
    '2026-12-01', '2026-12-02', '2026-12-03', '2026-12-04',
    '2026-12-07', '2026-12-08', '2026-12-09', '2026-12-10', '2026-12-11',
    '2026-12-14', '2026-12-15', '2026-12-16', '2026-12-17', '2026-12-18',
    '2026-12-21'
  ];

  const attendance = [];
  let attSeq = 1;
  for (const stu of students) {
    for (const date of schoolDays) {
      let status = 'present';
      let note = '';
      if (stu.id === 'stu-1' && date === '2026-12-04') { status = 'absent'; note = 'Sick leave (parent email received)'; }
      if (stu.id === 'stu-1' && date === '2026-12-10') { status = 'late'; note = 'Arrived 12 min late (bus delay)'; }
      if (stu.id === 'stu-1' && date === '2026-12-17') { status = 'late'; note = 'Arrived 8 min late'; }
      if (stu.id === 'stu-2' && date === '2026-12-08') { status = 'excused'; note = 'Inter-school art competition'; }
      if (stu.id === 'stu-5' && (date === '2026-12-03' || date === '2026-12-09' || date === '2026-12-15')) { status = 'absent'; note = 'Unexcused absence — follow-up needed'; }
      if (stu.id === 'stu-5' && date === '2026-12-11') { status = 'late'; note = 'Arrived 20 min late'; }
      if (stu.id === 'stu-3' && date === '2026-12-14') { status = 'absent'; note = 'Family event'; }
      if (stu.id === 'stu-7' && date === '2026-12-02') { status = 'late'; note = 'Morning assembly late'; }
      if (stu.id === 'stu-9' && date === '2026-12-16') { status = 'absent'; note = 'Fever'; }

      attendance.push({
        id: `att-${attSeq++}`,
        studentId: stu.id,
        classId: stu.classId,
        date,
        status,
        note,
        updatedBy: stu.classId === 'cls-8a' ? 'tch-1' : 'tch-2'
      });
    }
  }

  // Homework assignments with per-student statuses & parent acknowledgements
  const homework = [
    {
      id: 'hw-1',
      classId: 'cls-8a',
      subjectId: 'math',
      title: 'Geometry Proofs Worksheet #4',
      description: 'Complete problems 1–8 covering parallelogram angle properties. Show each theorem step clearly in your notebook.',
      dueDate: '2026-12-23',
      assignedDate: '2026-12-18',
      priority: 'high',
      teacherId: 'tch-1',
      submissions: {
        'stu-1': 'pending', 'stu-3': 'submitted', 'stu-4': 'submitted', 'stu-5': 'missing', 'stu-6': 'submitted', 'stu-7': 'pending'
      },
      parentAck: {}
    },
    {
      id: 'hw-2',
      classId: 'cls-8a',
      subjectId: 'sci',
      title: 'Ray Diagrams Lab Notebook',
      description: 'Draw labeled ray diagrams for concave mirror image formation across all 6 object positions.',
      dueDate: '2026-12-24',
      assignedDate: '2026-12-17',
      priority: 'medium',
      teacherId: 'tch-2',
      submissions: {
        'stu-1': 'submitted', 'stu-3': 'submitted', 'stu-4': 'submitted', 'stu-5': 'pending', 'stu-6': 'submitted', 'stu-7': 'submitted'
      },
      parentAck: { 'stu-1': true }
    },
    {
      id: 'hw-3',
      classId: 'cls-8a',
      subjectId: 'eng',
      title: 'Book Reflection: Chapter 6–7',
      description: 'Write a 250-word reflection analyzing how the narrator’s tone shifts in Chapter 7.',
      dueDate: '2026-12-19',
      assignedDate: '2026-12-12',
      priority: 'medium',
      teacherId: 'tch-2',
      submissions: {
        'stu-1': 'submitted', 'stu-3': 'submitted', 'stu-4': 'submitted', 'stu-5': 'late', 'stu-6': 'submitted', 'stu-7': 'submitted'
      },
      parentAck: { 'stu-1': true }
    },
    {
      id: 'hw-4',
      classId: 'cls-8a',
      subjectId: 'hist',
      title: 'Constitutional Rights Summary Chart',
      description: 'Create a one-page visual summary table comparing the 6 Fundamental Rights with one real-world example each.',
      dueDate: '2026-12-20',
      assignedDate: '2026-12-14',
      priority: 'high',
      teacherId: 'tch-2',
      submissions: {
        'stu-1': 'missing', 'stu-3': 'submitted', 'stu-4': 'submitted', 'stu-5': 'missing', 'stu-6': 'submitted', 'stu-7': 'late'
      },
      parentAck: {}
    },
    {
      id: 'hw-5',
      classId: 'cls-8a',
      subjectId: 'cs',
      title: 'Python Mini-Quiz App',
      description: 'Build a 5-question CLI quiz using dictionaries and loops. Upload your .py file before class.',
      dueDate: '2026-12-28',
      assignedDate: '2026-12-19',
      priority: 'low',
      teacherId: 'tch-1',
      submissions: {
        'stu-1': 'pending', 'stu-3': 'pending', 'stu-4': 'submitted', 'stu-5': 'pending', 'stu-6': 'pending', 'stu-7': 'pending'
      },
      parentAck: {}
    },
    {
      id: 'hw-6',
      classId: 'cls-5b',
      subjectId: 'math',
      title: 'Decimal Word Problems Set B',
      description: 'Solve exercises 1–10 on page 94 using neat column alignment.',
      dueDate: '2026-12-23',
      assignedDate: '2026-12-19',
      priority: 'medium',
      teacherId: 'tch-1',
      submissions: {
        'stu-2': 'submitted', 'stu-8': 'submitted', 'stu-9': 'pending', 'stu-10': 'submitted'
      },
      parentAck: { 'stu-2': true }
    },
    {
      id: 'hw-7',
      classId: 'cls-5b',
      subjectId: 'hist',
      title: 'Label Major Rivers Map Sheet',
      description: 'Use blue ink to trace the Ganga, Brahmaputra, Godavari, and Kaveri basins on the provided outline map.',
      dueDate: '2026-12-25',
      assignedDate: '2026-12-18',
      priority: 'medium',
      teacherId: 'tch-2',
      submissions: {
        'stu-2': 'pending', 'stu-8': 'submitted', 'stu-9': 'pending', 'stu-10': 'pending'
      },
      parentAck: {}
    }
  ];

  // Published academic performance reports
  const reports = [
    {
      id: 'rep-1',
      studentId: 'stu-1',
      classId: 'cls-8a',
      term: 'Term 1 Report (2026–2027)',
      publishedDate: '2026-11-28',
      teacherId: 'tch-1',
      overallGrade: 'B+',
      overallPct: 78,
      attendancePct: 89,
      effortRating: 'Good',
      conductRating: 'Excellent',
      strengths: [
        'Exceptional analytical skills in Computer Science and Python coding.',
        'Thoughtful, articulate writer in English Literature discussions.',
        'Polite, collaborative classmate who regularly helps peers debug labs.'
      ],
      improvements: [
        'Strengthen geometry theorem steps and proof structure in Mathematics.',
        'Allocate extra revision time for Social Studies dates & constitutional facts.',
        'Arrive promptly for morning homeroom to avoid missing warm-up drills.'
      ],
      actionPlan: 'Attend Thursday after-school Math clinic (3:15–4:00 PM) for two weeks and complete one timed worksheet per week at home.',
      teacherComment: 'Aarav is a bright, curious learner with tremendous potential. With focused practice in Mathematics and slightly steadier morning punctuality, he is well positioned for an A average in Term 2.',
      subjectSnapshot: [
        { subjectId: 'math', pct: 69, grade: 'C+' },
        { subjectId: 'sci', pct: 81, grade: 'A-' },
        { subjectId: 'eng', pct: 89, grade: 'A' },
        { subjectId: 'hist', pct: 73, grade: 'B' },
        { subjectId: 'cs', pct: 95, grade: 'A+' }
      ]
    },
    {
      id: 'rep-2',
      studentId: 'stu-2',
      classId: 'cls-5b',
      term: 'Term 1 Report (2026–2027)',
      publishedDate: '2026-11-28',
      teacherId: 'tch-2',
      overallGrade: 'A',
      overallPct: 88,
      attendancePct: 97,
      effortRating: 'Excellent',
      conductRating: 'Excellent',
      strengths: [
        'Consistently enthusiastic participant across Science and English.',
        'Exceptionally neat, organized homework submissions.',
        'Encouraging leader during group activities.'
      ],
      improvements: [
        'Practice map labeling accuracy for Social Studies quizzes.'
      ],
      actionPlan: 'Use the 10-minute weekly interactive map review before Unit 3.',
      teacherComment: 'Ananya brings warmth and curiosity to Grade 5B every day. She has had a fantastic first term!',
      subjectSnapshot: [
        { subjectId: 'math', pct: 89, grade: 'A' },
        { subjectId: 'sci', pct: 92, grade: 'A+' },
        { subjectId: 'eng', pct: 92, grade: 'A+' },
        { subjectId: 'hist', pct: 75, grade: 'B+' },
        { subjectId: 'cs', pct: 94, grade: 'A+' }
      ]
    }
  ];

  // Parent-Teacher messages
  const messages = [
    {
      id: 'msg-1',
      studentId: 'stu-1',
      parentId: 'par-1',
      teacherId: 'tch-1',
      senderId: 'tch-1',
      senderRole: 'teacher',
      tag: 'Mathematics',
      body: 'Hi Ms. Sharma, I wanted to share a quick note on Aarav’s Unit Test 2. He improved slightly to 68% and his reasoning is getting clearer, though he still rushes through geometry proofs. Would Thursday’s 3:15 PM Math clinic work for him?',
      timestamp: '2026-12-18T14:20:00Z',
      readByParent: true,
      readByTeacher: true
    },
    {
      id: 'msg-2',
      studentId: 'stu-1',
      parentId: 'par-1',
      teacherId: 'tch-1',
      senderId: 'par-1',
      senderRole: 'parent',
      tag: 'Mathematics',
      body: 'Thank you so much for letting me know early, Ms. Mehta! Yes, Thursday after-school works well for Aarav. We will also review the proofs worksheet together over the weekend.',
      timestamp: '2026-12-18T16:05:00Z',
      readByParent: true,
      readByTeacher: true
    },
    {
      id: 'msg-3',
      studentId: 'stu-1',
      parentId: 'par-1',
      teacherId: 'tch-1',
      senderId: 'tch-1',
      senderRole: 'teacher',
      tag: 'General',
      body: 'Wonderful! Also, please remind him to check his morning bus schedule—he arrived slightly late twice in the past two weeks.',
      timestamp: '2026-12-19T09:15:00Z',
      readByParent: false,
      readByTeacher: true
    },
    {
      id: 'msg-4',
      studentId: 'stu-1',
      parentId: 'par-1',
      teacherId: 'tch-2',
      senderId: 'tch-2',
      senderRole: 'teacher',
      tag: 'Science',
      body: 'Just wanted to praise Aarav for his Ray Diagrams quiz (17/20)! Also a quick heads-up that his Social Studies chart is marked missing—please have him bring it tomorrow.',
      timestamp: '2026-12-20T11:40:00Z',
      readByParent: false,
      readByTeacher: true
    },
    {
      id: 'msg-5',
      studentId: 'stu-2',
      parentId: 'par-1',
      teacherId: 'tch-2',
      senderId: 'tch-2',
      senderRole: 'teacher',
      tag: 'Social Studies',
      body: 'Ananya did a lovely job on her Scratch animation! We have a short river-basin map activity due Friday.',
      timestamp: '2026-12-20T13:10:00Z',
      readByParent: true,
      readByTeacher: true
    }
  ];

  // Real-time activity notifications
  const notifications = [
    {
      id: 'ntf-1',
      audienceRole: 'parent',
      studentId: 'stu-1',
      category: 'homework',
      title: 'Overdue Homework Alert',
      message: 'Social Studies "Constitutional Rights Summary Chart" is marked missing for Aarav.',
      timestamp: '2026-12-20T11:45:00Z',
      read: false
    },
    {
      id: 'ntf-2',
      audienceRole: 'parent',
      studentId: 'stu-1',
      category: 'marks',
      title: 'New Quiz Score Posted',
      message: 'Aarav scored 17/20 (85%) in Science — Quiz: Light & Reflection.',
      timestamp: '2026-12-19T15:30:00Z',
      read: false
    },
    {
      id: 'ntf-3',
      audienceRole: 'parent',
      studentId: 'stu-1',
      category: 'attendance',
      title: 'Late Arrival Logged',
      message: 'Aarav arrived 8 min late on Dec 17, 2026.',
      timestamp: '2026-12-17T08:45:00Z',
      read: true
    },
    {
      id: 'ntf-4',
      audienceRole: 'teacher',
      studentId: 'stu-1',
      category: 'message',
      title: 'Parent Replied',
      message: 'Priya Sharma confirmed Thursday Math clinic for Aarav.',
      timestamp: '2026-12-18T16:05:00Z',
      read: false
    },
    {
      id: 'ntf-5',
      audienceRole: 'teacher',
      studentId: 'stu-5',
      category: 'attendance',
      title: 'Attendance Flag',
      message: 'Kabir Verma (8A) has 3 unexcused absences this month.',
      timestamp: '2026-12-15T10:00:00Z',
      read: false
    }
  ];

  return {
    meta: {
      schoolName: 'BrightBridge Academy',
      academicYear: '2026–2027',
      currentDate: '2026-12-21',
      version: 1
    },
    classes,
    subjects,
    users,
    students,
    marks,
    attendance,
    homework,
    reports,
    messages,
    notifications
  };
}

module.exports = { buildSeedData };
