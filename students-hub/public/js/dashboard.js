(async function () {
  const $ = (id) => document.getElementById(id);
  const when = new Intl.DateTimeFormat('en-GB', { weekday: 'short', day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' });

  $('logout').addEventListener('click', async () => {
    try { await api('/api/logout', { method: 'POST' }); } finally { window.location.href = '/login.html'; }
  });
  $('today').textContent = new Intl.DateTimeFormat('en-GB', { dateStyle: 'full' }).format(new Date());

  let data;
  try {
    data = await api('/api/dashboard');
  } catch (err) {
    if (err.status === 401) { window.location.href = '/login.html'; return; }
    $('error').textContent = err.message;
    $('error').hidden = false;
    return;
  }

  const { user, stats, upcoming, courses, schedule } = data;
  const hour = new Date().getHours();
  const part = hour < 12 ? 'Good morning' : hour < 17 ? 'Good afternoon' : 'Good evening';
  const first = user.fullName.split(' ')[0];
  const initials = user.fullName.split(' ').map((w) => w[0]).slice(0, 2).join('').toUpperCase();

  $('greeting').textContent = `${part}, ${first}`;
  $('subtitle').textContent = `You have ${stats.dueThisWeek} deadline${stats.dueThisWeek === 1 ? '' : 's'} this week.`;
  $('avatar').textContent = initials;
  $('who').textContent = user.fullName;
  $('pname').textContent = user.fullName;
  $('pmeta').textContent = `${user.studentId} · ${user.department} · ${user.level} Level · ${user.institution}`;
  $('ppct').textContent = stats.averageProgress + '%';
  $('pbar').style.width = stats.averageProgress + '%';

  const statCards = [
    ['Enrolled courses', stats.enrolledCourses, `${stats.creditUnits} credit units`],
    ['Pending assignments', stats.pendingAssignments, `${stats.overdueAssignments} overdue`],
    ['Due this week', stats.dueThisWeek, 'Next 7 days'],
    ['Average progress', stats.averageProgress + '%', 'Across all courses'],
  ];
  for (const [label, value, sub] of statCards) {
    const card = el('div', 'card stat');
    card.append(el('span', 'muted', label), el('span', 'big', String(value)), el('span', 'muted', sub));
    $('stats').append(card);
  }

  for (const day of schedule) {
    const col = el('div');
    col.append(el('h3', '', day.day));
    for (const c of day.items) {
      const box = el('div', 'cls');
      box.append(el('b', '', c.code), el('span', 'muted', `${c.time} · ${c.room}`));
      col.append(box);
    }
    $('week').append(col);
  }

  if (!upcoming.length) $('deadlines').append(el('li', 'empty', 'Nothing due. Enjoy the breathing room.'));
  for (const a of upcoming) {
    const li = el('li');
    const left = el('div');
    left.append(el('div', 't', a.title), el('div', 'muted', `${a.course} · ${when.format(new Date(a.due))}`));
    const late = new Date(a.due) < new Date();
    li.append(left, el('span', 'tag ' + (late ? 'late' : ''), late ? 'Overdue' : 'Pending'));
    $('deadlines').append(li);
  }

  for (const c of courses) {
    const li = el('li');
    li.style.flexDirection = 'column';
    li.style.alignItems = 'stretch';
    const top = el('div');
    top.style.cssText = 'display:flex;justify-content:space-between;gap:12px';
    top.append(el('span', 't', `${c.code} ${c.title}`), el('span', 'muted', c.progress + '%'));
    const bar = el('div', 'pb');
    const fill = document.createElement('i');
    fill.style.width = c.progress + '%';
    bar.append(fill);
    li.append(top, bar);
    $('courses').append(li);
  }
})();
