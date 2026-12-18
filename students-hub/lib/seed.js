'use strict';
// Sample academic data given to every new account so the dashboard is not empty.
// Replace with real enrolment data once courses come from the institution.

function dueIn(days) {
  const d = new Date();
  d.setDate(d.getDate() + days);
  d.setHours(23, 59, 0, 0);
  return d.toISOString();
}

function seedFor() {
  return {
    courses: [
      { code: 'CSC 301', title: 'Algorithms and Complexity', lecturer: 'Dr. B. Adeyemi', units: 3, progress: 78 },
      { code: 'CSC 305', title: 'Database Systems', lecturer: 'Prof. N. Eze', units: 3, progress: 64 },
      { code: 'MTH 305', title: 'Numerical Methods', lecturer: 'Dr. K. Bello', units: 3, progress: 71 },
      { code: 'CSC 307', title: 'Software Engineering', lecturer: 'Dr. T. Musa', units: 3, progress: 58 },
      { code: 'GST 311', title: 'Entrepreneurship Studies', lecturer: 'Mrs. R. Obi', units: 2, progress: 50 },
      { code: 'CSC 309', title: 'Human-Computer Interaction', lecturer: 'Dr. F. Ibrahim', units: 2, progress: 43 },
    ],
    assignments: [
      { id: 'a1', title: 'Requirements document', course: 'CSC 307', due: dueIn(-3), status: 'pending' },
      { id: 'a2', title: 'Database design report', course: 'CSC 305', due: dueIn(1), status: 'pending' },
      { id: 'a3', title: 'Calculus problem set 6', course: 'MTH 305', due: dueIn(3), status: 'pending' },
      { id: 'a4', title: 'Algorithms quiz', course: 'CSC 301', due: dueIn(5), status: 'pending' },
      { id: 'a5', title: 'Lab 3 report', course: 'CSC 307', due: dueIn(-8), status: 'submitted' },
    ],
    schedule: [
      { day: 'Mon', items: [{ code: 'CSC 301', time: '09:00-11:00', room: 'LT 2' }, { code: 'MTH 305', time: '13:00-15:00', room: 'Hall B' }] },
      { day: 'Tue', items: [{ code: 'CSC 305', time: '10:00-12:00', room: 'Lab 1' }] },
      { day: 'Wed', items: [{ code: 'CSC 301', time: '09:00-11:00', room: 'LT 2' }, { code: 'GST 311', time: '14:00-16:00', room: 'LT 5' }] },
      { day: 'Thu', items: [{ code: 'MTH 305', time: '11:00-13:00', room: 'Hall B' }] },
      { day: 'Fri', items: [{ code: 'CSC 307', time: '09:00-11:00', room: 'Lab 3' }, { code: 'CSC 305', time: '12:00-14:00', room: 'Lab 1' }] },
    ],
  };
}

module.exports = { seedFor };
