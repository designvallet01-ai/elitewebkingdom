// Elite Web Kingdom — Enterprise Corporate Team Portal (Phase 12)
(function () {
  const SUPABASE_URL = 'https://jgvgqgbhzadxvcolgvly.supabase.co';
  const SUPABASE_KEY = 'sb_publishable_5ToLoZzsP_B3FQoYBzTnEA_re1QwPPv';
  const sb = window.supabase ? window.supabase.createClient(SUPABASE_URL, SUPABASE_KEY) : null;

  const DEFAULT_LEADERSHIP = [
    {
      id: 'mem-ewk-001',
      team_id: 'EWK-FD-001',
      name: 'G. Gowri Narayana',
      role: 'FOUNDER & CEO',
      designation: 'Founder & CEO',
      role_level: 'founder',
      department: 'Executive Leadership',
      reports_to: '',
      phone: '9985369590',
      email: 'gowrinarayanaguduru@gmail.com',
      password: 'G1o2w3r4i5@',
      avatar: 'GN',
      bio: 'Founder & CEO of Elite Web Kingdom, leading product architecture and enterprise digital transformation.',
      skills: 'System Architecture, Full-Stack Engineering, Product Strategy',
      is_active: true,
      status: 'Online'
    },
    {
      id: 'mem-ewk-002',
      team_id: 'EWK-ED-002',
      name: 'Bathala Harika',
      role: 'EXECUTIVE DIRECTOR',
      designation: 'Executive Director',
      role_level: 'executive_director',
      department: 'Executive Operations',
      reports_to: 'EWK-FD-001',
      phone: '6281181593',
      email: 'harikabathala05@gmail.com',
      password: 'HarikaDirector2026@',
      avatar: 'BH',
      bio: 'Executive Director overseeing organizational operations, client delivery, and team governance.',
      skills: 'Operations Management, Delivery Governance, Strategic Planning',
      is_active: true,
      status: 'Online'
    },
    {
      id: 'mem-ewk-003',
      team_id: 'EWK-TA-003',
      name: 'Beegala Ajar Asmad',
      role: 'TECHNICAL ADVISOR',
      designation: 'Technical Advisor',
      role_level: 'technical_advisor',
      department: 'Technical Advisory',
      reports_to: 'EWK-FD-001',
      phone: '',
      email: '',
      password: 'Advisor2026@',
      avatar: 'BA',
      bio: 'Independent Technical Advisor providing architectural guidance directly to the Founder & CEO.',
      skills: 'Technical Architecture, Engineering Review, Advisory',
      is_active: true,
      status: 'Online'
    }
  ];

  const ROLE_PERMS = {
    founder:            { manageMembers: true, assignTasks: true, manageProjects: true, manageMeetings: true, postAnnouncements: true, viewAudit: true },
    executive_director: { manageMembers: true, assignTasks: true, manageProjects: true, manageMeetings: true, postAnnouncements: true, viewAudit: true },
    technical_advisor:  { manageMembers: false, assignTasks: false, manageProjects: true, manageMeetings: true, postAnnouncements: false, viewAudit: false },
    department_head:    { manageMembers: false, assignTasks: true, manageProjects: true, manageMeetings: true, postAnnouncements: true, viewAudit: false },
    team_leader:        { manageMembers: false, assignTasks: true, manageProjects: true, manageMeetings: true, postAnnouncements: false, viewAudit: false },
    staff:              { manageMembers: false, assignTasks: false, manageProjects: false, manageMeetings: false, postAnnouncements: false, viewAudit: false },
    intern:             { manageMembers: false, assignTasks: false, manageProjects: false, manageMeetings: false, postAnnouncements: false, viewAudit: false }
  };

  const KANBAN_STATUSES = ['To Do', 'In Progress', 'Under Review', 'Completed', 'On Hold'];

  const state = {
    user: null,
    roleKey: 'staff',
    members: [],
    departments: [
      { id: 'dept-exec', name: 'Executive Leadership', headTeamId: 'EWK-FD-001', description: 'Corporate vision, governance, and strategy.' },
      { id: 'dept-ops', name: 'Executive Operations', headTeamId: 'EWK-ED-002', description: 'Delivery governance, client success, and operations.' },
      { id: 'dept-adv', name: 'Technical Advisory', headTeamId: 'EWK-TA-003', description: 'Independent architectural & engineering advisory.' },
      { id: 'dept-eng', name: 'Engineering', headTeamId: 'EWK-FD-001', description: 'Software, web, mobile, and cloud engineering.' }
    ],
    projects: [],
    tasks: [],
    meetings: [],
    announcements: [],
    notifications: [],
    documents: [],
    auditLogs: [],
    taskView: 'kanban'
  };

  function esc(v) {
    return String(v || '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  }

  function normalizeRole(raw) {
    const r = String(raw || '').toLowerCase();
    if (r.includes('founder') || r.includes('ceo')) return 'founder';
    if (r.includes('executive director') || r.includes('director')) return 'executive_director';
    if (r.includes('technical advisor') || r.includes('advisor')) return 'technical_advisor';
    if (r.includes('department head') || r.includes('head')) return 'department_head';
    if (r.includes('team leader') || r.includes('lead') || r.includes('manager')) return 'team_leader';
    if (r.includes('intern') || r.includes('trainee') || r.includes('junior')) return 'intern';
    return 'staff';
  }

  function can(perm) {
    return Boolean((ROLE_PERMS[state.roleKey] || ROLE_PERMS.staff)[perm]);
  }

  function toast(msg, type = 'info') {
    const box = document.getElementById('team-toast-container');
    if (!box) return;
    const el = document.createElement('div');
    el.className = `team-toast ${type}`;
    el.textContent = msg;
    box.appendChild(el);
    setTimeout(() => el.remove(), 3400);
  }

  async function fetchTelemetry(sessionId, fallback = []) {
    if (!sb) return fallback;
    try {
      const { data } = await sb.from('compiler_telemetry').select('error_message').eq('session_id', sessionId).order('id', { ascending: false }).limit(1);
      if (data && data[0]?.error_message) {
        const parsed = JSON.parse(data[0].error_message);
        if (Array.isArray(parsed)) return parsed;
      }
    } catch {}
    return fallback;
  }

  async function persistTelemetry(action, sessionKey, payload, summary) {
    try {
      await fetch('/api/team-portal', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-team-id': state.user?.team_id || '',
          'x-team-token': state.user?.team_id || ''
        },
        body: JSON.stringify({ action, sessionKey, payload, summary })
      });
    } catch {}
    if (sb && sessionKey) {
      try {
        await sb.from('compiler_telemetry').insert([{
          session_id: sessionKey,
          user_id: state.user?.team_id || 'TEAM',
          user_name: state.user?.name || 'Member',
          language: 'json',
          status: 'SAVED',
          line_count: Array.isArray(payload) ? payload.length : 1,
          error_message: JSON.stringify(payload)
        }]);
      } catch {}
    }
  }

  // THEME & NAVIGATION
  window.toggleTeamTheme = function () {
    document.body.classList.toggle('team-dark-mode');
    localStorage.setItem('ewk_team_dark', document.body.classList.contains('team-dark-mode') ? '1' : '0');
  };
  if (localStorage.getItem('ewk_team_dark') === '1') document.body.classList.add('team-dark-mode');

  window.toggleTeamSidebar = function () {
    const sbEl = document.getElementById('team-sidebar');
    if (!sbEl) return;
    if (window.innerWidth <= 960) sbEl.classList.toggle('mobile-open');
    else sbEl.classList.toggle('collapsed');
  };

  window.toggleProfileDropdown = function () {
    document.getElementById('profile-dropdown')?.classList.toggle('open');
  };

  window.switchTab = function (tabId) {
    if (tabId === 'admin-control' && !can('manageMembers')) {
      toast('Access restricted to Founder & Executive Director.', 'error');
      return;
    }
    document.querySelectorAll('.tab-panel').forEach(p => p.classList.remove('active'));
    document.querySelectorAll('.sidebar-link').forEach(l => l.classList.remove('active'));
    document.getElementById('tab-' + tabId)?.classList.add('active');
    document.querySelector(`.sidebar-link[data-tab="${tabId}"]`)?.classList.add('active');
    const bc = document.getElementById('team-breadcrumb');
    if (bc) bc.textContent = `Workspace › ${tabId.replace(/-/g, ' ').replace(/\b\w/g, c => c.toUpperCase())}`;
    if (window.innerWidth <= 960) document.getElementById('team-sidebar')?.classList.remove('mobile-open');
  };

  window.openTeamModal = function (title, html) {
    document.getElementById('team-modal-title').textContent = title;
    document.getElementById('team-modal-body').innerHTML = html;
    document.getElementById('team-modal')?.classList.add('open');
  };
  window.closeTeamModal = function () {
    document.getElementById('team-modal')?.classList.remove('open');
  };

  // AUTHENTICATION
  async function loadTeamRoster() {
    let list = DEFAULT_LEADERSHIP.slice();
    if (sb) {
      try {
        const { data } = await sb.from('team_members').select('*').order('created_at', { ascending: true });
        if (Array.isArray(data) && data.length) {
          const map = new Map(DEFAULT_LEADERSHIP.map(x => [x.team_id, x]));
          data.forEach(row => {
            const base = map.get(row.team_id) || {};
            map.set(row.team_id, {
              ...base,
              ...row,
              designation: row.designation || base.designation || row.role,
              department: row.department || base.department || 'Engineering',
              role_level: row.role_level || normalizeRole(row.role),
              reports_to: row.reports_to ?? base.reports_to ?? 'EWK-ED-002',
              is_active: row.is_active !== false
            });
          });
          list = Array.from(map.values());
        }
      } catch {}
    }
    state.members = list;
  }

  document.getElementById('team-login-form')?.addEventListener('submit', async (e) => {
    e.preventDefault();
    const idOrEmail = document.getElementById('team-id').value.trim().toLowerCase();
    const pw = document.getElementById('password').value;
    const errEl = document.getElementById('login-error');
    errEl.style.display = 'none';

    await loadTeamRoster();
    const matched = state.members.find(m =>
      (String(m.team_id || '').toLowerCase() === idOrEmail || String(m.email || '').toLowerCase() === idOrEmail) &&
      m.password === pw
    );

    if (!matched) {
      errEl.textContent = 'Invalid Team ID/Email or password.';
      errEl.style.display = 'block';
      return;
    }
    if (matched.is_active === false) {
      errEl.textContent = 'This account has been deactivated by an administrator.';
      errEl.style.display = 'block';
      return;
    }

    const { password: _, ...safeUser } = matched;
    localStorage.setItem('ewk_team_current_user', JSON.stringify(safeUser));
    enterWorkspace(safeUser);
  });

  document.getElementById('logout-btn')?.addEventListener('click', () => {
    localStorage.removeItem('ewk_team_current_user');
    state.user = null;
    document.getElementById('dashboard-container').style.display = 'none';
    document.getElementById('login-container').style.display = 'flex';
  });

  async function enterWorkspace(user) {
    state.user = user;
    state.roleKey = normalizeRole(user.role_level || user.designation || user.role);

    document.getElementById('login-container').style.display = 'none';
    document.getElementById('dashboard-container').style.display = 'flex';

    document.getElementById('display-user-name').textContent = user.name;
    document.getElementById('display-user-role').textContent = user.designation || user.role;
    document.getElementById('overview-user-name').textContent = user.name;

    const avEl = document.getElementById('display-user-avatar');
    if (avEl) {
      if (user.avatar_url) avEl.innerHTML = `<img src="${esc(user.avatar_url)}" alt="${esc(user.name)}">`;
      else avEl.textContent = user.avatar || user.name.slice(0, 2).toUpperCase();
    }

    // Role-based button & nav visibility
    document.getElementById('nav-admin-control').style.display = can('manageMembers') ? 'flex' : 'none';
    document.getElementById('btn-add-dept').style.display = can('manageMembers') ? 'inline-flex' : 'none';
    document.getElementById('btn-add-project').style.display = can('manageProjects') ? 'inline-flex' : 'none';
    document.getElementById('btn-add-task').style.display = can('assignTasks') ? 'inline-flex' : 'none';
    document.getElementById('btn-add-meeting').style.display = can('manageMeetings') ? 'inline-flex' : 'none';
    document.getElementById('btn-add-announcement').style.display = can('postAnnouncements') ? 'inline-flex' : 'none';

    await loadAllWorkspaceData();
    populateSettingsForm();
    renderAllViews();
  }

  async function loadAllWorkspaceData() {
    await loadTeamRoster();
    if (sb) {
      try {
        const [{ data: tData }, { data: pData }] = await Promise.all([
          sb.from('team_tasks').select('*').order('created_at', { ascending: false }),
          sb.from('client_projects').select('*').order('created_at', { ascending: false })
        ]);
        if (Array.isArray(tData)) state.tasks = tData.map(t => ({ ...t, status: KANBAN_STATUSES.includes(t.status) ? t.status : 'To Do' }));
        if (Array.isArray(pData)) state.projects = pData;
      } catch {}
    }

    const [depts, meetings, anns, notifs, docs, audits] = await Promise.all([
      fetchTelemetry('ELITE_TEAM_DEPARTMENTS', state.departments),
      fetchTelemetry('ELITE_TEAM_MEETINGS', []),
      fetchTelemetry('ELITE_TEAM_ANNOUNCEMENTS', []),
      fetchTelemetry('ELITE_TEAM_NOTIFICATIONS', []),
      fetchTelemetry('ELITE_TEAM_DOCUMENTS', []),
      fetchTelemetry('ELITE_TEAM_AUDIT_LOG', [])
    ]);
    if (depts.length) state.departments = depts;
    state.meetings = meetings;
    state.announcements = anns;
    state.notifications = notifs;
    state.documents = docs;
    state.auditLogs = audits;
  }

  function renderAllViews() {
    renderRoleDashboard();
    renderMyProfile();
    renderOrganizationChart();
    renderTeamDirectory();
    renderDepartments();
    renderProjects();
    renderTasks();
    renderMeetings();
    renderAnnouncements();
    renderNotifications();
    renderDocuments();
    if (can('manageMembers')) renderAdminControl();
  }

  // PHASE 3: ROLE-BASED DASHBOARDS
  function renderRoleDashboard() {
    const kpiGrid = document.getElementById('role-kpi-grid');
    const panels = document.getElementById('role-dashboard-panels');
    const sub = document.getElementById('overview-role-subtitle');
    const myTasks = state.tasks.filter(t => String(t.assigned_to || '').toLowerCase() === String(state.user.team_id || '').toLowerCase() || String(t.assigned_to || '').toLowerCase() === String(state.user.name || '').toLowerCase());
    const pendingReviews = state.tasks.filter(t => t.status === 'Under Review');

    document.getElementById('my-works-count').textContent = myTasks.length;

    const card = (lbl, val) => `<div class="stat-card"><div><div class="stat-label">${esc(lbl)}</div><div class="stat-value">${esc(val)}</div></div></div>`;

    const roleTitles = {
      founder: 'Founder & CEO Executive Overview — Organization, Departments, Approvals & Performance',
      executive_director: 'Executive Director Dashboard — Operations, Delivery, Meetings & Approvals',
      technical_advisor: 'Technical Advisor Dashboard — Advisory Projects, Architecture Reviews & Schedule',
      department_head: `Department Head Dashboard (${state.user.department || 'Engineering'})`,
      team_leader: 'Team Leader Dashboard — Team Workload, Task Distribution & Reviews',
      staff: 'Staff Workspace — Assigned Tasks, Projects & Deadlines',
      intern: 'Intern & Trainee Workspace — Training Tasks, Mentor & Learning Progress'
    };
    if (sub) sub.textContent = roleTitles[state.roleKey] || roleTitles.staff;

    if (state.roleKey === 'founder' || state.roleKey === 'executive_director') {
      kpiGrid.innerHTML = [
        card('Total Team Members', state.members.filter(m => m.is_active !== false).length),
        card('Departments', state.departments.length),
        card('Active Projects', state.projects.length),
        card('Pending Reviews / Approvals', pendingReviews.length),
        card('Upcoming Meetings', state.meetings.length)
      ].join('');
    } else if (state.roleKey === 'technical_advisor') {
      kpiGrid.innerHTML = [
        card('Technical Projects', state.projects.length),
        card('Pending Review Requests', pendingReviews.length),
        card('Scheduled Meetings', state.meetings.length)
      ].join('');
    } else if (state.roleKey === 'department_head' || state.roleKey === 'team_leader') {
      kpiGrid.innerHTML = [
        card('Team Members', state.members.length),
        card('Assigned Projects', state.projects.length),
        card('Total Tasks', state.tasks.length),
        card('Under Review', pendingReviews.length)
      ].join('');
    } else {
      const done = myTasks.filter(t => t.status === 'Completed').length;
      kpiGrid.innerHTML = [
        card(state.roleKey === 'intern' ? 'Training Tasks' : 'My Tasks', myTasks.length),
        card('In Progress', myTasks.filter(t => t.status === 'In Progress').length),
        card('Completed', done),
        card('Upcoming Meetings', state.meetings.length)
      ].join('');
    }

    const mentor = state.members.find(m => m.team_id === state.user.reports_to) || state.members[1];
    panels.innerHTML = `
      <div class="card">
        <h3 style="margin-bottom:10px;">Recent Announcements</h3>
        ${state.announcements.length ? state.announcements.slice(0, 3).map(a => `<div style="padding:8px 0; border-bottom:1px solid var(--border-color);"><strong>${esc(a.title)}</strong><div style="font-size:0.82rem; color:var(--text-muted);">${esc(a.body)}</div></div>`).join('') : '<p style="color:var(--text-muted); font-size:0.85rem;">No announcements posted yet.</p>'}
      </div>
      <div class="card">
        <h3 style="margin-bottom:10px;">${state.roleKey === 'intern' ? 'Assigned Mentor & Reporting' : 'Upcoming Meetings'}</h3>
        ${state.roleKey === 'intern' && mentor
          ? `<p><strong>${esc(mentor.name)}</strong><br><span style="color:var(--text-muted); font-size:0.84rem;">${esc(mentor.designation || mentor.role)} &bull; ${esc(mentor.department)}</span></p>`
          : (state.meetings.length ? state.meetings.slice(0, 3).map(m => `<div style="padding:8px 0; border-bottom:1px solid var(--border-color);"><strong>${esc(m.title)}</strong><div style="font-size:0.82rem; color:var(--text-muted);">${esc(m.date)} &bull; ${esc(m.agenda || '')}</div></div>`).join('') : '<p style="color:var(--text-muted); font-size:0.85rem;">No meetings scheduled.</p>')}
      </div>
    `;
  }

  // PHASE 4: ORGANIZATION CHART
  window.renderOrganizationChart = function () {
    const box = document.getElementById('org-chart-container');
    const deptSel = document.getElementById('org-dept-filter');
    const roleSel = document.getElementById('org-role-filter');
    if (!box) return;

    const depts = ['All', ...Array.from(new Set(state.members.map(m => m.department).filter(Boolean)))];
    const roles = ['All', ...Array.from(new Set(state.members.map(m => m.designation || m.role).filter(Boolean)))];
    if (deptSel && deptSel.options.length <= 1) deptSel.innerHTML = depts.map(d => `<option value="${esc(d)}">${esc(d)}</option>`).join('');
    if (roleSel && roleSel.options.length <= 1) roleSel.innerHTML = roles.map(r => `<option value="${esc(r)}">${esc(r)}</option>`).join('');

    const dFilter = deptSel?.value || 'All';
    const rFilter = roleSel?.value || 'All';
    const activeMembers = state.members.filter(m => m.is_active !== false).filter(m => {
      if (dFilter !== 'All' && m.department !== dFilter) return false;
      if (rFilter !== 'All' && (m.designation || m.role) !== rFilter) return false;
      return true;
    });

    const nodeCard = (m, cls = '') => `
      <div class="org-node ${cls}" onclick="openMemberProfileModal('${esc(m.team_id)}')">
        <div style="display:flex; justify-content:space-between; align-items:center; gap:8px; margin-bottom:6px;">
          <span class="badge badge-info">${esc(m.designation || m.role)}</span>
          <span style="font-size:0.72rem; color:var(--text-muted); font-family:var(--font-mono);">${esc(m.team_id)}</span>
        </div>
        <strong style="font-size:1rem; display:block;">${esc(m.name)}</strong>
        <div style="font-size:0.78rem; color:var(--text-muted); margin-top:2px;">${esc(m.department || 'Executive')}</div>
      </div>
    `;

    const founder = activeMembers.find(m => normalizeRole(m.role_level || m.role) === 'founder');
    const advisor = activeMembers.find(m => normalizeRole(m.role_level || m.role) === 'technical_advisor');
    const director = activeMembers.find(m => normalizeRole(m.role_level || m.role) === 'executive_director');
    const others = activeMembers.filter(m => !['founder', 'technical_advisor', 'executive_director'].includes(normalizeRole(m.role_level || m.role)));

    box.innerHTML = `
      <div class="org-tree">
        <div class="org-top-row">
          ${founder ? nodeCard(founder, 'founder') : ''}
          ${advisor ? `<div style="display:flex; align-items:center; gap:10px;"><span style="color:var(--text-muted); font-size:0.78rem; font-weight:700;">⟷ Independent Advisory</span>${nodeCard(advisor, 'advisor')}</div>` : ''}
        </div>
        ${director ? `<div class="org-connector-v"></div><div class="org-top-row">${nodeCard(director, 'director')}</div>` : ''}
        ${others.length ? `<div class="org-connector-v"></div><div class="org-tier-grid">${others.map(m => nodeCard(m)).join('')}</div>` : ''}
      </div>
    `;
  };

  // PHASE 5: TEAM DIRECTORY & MEMBER PROFILE MODAL
  window.renderTeamDirectory = function () {
    const grid = document.getElementById('team-directory-grid');
    const deptSel = document.getElementById('dir-dept-filter');
    if (!grid) return;

    const depts = ['All', ...Array.from(new Set(state.members.map(m => m.department).filter(Boolean)))];
    if (deptSel && deptSel.options.length <= 1) deptSel.innerHTML = depts.map(d => `<option value="${esc(d)}">${esc(d)}</option>`).join('');

    const q = (document.getElementById('dir-search')?.value || '').trim().toLowerCase();
    const df = deptSel?.value || 'All';
    const sf = document.getElementById('dir-status-filter')?.value || 'All';

    const rows = state.members.filter(m => {
      if (df !== 'All' && m.department !== df) return false;
      if (sf === 'active' && m.is_active === false) return false;
      if (sf === 'inactive' && m.is_active !== false) return false;
      if (q && !`${m.name} ${m.team_id} ${m.designation || m.role} ${m.department} ${m.skills || ''}`.toLowerCase().includes(q)) return false;
      return true;
    });

    if (!rows.length) {
      grid.innerHTML = '<div class="card" style="grid-column:1/-1; text-align:center; color:var(--text-muted);">No team members match your filter.</div>';
      return;
    }

    grid.innerHTML = rows.map(m => `
      <div class="card" style="display:flex; flex-direction:column; gap:10px;">
        <div style="display:flex; align-items:center; gap:12px;">
          <div class="user-avatar" style="width:44px; height:44px;">${m.avatar_url ? `<img src="${esc(m.avatar_url)}" alt="${esc(m.name)}">` : esc(m.avatar || m.name.slice(0, 2))}</div>
          <div>
            <strong style="display:block;">${esc(m.name)}</strong>
            <span style="font-size:0.78rem; color:var(--text-muted);">${esc(m.designation || m.role)}</span>
          </div>
        </div>
        <div style="display:flex; gap:6px; flex-wrap:wrap;">
          <span class="badge">${esc(m.department || 'Engineering')}</span>
          <span class="badge ${m.is_active !== false ? 'badge-success' : 'badge-error'}">${m.is_active !== false ? 'Active' : 'Inactive'}</span>
        </div>
        <p style="font-size:0.82rem; color:var(--text-muted);">${esc(m.bio || 'Elite Web Kingdom team member.')}</p>
        <button type="button" class="btn btn-secondary btn-sm" onclick="openMemberProfileModal('${esc(m.team_id)}')">View Profile</button>
      </div>
    `).join('');
  };

  window.openMemberProfileModal = function (teamId) {
    const m = state.members.find(x => x.team_id === teamId);
    if (!m) return;
    openTeamModal(m.name, `
      <div style="display:grid; gap:10px; font-size:0.88rem;">
        <div><strong>Team ID:</strong> <code>${esc(m.team_id)}</code></div>
        <div><strong>Designation:</strong> ${esc(m.designation || m.role)}</div>
        <div><strong>Department:</strong> ${esc(m.department || 'Executive')}</div>
        <div><strong>Reports To:</strong> ${esc(m.reports_to || 'Founder & CEO')}</div>
        <div><strong>Email:</strong> ${esc(m.email || 'Not listed')}</div>
        <div><strong>Phone:</strong> ${esc(m.phone || 'Not listed')}</div>
        <div><strong>Skills:</strong> ${esc(m.skills || 'Not listed')}</div>
        <div><strong>Biography:</strong><p style="color:var(--text-muted); margin-top:4px;">${esc(m.bio || 'No biography provided.')}</p></div>
      </div>
    `);
  };

  function renderMyProfile() {
    const box = document.getElementById('my-profile-card');
    if (!box || !state.user) return;
    const u = state.user;
    box.innerHTML = `
      <div style="display:flex; gap:16px; align-items:center; flex-wrap:wrap; margin-bottom:16px;">
        <div class="user-avatar" style="width:60px; height:60px; font-size:1.1rem;">${u.avatar_url ? `<img src="${esc(u.avatar_url)}" alt="${esc(u.name)}">` : esc(u.avatar || u.name.slice(0, 2))}</div>
        <div>
          <h2>${esc(u.name)}</h2>
          <p style="color:var(--text-muted);">${esc(u.designation || u.role)} &bull; ${esc(u.department || 'Executive')}</p>
          <span class="badge badge-info">${esc(u.team_id)}</span>
        </div>
      </div>
      <div style="display:grid; gap:8px; font-size:0.88rem;">
        <div><strong>Email:</strong> ${esc(u.email || 'Not set')}</div>
        <div><strong>Phone:</strong> ${esc(u.phone || 'Not set')}</div>
        <div><strong>Skills:</strong> ${esc(u.skills || 'Not set')}</div>
        <div><strong>Biography:</strong> ${esc(u.bio || 'Update your biography in Settings.')}</div>
      </div>
    `;
  }

  // DEPARTMENTS, PROJECTS, TASKS (KANBAN + TABLE), MEETINGS, ANNOUNCEMENTS, NOTIFICATIONS, DOCUMENTS
  function renderDepartments() {
    const g = document.getElementById('departments-grid');
    if (!g) return;
    g.innerHTML = state.departments.map(d => {
      const head = state.members.find(m => m.team_id === d.headTeamId);
      const count = state.members.filter(m => m.department === d.name).length;
      return `<div class="card"><h3>${esc(d.name)}</h3><p style="font-size:0.83rem; color:var(--text-muted); margin:6px 0;">${esc(d.description || '')}</p><div style="font-size:0.8rem;"><strong>Head:</strong> ${esc(head ? head.name : d.headTeamId || 'Unassigned')} &bull; <strong>Members:</strong> ${count}</div></div>`;
    }).join('');
  }

  window.openDepartmentModal = function () {
    openTeamModal('Add Department', `
      <form onsubmit="submitNewDept(event)" style="display:grid; gap:12px;">
        <div class="form-group"><label>Department Name *</label><input id="nd-name" class="form-control" required></div>
        <div class="form-group"><label>Head Team ID</label><input id="nd-head" class="form-control" value="EWK-ED-002"></div>
        <div class="form-group"><label>Description</label><textarea id="nd-desc" class="form-control"></textarea></div>
        <button type="submit" class="btn btn-primary">Save Department</button>
      </form>
    `);
  };
  window.submitNewDept = async function (e) {
    e.preventDefault();
    state.departments.push({ id: 'dept-' + Date.now(), name: document.getElementById('nd-name').value.trim(), headTeamId: document.getElementById('nd-head').value.trim(), description: document.getElementById('nd-desc').value.trim() });
    await persistTelemetry('save_departments', 'ELITE_TEAM_DEPARTMENTS', state.departments, 'Added department');
    closeTeamModal();
    renderDepartments();
    toast('Department saved.', 'success');
  };

  function renderProjects() {
    const g = document.getElementById('projects-grid');
    if (!g) return;
    if (!state.projects.length) { g.innerHTML = '<div class="card" style="grid-column:1/-1; color:var(--text-muted);">No projects created yet.</div>'; return; }
    g.innerHTML = state.projects.map(p => `
      <div class="card">
        <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:8px;"><strong>${esc(p.title)}</strong><span class="badge badge-info">${esc(p.status || 'Active')}</span></div>
        <div style="font-size:0.82rem; color:var(--text-muted);">Client: ${esc(p.client)} &bull; Deadline: ${esc(p.deadline || 'TBD')}</div>
        <div style="margin-top:10px; font-size:0.8rem;">Progress: <strong>${Number(p.progress || 0)}%</strong></div>
      </div>
    `).join('');
  }

  window.openProjectModal = function () {
    openTeamModal('Create Project', `
      <form onsubmit="submitNewProject(event)" style="display:grid; gap:12px;">
        <div class="form-group"><label>Project Title *</label><input id="np-title" class="form-control" required></div>
        <div class="form-group"><label>Client / Department *</label><input id="np-client" class="form-control" required></div>
        <div class="form-group"><label>Tech Stack</label><input id="np-tech" class="form-control" placeholder="React, Node.js, Supabase"></div>
        <div class="form-group"><label>Deadline</label><input type="date" id="np-deadline" class="form-control"></div>
        <button type="submit" class="btn btn-primary">Create Project</button>
      </form>
    `);
  };
  window.submitNewProject = async function (e) {
    e.preventDefault();
    const rec = { id: 'proj-' + Date.now(), title: document.getElementById('np-title').value.trim(), client: document.getElementById('np-client').value.trim(), tech: document.getElementById('np-tech').value.trim(), deadline: document.getElementById('np-deadline').value, progress: 0, status: 'Active' };
    if (sb) { try { await sb.from('client_projects').insert([rec]); } catch {} }
    state.projects.unshift(rec);
    closeTeamModal();
    renderProjects();
    renderRoleDashboard();
    toast('Project created.', 'success');
  };

  window.toggleTaskViewMode = function () {
    state.taskView = state.taskView === 'kanban' ? 'table' : 'kanban';
    document.getElementById('tasks-kanban-view').style.display = state.taskView === 'kanban' ? 'grid' : 'none';
    document.getElementById('tasks-table-view').style.display = state.taskView === 'table' ? 'block' : 'none';
    document.getElementById('btn-toggle-task-view').textContent = state.taskView === 'kanban' ? 'Switch to Table View' : 'Switch to Kanban View';
  };

  function renderTasks() {
    const kb = document.getElementById('tasks-kanban-view');
    const tb = document.getElementById('tasks-table-tbody');
    if (kb) {
      kb.innerHTML = KANBAN_STATUSES.map(st => {
        const items = state.tasks.filter(t => t.status === st);
        return `
          <div class="kanban-col">
            <div class="kanban-col-header"><span>${esc(st)}</span><span class="badge">${items.length}</span></div>
            ${items.map(t => `
              <div class="kanban-card">
                <strong style="font-size:0.86rem;">${esc(t.title)}</strong>
                <div style="font-size:0.76rem; color:var(--text-muted);">Assignee: ${esc(t.assigned_to)} &bull; Due: ${esc(t.due_date || 'N/A')}</div>
                <select class="form-control" style="min-height:30px; font-size:0.76rem;" onchange="updateTaskStatus('${esc(t.id)}', this.value)">
                  ${KANBAN_STATUSES.map(opt => `<option value="${esc(opt)}" ${opt === t.status ? 'selected' : ''}>${esc(opt)}</option>`).join('')}
                </select>
              </div>
            `).join('')}
          </div>
        `;
      }).join('');
    }
    if (tb) {
      tb.innerHTML = state.tasks.length ? state.tasks.map(t => `
        <tr>
          <td><strong>${esc(t.title)}</strong><div style="font-size:0.75rem; color:var(--text-muted);">${esc(t.description || '')}</div></td>
          <td>${esc(t.assigned_to)}</td>
          <td><span class="badge">${esc(t.priority || 'Medium')}</span></td>
          <td>${esc(t.due_date || 'N/A')}</td>
          <td>
            <select class="form-control" style="min-height:30px; font-size:0.78rem;" onchange="updateTaskStatus('${esc(t.id)}', this.value)">
              ${KANBAN_STATUSES.map(opt => `<option value="${esc(opt)}" ${opt === t.status ? 'selected' : ''}>${esc(opt)}</option>`).join('')}
            </select>
          </td>
          <td><span class="badge badge-info">${esc(t.category || 'General')}</span></td>
        </tr>
      `).join('') : '<tr><td colspan="6" style="text-align:center; color:var(--text-muted);">No tasks assigned yet.</td></tr>';
    }
  }

  window.updateTaskStatus = async function (taskId, nextStatus) {
    const t = state.tasks.find(x => x.id === taskId);
    if (!t) return;
    t.status = nextStatus;
    if (sb) { try { await sb.from('team_tasks').update({ status: nextStatus }).eq('id', taskId); } catch {} }
    renderTasks();
    renderRoleDashboard();
    toast(`Task moved to ${nextStatus}`, 'success');
  };

  window.openTaskModal = function () {
    openTeamModal('Assign Task', `
      <form onsubmit="submitNewTask(event)" style="display:grid; gap:12px;">
        <div class="form-group"><label>Task Title *</label><input id="nt-title" class="form-control" required></div>
        <div class="form-group"><label>Assign To (Team ID) *</label><select id="nt-assignee" class="form-control">${state.members.map(m => `<option value="${esc(m.team_id)}">${esc(m.name)} (${esc(m.team_id)})</option>`).join('')}</select></div>
        <div class="form-group"><label>Priority</label><select id="nt-priority" class="form-control"><option>High</option><option selected>Medium</option><option>Low</option></select></div>
        <div class="form-group"><label>Due Date</label><input type="date" id="nt-due" class="form-control"></div>
        <div class="form-group"><label>Description</label><textarea id="nt-desc" class="form-control"></textarea></div>
        <button type="submit" class="btn btn-primary">Assign Task</button>
      </form>
    `);
  };
  window.submitNewTask = async function (e) {
    e.preventDefault();
    const rec = { id: 'task-' + Date.now(), title: document.getElementById('nt-title').value.trim(), assigned_to: document.getElementById('nt-assignee').value, priority: document.getElementById('nt-priority').value, due_date: document.getElementById('nt-due').value, description: document.getElementById('nt-desc').value.trim(), category: 'Workspace', assigned_by_name: state.user.name, status: 'To Do' };
    if (sb) { try { await sb.from('team_tasks').insert([rec]); } catch {} }
    state.tasks.unshift(rec);
    closeTeamModal();
    renderTasks();
    renderRoleDashboard();
    toast('Task assigned.', 'success');
  };

  function renderMeetings() {
    const box = document.getElementById('meetings-list');
    if (!box) return;
    box.innerHTML = state.meetings.length ? state.meetings.map(m => `
      <div class="card">
        <div style="display:flex; justify-content:space-between; gap:10px;"><strong>${esc(m.title)}</strong><span class="badge badge-info">${esc(m.date)}</span></div>
        <p style="font-size:0.84rem; color:var(--text-muted); margin-top:6px;">Agenda: ${esc(m.agenda || 'General sync')}</p>
        ${m.notes ? `<p style="font-size:0.82rem; margin-top:4px;">Notes: ${esc(m.notes)}</p>` : ''}
      </div>
    `).join('') : '<div class="card" style="color:var(--text-muted);">No meetings scheduled.</div>';
  }

  window.openMeetingModal = function () {
    openTeamModal('Schedule Meeting', `
      <form onsubmit="submitNewMeeting(event)" style="display:grid; gap:12px;">
        <div class="form-group"><label>Meeting Title *</label><input id="nm-title" class="form-control" required></div>
        <div class="form-group"><label>Date &amp; Time *</label><input type="datetime-local" id="nm-date" class="form-control" required></div>
        <div class="form-group"><label>Agenda</label><textarea id="nm-agenda" class="form-control"></textarea></div>
        <button type="submit" class="btn btn-primary">Schedule Meeting</button>
      </form>
    `);
  };
  window.submitNewMeeting = async function (e) {
    e.preventDefault();
    state.meetings.unshift({ id: 'mtg-' + Date.now(), title: document.getElementById('nm-title').value.trim(), date: document.getElementById('nm-date').value.replace('T', ' '), agenda: document.getElementById('nm-agenda').value.trim(), createdBy: state.user.name });
    await persistTelemetry('save_meetings', 'ELITE_TEAM_MEETINGS', state.meetings, 'Scheduled meeting');
    closeTeamModal();
    renderMeetings();
    renderRoleDashboard();
    toast('Meeting scheduled.', 'success');
  };

  function renderAnnouncements() {
    const box = document.getElementById('announcements-list');
    if (!box) return;
    box.innerHTML = state.announcements.length ? state.announcements.map(a => `
      <div class="card">
        <div style="display:flex; justify-content:space-between; align-items:center;"><strong>${esc(a.title)}</strong><span class="badge">${esc(a.priority || 'Notice')}</span></div>
        <p style="font-size:0.86rem; color:var(--text-muted); margin-top:6px;">${esc(a.body)}</p>
        <small style="color:var(--text-subtle);">Posted by ${esc(a.createdBy || 'Leadership')}</small>
      </div>
    `).join('') : '<div class="card" style="color:var(--text-muted);">No company announcements yet.</div>';
  }

  window.openAnnouncementModal = function () {
    openTeamModal('Post Announcement', `
      <form onsubmit="submitNewAnnouncement(event)" style="display:grid; gap:12px;">
        <div class="form-group"><label>Title *</label><input id="na-title" class="form-control" required></div>
        <div class="form-group"><label>Priority</label><select id="na-prio" class="form-control"><option>Normal</option><option>Important</option></select></div>
        <div class="form-group"><label>Message *</label><textarea id="na-body" class="form-control" rows="3" required></textarea></div>
        <button type="submit" class="btn btn-primary">Publish Announcement</button>
      </form>
    `);
  };
  window.submitNewAnnouncement = async function (e) {
    e.preventDefault();
    state.announcements.unshift({ id: 'ann-' + Date.now(), title: document.getElementById('na-title').value.trim(), priority: document.getElementById('na-prio').value, body: document.getElementById('na-body').value.trim(), createdBy: state.user.name, createdAt: new Date().toISOString() });
    await persistTelemetry('save_announcements', 'ELITE_TEAM_ANNOUNCEMENTS', state.announcements, 'Posted announcement');
    closeTeamModal();
    renderAnnouncements();
    renderRoleDashboard();
    toast('Announcement published.', 'success');
  };

  function renderNotifications() {
    const unread = state.notifications.filter(n => !n.read).length;
    document.getElementById('header-notif-count').textContent = unread;
    document.getElementById('sidebar-notif-count').textContent = unread;
    const box = document.getElementById('notifications-list');
    if (!box) return;
    box.innerHTML = state.notifications.length
      ? state.notifications.map(n => `<div style="padding:10px 0; border-bottom:1px solid var(--border-color); opacity:${n.read ? 0.6 : 1};"><strong>${esc(n.title)}</strong><div style="font-size:0.82rem; color:var(--text-muted);">${esc(n.body)}</div></div>`).join('')
      : '<p style="color:var(--text-muted);">You are all caught up — no unread notifications.</p>';
  }
  window.markAllNotificationsRead = function () {
    state.notifications.forEach(n => n.read = true);
    renderNotifications();
  };

  function renderDocuments() {
    const tb = document.getElementById('documents-tbody');
    if (!tb) return;
    tb.innerHTML = state.documents.length ? state.documents.map(d => `
      <tr><td><strong>${esc(d.title)}</strong></td><td>${esc(d.category)}</td><td>${esc(d.uploadedBy)}</td><td>${esc((d.createdAt || '').slice(0, 10))}</td><td><a href="${esc(d.url || '#')}" target="_blank">Open ↗</a></td></tr>
    `).join('') : '<tr><td colspan="5" style="text-align:center; color:var(--text-muted);">No shared documents uploaded yet.</td></tr>';
  }
  window.openDocumentModal = function () {
    openTeamModal('Add Workspace Document', `
      <form onsubmit="submitNewDocument(event)" style="display:grid; gap:12px;">
        <div class="form-group"><label>Title *</label><input id="ndoc-title" class="form-control" required></div>
        <div class="form-group"><label>Category</label><input id="ndoc-cat" class="form-control" value="Engineering Spec"></div>
        <div class="form-group"><label>URL *</label><input type="url" id="ndoc-url" class="form-control" required></div>
        <button type="submit" class="btn btn-primary">Save Document</button>
      </form>
    `);
  };
  window.submitNewDocument = async function (e) {
    e.preventDefault();
    state.documents.unshift({ id: 'doc-' + Date.now(), title: document.getElementById('ndoc-title').value.trim(), category: document.getElementById('ndoc-cat').value.trim(), url: document.getElementById('ndoc-url').value.trim(), uploadedBy: state.user.name, createdAt: new Date().toISOString() });
    await persistTelemetry('save_documents', 'ELITE_TEAM_DOCUMENTS', state.documents, 'Added document');
    closeTeamModal();
    renderDocuments();
    toast('Document saved.', 'success');
  };

  // PHASE 8: ADMIN CONTROL CENTER
  function renderAdminControl() {
    const tb = document.getElementById('admin-members-tbody');
    const atb = document.getElementById('team-audit-tbody');
    if (tb) {
      tb.innerHTML = state.members.map((m, i) => `
        <tr>
          <td><code>${esc(m.team_id)}</code></td>
          <td><strong>${esc(m.name)}</strong></td>
          <td>${esc(m.designation || m.role)}</td>
          <td>${esc(m.department || 'Engineering')}</td>
          <td>${esc(m.reports_to || 'Founder & CEO')}</td>
          <td><span class="badge ${m.is_active !== false ? 'badge-success' : 'badge-error'}">${m.is_active !== false ? 'Active' : 'Inactive'}</span></td>
          <td>
            <button type="button" class="btn btn-secondary btn-sm" onclick="openMemberAdminModal(${i})">Edit</button>
            <button type="button" class="btn btn-secondary btn-sm" onclick="toggleMemberActive(${i})">${m.is_active !== false ? 'Deactivate' : 'Activate'}</button>
          </td>
        </tr>
      `).join('');
    }
    if (atb) {
      atb.innerHTML = state.auditLogs.length ? state.auditLogs.slice(0, 30).map(a => `<tr><td>${esc((a.timestamp || '').slice(0, 19).replace('T', ' '))}</td><td>${esc(a.actorName)}</td><td>${esc(a.actorRole)}</td><td>${esc(a.action)}</td><td>${esc(a.summary)}</td></tr>`).join('') : '<tr><td colspan="5" style="text-align:center; color:var(--text-muted);">No audit entries recorded yet.</td></tr>';
    }
  }

  window.openMemberAdminModal = function (idx) {
    const m = idx >= 0 ? state.members[idx] : { team_id: 'EWK-' + Math.floor(1000 + Math.random() * 9000), name: '', designation: 'Staff Member', role_level: 'staff', department: 'Engineering', reports_to: 'EWK-ED-002', email: '', password: '' };
    openTeamModal(idx >= 0 ? `Edit Member: ${m.name}` : 'Add Team Member', `
      <form onsubmit="submitMemberAdmin(event, ${idx})" style="display:grid; gap:12px;">
        <div class="form-group"><label>Team ID *</label><input id="am-id" class="form-control" value="${esc(m.team_id)}" ${idx >= 0 ? 'readonly' : 'required'}></div>
        <div class="form-group"><label>Full Name *</label><input id="am-name" class="form-control" value="${esc(m.name)}" required></div>
        <div class="form-group"><label>Official Designation *</label><input id="am-desig" class="form-control" value="${esc(m.designation || m.role)}" required></div>
        <div class="form-group"><label>Role Level</label><select id="am-rlevel" class="form-control">
          ${['founder', 'executive_director', 'technical_advisor', 'department_head', 'team_leader', 'staff', 'intern'].map(r => `<option value="${r}" ${r === (m.role_level || normalizeRole(m.role)) ? 'selected' : ''}>${r.replace(/_/g, ' ').toUpperCase()}</option>`).join('')}
        </select></div>
        <div class="form-group"><label>Department</label><input id="am-dept" class="form-control" value="${esc(m.department || 'Engineering')}"></div>
        <div class="form-group"><label>Reports To (Team ID)</label><input id="am-rep" class="form-control" value="${esc(m.reports_to || '')}"></div>
        ${idx < 0 ? '<div class="form-group"><label>Initial Password *</label><input type="password" id="am-pw" class="form-control" required minlength="6"></div>' : ''}
        <button type="submit" class="btn btn-primary">Save Member</button>
      </form>
    `);
  };

  window.submitMemberAdmin = async function (e, idx) {
    e.preventDefault();
    const rec = {
      id: idx >= 0 ? state.members[idx].id : 'mem-' + Date.now(),
      team_id: document.getElementById('am-id').value.trim(),
      name: document.getElementById('am-name').value.trim(),
      designation: document.getElementById('am-desig').value.trim(),
      role: document.getElementById('am-desig').value.trim().toUpperCase(),
      role_level: document.getElementById('am-rlevel').value,
      department: document.getElementById('am-dept').value.trim(),
      reports_to: document.getElementById('am-rep').value.trim(),
      is_active: true
    };
    if (idx < 0) rec.password = document.getElementById('am-pw').value;
    if (sb) {
      try {
        if (idx >= 0) await sb.from('team_members').update({ name: rec.name, role: rec.role, designation: rec.designation, role_level: rec.role_level, department: rec.department, reports_to: rec.reports_to }).eq('team_id', rec.team_id);
        else await sb.from('team_members').insert([rec]);
      } catch {}
    }
    if (idx >= 0) state.members[idx] = { ...state.members[idx], ...rec };
    else state.members.push(rec);
    closeTeamModal();
    renderAllViews();
    toast('Team member updated.', 'success');
  };

  window.toggleMemberActive = async function (idx) {
    const m = state.members[idx];
    if (!m) return;
    m.is_active = m.is_active === false;
    if (sb) { try { await sb.from('team_members').update({ is_active: m.is_active }).eq('team_id', m.team_id); } catch {} }
    renderAllViews();
    toast(`${m.name} marked ${m.is_active ? 'Active' : 'Inactive'}.`, 'info');
  };

  // PHASE 9: SETTINGS
  function populateSettingsForm() {
    if (!state.user) return;
    const setV = (id, v) => { const el = document.getElementById(id); if (el) el.value = v || ''; };
    setV('set-phone', state.user.phone);
    setV('set-email', state.user.email);
    setV('set-skills', state.user.skills);
    setV('set-links', state.user.linkedin_url || state.user.github_url);
    setV('set-bio', state.user.bio);
  }

  window.handleTeamAvatarUpload = function (input) {
    const file = input?.files?.[0];
    if (!file) return;
    if (!['image/png', 'image/jpeg'].includes(file.type) || file.size > 1024 * 1024) {
      toast('Only PNG/JPG under 1 MB allowed.', 'error');
      input.value = '';
      return;
    }
    const reader = new FileReader();
    reader.onload = () => { state.user.avatar_url = String(reader.result || ''); toast('Photo ready — click Save Settings.', 'info'); };
    reader.readAsDataURL(file);
  };

  window.saveTeamSettings = async function (e) {
    e.preventDefault();
    state.user.phone = document.getElementById('set-phone').value.trim();
    state.user.email = document.getElementById('set-email').value.trim();
    state.user.skills = document.getElementById('set-skills').value.trim();
    state.user.github_url = document.getElementById('set-links').value.trim();
    state.user.bio = document.getElementById('set-bio').value.trim();
    const newPw = document.getElementById('set-new-password').value;

    if (sb) {
      try {
        const upd = { phone: state.user.phone, email: state.user.email, skills: state.user.skills, github_url: state.user.github_url, bio: state.user.bio };
        if (newPw && newPw.length >= 6) upd.password = newPw;
        await sb.from('team_members').update(upd).eq('team_id', state.user.team_id);
      } catch {}
    }
    localStorage.setItem('ewk_team_current_user', JSON.stringify(state.user));
    document.getElementById('set-new-password').value = '';
    const fb = document.getElementById('settings-feedback');
    if (fb) { fb.style.color = 'var(--success)'; fb.textContent = 'Profile & settings saved.'; }
    renderMyProfile();
    toast('Settings saved.', 'success');
  };

  window.runTeamGlobalSearch = function (q) {
    const box = document.getElementById('team-global-search-results');
    if (!box) return;
    const s = String(q || '').trim().toLowerCase();
    if (!s) { box.style.display = 'none'; box.innerHTML = ''; return; }
    const hits = [];
    state.members.forEach(m => { if (`${m.name} ${m.team_id}`.toLowerCase().includes(s)) hits.push(`<button class="btn btn-secondary btn-sm" onclick="openMemberProfileModal('${esc(m.team_id)}')">👤 ${esc(m.name)}</button>`); });
    state.tasks.forEach(t => { if (String(t.title || '').toLowerCase().includes(s)) hits.push(`<button class="btn btn-secondary btn-sm" onclick="switchTab('tasks')">✓ ${esc(t.title)}</button>`); });
    state.projects.forEach(p => { if (String(p.title || '').toLowerCase().includes(s)) hits.push(`<button class="btn btn-secondary btn-sm" onclick="switchTab('projects')">📁 ${esc(p.title)}</button>`); });
    box.style.display = 'flex';
    box.style.gap = '8px';
    box.style.flexWrap = 'wrap';
    box.innerHTML = hits.length ? hits.slice(0, 8).join('') : '<span style="color:var(--text-muted);">No matching records found.</span>';
  };

  // INIT
  (async function init() {
    const saved = localStorage.getItem('ewk_team_current_user');
    if (saved) {
      try {
        const parsed = JSON.parse(saved);
        if (parsed && parsed.team_id) {
          await enterWorkspace(parsed);
          return;
        }
      } catch {}
    }
  })();
})();
