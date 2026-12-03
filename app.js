/* StudentHub – static (GitHub Pages) version.
   Replaces PHP sessions + MySQL with browser localStorage. */
(function () {
  const e = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const load = (k, d) => { try { return JSON.parse(localStorage.getItem('sh_' + k)) ?? d; } catch { return d; } };
  const save = (k, v) => localStorage.setItem('sh_' + k, JSON.stringify(v));
  const go = u => { location.href = u; };
  const flash = (type, msg) => sessionStorage.setItem('sh_flash', JSON.stringify({ type, msg }));
  const nextId = list => list.reduce((m, r) => Math.max(m, r.id), 0) + 1;
  const params = new URLSearchParams(location.search);

  /* ---------- seed data ---------- */
  if (!localStorage.getItem('sh_seeded')) {
    const now = new Date().toISOString();
    save('students', [
      { id: 1, student_no: '20260001', full_name: 'Aisyah Rahman', email: 'aisyah@example.com', programme: 'Information Management', year_of_study: 2, status: 'Active', created_at: now },
      { id: 2, student_no: '20260002', full_name: 'Daniel Lim', email: 'daniel@example.com', programme: 'Information Systems', year_of_study: 1, status: 'Active', created_at: now },
      { id: 3, student_no: '20260003', full_name: 'Nur Farah', email: 'farah@example.com', programme: 'Library Science', year_of_study: 3, status: 'Inactive', created_at: now }
    ]);
    save('courses', [
      { id: 1, course_code: 'IMS566', course_name: 'Web Application Development', lecturer: 'Dr. Hafiz', enrolled: 28, capacity: 35 },
      { id: 2, course_code: 'IMS512', course_name: 'Database Management', lecturer: 'Pn. Salmah', enrolled: 22, capacity: 30 },
      { id: 3, course_code: 'IMS501', course_name: 'Information Organisation', lecturer: 'Dr. Lee', enrolled: 18, capacity: 30 }
    ]);
    localStorage.setItem('sh_seeded', '1');
  }

  /* ---------- theme ---------- */
  const applyTheme = t => { document.documentElement.setAttribute('data-bs-theme', t); document.documentElement.setAttribute('data-theme', t); document.body && document.body.classList.toggle('dark', t === 'dark'); };
  applyTheme(localStorage.getItem('theme') || 'light');

  /* ---------- auth ---------- */
  async function hash(p) {
    const buf = await crypto.subtle.digest('SHA-256', new TextEncoder().encode('studenthub:' + p));
    return [...new Uint8Array(buf)].map(b => b.toString(16).padStart(2, '0')).join('');
  }
  const session = () => load('session', null);

  async function initAuthPage(page) {
    if (session()) return go('dashboard.html');
    const form = document.getElementById('authForm');
    const box = document.getElementById('authError');
    if (page === 'login' && params.has('registered')) {
      box.className = 'alert alert-success py-2';
      box.textContent = 'Registration successful. You can now log in.';
    }
    const fail = m => { box.className = 'alert alert-danger py-2'; box.textContent = m; };
    form.addEventListener('submit', async ev => {
      ev.preventDefault();
      const f = new FormData(form);
      const users = load('users', []);
      if (page === 'login') {
        const u = users.find(x => x.username === String(f.get('username')).trim());
        if (u && u.password === await hash(f.get('password'))) {
          save('session', { id: u.id, username: u.username, full_name: u.full_name });
          go('dashboard.html');
        } else fail('Incorrect username or password. Please try again.');
      } else {
        const full = String(f.get('full_name')).trim(), un = String(f.get('username')).trim();
        const pw = String(f.get('password')), cf = String(f.get('confirm_password'));
        if (!full || !un || pw.length < 6) return fail('Please complete all fields. Password must contain at least 6 characters.');
        if (pw !== cf) return fail('The passwords do not match.');
        if (users.some(x => x.username.toLowerCase() === un.toLowerCase())) return fail('That username is already taken. Please choose another.');
        users.push({ id: nextId(users), full_name: full, username: un, password: await hash(pw) });
        save('users', users);
        go('index.html?registered=1');
      }
    });
  }

  /* ---------- layout (sidebar/topbar) ---------- */
  const LAYOUT_CSS = `
  .sh-shell{display:flex;min-height:100vh}
  .sh-side{width:240px;flex:0 0 240px;padding:1.25rem 1rem;border-right:1px solid var(--bs-border-color);background:var(--bs-body-bg);position:sticky;top:0;height:100vh}
  .sh-side .sh-brand{display:flex;align-items:center;gap:.6rem;font-weight:700;font-size:1.2rem;margin-bottom:1.5rem}
  .sh-side a.sh-link{display:flex;align-items:center;gap:.7rem;padding:.6rem .8rem;border-radius:.6rem;color:inherit;text-decoration:none;margin-bottom:.25rem}
  .sh-side a.sh-link:hover,.sh-side a.sh-link.active{background:var(--bs-tertiary-bg)}
  .sh-main{flex:1;min-width:0;padding:1.5rem 2rem}
  .sh-top{display:flex;justify-content:flex-end;gap:.75rem;align-items:center;margin-bottom:1rem}
  @media(max-width:768px){.sh-shell{flex-direction:column}.sh-side{width:100%;height:auto;position:static;flex:none}.sh-main{padding:1rem}}`;

  function shell(active, inner) {
    if (!document.getElementById('shLayout')) { const s = document.createElement('style'); s.id = 'shLayout'; s.textContent = LAYOUT_CSS; document.head.appendChild(s); }
    const u = session();
    const link = (href, key, icon, label) => `<a class="sh-link ${active === key ? 'active' : ''}" href="${href}"><i class="bi ${icon}"></i>${label}</a>`;
    let fl = '';
    try { const f = JSON.parse(sessionStorage.getItem('sh_flash')); if (f) fl = `<div class="alert alert-${e(f.type)} py-2">${e(f.msg)}</div>`; } catch {}
    sessionStorage.removeItem('sh_flash');
    document.getElementById('app').innerHTML = `
    <div class="sh-shell"><aside class="sh-side">
      <div class="sh-brand"><span class="brand-mark"><i class="bi bi-mortarboard-fill"></i></span><span>Student<span class="brand-light">Hub</span></span></div>
      ${link('dashboard.html', 'dashboard', 'bi-grid', 'Dashboard')}
      ${link('students.html', 'students', 'bi-people', 'Students')}
      ${link('courses.html', 'courses', 'bi-journal-bookmark', 'Courses')}
      <hr>${link('#', 'logout', 'bi-box-arrow-right', 'Logout').replace('href="#"', 'href="#" id="logoutLink"')}
    </aside><main class="sh-main">
      <div class="sh-top"><span class="muted small">${e(u.full_name)}</span><button class="btn btn-light btn-sm" id="themeBtn" type="button"><i class="bi bi-moon-stars"></i></button></div>
      ${fl}${inner}
    </main></div>`;
    document.getElementById('logoutLink').onclick = ev => { ev.preventDefault(); localStorage.removeItem('sh_session'); go('index.html'); };
    document.getElementById('themeBtn').onclick = () => { const t = document.documentElement.getAttribute('data-bs-theme') === 'dark' ? 'light' : 'dark'; localStorage.setItem('theme', t); applyTheme(t); };
  }

  /* ---------- dashboard ---------- */
  function dashboard() {
    const students = load('students', []), courses = load('courses', []);
    const active = students.filter(s => s.status === 'Active').length;
    const recent = [...students].sort((a, b) => (b.created_at > a.created_at ? 1 : b.created_at < a.created_at ? -1 : b.id - a.id)).slice(0, 5);
    const stats = [...courses].sort((a, b) => a.course_name.localeCompare(b.course_name));
    shell('dashboard', `
<div class="welcome-row"><div><h2>Hello, ${e(session().full_name.split(' ')[0])} <span>👋</span></h2><p class="muted mb-0">Here is what's happening with your student records today.</p></div><a class="btn btn-primary" href="students.html?action=add"><i class="bi bi-plus-lg me-2"></i>Add student</a></div>
<div class="stats-grid">
 <div class="stat-card"><div class="stat-top"><span>Total students</span><span class="stat-icon blue"><i class="bi bi-people"></i></span></div><div class="stat-number">${students.length}</div><div class="stat-note">Registered student records</div></div>
 <div class="stat-card"><div class="stat-top"><span>Total courses</span><span class="stat-icon purple"><i class="bi bi-journal-bookmark"></i></span></div><div class="stat-number">${courses.length}</div><div class="stat-note">Available courses</div></div>
 <div class="stat-card"><div class="stat-top"><span>Active students</span><span class="stat-icon green"><i class="bi bi-person-check"></i></span></div><div class="stat-number">${active}</div><div class="stat-note">Currently active records</div></div>
</div>
<div class="dashboard-grid">
 <div class="panel chart-panel"><div class="panel-heading"><div><h3>Course enrolment</h3><p class="muted">Number of students enrolled in each course</p></div><span class="panel-badge">Overview</span></div>
 ${stats.length ? '<div class="chart-wrap"><canvas id="enrolmentChart" aria-label="Course enrolment chart"></canvas></div>' : '<div class="empty-state"><i class="bi bi-bar-chart"></i><strong>No course data yet</strong><span>Add courses to see the enrolment chart.</span><a href="courses.html?action=add">Add your first course</a></div>'}
 </div>
 <div class="panel quick-panel"><div class="panel-heading"><div><h3>Quick actions</h3><p class="muted">Manage your information</p></div></div>
  <a class="quick-action" href="students.html?action=add"><span class="quick-icon blue"><i class="bi bi-person-plus"></i></span><span><strong>Add student</strong><small>Create a student record</small></span><i class="bi bi-chevron-right ms-auto"></i></a>
  <a class="quick-action" href="courses.html?action=add"><span class="quick-icon purple"><i class="bi bi-journal-plus"></i></span><span><strong>Add course</strong><small>Create a course record</small></span><i class="bi bi-chevron-right ms-auto"></i></a>
  <a class="quick-action" href="students.html"><span class="quick-icon green"><i class="bi bi-card-list"></i></span><span><strong>View students</strong><small>Search and update records</small></span><i class="bi bi-chevron-right ms-auto"></i></a>
 </div>
</div>
<div class="panel recent-panel"><div class="panel-heading"><div><h3>Recently added students</h3><p class="muted">The latest student records in your system</p></div><a class="text-link" href="students.html">View all <i class="bi bi-arrow-right"></i></a></div>
${recent.length ? `<div class="table-responsive"><table class="table app-table"><thead><tr><th>Student</th><th>Student ID</th><th>Programme</th><th>Status</th></tr></thead><tbody>${recent.map(s => `<tr><td><div class="person-cell"><span class="table-avatar">${e(s.full_name[0].toUpperCase())}</span><strong>${e(s.full_name)}</strong></div></td><td>${e(s.student_no)}</td><td>${e(s.programme)}</td><td><span class="status-pill ${s.status.toLowerCase()}">${e(s.status)}</span></td></tr>`).join('')}</tbody></table></div>` : '<div class="empty-state compact"><strong>No student records</strong><span>Start by adding your first student.</span></div>'}
</div>`);
    if (stats.length && window.Chart) {
      new Chart(document.getElementById('enrolmentChart'), {
        type: 'bar',
        data: { labels: stats.map(c => c.course_name), datasets: [{ label: 'Enrolled students', data: stats.map(c => +c.enrolled), backgroundColor: '#4f6ef7', borderRadius: 8 }] },
        options: { responsive: true, maintainAspectRatio: false, plugins: { legend: { display: false } }, scales: { y: { beginAtZero: true, ticks: { precision: 0 } } } }
      });
    }
  }

  /* ---------- students ---------- */
  function students() {
    const action = params.get('action') || '', search = (params.get('search') || '').trim();
    let list = load('students', []);
    let editing = null;
    if (action === 'edit') {
      editing = list.find(s => s.id === +params.get('id'));
      if (!editing) { flash('danger', 'Student record not found.'); return go('students.html'); }
    }
    let body;
    if (action === 'add' || action === 'edit') {
      const v = editing || { id: 0, student_no: '', full_name: '', email: '', programme: '', year_of_study: 1, status: 'Active' };
      body = `<div class="panel form-panel"><div class="panel-heading"><div><h3>${editing ? 'Edit student' : 'Add new student'}</h3><p class="muted">Fields marked with * are required.</p></div><a class="btn btn-light btn-sm" href="students.html">Back to list</a></div>
<form id="studentForm" class="row g-3"><input type="hidden" name="id" value="${+v.id}">
<div class="col-md-6"><label class="form-label">Student ID *</label><input class="form-control" name="student_no" required value="${e(v.student_no)}" placeholder="e.g. 20260001"></div>
<div class="col-md-6"><label class="form-label">Full name *</label><input class="form-control" name="full_name" required value="${e(v.full_name)}" placeholder="Student full name"></div>
<div class="col-md-6"><label class="form-label">Email address *</label><input class="form-control" type="email" name="email" required value="${e(v.email)}" placeholder="student@example.com"></div>
<div class="col-md-6"><label class="form-label">Programme *</label><input class="form-control" name="programme" required value="${e(v.programme)}" placeholder="e.g. Information Management"></div>
<div class="col-md-6"><label class="form-label">Year of study</label><select class="form-select" name="year_of_study">${[1, 2, 3, 4].map(i => `<option value="${i}" ${+v.year_of_study === i ? 'selected' : ''}>Year ${i}</option>`).join('')}</select></div>
<div class="col-md-6"><label class="form-label">Status</label><select class="form-select" name="status"><option ${v.status === 'Active' ? 'selected' : ''}>Active</option><option ${v.status === 'Inactive' ? 'selected' : ''}>Inactive</option></select></div>
<div class="col-12 form-actions"><button class="btn btn-primary" type="submit">Save student</button><a class="btn btn-light" href="students.html">Cancel</a></div></form></div>`;
    } else {
      if (search) { const q = search.toLowerCase(); list = list.filter(s => [s.student_no, s.full_name, s.email, s.programme].some(x => x.toLowerCase().includes(q))); }
      list = [...list].sort((a, b) => b.id - a.id);
      body = `<div class="panel"><div class="list-toolbar"><form method="get" class="search-form"><i class="bi bi-search"></i><input type="search" name="search" value="${e(search)}" placeholder="Search students..."><button class="btn btn-light btn-sm" type="submit">Search</button></form><span class="muted small">${list.length} record(s) found</span></div>
<div class="table-responsive"><table class="table app-table align-middle"><thead><tr><th>Student</th><th>Student ID</th><th>Email</th><th>Programme</th><th>Year</th><th>Status</th><th class="text-end">Actions</th></tr></thead><tbody>
${list.map(s => `<tr><td><div class="person-cell"><span class="table-avatar">${e(s.full_name[0].toUpperCase())}</span><strong>${e(s.full_name)}</strong></div></td><td>${e(s.student_no)}</td><td>${e(s.email)}</td><td>${e(s.programme)}</td><td>Year ${+s.year_of_study}</td><td><span class="status-pill ${s.status.toLowerCase()}">${e(s.status)}</span></td><td><div class="table-actions"><a class="icon-btn" title="Edit" href="students.html?action=edit&id=${+s.id}"><i class="bi bi-pencil"></i></a><form class="delForm" data-id="${+s.id}"><button class="icon-btn danger" title="Delete" type="submit"><i class="bi bi-trash3"></i></button></form></div></td></tr>`).join('')}
${list.length ? '' : '<tr><td colspan="7"><div class="empty-state compact"><i class="bi bi-search"></i><strong>No matching students</strong><span>Try another search or add a new student record.</span></div></td></tr>'}
</tbody></table></div></div>`;
    }
    shell('students', `<div class="content-heading"><div><h2>Student records</h2><p class="muted">Add, update, search and manage student information.</p></div><a class="btn btn-primary" href="students.html?action=add"><i class="bi bi-plus-lg me-2"></i>Add student</a></div>` + body);

    document.querySelectorAll('.delForm').forEach(f => f.addEventListener('submit', ev => {
      ev.preventDefault();
      if (!confirm('Delete this student record?')) return;
      save('students', load('students', []).filter(s => s.id !== +f.dataset.id));
      flash('success', 'Student record deleted successfully.'); go('students.html');
    }));
    const form = document.getElementById('studentForm');
    if (form) form.addEventListener('submit', ev => {
      ev.preventDefault();
      const f = Object.fromEntries(new FormData(form));
      const id = +f.id, all = load('students', []);
      const rec = { student_no: f.student_no.trim(), full_name: f.full_name.trim(), email: f.email.trim(), programme: f.programme.trim(), year_of_study: +f.year_of_study || 1, status: f.status };
      if (!rec.student_no || !rec.full_name || !rec.email || !rec.programme) { flash('danger', 'Please complete all required fields.'); return go('students.html' + (id ? '?action=edit&id=' + id : '?action=add')); }
      if (all.some(s => s.id !== id && (s.student_no === rec.student_no || s.email.toLowerCase() === rec.email.toLowerCase()))) { flash('danger', 'Student ID or email already exists.'); return go('students.html'); }
      if (id) { Object.assign(all.find(s => s.id === id), rec); flash('success', 'Student record updated successfully.'); }
      else { all.push({ id: nextId(all), ...rec, created_at: new Date().toISOString() }); flash('success', 'New student added successfully.'); }
      save('students', all); go('students.html');
    });
  }

  /* ---------- courses ---------- */
  function courses() {
    const action = params.get('action') || '', search = (params.get('search') || '').trim();
    let list = load('courses', []);
    let editing = null;
    if (action === 'edit') {
      editing = list.find(c => c.id === +params.get('id'));
      if (!editing) { flash('danger', 'Course not found.'); return go('courses.html'); }
    }
    let body;
    if (action === 'add' || action === 'edit') {
      const v = editing || { id: 0, course_code: '', course_name: '', lecturer: '', enrolled: 0, capacity: 30 };
      body = `<div class="panel form-panel"><div class="panel-heading"><div><h3>${editing ? 'Edit course' : 'Add new course'}</h3><p class="muted">Enter the course information below.</p></div><a class="btn btn-light btn-sm" href="courses.html">Back to list</a></div>
<form id="courseForm" class="row g-3"><input type="hidden" name="id" value="${+v.id}">
<div class="col-md-6"><label class="form-label">Course code *</label><input class="form-control" name="course_code" required value="${e(v.course_code)}" placeholder="e.g. IMS566"></div>
<div class="col-md-6"><label class="form-label">Course name *</label><input class="form-control" name="course_name" required value="${e(v.course_name)}" placeholder="Course title"></div>
<div class="col-md-6"><label class="form-label">Lecturer</label><input class="form-control" name="lecturer" value="${e(v.lecturer)}" placeholder="Lecturer name"></div>
<div class="col-md-3"><label class="form-label">Enrolled students</label><input class="form-control" type="number" min="0" name="enrolled" value="${+v.enrolled}"></div>
<div class="col-md-3"><label class="form-label">Capacity</label><input class="form-control" type="number" min="1" name="capacity" value="${+v.capacity}"></div>
<div class="col-12 form-actions"><button class="btn btn-primary" type="submit">Save course</button><a class="btn btn-light" href="courses.html">Cancel</a></div></form></div>`;
    } else {
      if (search) { const q = search.toLowerCase(); list = list.filter(c => [c.course_code, c.course_name, c.lecturer].some(x => (x || '').toLowerCase().includes(q))); }
      list = [...list].sort((a, b) => b.id - a.id);
      body = `<div class="panel"><div class="list-toolbar"><form method="get" class="search-form"><i class="bi bi-search"></i><input type="search" name="search" value="${e(search)}" placeholder="Search courses..."><button class="btn btn-light btn-sm" type="submit">Search</button></form><span class="muted small">${list.length} record(s) found</span></div>
<div class="table-responsive"><table class="table app-table align-middle"><thead><tr><th>Course</th><th>Course code</th><th>Lecturer</th><th>Enrolled</th><th>Capacity</th><th>Progress</th><th class="text-end">Actions</th></tr></thead><tbody>
${list.map(c => { const pct = Math.min(100, Math.round((+c.enrolled / Math.max(1, +c.capacity)) * 100)); return `<tr><td><strong>${e(c.course_name)}</strong></td><td><span class="code-pill">${e(c.course_code)}</span></td><td>${e(c.lecturer || '—')}</td><td>${+c.enrolled}</td><td>${+c.capacity}</td><td><div class="progress-cell"><div class="progress"><div class="progress-bar" style="width:${pct}%"></div></div><small>${pct}%</small></div></td><td><div class="table-actions"><a class="icon-btn" title="Edit" href="courses.html?action=edit&id=${+c.id}"><i class="bi bi-pencil"></i></a><form class="delForm" data-id="${+c.id}"><button class="icon-btn danger" title="Delete" type="submit"><i class="bi bi-trash3"></i></button></form></div></td></tr>`; }).join('')}
${list.length ? '' : '<tr><td colspan="7"><div class="empty-state compact"><i class="bi bi-journal-x"></i><strong>No courses found</strong><span>Add a course to get started.</span></div></td></tr>'}
</tbody></table></div></div>`;
    }
    shell('courses', `<div class="content-heading"><div><h2>Course records</h2><p class="muted">Organise course details and monitor enrolment numbers.</p></div><a class="btn btn-primary" href="courses.html?action=add"><i class="bi bi-plus-lg me-2"></i>Add course</a></div>` + body);

    document.querySelectorAll('.delForm').forEach(f => f.addEventListener('submit', ev => {
      ev.preventDefault();
      if (!confirm('Delete this course record?')) return;
      save('courses', load('courses', []).filter(c => c.id !== +f.dataset.id));
      flash('success', 'Course record deleted successfully.'); go('courses.html');
    }));
    const form = document.getElementById('courseForm');
    if (form) form.addEventListener('submit', ev => {
      ev.preventDefault();
      const f = Object.fromEntries(new FormData(form));
      const id = +f.id, all = load('courses', []);
      const rec = { course_code: f.course_code.trim(), course_name: f.course_name.trim(), lecturer: f.lecturer.trim(), enrolled: Math.max(0, +f.enrolled || 0), capacity: Math.max(1, +f.capacity || 30) };
      if (!rec.course_code || !rec.course_name) { flash('danger', 'Please enter the course code and course name.'); return go('courses.html' + (id ? '?action=edit&id=' + id : '?action=add')); }
      if (all.some(c => c.id !== id && c.course_code.toLowerCase() === rec.course_code.toLowerCase())) { flash('danger', 'That course code already exists.'); return go('courses.html'); }
      if (id) { Object.assign(all.find(c => c.id === id), rec); flash('success', 'Course updated successfully.'); }
      else { all.push({ id: nextId(all), ...rec }); flash('success', 'New course added successfully.'); }
      save('courses', all); go('courses.html');
    });
  }

  /* ---------- router ---------- */
  document.addEventListener('DOMContentLoaded', () => {
    applyTheme(localStorage.getItem('theme') || 'light');
    const page = document.body.dataset.page;
    if (page === 'login' || page === 'register') return initAuthPage(page);
    if (!session()) return go('index.html');
    ({ dashboard, students, courses })[page]();
  });
})();
