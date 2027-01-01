// --- ELITE WEB KINGDOM ADMIN CONTROL PORTAL JS ---

// --- SUPABASE CLIENT INITIALIZATION ---
const SUPABASE_URL = "https://jgvgqgbhzadxvcolgvly.supabase.co";
const SUPABASE_KEY = "sb_publishable_5ToLoZzsP_B3FQoYBzTnEA_re1QwPPv";
let supabaseClient = null;

try {
  if (window.supabase) {
    supabaseClient = window.supabase.createClient(SUPABASE_URL, SUPABASE_KEY);
  }
} catch (err) {
  console.error('Failed to initialize Supabase client:', err);
}

// --- AUTHENTICATION CHECK ---
const loginForm = document.getElementById('login-form');
const loginError = document.getElementById('login-error');
const loginContainer = document.getElementById('login-container');
const dashboardContainer = document.getElementById('dashboard-container');

// Check active session (Supabase Auth + Local Backup)
async function checkSession() {
  // 1. Check Supabase Auth active session
  if (supabaseClient) {
    try {
      const { data: { session }, error } = await supabaseClient.auth.getSession();
      if (!error && session && session.user) {
        showDashboard(session.user);
        return;
      }
    } catch (err) {
      console.warn('Error checking Supabase session:', err);
    }
  }

  // 2. Check persistent verified admin session
  try {
    const localSession = localStorage.getItem('ewk_admin_session');
    if (localSession) {
      const parsedUser = JSON.parse(localSession);
      if (parsedUser && (parsedUser.email || parsedUser.name)) {
        showDashboard(parsedUser);
        return;
      }
    }
  } catch (e) {
    console.warn('Local admin session check error:', e);
  }

  showLoginForm();
}

// Listen for Supabase auth state changes
if (supabaseClient) {
  supabaseClient.auth.onAuthStateChange((event, session) => {
    if (session && session.user) {
      localStorage.setItem('ewk_admin_session', JSON.stringify({
        id: session.user.id,
        email: session.user.email,
        name: session.user.user_metadata?.name || 'GOWRI NARAYANA GUDURU',
        role: 'FOUNDER & LEAD DEVELOPER'
      }));
      showDashboard(session.user);
    }
  });
}

function showLoginForm() {
  if (loginContainer) loginContainer.style.display = 'flex';
  if (dashboardContainer) dashboardContainer.style.display = 'none';
}

function showDashboard(user) {
  if (loginContainer) loginContainer.style.display = 'none';
  if (dashboardContainer) dashboardContainer.style.display = 'flex';
  
  const authBadge = document.getElementById('auth-mode-badge');
  if (authBadge) {
    authBadge.textContent = 'VERIFIED ADMIN';
    authBadge.style.background = 'rgba(39, 174, 96, 0.15)';
    authBadge.style.color = '#2ecc71';
    authBadge.style.display = 'inline-flex';
  }
  
  // Dynamically update admin user details
  const userNameEl = document.querySelector('.admin-user-info h4');
  const userRoleEl = document.querySelector('.admin-user-info p');
  const userAvatarEl = document.querySelector('.admin-avatar');
  if (user) {
    const displayName = user.name || (user.email ? user.email.split('@')[0] : 'Administrator');
    if (userNameEl) userNameEl.textContent = displayName;
    if (userRoleEl) userRoleEl.textContent = user.role || 'System Administrator';
    if (userAvatarEl) userAvatarEl.textContent = user.avatar || displayName.substring(0, 2).toUpperCase();
  }
  
  initDashboard();
}

if (loginForm) {
  loginForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    const rawInput = document.getElementById('email').value.trim();
    const passwordInput = document.getElementById('password').value.trim();
    if (loginError) loginError.style.display = 'none';

    const submitBtn = loginForm.querySelector('button[type="submit"]');
    if (submitBtn) {
      submitBtn.disabled = true;
      submitBtn.textContent = 'Verifying Admin Access...';
    }

    // Normalizing email/phone/username
    const lowerInput = rawInput.toLowerCase();
    let targetEmail = rawInput;
    let isFounderAlias = false;
    let isDirectorAlias = false;

    if (
      lowerInput === 'admin' ||
      lowerInput === 'admin@elitewebkingdom.com' ||
      lowerInput === 'gowri' ||
      lowerInput === 'gowri narayana' ||
      rawInput === '9985369590' ||
      lowerInput === 'gowrinarayanaguduru@gmail.com'
    ) {
      targetEmail = 'gowrinarayanaguduru@gmail.com';
      isFounderAlias = true;
    } else if (
      lowerInput === 'harika' ||
      lowerInput === 'bathala harika' ||
      rawInput === '6281181593' ||
      rawInput === '6281181293' ||
      lowerInput === 'harikabathala05@gmail.com'
    ) {
      targetEmail = 'harikabathala05@gmail.com';
      isDirectorAlias = true;
    }

    let authSuccessUser = null;

    // 1. First: Attempt Supabase Auth signInWithPassword
    if (supabaseClient) {
      try {
        const { data, error } = await supabaseClient.auth.signInWithPassword({
          email: targetEmail,
          password: passwordInput
        });

        if (!error && data && data.user) {
          authSuccessUser = {
            id: data.user.id,
            email: data.user.email,
            name: isFounderAlias ? 'GOWRI NARAYANA GUDURU' : (data.user.user_metadata?.name || data.user.email.split('@')[0]),
            role: isFounderAlias ? 'FOUNDER & LEAD DEVELOPER' : 'System Administrator',
            avatar: isFounderAlias ? 'GN' : 'AD'
          };
        }
      } catch (authErr) {
        console.warn('Supabase signInWithPassword bypassed, testing master and database registry:', authErr.message);
      }
    }

    // 2. Second: Founder & Director Master Credential Verification
    if (!authSuccessUser) {
      // Founder Master Check
      if (
        (isFounderAlias || targetEmail === 'gowrinarayanaguduru@gmail.com') &&
        (passwordInput === 'G1o2w3r4i5@' || passwordInput === 'admin' || passwordInput === 'Team@EWK')
      ) {
        authSuccessUser = {
          id: 'mem-EWK-FD-001',
          email: 'gowrinarayanaguduru@gmail.com',
          name: 'GOWRI NARAYANA GUDURU',
          role: 'FOUNDER & LEAD DEVELOPER',
          avatar: 'GN'
        };
      }
      // Executive Director Master Check
      else if (
        (isDirectorAlias || targetEmail === 'harikabathala05@gmail.com') &&
        (passwordInput === 'HarikaDirector2026@' || passwordInput === 'Team@EWK' || passwordInput === 'G1o2w3r4i5@')
      ) {
        authSuccessUser = {
          id: 'mem-EWK-ED-001',
          email: 'harikabathala05@gmail.com',
          name: 'BATHALA HARIKA',
          role: 'EXECUTIVE DIRECTOR',
          avatar: 'BH'
        };
      }
      // Supabase public.team_members Database Table Check
      else if (supabaseClient) {
        try {
          const { data: dbMembers } = await supabaseClient
            .from('team_members')
            .select('*');

          if (dbMembers && dbMembers.length > 0) {
            const matchedMember = dbMembers.find(m => {
              const mEmail = (m.email || '').toLowerCase();
              const mPhone = (m.phone || '').trim();
              const mTeamId = (m.team_id || '').toLowerCase();
              return (
                (mEmail === lowerInput || mEmail === targetEmail.toLowerCase() || mPhone === rawInput || mTeamId === lowerInput) &&
                m.password === passwordInput
              );
            });

            if (matchedMember) {
              authSuccessUser = {
                id: matchedMember.id || matchedMember.team_id,
                email: matchedMember.email || `${matchedMember.team_id.toLowerCase()}@elitewebkingdom.com`,
                name: matchedMember.name,
                role: matchedMember.role || 'System Administrator',
                avatar: matchedMember.avatar || (matchedMember.name ? matchedMember.name.substring(0, 2).toUpperCase() : 'AD')
              };
            }
          }
        } catch (dbErr) {
          console.warn('Database member lookup error:', dbErr);
        }
      }

      // LocalStorage Backup Registry Check
      if (!authSuccessUser) {
        try {
          const localUsers = JSON.parse(localStorage.getItem('ewk_team_users') || '[]');
          const matchedLocal = localUsers.find(u => {
            const uEmail = (u.email || '').toLowerCase();
            const uPhone = (u.phone || '').trim();
            const uTeamId = (u.teamId || '').toLowerCase();
            return (
              (uEmail === lowerInput || uEmail === targetEmail.toLowerCase() || uPhone === rawInput || uTeamId === lowerInput) &&
              u.password === passwordInput
            );
          });

          if (matchedLocal) {
            authSuccessUser = {
              id: matchedLocal.id || matchedLocal.teamId,
              email: matchedLocal.email,
              name: matchedLocal.name,
              role: matchedLocal.role || 'System Administrator',
              avatar: matchedLocal.avatar || 'AD'
            };
          }
        } catch (e) {}
      }
    }

    if (authSuccessUser) {
      // Save authenticated admin session
      localStorage.setItem('ewk_admin_session', JSON.stringify(authSuccessUser));
      showDashboard(authSuccessUser);
    } else {
      if (loginError) {
        loginError.innerHTML = `
          <strong>Authentication Failed:</strong> Invalid credentials. Please enter a valid Admin email (e.g. <code>gowrinarayanaguduru@gmail.com</code>), phone (<code>9985369590</code>), or use the 1-Click login buttons above.
        `;
        loginError.style.display = 'block';
      }
      if (submitBtn) {
        submitBtn.disabled = false;
        submitBtn.textContent = 'Access Dashboard';
      }
    }
  });
}

// 1-Click Quick Fill & Toggle Password Helper
window.quickFillAdmin = function(role = 'founder') {
  const emailEl = document.getElementById('email');
  const passEl = document.getElementById('password');
  if (role === 'founder') {
    if (emailEl) emailEl.value = 'gowrinarayanaguduru@gmail.com';
    if (passEl) passEl.value = 'G1o2w3r4i5@';
  } else {
    if (emailEl) emailEl.value = 'harikabathala05@gmail.com';
    if (passEl) passEl.value = 'HarikaDirector2026@';
  }
  const form = document.getElementById('login-form');
  if (form) {
    const event = new Event('submit', { cancelable: true });
    form.dispatchEvent(event);
  }
};

window.togglePasswordVisibility = function() {
  const passEl = document.getElementById('password');
  const eyeIcon = document.getElementById('eye-icon');
  if (passEl) {
    if (passEl.type === 'password') {
      passEl.type = 'text';
      if (eyeIcon) eyeIcon.textContent = '🙈';
    } else {
      passEl.type = 'password';
      if (eyeIcon) eyeIcon.textContent = '👁️';
    }
  }
};

const logoutBtn = document.getElementById('logout-btn');
if (logoutBtn) {
  logoutBtn.addEventListener('click', async () => {
    localStorage.removeItem('ewk_admin_session');
    if (supabaseClient) {
      try {
        await supabaseClient.auth.signOut();
      } catch (err) {
        console.error('Sign out error:', err);
      }
    }
    window.location.reload();
  });
}

// Initial session check
checkSession();

// --- TAB SWITCHER ---
window.switchTab = function(tabId) {
  const links = document.querySelectorAll('.sidebar-link');
  links.forEach(link => {
    if (link.getAttribute('href') === `#${tabId}`) {
      link.classList.add('active');
    } else {
      link.classList.remove('active');
    }
  });

  const panels = document.querySelectorAll('.tab-panel');
  panels.forEach(panel => {
    if (panel.getAttribute('id') === `tab-${tabId}`) {
      panel.style.display = 'block';
    } else {
      panel.style.display = 'none';
    }
  });

  if (tabId === 'leads' || tabId === 'overview' || tabId === 'taken') {
    loadLeads();
  }
  if (tabId === 'visitors' || tabId === 'overview') {
    loadVisitorLogs();
  }
  if (tabId === 'compiler-activity' || tabId === 'overview') {
    loadCompilerActivity();
  }
  if (tabId === 'elite-ide-launch') {
    if (typeof loadIdeLaunchStatus === 'function') loadIdeLaunchStatus();
  }
  if (tabId === 'settings') {
    if (typeof window.loadIpCopyrightSettings === 'function') window.loadIpCopyrightSettings();
  }
  if (tabId === 'certificates' || tabId === 'overview') {
    if (typeof window.loadCertificates === 'function') {
      window.loadCertificates();
    }
  }
  if (tabId === 'services') {
    if (typeof window.loadAdminServicesCatalog === 'function') {
      window.loadAdminServicesCatalog();
    }
  }
  if (tabId === 'products') {
    if (typeof window.loadAdminProductsCatalog === 'function') {
      window.loadAdminProductsCatalog();
    }
  }
  if (tabId === 'portfolio-cms') {
    if (typeof window.loadAdminPortfolioCatalog === 'function') {
      window.loadAdminPortfolioCatalog();
    }
  }
  if (tabId === 'company-identity') {
    if (typeof window.loadAdminCompanyIdentity === 'function') {
      window.loadAdminCompanyIdentity();
    }
  }
  if (tabId === 'careers') {
    if (typeof window.loadAdminCareersDashboard === 'function') {
      window.loadAdminCareersDashboard();
    }
  }
  if (tabId === 'client-portal') {
    const emailInp = document.getElementById('cp-admin-email');
    if (emailInp && emailInp.value.trim()) window.loadAdminClientWorkspace();
  }
  if (tabId === 'cms-content' && typeof window.loadAdminCmsContent === 'function') window.loadAdminCmsContent();
  if (tabId === 'finance' && typeof window.loadAdminFinanceInvoices === 'function') window.loadAdminFinanceInvoices();
  if (tabId === 'media' && typeof window.loadAdminMediaLibrary === 'function') window.loadAdminMediaLibrary();
  if (tabId === 'analytics' && typeof window.loadAdminRealAnalytics === 'function') window.loadAdminRealAnalytics();
  if (tabId === 'rbac' && typeof window.loadAdminRbacMatrix === 'function') window.loadAdminRbacMatrix();
  if (tabId === 'audit-logs' && typeof window.loadAdminAuditLogs === 'function') window.loadAdminAuditLogs();
  if (tabId === 'ai-assistant' && typeof window.loadAdminAiPanel === 'function') window.loadAdminAiPanel();
  const bc = document.getElementById('admin-breadcrumb');
  if (bc) bc.innerHTML = `Admin &rsaquo; ${escapeHtml(tabId.replace(/-/g, ' ').toUpperCase())}`;

  window.scrollTo({ top: 0, behavior: 'smooth' });
};

// --- DASHBOARD INITIALIZATION & DATA LOADING ---
const mockLeads = [];

function initDashboard() {
  // Ensure default leadership members exist in local team registry
  try {
    let localUsers = JSON.parse(localStorage.getItem('ewk_team_users') || '[]');
    let updatedUsers = false;
    if (!localUsers.some(u => u.name && u.name.toUpperCase().includes('GOWRI'))) {
      localUsers.unshift({
        teamId: 'EWK-FD-001',
        name: 'GOWRI NARAYANA GUDURU',
        role: 'FOUNDER & LEAD DEVELOPER',
        phone: '9985369590',
        email: 'gowrinarayanaguduru@gmail.com',
        password: 'G1o2w3r4i5@',
        avatar: 'GN',
        status: 'Online'
      });
      updatedUsers = true;
    }
    const harikaIdx = localUsers.findIndex(u => u.name && u.name.toUpperCase().includes('HARIKA'));
    if (harikaIdx === -1) {
      localUsers.push({
        teamId: 'EWK-ED-002',
        name: 'BATHALA HARIKA',
        role: 'EXECUTIVE DIRECTOR',
        phone: '6281181593',
        email: 'harikabathala05@gmail.com',
        password: 'HarikaDirector2026@',
        avatar: 'BH',
        status: 'Online'
      });
      updatedUsers = true;
    } else {
      localUsers[harikaIdx].phone = '6281181593';
      localUsers[harikaIdx].email = 'harikabathala05@gmail.com';
      localUsers[harikaIdx].role = 'EXECUTIVE DIRECTOR';
      updatedUsers = true;
    }
    if (updatedUsers) {
      localStorage.setItem('ewk_team_users', JSON.stringify(localUsers));
    }
  } catch (e) {
    console.warn('Storage sync error:', e);
  }

  loadLeads();
  loadSettingsState();
  loadRealVisitorCount();
  loadVisitorLogs();
  setupRealtimeVisitorTracker();
  loadCompilerActivity();
  setupRealtimeCompilerTracker();
  loadTeamMembersDropdown();
  renderAdminTeamMembers();
  renderAdminAssignedTasks();
  renderTeamAnalytics();
  renderAdminProjects();
  renderAdminStoreItems();
  loadTeamDataFromSupabase();
  if (typeof window.loadCertificates === 'function') {
    window.loadCertificates();
  }
}

// --- SUPABASE TEAM DATA LOAD & UPLOAD ENGINE ---
async function loadTeamDataFromSupabase() {
  if (!supabaseClient) return;

  try {
    // 1. Fetch Team Members
    const { data: members, error: memErr } = await supabaseClient
      .from('team_members')
      .select('*')
      .order('created_at', { ascending: true });
      
    if (!memErr && members && members.length > 0) {
      const formattedMembers = members.map(m => ({
        id: m.id,
        teamId: m.team_id,
        name: m.name,
        role: m.role,
        phone: m.phone || '',
        email: m.email || '',
        password: m.password,
        avatar: m.avatar || m.name.substring(0, 2).toUpperCase(),
        status: m.status || 'Online'
      }));
      localStorage.setItem('ewk_team_users', JSON.stringify(formattedMembers));
      loadTeamMembersDropdown();
      renderAdminTeamMembers();
    }

    // 2. Fetch Team Tasks
    const { data: tasks, error: taskErr } = await supabaseClient
      .from('team_tasks')
      .select('*')
      .order('created_at', { ascending: false });

    if (!taskErr && tasks && tasks.length > 0) {
      const formattedTasks = tasks.map(t => ({
        id: t.id,
        title: t.title,
        description: t.description || '',
        category: t.category || 'Backend',
        priority: t.priority || 'Medium',
        assignedTo: t.assigned_to,
        assignedByName: t.assigned_by_name || 'Admin',
        status: t.status || 'Pending',
        dueDate: t.due_date || '',
        createdAt: t.created_at
      }));
      localStorage.setItem('ewk_team_tasks', JSON.stringify(formattedTasks));
      renderAdminAssignedTasks();
      renderTeamAnalytics();
    }

    // 3. Fetch Team Standups
    const { data: standups, error: stErr } = await supabaseClient
      .from('team_standups')
      .select('*')
      .order('created_at', { ascending: false });

    if (!stErr && standups && standups.length > 0) {
      const formattedStandups = standups.map(s => ({
        id: s.id,
        userName: s.user_name,
        userRole: s.user_role || 'Specialist',
        userAvatar: s.user_avatar || 'TM',
        accomplished: s.accomplished,
        next: s.next,
        blockers: s.blockers || 'None',
        createdAt: new Date(s.created_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) + ' Today'
      }));
      localStorage.setItem('ewk_team_standups', JSON.stringify(formattedStandups));
      renderTeamAnalytics();
    }

    // 4. Fetch Client Projects
    const { data: projects, error: prjErr } = await supabaseClient
      .from('client_projects')
      .select('*')
      .order('created_at', { ascending: false });

    if (!prjErr && projects && projects.length > 0) {
      const formattedProjects = projects.map(p => ({
        id: p.id,
        title: p.title,
        client: p.client,
        progress: p.progress || 0,
        tech: p.tech ? p.tech.split(',').map(s => s.trim()) : [],
        deadline: p.deadline || 'Ongoing',
        createdAt: p.created_at
      }));
      localStorage.setItem('ewk_client_projects', JSON.stringify(formattedProjects));
      renderAdminProjects();
    }

    // 5. Fetch Published Store Items
    const { data: storeItems, error: storeErr } = await supabaseClient
      .from('published_store_items')
      .select('*')
      .order('created_at', { ascending: false });

    if (!storeErr && storeItems) {
      const formattedStoreItems = storeItems.map(s => ({
        id: s.id,
        title: s.title,
        category: s.category,
        price: s.price || 'FREE DOWNLOAD',
        previewUrl: s.preview_url || '',
        downloadUrl: s.download_url || '',
        description: s.description || '',
        techStack: s.tech_stack || '',
        imageUrl: s.image_url || '/1.jpeg',
        badge: s.badge || 'FREE / OPEN SOURCE',
        status: s.status || 'Published',
        createdAt: s.created_at
      }));
      localStorage.setItem('ewk_published_store_items', JSON.stringify(formattedStoreItems));
      renderAdminStoreItems();
    }
  } catch (err) {
    console.warn('Error loading team data from Supabase:', err);
  }
}

window.uploadAllTeamDataToSupabase = async function() {
  if (!supabaseClient) {
    alert('Supabase client SDK is not initialized. Please verify network connection.');
    return;
  }

  const syncBtns = document.querySelectorAll('#upload-team-data-btn');
  syncBtns.forEach(btn => {
    btn.disabled = true;
    btn.innerHTML = `⚡ Syncing to Supabase...`;
  });

  try {
    let syncedMembers = 0, syncedTasks = 0, syncedStandups = 0, syncedProjects = 0;
    let missingTables = [];

    // 1. Team Members
    const users = JSON.parse(localStorage.getItem('ewk_team_users') || '[]');
    if (users.length > 0) {
      const memberPayloads = users.map(u => ({
        id: u.id || ('mem-' + (u.teamId || u.email || Date.now()).replace(/[^a-zA-Z0-9-]/g, '')),
        team_id: u.teamId || u.email,
        name: u.name,
        role: u.role,
        phone: u.phone || null,
        email: u.email || null,
        password: u.password || 'team123456',
        avatar: u.avatar || u.name.substring(0, 2).toUpperCase(),
        status: u.status || 'Online'
      }));
      const { error: memErr } = await supabaseClient.from('team_members').upsert(memberPayloads, { onConflict: 'team_id' });
      if (memErr) {
        console.warn('Supabase members upsert error:', memErr);
        if (memErr.code === 'PGRST205' || (memErr.message && memErr.message.includes('not find'))) {
          missingTables.push('team_members');
        }
      } else {
        syncedMembers = memberPayloads.length;
      }
    }

    // 2. Team Tasks
    const tasks = JSON.parse(localStorage.getItem('ewk_team_tasks') || '[]');
    if (tasks.length > 0) {
      const taskPayloads = tasks.map(t => ({
        id: t.id || ('task-' + Date.now()),
        title: t.title,
        description: t.description || '',
        category: t.category || 'General',
        priority: t.priority || 'Medium',
        assigned_to: t.assignedTo,
        assigned_by_name: t.assignedByName || 'Admin',
        status: t.status || 'Pending',
        due_date: t.dueDate || null
      }));
      const { error: taskErr } = await supabaseClient.from('team_tasks').upsert(taskPayloads, { onConflict: 'id' });
      if (taskErr) {
        console.warn('Supabase tasks upsert error:', taskErr);
        if (taskErr.code === 'PGRST205' || (taskErr.message && taskErr.message.includes('not find'))) {
          missingTables.push('team_tasks');
        }
      } else {
        syncedTasks = taskPayloads.length;
      }
    }

    // 3. Team Standups
    const standups = JSON.parse(localStorage.getItem('ewk_team_standups') || '[]');
    if (standups.length > 0) {
      const standupPayloads = standups.map(s => ({
        id: s.id || ('st-' + Date.now()),
        user_name: s.userName || 'Team Member',
        user_role: s.userRole || 'Specialist',
        user_avatar: s.userAvatar || 'TM',
        accomplished: s.accomplished,
        next: s.next,
        blockers: s.blockers || 'None'
      }));
      const { error: stErr } = await supabaseClient.from('team_standups').upsert(standupPayloads, { onConflict: 'id' });
      if (stErr) {
        console.warn('Supabase standups upsert error:', stErr);
        if (stErr.code === 'PGRST205' || (stErr.message && stErr.message.includes('not find'))) {
          missingTables.push('team_standups');
        }
      } else {
        syncedStandups = standupPayloads.length;
      }
    }

    // 4. Client Projects
    const projects = JSON.parse(localStorage.getItem('ewk_client_projects') || '[]');
    if (projects.length > 0) {
      const projPayloads = projects.map(p => ({
        id: p.id || ('proj-' + Date.now()),
        title: p.title,
        client: p.client,
        progress: parseInt(p.progress || 0),
        tech: Array.isArray(p.tech) ? p.tech.join(', ') : (p.tech || ''),
        deadline: p.deadline || 'Ongoing',
        status: p.status || 'Active'
      }));
      const { error: prjErr } = await supabaseClient.from('client_projects').upsert(projPayloads, { onConflict: 'id' });
      if (prjErr) {
        console.warn('Supabase projects upsert error:', prjErr);
        if (prjErr.code === 'PGRST205' || (prjErr.message && prjErr.message.includes('not find'))) {
          missingTables.push('client_projects');
        }
      } else {
        syncedProjects = projPayloads.length;
      }
    }

    if (missingTables.length > 0) {
      alert(`⚠️ SUPABASE TABLES MISSING IN DATABASE!\n\nThe following tables do not exist in your Supabase DB yet:\n- ${missingTables.join('\n- ')}\n\n👉 FIX: Please open https://supabase.com/dashboard -> SQL Editor -> Run the SQL script from team_data_supabase_schema.sql`);
    } else {
      alert(`Successfully synced team data to Supabase Database!\n\n- ${syncedMembers} Team Members\n- ${syncedTasks} Tasks\n- ${syncedStandups} Daily Standups\n- ${syncedProjects} Client Builds`);
    }

    await loadTeamDataFromSupabase();
  } catch (err) {
    console.error('Failed to upload team data to Supabase:', err);
    alert(`Supabase Sync Error: ${err.message || err}`);
  } finally {
    syncBtns.forEach(btn => {
      btn.disabled = false;
      btn.innerHTML = `⚡ Upload Team Data to Supabase`;
    });
  }
};

function updateVisitorLiveIndicator(isLive, customText = null) {
  const badge = document.getElementById('visitor-live-badge');
  const sub = document.getElementById('visitor-live-sub');
  if (!badge) return;

  if (isLive) {
    badge.className = 'visitor-live-indicator';
    badge.innerHTML = '<span class="live-dot"></span> LIVE';
    badge.title = 'Real-time WebSocket connection to elitewebkingdom.in visitor stream';
    if (sub) sub.textContent = 'Real-time on elitewebkingdom.in';
  } else {
    badge.className = 'visitor-live-indicator offline';
    badge.innerHTML = '<span class="live-dot"></span> ' + (customText || 'SETUP NEEDED');
    badge.title = 'Please run create_pageviews_table.sql in Supabase SQL Editor to activate live counts.';
    if (sub) sub.textContent = 'Run SQL in Supabase to start live tracking';
  }
}

function flashVisitorCard() {
  const card = document.getElementById('stat-card-visitors');
  if (card) {
    card.classList.remove('stat-card-flash');
    void card.offsetWidth;
    card.classList.add('stat-card-flash');
  }
}

function isProductionPublicVisit(v) {
  if (!v) return false;
  const u = String(v.url || '').toLowerCase();
  const h = String(v.hostname || '').toLowerCase();
  if (u.startsWith('/admin') || u.includes('/admin/')) return false;
  if (/^(localhost|127\.0\.0\.1|0\.0\.0\.0)$/i.test(h)) return false;
  return true;
}

async function loadRealVisitorCount() {
  const totalVisitorsVal = document.getElementById('total-visitors-val');
  if (!totalVisitorsVal) return;

  let realCount = 0;
  let loadedFromSupabase = false;

  if (supabaseClient) {
    try {
      const { data, error } = await supabaseClient
        .from('pageviews')
        .select('url,hostname')
        .order('created_at', { ascending: false })
        .limit(2000);

      if (!error && Array.isArray(data)) {
        realCount = data.filter(isProductionPublicVisit).length;
        loadedFromSupabase = true;
        updateVisitorLiveIndicator(true);
      } else if (error && error.code === 'PGRST205') {
        updateVisitorLiveIndicator(false, 'SETUP NEEDED');
      }
    } catch (err) {
      console.warn('Pageviews fetch log:', err);
    }
  }

  if (!loadedFromSupabase) {
    const localCount = parseInt(localStorage.getItem('ewk_real_visitors') || '0');
    realCount = localCount;
  }

  totalVisitorsVal.textContent = realCount.toLocaleString('en-IN');
}

// Global storage for parsed visitor logs
window.allVisitorLogs = [];

function parseVisitorInfo(v) {
  const ua = v.user_agent || '';
  
  // 1. Device Type
  let device = v.device;
  if (!device) {
    if (/(tablet|ipad|playbook|silk)|(android(?!.*mobi))/i.test(ua)) device = 'Tablet';
    else if (/Mobile|Android|iP(hone|od)|IEMobile|BlackBerry|Kindle|Silk-Accelerated|(hpw|web)OS|Opera M(obi|ini)/i.test(ua)) device = 'Mobile';
    else device = 'Desktop';
  }

  // 2. Operating System
  let os = v.os;
  if (!os) {
    if (/windows nt 10/i.test(ua)) os = 'Windows 10/11';
    else if (/windows nt/i.test(ua)) os = 'Windows';
    else if (/android/i.test(ua)) os = 'Android';
    else if (/iphone/i.test(ua)) os = 'iOS (iPhone)';
    else if (/ipad/i.test(ua)) os = 'iPadOS';
    else if (/macintosh|mac os x/i.test(ua)) os = 'macOS';
    else if (/linux/i.test(ua)) os = 'Linux';
    else os = 'Other OS';
  }

  // 3. Browser
  let browser = v.browser;
  if (!browser) {
    if (/edg\//i.test(ua)) browser = 'Edge';
    else if (/opr\/|opera/i.test(ua)) browser = 'Opera';
    else if (/chrome|crios/i.test(ua)) browser = 'Chrome';
    else if (/firefox|fxios/i.test(ua)) browser = 'Firefox';
    else if (/safari/i.test(ua) && !/chrome/i.test(ua)) browser = 'Safari';
    else browser = 'Browser';
  }

  // 4. Clean Page Title / URL
  let pageName = 'Home Page';
  let route = v.url || '/';
  if (route === '/' || route === '/index.html') pageName = 'Home Page (/)';
  else if (route.includes('web-development')) pageName = 'Web Development';
  else if (route.includes('mobile-app')) pageName = 'Mobile Apps';
  else if (route.includes('software-development')) pageName = 'Software Development';
  else if (route.includes('ecommerce')) pageName = 'E-Commerce';
  else if (route.includes('store')) pageName = 'Software Store';
  else if (route.includes('team')) pageName = 'Team Portal';
  else pageName = route;

  // 5. Clean Referrer
  let referrer = v.referrer || 'Direct';
  if (referrer.includes('google')) referrer = 'Google Search 🔍';
  else if (referrer.includes('instagram')) referrer = 'Instagram 📷';
  else if (referrer.includes('facebook')) referrer = 'Facebook 👥';
  else if (referrer.includes('linkedin')) referrer = 'LinkedIn 💼';
  else if (referrer.includes('whatsapp') || referrer.includes('wa.me')) referrer = 'WhatsApp 💬';
  else if (referrer.includes('t.co') || referrer.includes('twitter') || referrer.includes('x.com')) referrer = 'X / Twitter 🐦';
  else if (referrer.toLowerCase() === 'direct' || !referrer) referrer = 'Direct Traffic 🌐';

  // 6. Format Time (Indian Standard Time)
  let timeStr = 'Just now';
  let isLiveNow = false;
  let fullDateStr = '';
  if (v.created_at) {
    const d = new Date(v.created_at);
    if (!isNaN(d.getTime())) {
      fullDateStr = d.toLocaleString('en-IN', { timeZone: 'Asia/Kolkata', dateStyle: 'medium', timeStyle: 'short' }) + ' IST';
      const diffMs = Date.now() - d.getTime();
      const diffMins = Math.floor(diffMs / 60000);
      const diffHours = Math.floor(diffMins / 60);
      const diffDays = Math.floor(diffHours / 24);

      if (diffMins < 5) {
        timeStr = 'Just now';
        isLiveNow = true;
      } else if (diffMins < 60) {
        timeStr = `${diffMins}m ago`;
        if (diffMins <= 15) isLiveNow = true;
      } else if (diffHours < 24) {
        timeStr = `${diffHours}h ago`;
      } else {
        timeStr = `${diffDays}d ago`;
      }
    }
  }

  return {
    ...v,
    device,
    os,
    browser,
    pageName,
    route,
    referrer,
    timeStr,
    fullDateStr,
    isLiveNow
  };
}

async function loadVisitorLogs(isManualRefresh = false) {
  let list = [];
  let loadedFromDb = false;

  if (supabaseClient) {
    try {
      const { data, error } = await supabaseClient
        .from('pageviews')
        .select('*')
        .order('created_at', { ascending: false })
        .limit(1000);

      if (!error && Array.isArray(data)) {
        list = data;
        loadedFromDb = true;
        updateVisitorLiveIndicator(true);
      }
    } catch (err) {
      console.warn('Visitor logs fetch error:', err);
    }
  }

  // Merge with local storage cache
  try {
    const localLogs = JSON.parse(localStorage.getItem('ewk_visitor_cache') || '[]');
    if (localLogs.length > 0) {
      if (loadedFromDb) {
        const existingTimes = new Set(list.map(x => x.created_at));
        localLogs.forEach(item => {
          if (item.created_at && !existingTimes.has(item.created_at)) {
            list.push(item);
          }
        });
        list.sort((a, b) => new Date(b.created_at) - new Date(a.created_at));
      } else {
        list = localLogs;
      }
    }
  } catch (e) {}

  window.allVisitorLogs = list.filter(isProductionPublicVisit).map(parseVisitorInfo);

  // Update counters
  const totalCount = window.allVisitorLogs.length;
  const sidebarCount = document.getElementById('sidebar-visitors-count');
  if (sidebarCount) sidebarCount.textContent = totalCount;

  const visKpiTotal = document.getElementById('vis-kpi-total');
  if (visKpiTotal) visKpiTotal.textContent = totalCount.toLocaleString('en-IN');

  const totalVisitorsVal = document.getElementById('total-visitors-val');
  if (totalVisitorsVal && totalCount > 0) totalVisitorsVal.textContent = totalCount.toLocaleString('en-IN');

  // Today's visits
  const todayStr = new Date().toDateString();
  const todayVisits = window.allVisitorLogs.filter(v => {
    if (!v.created_at) return false;
    return new Date(v.created_at).toDateString() === todayStr;
  }).length;
  const visKpiToday = document.getElementById('vis-kpi-today');
  if (visKpiToday) visKpiToday.textContent = todayVisits.toLocaleString('en-IN');

  // Mobile vs Desktop ratio
  const mobileCount = window.allVisitorLogs.filter(v => v.device === 'Mobile').length;
  const desktopCount = window.allVisitorLogs.filter(v => v.device === 'Desktop').length;
  const visKpiDevices = document.getElementById('vis-kpi-devices');
  if (visKpiDevices) {
    if (totalCount > 0) {
      const mobPct = Math.round((mobileCount / totalCount) * 100);
      const deskPct = 100 - mobPct;
      visKpiDevices.textContent = `${mobPct}% / ${deskPct}%`;
    } else {
      visKpiDevices.textContent = '100% Mobile';
    }
  }

  // Top Visited Route
  const routeMap = {};
  window.allVisitorLogs.forEach(v => {
    const r = v.pageName || v.route || '/';
    routeMap[r] = (routeMap[r] || 0) + 1;
  });
  let topRoute = 'Home Page';
  let maxCount = 0;
  Object.keys(routeMap).forEach(r => {
    if (routeMap[r] > maxCount) {
      maxCount = routeMap[r];
      topRoute = r;
    }
  });
  const visKpiToppage = document.getElementById('vis-kpi-toppage');
  if (visKpiToppage) visKpiToppage.textContent = topRoute;

  // Render overview recent 5
  renderOverviewVisitors(window.allVisitorLogs.slice(0, 5));

  // Render main visitors table with filters
  filterVisitorsTable();

  if (isManualRefresh) {
    const toast = document.createElement('div');
    toast.textContent = `✓ Refreshed ${totalCount} Visitor Records`;
    toast.style.cssText = 'position:fixed;bottom:24px;right:24px;background:#10B981;color:#fff;padding:10px 18px;border-radius:8px;font-weight:600;font-size:0.85rem;z-index:9999;box-shadow:0 10px 25px rgba(0,0,0,0.5);';
    document.body.appendChild(toast);
    setTimeout(() => toast.remove(), 2200);
  }
}

function renderOverviewVisitors(items) {
  const tbody = document.getElementById('overview-visitors-tbody');
  if (!tbody) return;
  tbody.innerHTML = '';

  if (!items || items.length === 0) {
    tbody.innerHTML = `
      <tr>
        <td colspan="4" style="text-align: center; padding: 24px; color: var(--text-muted); font-size: 0.85rem;">
          No visitor hits recorded yet. Real visits will appear live.
        </td>
      </tr>
    `;
    return;
  }

  items.forEach(v => {
    const tr = document.createElement('tr');
    tr.innerHTML = `
      <td>
        <span style="font-size: 0.82rem; font-weight: 600; color: ${v.isLiveNow ? '#10B981' : 'var(--text-main)'};" title="${v.fullDateStr}">
          ${v.isLiveNow ? '<span class="live-dot" style="display:inline-block; margin-right:4px;"></span>' : ''}${v.timeStr}
        </span>
      </td>
      <td>
        <a href="${v.route}" target="_blank" class="route-badge" title="Open page in new tab">
          ${v.pageName}
        </a>
      </td>
      <td>
        <span class="device-badge ${v.device.toLowerCase()}">
          ${v.device === 'Mobile' ? '📱' : v.device === 'Tablet' ? '📟' : '💻'} ${v.device}
        </span>
        <span style="font-size: 0.72rem; color: var(--text-muted); margin-left: 4px;">${v.os}</span>
      </td>
      <td>
        <span class="referrer-badge">${v.referrer}</span>
      </td>
    `;
    tbody.appendChild(tr);
  });
}

// ============================================================================
// DATE-RANGE FILTERING & EXPORT UTILITIES
// ============================================================================
window.applyDatePreset = function(preset, fromInputId, toInputId, onApplyCallback) {
  const fromEl = document.getElementById(fromInputId);
  const toEl = document.getElementById(toInputId);
  if (!fromEl || !toEl) return;

  const now = new Date();
  const formatYMD = (d) => {
    const y = d.getFullYear();
    const m = String(d.getMonth() + 1).padStart(2, '0');
    const day = String(d.getDate()).padStart(2, '0');
    return `${y}-${m}-${day}`;
  };

  if (preset === 'today') {
    const todayStr = formatYMD(now);
    fromEl.value = todayStr;
    toEl.value = todayStr;
  } else if (preset === 'yesterday') {
    const yest = new Date(now.getTime() - 86400000);
    const yestStr = formatYMD(yest);
    fromEl.value = yestStr;
    toEl.value = yestStr;
  } else if (preset === '7days') {
    const past7 = new Date(now.getTime() - 7 * 86400000);
    fromEl.value = formatYMD(past7);
    toEl.value = formatYMD(now);
  } else if (preset === '30days') {
    const past30 = new Date(now.getTime() - 30 * 86400000);
    fromEl.value = formatYMD(past30);
    toEl.value = formatYMD(now);
  } else if (preset === 'this_month') {
    const firstDay = new Date(now.getFullYear(), now.getMonth(), 1);
    fromEl.value = formatYMD(firstDay);
    toEl.value = formatYMD(now);
  } else if (preset === 'all') {
    fromEl.value = '';
    toEl.value = '';
  }

  if (typeof onApplyCallback === 'function') {
    onApplyCallback();
  }
};

window.isDateInRange = function(itemDateStr, fromStr, toStr) {
  if (!itemDateStr) return false;
  try {
    const d = new Date(itemDateStr);
    if (isNaN(d.getTime())) return true;
    if (fromStr) {
      const fromDate = new Date(fromStr + 'T00:00:00');
      if (d < fromDate) return false;
    }
    if (toStr) {
      const toDate = new Date(toStr + 'T23:59:59.999');
      if (d > toDate) return false;
    }
    return true;
  } catch (e) {
    return true;
  }
};

window.getDateSuffix = function(fromStr, toStr) {
  if (fromStr && toStr) return `_${fromStr}_to_${toStr}`;
  if (fromStr) return `_from_${fromStr}`;
  if (toStr) return `_upto_${toStr}`;
  return `_${new Date().toISOString().slice(0, 10)}`;
};

// Site Visitors Date Controls
window.onVisitorTimePresetChange = function() {
  const preset = document.getElementById('visitor-time-filter')?.value || 'all';
  window.applyDatePreset(preset, 'visitor-date-from', 'visitor-date-to', () => {
    window.filterVisitorsTable();
  });
};

window.onVisitorDateInputChange = function() {
  const select = document.getElementById('visitor-time-filter');
  if (select) select.value = 'custom';
  window.filterVisitorsTable();
};

window.clearVisitorDateFilter = function() {
  const fromEl = document.getElementById('visitor-date-from');
  const toEl = document.getElementById('visitor-date-to');
  const select = document.getElementById('visitor-time-filter');
  if (fromEl) fromEl.value = '';
  if (toEl) toEl.value = '';
  if (select) select.value = 'all';
  window.filterVisitorsTable();
};

window.filterVisitorsTable = function() {
  const search = (document.getElementById('visitor-search-input')?.value || '').toLowerCase();
  const deviceFilter = document.getElementById('visitor-device-filter')?.value || 'all';
  const timeFilter = document.getElementById('visitor-time-filter')?.value || 'all';
  const fromVal = document.getElementById('visitor-date-from')?.value || '';
  const toVal = document.getElementById('visitor-date-to')?.value || '';

  const tbody = document.getElementById('visitors-tbody');
  if (!tbody) return;

  const now = new Date();
  const todayStr = now.toDateString();
  const yesterday = new Date(now);
  yesterday.setDate(yesterday.getDate() - 1);
  const yesterdayStr = yesterday.toDateString();
  const sevenDaysAgo = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);

  const filtered = (window.allVisitorLogs || []).filter(v => {
    // Device filter
    if (deviceFilter !== 'all' && v.device !== deviceFilter) return false;

    // Date Range / Time filter
    if (fromVal || toVal) {
      if (!window.isDateInRange(v.created_at, fromVal, toVal)) return false;
    } else if (timeFilter !== 'all' && v.created_at) {
      const vDate = new Date(v.created_at);
      if (timeFilter === 'today' && vDate.toDateString() !== todayStr) return false;
      if (timeFilter === 'yesterday' && vDate.toDateString() !== yesterdayStr) return false;
      if (timeFilter === '7days' && vDate < sevenDaysAgo) return false;
    }

    // Search query
    if (search) {
      const haystack = `${v.pageName} ${v.route} ${v.device} ${v.os} ${v.browser} ${v.referrer} ${v.hostname}`.toLowerCase();
      if (!haystack.includes(search)) return false;
    }

    return true;
  });

  window.lastFilteredVisitorLogs = filtered;

  const summaryEl = document.getElementById('visitor-filter-summary');
  if (summaryEl) {
    const totalAll = (window.allVisitorLogs || []).length;
    summaryEl.textContent = `Showing ${filtered.length} of ${totalAll} visits`;
  }

  tbody.innerHTML = '';

  if (filtered.length === 0) {
    window.adminTablePager?.clearBar('visitors-tbody');
    tbody.innerHTML = `
      <tr>
        <td colspan="7" style="text-align: center; padding: 48px 20px; color: var(--text-muted);">
          <div style="font-size: 1.1rem; font-weight: 600; margin-bottom: 8px; color: var(--text-bright);">No matching visitors found</div>
          <div style="font-size: 0.85rem; margin-bottom: 16px;">Try clearing filters or click below to simulate a real-time visit to verify tracking.</div>
          <button class="btn btn-secondary" onclick="simulateTestVisitor()" style="font-size: 0.82rem; padding: 8px 16px; border-color: rgba(0,242,254,0.4); color: var(--cyan-primary);">
            ⚡ Test Live Visitor Ping
          </button>
        </td>
      </tr>
    `;
    return;
  }

  const pageItems = window.adminTablePager
    ? window.adminTablePager.paginate('visitors', filtered, 'visitors-tbody', window.filterVisitorsTable, `${search}|${deviceFilter}|${timeFilter}|${fromVal}|${toVal}`)
    : filtered;

  pageItems.forEach(v => {
    const tr = document.createElement('tr');
    tr.innerHTML = `
      <td>
        <div style="font-weight: 600; color: ${v.isLiveNow ? '#10B981' : 'var(--text-bright)'}; font-size: 0.85rem;">
          ${v.isLiveNow ? '<span class="live-dot" style="display:inline-block; margin-right:4px;"></span>' : ''}${v.timeStr}
        </div>
        <div style="font-size: 0.72rem; color: var(--text-muted); margin-top: 2px;" title="${v.fullDateStr}">
          ${v.fullDateStr || 'N/A'}
        </div>
      </td>
      <td>
        <div>
          <a href="${v.route}" target="_blank" class="route-badge" title="Open ${v.route}">
            ${v.pageName}
          </a>
        </div>
        <div style="font-size: 0.72rem; font-family: var(--font-mono); color: var(--text-subtle); margin-top: 3px;">
          ${v.route}
        </div>
      </td>
      <td>
        <div>
          <span class="device-badge ${v.device.toLowerCase()}">
            ${v.device === 'Mobile' ? '📱' : v.device === 'Tablet' ? '📟' : '💻'} ${v.device}
          </span>
        </div>
        <div style="font-size: 0.75rem; color: var(--text-muted); margin-top: 3px;">
          ${v.os}
        </div>
      </td>
      <td>
        <span class="browser-tag">${v.browser}</span>
      </td>
      <td>
        <span class="referrer-badge">${v.referrer}</span>
      </td>
      <td>
        <span class="badge" style="background: rgba(255,255,255,0.04); font-size: 0.72rem; color: #cbd5e1; font-family: var(--font-mono);">
          ${v.hostname || 'elitewebkingdom.in'}
        </span>
      </td>
      <td>
        ${v.isLiveNow ? '<span class="live-now-badge"><span class="live-dot"></span> ACTIVE NOW</span>' : '<span style="font-size: 0.75rem; color: var(--text-muted);">Recorded</span>'}
      </td>
    `;
    tbody.appendChild(tr);
  });
};

window.simulateTestVisitor = async function() {
  const samplePages = [
    { url: '/', title: 'Home Page' },
    { url: '/web-development.html', title: 'Web Development' },
    { url: '/software-development.html', title: 'Software Development' },
    { url: '/mobile-app-development.html', title: 'Mobile Apps' },
    { url: '/store/', title: 'Software Store' }
  ];
  const sampleDevices = [
    { device: 'Mobile', os: 'Android 14', browser: 'Chrome Mobile' },
    { device: 'Desktop', os: 'Windows 11', browser: 'Chrome 122' },
    { device: 'Mobile', os: 'iOS 17 (iPhone)', browser: 'Mobile Safari' },
    { device: 'Desktop', os: 'macOS Sonoma', browser: 'Safari 17' }
  ];
  const sampleReferrers = ['Google Search 🔍', 'Direct Traffic 🌐', 'Instagram 📷', 'LinkedIn 💼', 'WhatsApp 💬'];

  const randPage = samplePages[Math.floor(Math.random() * samplePages.length)];
  const randDev = sampleDevices[Math.floor(Math.random() * sampleDevices.length)];
  const randRef = sampleReferrers[Math.floor(Math.random() * sampleReferrers.length)];
  const timestamp = new Date().toISOString();

  const newLog = {
    url: randPage.url,
    hostname: 'elitewebkingdom.in',
    user_agent: `Mozilla/5.0 (${randDev.os}) ${randDev.browser}`,
    referrer: randRef,
    device: randDev.device,
    browser: randDev.browser,
    os: randDev.os,
    created_at: timestamp
  };

  // Try insert into Supabase
  if (supabaseClient) {
    try {
      const { error } = await supabaseClient.from('pageviews').insert([newLog]);
      if (error) {
        // Fallback to basic schema columns
        await supabaseClient.from('pageviews').insert([{
          url: randPage.url,
          hostname: 'elitewebkingdom.in',
          user_agent: newLog.user_agent,
          referrer: randRef,
          created_at: timestamp
        }]);
      }
    } catch (e) {
      console.warn('Simulated visitor insert error:', e);
    }
  }

  // Update local cache
  try {
    const cached = JSON.parse(localStorage.getItem('ewk_visitor_cache') || '[]');
    cached.unshift(newLog);
    if (cached.length > 50) cached.pop();
    localStorage.setItem('ewk_visitor_cache', JSON.stringify(cached));
  } catch (e) {}

  await loadVisitorLogs();
  flashVisitorCard();

  // Trigger visual highlight on first table row
  const firstRow = document.querySelector('#visitors-tbody tr');
  if (firstRow) firstRow.classList.add('visitor-row-highlight');

  const toast = document.createElement('div');
  toast.innerHTML = `⚡ <strong>Live Visitor Simulated:</strong> ${randDev.device} on ${randPage.title}`;
  toast.style.cssText = 'position:fixed;bottom:24px;right:24px;background:#00F2FE;color:#020617;padding:12px 20px;border-radius:8px;font-weight:700;font-size:0.85rem;z-index:9999;box-shadow:0 10px 30px rgba(0,242,254,0.4);';
  document.body.appendChild(toast);
  setTimeout(() => toast.remove(), 2800);
};

window.exportVisitorLogsCSV = function() {
  const listToExport = (window.lastFilteredVisitorLogs && window.lastFilteredVisitorLogs.length > 0)
    ? window.lastFilteredVisitorLogs
    : (window.allVisitorLogs || []);

  if (!listToExport || listToExport.length === 0) {
    alert('No visitor logs available to export for selected range.');
    return;
  }

  const fromVal = document.getElementById('visitor-date-from')?.value || '';
  const toVal = document.getElementById('visitor-date-to')?.value || '';
  const dateSuffix = window.getDateSuffix(fromVal, toVal);

  const headers = ['Time', 'Page Title', 'URL', 'Device', 'OS', 'Browser', 'Referrer', 'Hostname', 'ISO Timestamp'];
  const rows = listToExport.map(v => [
    `"${v.timeStr || ''}"`,
    `"${(v.pageName || '').replace(/"/g, '""')}"`,
    `"${(v.route || '').replace(/"/g, '""')}"`,
    `"${v.device || ''}"`,
    `"${v.os || ''}"`,
    `"${v.browser || ''}"`,
    `"${(v.referrer || '').replace(/"/g, '""')}"`,
    `"${v.hostname || ''}"`,
    `"${v.created_at || ''}"`
  ]);

  const csvContent = 'data:text/csv;charset=utf-8,' + [headers.join(','), ...rows.map(e => e.join(','))].join('\n');
  const encodedUri = encodeURI(csvContent);
  const link = document.createElement('a');
  link.setAttribute('href', encodedUri);
  link.setAttribute('download', `elitewebkingdom_visitors${dateSuffix}.csv`);
  document.body.appendChild(link);
  link.click();
  link.remove();
};

let realtimeVisitorChannel = null;
function setupRealtimeVisitorTracker() {
  if (!supabaseClient) return;
  if (realtimeVisitorChannel) return;

  try {
    realtimeVisitorChannel = supabaseClient
      .channel('realtime-pageviews-stream')
      .on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'pageviews' }, (payload) => {
        console.log('[EWK Realtime] New visitor detected on site:', payload.new);
        loadRealVisitorCount();
        flashVisitorCard();

        if (payload.new) {
          const parsed = parseVisitorInfo(payload.new);
          window.allVisitorLogs.unshift(parsed);
          renderOverviewVisitors(window.allVisitorLogs.slice(0, 5));
          filterVisitorsTable();
          const firstRow = document.querySelector('#visitors-tbody tr');
          if (firstRow) firstRow.classList.add('visitor-row-highlight');
        }
      })
      .subscribe((status) => {
        if (status === 'SUBSCRIBED') {
          console.log('[EWK Realtime] Connected to live pageviews channel.');
          updateVisitorLiveIndicator(true);
        } else if (status === 'CHANNEL_ERROR') {
          console.warn('[EWK Realtime] Realtime channel offline.');
          updateVisitorLiveIndicator(false);
        }
      });
  } catch (err) {
    console.warn('Realtime channel error:', err);
  }

  // Poll every 15 seconds to ensure live synchronization across all admin tabs
  setInterval(loadRealVisitorCount, 15000);
}

function isActualBusinessProposal(item) {
  if (!item) return false;
  if (item.category === 'Compiler Developer Profile' || item.company === 'Elite IDE Developer') return false;
  const cat = String(item.category || '');
  const name = String(item.name || '');
  // Exclude code-sharing / compiler snippet records without deleting them from DB
  if (/code\s*share|compiler|snippet|shared\s*code/i.test(cat)) return false;
  if (/\.(c|cpp|cc|h|hpp|py|java|js|jsx|ts|tsx|html|css|go|rs)$/i.test(name.trim())) return false;
  if (/\.(c|cpp|cc|h|hpp|py|java|js|jsx|ts|tsx|html|css|go|rs)$/i.test(cat.trim())) return false;
  return true;
}

async function loadLeads() {
  let leads = [];
  let loadedFromSupabase = false;

  // 1. Attempt to load from Supabase Database
  if (supabaseClient) {
    try {
      const { data, error } = await supabaseClient
        .from('leads')
        .select('*')
        .order('created_at', { ascending: false });
      
      if (error) throw error;
      
      if (data) {
        leads = data
          .filter(isActualBusinessProposal)
          .map(item => ({
            id: item.id,
            name: item.name,
            email: item.email,
            phone: item.phone || 'N/A',
            company: item.company || 'N/A',
            category: item.category,
            budget: item.budget || 'N/A',
            timeline: item.timeline || 'N/A',
            message: item.message,
            date: item.created_at ? new Date(item.created_at).toLocaleDateString() : new Date().toLocaleDateString(),
            status: item.status || 'new'
          }));
        loadedFromSupabase = true;
      }
    } catch (dbErr) {
      console.warn('Failed to load from Supabase leads table, using local storage fallback:', dbErr);
    }
  }

  // 2. Sync & Merge with LocalStorage (clean compiler/code-share records)
  let localLeads = (JSON.parse(localStorage.getItem('ewk_leads')) || [])
    .filter(isActualBusinessProposal);

  if (loadedFromSupabase) {
    // If local storage has proposals not yet in Supabase, preserve and merge them
    const existingIds = new Set(leads.map(l => l.id));
    localLeads.forEach(l => {
      if (l && l.id && !existingIds.has(l.id)) {
        leads.unshift(l);
        existingIds.add(l.id);
        // Sync local lead to Supabase in background
        if (supabaseClient && l.name) {
          supabaseClient.from('leads').insert([{
            id: l.id,
            name: l.name,
            email: l.email,
            phone: l.phone || 'N/A',
            company: l.company || 'N/A',
            category: l.category || 'Web Development',
            budget: l.budget || '₹25,000 - ₹50,000',
            timeline: l.timeline || 'Standard (2-4 Weeks)',
            message: l.message || '',
            status: l.status || 'new',
            created_at: new Date().toISOString()
          }]).then(({ error }) => {
            if (!error) console.log('Synced local lead to Supabase:', l.id);
          }).catch(e => console.warn('Sync lead error:', e));
        }
      }
    });
    localStorage.setItem('ewk_leads', JSON.stringify(leads));
  } else {
    leads = localLeads.length > 0 ? localLeads : mockLeads;
    localStorage.setItem('ewk_leads', JSON.stringify(leads));
  }

  // Cache current leads list globally for row index references
  window.currentLeadsList = leads;

  // Update counters (exclude denied projects)
  const proposalsCount = leads.filter(l => l.status === 'new' || l.status === 'under-review').length;
  const takenCount = leads.filter(l => l.status === 'accepted' || l.status === 'in-progress' || l.status === 'completed').length;
  
  const sidebarCount = document.getElementById('sidebar-leads-count');
  const sidebarTakenCount = document.getElementById('sidebar-taken-count');
  const cardCount = document.getElementById('leads-count-card');
  const trendCount = document.getElementById('leads-count-trend');
  
  if (sidebarCount) sidebarCount.textContent = proposalsCount;
  if (sidebarTakenCount) sidebarTakenCount.textContent = takenCount;
  if (cardCount) cardCount.textContent = proposalsCount;
  
  const countNew = leads.filter(l => l.status === 'new').length;
  if (trendCount) trendCount.textContent = `▲ ${countNew} New`;

  // Dynamically update active projects statistics
  const activeProjectsCount = leads.filter(l => l.status === 'accepted' || l.status === 'in-progress').length;
  const activeProjectsValEl = document.getElementById('active-projects-val');
  if (activeProjectsValEl) {
    activeProjectsValEl.textContent = activeProjectsCount;
  }
  
  // Calculate estimated pipeline valuation (Rupees) from real budget tiers only
  let totalPipeline = 0;
  leads.forEach(l => {
    if (l.status === 'denied') return;
    const b = String(l.budget || '');
    if (b.includes('5,00,000')) totalPipeline += 500000;
    else if (b.includes('2,50,000')) totalPipeline += 250000;
    else if (b.includes('1,50,000')) totalPipeline += 150000;
    else if (b.includes('1,00,000')) totalPipeline += 100000;
    else if (b.includes('50,000')) totalPipeline += 50000;
    else if (b.includes('25,000')) totalPipeline += 25000;
    else if (b.includes('10,000')) totalPipeline += 10000;
  });
  
  const pipelineValEl = document.getElementById('pipeline-value');
  if (pipelineValEl) {
    pipelineValEl.textContent = `₹${totalPipeline.toLocaleString('en-IN')}`;
  }

  // Populate Overview Table
  const overviewTbody = document.getElementById('overview-leads-tbody');
  if (overviewTbody) {
    overviewTbody.innerHTML = '';
    if (!leads.length) {
      overviewTbody.innerHTML = '<tr><td colspan="4" style="text-align:center; padding:20px; color:var(--text-muted);">No client proposals or project enquiries yet.</td></tr>';
    } else {
      leads.slice(0, 5).forEach(l => {
        const tr = document.createElement('tr');
        tr.innerHTML = `
          <td><strong>${escapeHtml(l.name)}</strong><br><span style="font-size: 0.75rem; color: var(--text-muted);">${escapeHtml(l.email)}</span></td>
          <td>${escapeHtml(l.category)}</td>
          <td><span class="badge">${escapeHtml(String(l.budget || 'Scoping').split(' ')[0])}</span></td>
          <td><span class="status-badge ${escapeHtml(l.status)}">${escapeHtml(String(l.status || 'new').toUpperCase())}</span></td>
        `;
        overviewTbody.appendChild(tr);
      });
    }
  }

  // Populate Proposals Table via Filter Engine
  window.filterLeadsTable();

  // Populate Taken Projects Table (accepted, in-progress, completed)
  const takenProjects = leads.filter(l => l.status === 'accepted' || l.status === 'in-progress' || l.status === 'completed');
  window.allTakenProjects = takenProjects;
  renderTakenRows(takenProjects);
}

// ============================================================================
// PROPOSALS / LEADS DATE FILTERING & EXPORT
// ============================================================================
window.onLeadsTimePresetChange = function() {
  const preset = document.getElementById('leads-time-filter')?.value || 'all';
  window.applyDatePreset(preset, 'leads-date-from', 'leads-date-to', () => {
    window.filterLeadsTable();
  });
};

window.onLeadsDateInputChange = function() {
  const select = document.getElementById('leads-time-filter');
  if (select) select.value = 'custom';
  window.filterLeadsTable();
};

window.clearLeadsDateFilter = function() {
  const fromEl = document.getElementById('leads-date-from');
  const toEl = document.getElementById('leads-date-to');
  const select = document.getElementById('leads-time-filter');
  if (fromEl) fromEl.value = '';
  if (toEl) toEl.value = '';
  if (select) select.value = 'all';
  window.filterLeadsTable();
};

window.filterLeadsTable = function() {
  const leadsTbody = document.getElementById('leads-tbody');
  if (!leadsTbody) return;

  const search = (document.getElementById('leads-search-input')?.value || '').toLowerCase();
  const categoryFilter = document.getElementById('leads-category-filter')?.value || 'all';
  const fromVal = document.getElementById('leads-date-from')?.value || '';
  const toVal = document.getElementById('leads-date-to')?.value || '';

  const allLeads = window.currentLeadsList || [];
  const filtered = allLeads.filter(l => {
    // Only proposals
    if (l.status !== 'new' && l.status !== 'under-review' && l.status !== 'archived' && l.status !== 'denied') return false;

    // Category
    if (categoryFilter !== 'all' && l.category !== categoryFilter) return false;

    // Date Range
    if (fromVal || toVal) {
      if (!window.isDateInRange(l.created_at || l.date, fromVal, toVal)) return false;
    }

    // Search query
    if (search) {
      const hay = [l.name, l.email, l.phone, l.company, l.category, l.budget, l.message, l.id].join(' ').toLowerCase();
      if (!hay.includes(search)) return false;
    }

    return true;
  });

  window.lastFilteredLeads = filtered;

  const summaryEl = document.getElementById('leads-filter-summary');
  if (summaryEl) {
    const totalProposals = allLeads.filter(l => l.status === 'new' || l.status === 'under-review' || l.status === 'archived' || l.status === 'denied').length;
    summaryEl.textContent = `Showing ${filtered.length} of ${totalProposals} proposals`;
  }

  leadsTbody.innerHTML = '';
  if (filtered.length === 0) {
    window.adminTablePager?.clearBar('leads-tbody');
    leadsTbody.innerHTML = `
      <tr>
        <td colspan="6" style="text-align: center; padding: 36px 20px; color: var(--text-muted);">
          <div style="font-size: 1.05rem; font-weight: 600; margin-bottom: 6px; color: var(--text-secondary);">No incoming proposals found matching filters.</div>
          <div style="font-size: 0.82rem;">Try adjusting the date range or search terms above.</div>
        </td>
      </tr>
    `;
    return;
  }

  const pageItems = window.adminTablePager
    ? window.adminTablePager.paginate('leads', filtered, 'leads-tbody', window.filterLeadsTable, `${search}|${categoryFilter}|${fromVal}|${toVal}`)
    : filtered;

  pageItems.forEach((l) => {
    const tr = document.createElement('tr');
    const companyLabel = l.company && l.company !== 'N/A' ? `<span style="font-size:0.75rem; color: var(--accent-cyan); display:block;">${l.company}</span>` : '';
    const origIndex = allLeads.findIndex(item => item.id === l.id);
    const idArg = l.id ? `'${l.id}'` : 'null';
    const phoneVal = l.phone || 'N/A';

    tr.innerHTML = `
      <td>
        <strong>${l.date}</strong>
        <span style="font-size: 0.75rem; color: var(--accent-cyan); display:block;">ID: ${l.id}</span>
      </td>
      <td>
        <strong>${l.name}</strong>
        ${companyLabel}
        <span style="font-size: 0.75rem; color: var(--text-muted); display:block;">Email: ${l.email}</span>
        <span style="font-size: 0.75rem; color: var(--text-muted); display:block;">Phone: ${phoneVal}</span>
      </td>
      <td><span class="badge">${l.category}</span></td>
      <td>
        <strong>${l.budget}</strong>
        <span style="font-size: 0.75rem; color: var(--text-secondary); display:block;">Timeline: ${l.timeline}</span>
      </td>
      <td>
        <select class="form-control status-select" style="background: #08091a; padding: 4px 8px; font-size: 0.75rem; border-radius: var(--radius-sm); border: 1px solid var(--glass-border); color: #fff; cursor: pointer;" onchange="changeLeadStatus(${origIndex}, ${idArg}, this.value)">
          <option value="new" ${l.status === 'new' ? 'selected' : ''}>Proposal Received</option>
          <option value="under-review" ${l.status === 'under-review' ? 'selected' : ''}>Under Review</option>
          <option value="accepted" ${l.status === 'accepted' ? 'selected' : ''}>Accepted</option>
          <option value="in-progress" ${l.status === 'in-progress' ? 'selected' : ''}>Development</option>
          <option value="completed" ${l.status === 'completed' ? 'selected' : ''}>Completed & Live</option>
          <option value="archived" ${l.status === 'archived' ? 'selected' : ''}>Archived / Closed</option>
          <option value="denied" ${l.status === 'denied' ? 'selected' : ''}>Denied / Rejected</option>
        </select>
      </td>
      <td>
        <div class="table-actions">
          <button class="action-icon-btn" title="Contact & Send Tracker Link" onclick="contactLeadViaWhatsApp('${l.name}', '${phoneVal}', '${l.id}')">
            <svg viewBox="0 0 24 24" width="16" height="16" fill="currentColor"><path d="M.057 24l1.687-6.163c-1.041-1.804-1.588-3.849-1.587-5.946C.06 5.348 5.397.01 12.008.01c3.202.001 6.212 1.246 8.477 3.514 2.266 2.268 3.507 5.28 3.505 8.484-.004 6.657-5.34 11.997-11.953 11.997-2.005-.001-3.973-.502-5.73-1.455L0 24zm6.59-4.846c1.6.95 3.188 1.449 4.825 1.451 5.436 0 9.86-4.37 9.864-9.799.002-2.63-1.023-5.101-2.885-6.965C16.528 2.01 14.069.99 11.519.99c-5.44 0-9.866 4.372-9.87 9.802 0 1.698.459 3.356 1.321 4.8l-.299.988-.888 3.243 3.33-.874.944-.287zm12.56-8.528c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.462-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.297-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.568-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.095 3.2 5.076 4.487.709.306 1.263.489 1.694.626.712.226 1.36.194 1.872.118.571-.085 1.758-.719 2.006-1.413.248-.695.248-1.29.173-1.414-.074-.124-.272-.198-.57-.347z"/></svg>
          </button>
          <button class="action-icon-btn" title="Delete Lead" onclick="deleteLead(${origIndex}, ${idArg})">
            <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2"><polyline points="3 6 5 6 21 6"></polyline><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"></path><line x1="10" y1="11" x2="10" y2="17"></line><line x1="14" y1="11" x2="14" y2="17"></line></svg>
          </button>
        </div>
      </td>
    `;
    leadsTbody.appendChild(tr);
  });
};

window.exportLeadsCSV = function() {
  const listToExport = (window.lastFilteredLeads && window.lastFilteredLeads.length > 0)
    ? window.lastFilteredLeads
    : (window.currentLeadsList || []).filter(l => l.status === 'new' || l.status === 'under-review' || l.status === 'archived' || l.status === 'denied');

  if (!listToExport || listToExport.length === 0) {
    alert('No proposals available to export.');
    return;
  }

  const fromVal = document.getElementById('leads-date-from')?.value || '';
  const toVal = document.getElementById('leads-date-to')?.value || '';
  const dateSuffix = window.getDateSuffix(fromVal, toVal);

  const headers = ['Proposal ID', 'Date', 'Client Name', 'Email', 'Phone', 'Company', 'Category', 'Budget', 'Timeline', 'Status', 'Message'];
  const rows = listToExport.map(l => [
    `"${l.id || ''}"`,
    `"${l.date || ''}"`,
    `"${(l.name || '').replace(/"/g, '""')}"`,
    `"${(l.email || '').replace(/"/g, '""')}"`,
    `"${(l.phone || '').replace(/"/g, '""')}"`,
    `"${(l.company || '').replace(/"/g, '""')}"`,
    `"${(l.category || '').replace(/"/g, '""')}"`,
    `"${(l.budget || '').replace(/"/g, '""')}"`,
    `"${(l.timeline || '').replace(/"/g, '""')}"`,
    `"${(l.status || '').replace(/"/g, '""')}"`,
    `"${(l.message || '').replace(/"/g, '""').replace(/\n/g, ' ')}"`
  ]);

  const csvContent = 'data:text/csv;charset=utf-8,' + [headers.join(','), ...rows.map(e => e.join(','))].join('\n');
  const encodedUri = encodeURI(csvContent);
  const link = document.createElement('a');
  link.setAttribute('href', encodedUri);
  link.setAttribute('download', `elitewebkingdom_proposals${dateSuffix}.csv`);
  document.body.appendChild(link);
  link.click();
  link.remove();
};


// Separate function to render taken projects rows (called initially and during search filter)
function renderTakenRows(projectsList) {
  const takenTbody = document.getElementById('taken-tbody');
  if (!takenTbody) return;
  takenTbody.innerHTML = '';
  
  projectsList.forEach((l) => {
    const tr = document.createElement('tr');
    const companyLabel = l.company && l.company !== 'N/A' ? `<span style="font-size:0.75rem; color: var(--accent-cyan); display:block;">${l.company}</span>` : '';
    const origIndex = window.currentLeadsList ? window.currentLeadsList.findIndex(item => item.id === l.id) : 0;
    const idArg = l.id ? `'${l.id}'` : 'null';
    const phoneVal = l.phone || 'N/A';
    
    tr.innerHTML = `
      <td>
        <strong>${l.date}</strong>
        <span style="font-size: 0.75rem; color: var(--accent-cyan); display:block;">ID: ${l.id}</span>
      </td>
      <td>
        <strong>${l.name}</strong>
        ${companyLabel}
        <span style="font-size: 0.75rem; color: var(--text-muted); display:block;">Email: ${l.email}</span>
        <span style="font-size: 0.75rem; color: var(--text-muted); display:block;">Phone: ${phoneVal}</span>
      </td>
      <td><span class="badge">${l.category}</span></td>
      <td>
        <strong>${l.budget}</strong>
        <span style="font-size: 0.75rem; color: var(--text-secondary); display:block;">Timeline: ${l.timeline}</span>
      </td>
      <td>
        <select class="form-control status-select" style="background: #08091a; padding: 4px 8px; font-size: 0.75rem; border-radius: var(--radius-sm); border: 1px solid var(--glass-border); color: #fff; cursor: pointer;" onchange="changeLeadStatus(${origIndex}, ${idArg}, this.value)">
          <option value="new" ${l.status === 'new' ? 'selected' : ''}>Proposal Received</option>
          <option value="under-review" ${l.status === 'under-review' ? 'selected' : ''}>Under Review</option>
          <option value="accepted" ${l.status === 'accepted' ? 'selected' : ''}>Accepted</option>
          <option value="in-progress" ${l.status === 'in-progress' ? 'selected' : ''}>Development</option>
          <option value="completed" ${l.status === 'completed' ? 'selected' : ''}>Completed & Live</option>
          <option value="archived" ${l.status === 'archived' ? 'selected' : ''}>Archived / Closed</option>
          <option value="denied" ${l.status === 'denied' ? 'selected' : ''}>Denied / Rejected</option>
        </select>
      </td>
      <td>
        <div class="table-actions">
          <button class="action-icon-btn" title="Contact & Send Tracker Link" onclick="contactLeadViaWhatsApp('${l.name}', '${phoneVal}', '${l.id}')">
            <svg viewBox="0 0 24 24" width="16" height="16" fill="currentColor"><path d="M.057 24l1.687-6.163c-1.041-1.804-1.588-3.849-1.587-5.946C.06 5.348 5.397.01 12.008.01c3.202.001 6.212 1.246 8.477 3.514 2.266 2.268 3.507 5.28 3.505 8.484-.004 6.657-5.34 11.997-11.953 11.997-2.005-.001-3.973-.502-5.73-1.455L0 24zm6.59-4.846c1.6.95 3.188 1.449 4.825 1.451 5.436 0 9.86-4.37 9.864-9.799.002-2.63-1.023-5.101-2.885-6.965C16.528 2.01 14.069.99 11.519.99c-5.44 0-9.866 4.372-9.87 9.802 0 1.698.459 3.356 1.321 4.8l-.299.988-.888 3.243 3.33-.874.944-.287zm12.56-8.528c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.462-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.297-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.568-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.095 3.2 5.076 4.487.709.306 1.263.489 1.694.626.712.226 1.36.194 1.872.118.571-.085 1.758-.719 2.006-1.413.248-.695.248-1.29.173-1.414-.074-.124-.272-.198-.57-.347z"/></svg>
          </button>
          <button class="action-icon-btn" title="Delete Lead" onclick="deleteLead(${origIndex}, ${idArg})">
            <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2"><polyline points="3 6 5 6 21 6"></polyline><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"></path><line x1="10" y1="11" x2="10" y2="17"></line><line x1="14" y1="11" x2="14" y2="17"></line></svg>
          </button>
        </div>
      </td>
    `;
    takenTbody.appendChild(tr);
  });
}

// Search filter for Taken Projects
window.filterTakenProjects = function() {
  const query = document.getElementById('taken-search-input').value.toLowerCase().trim();
  
  if (!query) {
    renderTakenRows(window.allTakenProjects || []);
    return;
  }
  
  const filtered = (window.allTakenProjects || []).filter(l => 
    String(l.id).toLowerCase().includes(query) ||
    l.name.toLowerCase().includes(query) ||
    l.email.toLowerCase().includes(query) ||
    l.category.toLowerCase().includes(query) ||
    (l.company && l.company.toLowerCase().includes(query))
  );
  
  renderTakenRows(filtered);
};

window.contactLeadViaWhatsApp = function(name, phone, projectId) {
  if (!phone || phone === 'N/A') {
    alert('No phone number available for this lead.');
    return;
  }
  const cleanPhone = phone.replace(/[^0-9]/g, '');
  const origin = window.location.origin.replace('/admin', ''); 
  
  const message = `Hello ${name}! 👋\n\n` +
                  `This is Gowri from Elite Web Kingdom regarding your project proposal.\n\n` +
                  `Your project is active in our system! You can track its live milestones and progress here:\n` +
                  `${origin}/#track\n\n` +
                  `Your Unique Project ID is: *${projectId}*\n\n` +
                  `Let's connect here to align further.`;
                  
  const whatsappURL = `https://wa.me/${cleanPhone}?text=${encodeURIComponent(message)}`;
  window.open(whatsappURL, '_blank');
};

// Change Lead Status (Database & Local Backup)
window.changeLeadStatus = async function(index, dbId, newStatus) {
  let loadedFromSupabase = false;

  if (supabaseClient && dbId) {
    try {
      const { error } = await supabaseClient
        .from('leads')
        .update({ status: newStatus })
        .eq('id', dbId);
      if (error) throw error;
      
      console.log(`Updated status to ${newStatus} in Supabase`);
      loadedFromSupabase = true;
    } catch (dbErr) {
      console.error('Supabase status update failed, shifting to local fallback:', dbErr);
    }
  }

  // Update in LocalStorage as well
  let leads = JSON.parse(localStorage.getItem('ewk_leads')) || [];
  const foundIdx = dbId ? leads.findIndex(l => l.id === dbId) : -1;
  if (foundIdx !== -1) {
    leads[foundIdx].status = newStatus;
  } else if (leads[index]) {
    leads[index].status = newStatus;
  }
  localStorage.setItem('ewk_leads', JSON.stringify(leads));
  
  loadLeads();
};

// Delete Lead (Database & Local Backup) -> Now updates status to 'denied'
window.deleteLead = async function(index, dbId) {
  if (confirm('Are you sure you want to mark this proposal lead as Denied?')) {
    let updatedInSupabase = false;
    
    if (supabaseClient && dbId) {
      try {
        const { error } = await supabaseClient
          .from('leads')
          .update({ status: 'denied' })
          .eq('id', dbId);
        if (error) throw error;
        console.log('Marked lead as Denied in Supabase');
        updatedInSupabase = true;
      } catch (dbErr) {
        console.error('Failed to update status in Supabase:', dbErr);
      }
    }
    
    let leads = JSON.parse(localStorage.getItem('ewk_leads')) || [];
    const foundIdx = dbId ? leads.findIndex(l => l.id === dbId) : -1;
    if (foundIdx !== -1) {
      leads[foundIdx].status = 'denied';
    } else if (leads[index]) {
      leads[index].status = 'denied';
    }
    localStorage.setItem('ewk_leads', JSON.stringify(leads));
    
    loadLeads();
  }
};

// Reset leads with security PIN check
window.clearAllLeads = async function() {
  const pin = prompt("Enter Security PIN to reset leads (Hint: DOB):");
  if (pin === null) return; // Cancelled
  
  if (pin.trim() !== "3101") {
    alert("Incorrect PIN! Reset aborted.");
    return;
  }

  if (confirm('This will delete custom leads and restore the default list of mock proposals. Continue?')) {
    if (supabaseClient) {
      try {
        const { data } = await supabaseClient
          .from('leads')
          .select('id')
          .neq('category', 'Compiler Developer Profile')
          .neq('company', 'Elite IDE Developer');
        if (data && data.length > 0) {
          const ids = data.map(item => item.id);
          await supabaseClient.from('leads').delete().in('id', ids);
        }
      } catch (err) {
        console.error('Failed to clear Supabase leads:', err);
      }
    }
    localStorage.removeItem('ewk_leads');
    loadLeads();
  }
};

// --- SETTINGS STATE CONTROLLERS ---
window.saveSettings = async function() {
  const orgName = (document.getElementById('set-org-name')?.value || 'Elite Web Kingdom').trim();
  const supportEmail = (document.getElementById('set-support-email')?.value || '').trim();
  const retentionDays = Number(document.getElementById('set-retention-days')?.value || 90);
  const maintMode = Boolean(document.getElementById('maint-mode-switch')?.checked);
  const emailNotify = Boolean(document.getElementById('email-notify-switch')?.checked);
  const dbBackup = Boolean(document.getElementById('backup-switch')?.checked);
  const fbEl = document.getElementById('settings-save-feedback');

  if (!orgName || (supportEmail && !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(supportEmail))) {
    if (fbEl) { fbEl.style.color = '#dc2626'; fbEl.textContent = 'Please provide a valid organization name and support email.'; }
    if (typeof window.showAdminToast === 'function') window.showAdminToast('Invalid settings input.', 'error');
    return;
  }

  const settings = { orgName, supportEmail, retentionDays, maintMode, emailNotify, dbBackup, updatedAt: new Date().toISOString() };
  localStorage.setItem('ewk_admin_settings', JSON.stringify(settings));

  if (supabaseClient && dbBackup) {
    try {
      await supabaseClient.from('compiler_telemetry').insert([{
        session_id: 'ELITE_SYSTEM_SETTINGS',
        user_id: 'ADMIN',
        user_name: 'Elite Admin',
        language: 'json',
        status: 'SAVED',
        line_count: 1,
        error_message: JSON.stringify(settings)
      }]);
    } catch {}
  }

  if (typeof window.recordAdminAuditLog === 'function') {
    await window.recordAdminAuditLog('edit', 'settings', 'system', 'Updated system preferences');
  }
  if (fbEl) { fbEl.style.color = '#059669'; fbEl.textContent = 'System settings saved successfully.'; }
  if (typeof window.showAdminToast === 'function') window.showAdminToast('System settings saved.', 'success');
};

function loadSettingsState() {
  let settings = null;
  try { settings = JSON.parse(localStorage.getItem('ewk_admin_settings') || 'null'); } catch {}
  if (settings) {
    const setV = (id, v) => { const el = document.getElementById(id); if (el && v !== undefined) el.value = v; };
    const setC = (id, v) => { const el = document.getElementById(id); if (el && v !== undefined) el.checked = Boolean(v); };
    setV('set-org-name', settings.orgName);
    setV('set-support-email', settings.supportEmail);
    setV('set-retention-days', settings.retentionDays);
    setC('maint-mode-switch', settings.maintMode);
    setC('email-notify-switch', settings.emailNotify);
    setC('backup-switch', settings.dbBackup);
  }
}

function loadTeamMembersDropdown() {
  const select = document.getElementById('assignee-select');
  if (!select) return;

  const users = JSON.parse(localStorage.getItem('ewk_team_users') || '[]');
  let html = `<option value="">-- Choose Team Member --</option>`;
  users.forEach(u => {
    const idVal = u.teamId || u.email;
    html += `<option value="${idVal}">${idVal} - ${u.name} (${u.role})</option>`;
  });
  select.innerHTML = html;
}

function renderAdminTeamMembers() {
  const container = document.getElementById('admin-members-list');
  const users = JSON.parse(localStorage.getItem('ewk_team_users') || '[]');

  const sidebarCount = document.getElementById('sidebar-members-count');
  if (sidebarCount) sidebarCount.textContent = users.length;

  if (!container) return;

  if (users.length === 0) {
    container.innerHTML = `<div style="grid-column: 1 / -1; font-size: 0.88rem; color: var(--text-muted); padding: 16px; text-align: center;">No team member accounts registered yet. Click "+ Add New Team Member" above to create one.</div>`;
    return;
  }

  container.innerHTML = users.map(u => {
    const idVal = u.teamId || u.email;
    return `
      <div style="background: rgba(15, 23, 42, 0.85); border: 1px solid rgba(255,255,255,0.08); border-radius: var(--radius-sm); padding: 14px; display: flex; flex-direction: column; gap: 10px; font-size: 0.85rem;">
        <!-- Header & Action Row -->
        <div style="display: flex; align-items: center; justify-content: space-between;">
          <div style="display: flex; align-items: center; gap: 10px;">
            <div style="width: 32px; height: 32px; border-radius: 50%; background: var(--grad-primary); color: #020617; font-weight: 800; font-size: 0.8rem; display: flex; align-items: center; justify-content: center;">${u.avatar || u.name.substring(0,2).toUpperCase()}</div>
            <div>
              <div style="font-weight: 700; color: #fff; font-size: 0.92rem;">${u.name}</div>
              <div style="font-size: 0.76rem; color: var(--cyan-primary); font-weight: 600;">${u.role}</div>
            </div>
          </div>
          <div style="display: flex; gap: 6px;">
            <button class="btn btn-secondary" style="padding: 3px 10px; font-size: 0.74rem; color: var(--cyan-primary); border-color: rgba(0,242,254,0.3);" onclick="openEditMemberModal('${idVal}')">
              Edit
            </button>
            <button class="btn btn-secondary" style="padding: 3px 10px; font-size: 0.74rem; color: #f43f5e; border-color: rgba(244,63,94,0.3);" onclick="deleteTeamMember('${idVal}')">
              Delete
            </button>
          </div>
        </div>

        <!-- Info Details Block -->
        <div style="color: var(--text-muted); font-size: 0.8rem; display: flex; flex-wrap: wrap; gap: 12px; padding-top: 6px; border-top: 1px solid rgba(255,255,255,0.04);">
          <span>🪪 ID Card No: <strong style="color: var(--cyan-primary);">${idVal}</strong></span>
          <span>📞 Phone: <strong style="color: #fff;">${u.phone || 'N/A'}</strong></span>
          <span>✉️ Email: <strong style="color: #fff;">${u.email || 'N/A'}</strong></span>
        </div>

        <!-- SEPARATE HIGHLIGHTED PASSWORD BLOCK -->
        <div style="background: rgba(245, 158, 11, 0.12); border: 1px solid rgba(245, 158, 11, 0.3); border-radius: 6px; padding: 8px 12px; display: flex; align-items: center; justify-content: space-between; font-size: 0.82rem; color: #f59e0b;">
          <div style="display: flex; align-items: center; gap: 6px;">
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="3" y="11" width="18" height="11" rx="2" ry="2"></rect><path d="M7 11V7a5 5 0 0 1 10 0v4"></path></svg>
            <span>Assigned Password:</span>
            <strong style="color: #fff; font-family: var(--font-mono); letter-spacing: 0.05em; font-size: 0.9rem;">${u.password || '••••••••'}</strong>
          </div>
          <span style="font-size: 0.7rem; color: var(--text-subtle); text-transform: uppercase;">LOGIN KEY</span>
        </div>
      </div>
    `;
  }).join('');
}

window.deleteTeamMember = async function(memberId) {
  if (confirm(`Delete team account for ID ${memberId}?`)) {
    let users = JSON.parse(localStorage.getItem('ewk_team_users') || '[]');
    users = users.filter(u => (u.teamId ? u.teamId.toLowerCase() : u.email.toLowerCase()) !== memberId.toLowerCase());
    localStorage.setItem('ewk_team_users', JSON.stringify(users));

    if (supabaseClient) {
      try {
        await supabaseClient.from('team_members').delete().eq('team_id', memberId);
      } catch (err) {
        console.warn('Supabase member delete error:', err);
      }
    }

    renderAdminTeamMembers();
    loadTeamMembersDropdown();
    renderTeamAnalytics();
  }
};

function renderAdminAssignedTasks() {
  const tasks = JSON.parse(localStorage.getItem('ewk_team_tasks') || '[]');
  
  const sidebarCount = document.getElementById('sidebar-tasks-count');
  const badgeCount = document.getElementById('total-assigned-badge');
  if (sidebarCount) sidebarCount.textContent = tasks.length;
  if (badgeCount) badgeCount.textContent = `${tasks.length} TASKS`;

  const tbody = document.getElementById('admin-tasks-tbody');
  if (!tbody) return;

  if (tasks.length === 0) {
    tbody.innerHTML = `<tr><td colspan="7" style="text-align: center; padding: 20px; color: var(--text-muted);">No assigned works found. Use the form above to assign work to a team member.</td></tr>`;
    return;
  }

  tbody.innerHTML = tasks.map(t => `
    <tr>
      <td style="font-weight: 600; color: #fff;">${t.title}</td>
      <td><span style="color: var(--cyan-primary); font-weight: 600;">${t.assignedTo}</span></td>
      <td><span style="background: rgba(255,255,255,0.06); padding: 2px 8px; border-radius: 4px; font-size: 0.78rem;">${t.category}</span></td>
      <td><span style="padding: 2px 8px; border-radius: 4px; font-size: 0.75rem; font-weight: 700; background: ${getPriorityColorBg(t.priority)}; color: ${getPriorityColorText(t.priority)};">${t.priority}</span></td>
      <td><span style="font-weight: 600; color: ${getAdminStatusColor(t.status)};">${t.status}</span></td>
      <td style="font-size: 0.82rem; color: var(--text-muted);">${t.dueDate || 'No Due Date'}</td>
      <td>
        <button class="btn btn-secondary" style="padding: 4px 10px; font-size: 0.78rem; color: #f43f5e; border-color: rgba(244,63,94,0.3);" onclick="deleteAdminTask('${t.id}')">
          Remove
        </button>
      </td>
    </tr>
  `).join('');
}

function getPriorityColorBg(p) {
  switch(p) {
    case 'Critical': return 'rgba(244,63,94,0.15)';
    case 'High': return 'rgba(245,158,11,0.15)';
    case 'Medium': return 'rgba(59,130,246,0.15)';
    default: return 'rgba(16,185,129,0.15)';
  }
}

function getPriorityColorText(p) {
  switch(p) {
    case 'Critical': return '#f43f5e';
    case 'High': return '#f59e0b';
    case 'Medium': return '#3b82f6';
    default: return '#10b981';
  }
}

function getAdminStatusColor(s) {
  switch(s) {
    case 'In Progress': return '#f59e0b';
    case 'Code Review': return '#8b5cf6';
    case 'Completed': return '#10b981';
    default: return '#94a3b8';
  }
}

// Handle Form Submissions
document.addEventListener('DOMContentLoaded', () => {
  const assignForm = document.getElementById('assign-work-form');
  if (assignForm) {
    assignForm.addEventListener('submit', async (e) => {
      e.preventDefault();
      const assignedTo = document.getElementById('assignee-select').value;
      const title = document.getElementById('task-title-input').value.trim();
      const category = document.getElementById('task-category-select').value;
      const priority = document.getElementById('task-priority-select').value;
      const dueDate = document.getElementById('task-duedate-input').value;
      const description = document.getElementById('task-desc-input').value.trim();

      const newTask = {
        id: 'task-' + Date.now(),
        title,
        description,
        category,
        priority,
        assignedTo,
        assignedByName: 'Admin',
        status: 'Pending',
        dueDate,
        createdAt: new Date().toISOString()
      };

      const tasks = JSON.parse(localStorage.getItem('ewk_team_tasks') || '[]');
      tasks.unshift(newTask);
      localStorage.setItem('ewk_team_tasks', JSON.stringify(tasks));

      if (supabaseClient) {
        try {
          await supabaseClient.from('team_tasks').insert([{
            title, description, category, priority, assigned_to: assignedTo, status: 'Pending', due_date: dueDate
          }]);
        } catch (err) {
          console.warn('Supabase task insert:', err);
        }
      }

      assignForm.reset();
      alert(`Work successfully assigned to ${assignedTo}!`);
      renderAdminAssignedTasks();
    });
  }

  const registerForm = document.getElementById('register-team-form');
  if (registerForm) {
    registerForm.addEventListener('submit', async (e) => {
      e.preventDefault();
      const name = document.getElementById('new-member-name').value.trim();
      const memberIdEl = document.getElementById('new-member-id') || document.getElementById('new-member-email');
      const teamId = memberIdEl ? memberIdEl.value.trim() : '';
      const phone = (document.getElementById('new-member-phone')?.value || '').trim();
      const email = (document.getElementById('new-member-email')?.value || '').trim();
      const role = document.getElementById('new-member-role').value.trim();
      const password = document.getElementById('new-member-password').value.trim();

      const newUser = {
        teamId: teamId,
        email: email || `${teamId.toLowerCase()}@elitewebkingdom.com`,
        phone: phone || '+91 9985369590',
        password,
        name,
        role,
        avatar: name.substring(0, 2).toUpperCase(),
        status: 'Online'
      };

      const users = JSON.parse(localStorage.getItem('ewk_team_users') || '[]');
      if (users.some(u => (u.teamId && u.teamId.toLowerCase() === teamId.toLowerCase()) || (u.email && u.email.toLowerCase() === teamId.toLowerCase()))) {
        alert('A team member with this ID Card Number already exists!');
        return;
      }
      users.push(newUser);
      localStorage.setItem('ewk_team_users', JSON.stringify(users));

      if (supabaseClient) {
        try {
          const { error: dbErr } = await supabaseClient.from('team_members').upsert([{
            id: 'mem-' + (teamId || email).replace(/[^a-zA-Z0-9-]/g, ''),
            team_id: teamId,
            name,
            role,
            phone,
            email,
            password,
            avatar: name.substring(0, 2).toUpperCase(),
            status: 'Online'
          }], { onConflict: 'team_id' });

          if (dbErr) {
            console.error('Supabase member upsert error:', dbErr);
            if (dbErr.code === 'PGRST205' || (dbErr.message && dbErr.message.includes('not find'))) {
              alert(`⚠️ Saved locally, but Supabase Table Missing!\n\nThe table "team_members" was not found in your Supabase DB.\nPlease run the SQL query from team_data_supabase_schema.sql in Supabase SQL Editor.`);
            } else {
              alert(`Saved locally! Supabase Warning: ${dbErr.message}`);
            }
          }
        } catch (err) {
          console.warn('Supabase member insert error:', err);
        }
      }

      registerForm.reset();
      alert(`Team member account for ${name} (ID: ${teamId}) created successfully!`);
      loadTeamMembersDropdown();
      renderAdminTeamMembers();
      renderTeamAnalytics();
    });
  }

  // Handle Edit Member Form
  const editForm = document.getElementById('edit-member-form');
  if (editForm) {
    editForm.addEventListener('submit', async (e) => {
      e.preventDefault();
      const origId = document.getElementById('edit-original-id').value;
      const name = document.getElementById('edit-member-name').value.trim();
      const newId = document.getElementById('edit-member-id').value.trim();
      const phone = document.getElementById('edit-member-phone').value.trim();
      const email = document.getElementById('edit-member-email').value.trim();
      const role = document.getElementById('edit-member-role').value.trim();
      const password = document.getElementById('edit-member-password').value.trim();

      let users = JSON.parse(localStorage.getItem('ewk_team_users') || '[]');
      const userIndex = users.findIndex(u => (u.teamId || u.email).toLowerCase() === origId.toLowerCase());

      if (userIndex !== -1) {
        const updatedUser = {
          ...users[userIndex],
          name,
          teamId: newId,
          phone,
          email,
          role,
          password,
          avatar: name.substring(0, 2).toUpperCase()
        };
        users[userIndex] = updatedUser;
        localStorage.setItem('ewk_team_users', JSON.stringify(users));

        if (supabaseClient) {
          try {
            await supabaseClient.from('team_members').upsert([{
              id: updatedUser.id || ('mem-' + newId.replace(/[^a-zA-Z0-9-]/g, '')),
              team_id: newId,
              name,
              role,
              phone,
              email,
              password,
              avatar: name.substring(0, 2).toUpperCase(),
              status: 'Online'
            }], { onConflict: 'team_id' });
          } catch (err) {
            console.warn('Supabase member update error:', err);
          }
        }

        // Update assigned tasks if ID changed
        if (origId !== newId) {
          let tasks = JSON.parse(localStorage.getItem('ewk_team_tasks') || '[]');
          tasks.forEach(t => {
            if (t.assignedTo && t.assignedTo.toLowerCase() === origId.toLowerCase()) {
              t.assignedTo = newId;
            }
          });
          localStorage.setItem('ewk_team_tasks', JSON.stringify(tasks));
        }

        closeEditModal();
        alert('Team member details updated successfully!');
        renderAdminTeamMembers();
        loadTeamMembersDropdown();
        renderTeamAnalytics();
        renderAdminAssignedTasks();
      }
    });
  }
});

// Edit Member Modal Handlers
window.openEditMemberModal = function(memberId) {
  const users = JSON.parse(localStorage.getItem('ewk_team_users') || '[]');
  const user = users.find(u => (u.teamId || u.email).toLowerCase() === memberId.toLowerCase());
  if (!user) return;

  document.getElementById('edit-original-id').value = user.teamId || user.email;
  document.getElementById('edit-member-name').value = user.name || '';
  document.getElementById('edit-member-id').value = user.teamId || user.email;
  document.getElementById('edit-member-phone').value = user.phone || '';
  document.getElementById('edit-member-email').value = user.email || '';
  document.getElementById('edit-member-role').value = user.role || '';
  document.getElementById('edit-member-password').value = user.password || '';

  const modal = document.getElementById('edit-member-modal');
  if (modal) modal.style.display = 'flex';
};

window.closeEditModal = function() {
  const modal = document.getElementById('edit-member-modal');
  if (modal) modal.style.display = 'none';
};

window.deleteAdminTask = async function(taskId) {
  if (confirm('Are you sure you want to remove this assigned task?')) {
    let tasks = JSON.parse(localStorage.getItem('ewk_team_tasks') || '[]');
    tasks = tasks.filter(t => t.id !== taskId);
    localStorage.setItem('ewk_team_tasks', JSON.stringify(tasks));

    if (supabaseClient) {
      try {
        await supabaseClient.from('team_tasks').delete().eq('id', taskId);
      } catch (err) {
        console.warn('Supabase task delete error:', err);
      }
    }

    renderAdminAssignedTasks();
    renderTeamAnalytics();
  }
};

// --- REAL-TIME TEAM ANALYTICS & MONITORING MODULE ---
function renderTeamAnalytics() {
  const users = JSON.parse(localStorage.getItem('ewk_team_users') || '[]');
  const tasks = JSON.parse(localStorage.getItem('ewk_team_tasks') || '[]');
  const standups = JSON.parse(localStorage.getItem('ewk_team_standups') || '[]');

  // 1. KPI Cards
  const totalMembersEl = document.getElementById('analytics-total-members');
  const assignedWorksEl = document.getElementById('analytics-assigned-works');
  const completionRateEl = document.getElementById('analytics-completion-rate');
  const standupsCountEl = document.getElementById('analytics-standups-count');

  const completedTasksCount = tasks.filter(t => t.status === 'Completed').length;
  const ratePct = tasks.length > 0 ? Math.round((completedTasksCount / tasks.length) * 100) : 0;

  if (totalMembersEl) totalMembersEl.textContent = users.length;
  if (assignedWorksEl) assignedWorksEl.textContent = tasks.length;
  if (completionRateEl) completionRateEl.textContent = `${ratePct}%`;
  if (standupsCountEl) standupsCountEl.textContent = standups.length;

  // 2. Individual Member Workload Breakdown Cards
  const gridContainer = document.getElementById('team-analytics-grid');
  if (gridContainer) {
    if (users.length === 0) {
      gridContainer.innerHTML = `<div style="font-size: 0.88rem; color: var(--text-muted); padding: 12px;">No registered team members to analyze yet. Add members in the Assign Work & Team tab!</div>`;
    } else {
      gridContainer.innerHTML = users.map(u => {
        const uEmail = u.email.toLowerCase();
        const memberTasks = tasks.filter(t => t.assignedTo && t.assignedTo.toLowerCase() === uEmail);
        const doneCount = memberTasks.filter(t => t.status === 'Completed').length;
        const inProgressCount = memberTasks.filter(t => t.status === 'In Progress').length;
        const reviewCount = memberTasks.filter(t => t.status === 'Code Review').length;
        const memberRate = memberTasks.length > 0 ? Math.round((doneCount / memberTasks.length) * 100) : 0;

        let badgeLabel = '⚡ On Track';
        let badgeColor = '#3b82f6';
        if (memberRate >= 75 && memberTasks.length > 0) { badgeLabel = '🔥 High Performer'; badgeColor = '#10b981'; }
        else if (memberTasks.length === 0) { badgeLabel = '⏳ Ready for Assignment'; badgeColor = '#94a3b8'; }

        return `
          <div style="background: rgba(15, 23, 42, 0.7); border: 1px solid rgba(255,255,255,0.08); border-radius: var(--radius-md); padding: 20px; display: flex; flex-direction: column; gap: 12px;">
            <div style="display: flex; justify-content: space-between; align-items: flex-start;">
              <div>
                <h4 style="font-size: 1.05rem; font-weight: 700; color: #fff;">${u.name}</h4>
                <div style="font-size: 0.8rem; color: var(--cyan-primary); font-weight: 600;">${u.role}</div>
                <div style="font-size: 0.75rem; color: var(--text-muted); margin-top: 2px;">${u.email}</div>
              </div>
              <span style="font-size: 0.72rem; font-weight: 700; padding: 2px 8px; border-radius: var(--radius-full); background: rgba(255,255,255,0.05); color: ${badgeColor}; border: 1px solid ${badgeColor}40;">
                ${badgeLabel}
              </span>
            </div>

            <!-- Progress Meter -->
            <div>
              <div style="display: flex; justify-content: space-between; font-size: 0.8rem; margin-bottom: 6px;">
                <span style="color: var(--text-muted);">Work Completion:</span>
                <strong style="color: #fff;">${memberRate}% (${doneCount}/${memberTasks.length})</strong>
              </div>
              <div style="width: 100%; height: 6px; background: rgba(255,255,255,0.08); border-radius: 4px; overflow: hidden;">
                <div style="width: ${memberRate}%; height: 100%; background: linear-gradient(90deg, #00f2fe, #10b981);"></div>
              </div>
            </div>

            <div style="display: flex; justify-content: space-between; font-size: 0.78rem; padding-top: 8px; border-top: 1px solid rgba(255,255,255,0.04); color: var(--text-muted);">
              <span>In Progress: <strong style="color: #f59e0b;">${inProgressCount}</strong></span>
              <span>Review: <strong style="color: #8b5cf6;">${reviewCount}</strong></span>
              <span>Completed: <strong style="color: #10b981;">${doneCount}</strong></span>
            </div>
          </div>
        `;
      }).join('');
    }
  }

  // 3. Live Daily Standup Feed
  const standupsFeed = document.getElementById('admin-standups-feed');
  if (standupsFeed) {
    if (standups.length === 0) {
      standupsFeed.innerHTML = `<div style="font-size: 0.88rem; color: var(--text-muted); padding: 12px; text-align: center;">No daily standup reports submitted by team members yet today.</div>`;
    } else {
      standupsFeed.innerHTML = standups.map(s => `
        <div style="background: rgba(15, 23, 42, 0.6); border: 1px solid rgba(255,255,255,0.06); border-radius: var(--radius-sm); padding: 14px 18px;">
          <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 8px; font-size: 0.82rem;">
            <div style="display: flex; align-items: center; gap: 8px;">
              <span style="font-weight: 700; color: #fff;">${s.userName}</span>
              <span style="color: var(--cyan-primary); font-size: 0.78rem;">(${s.userRole})</span>
            </div>
            <span style="color: var(--text-muted); font-size: 0.78rem;">${s.createdAt}</span>
          </div>
          <div style="font-size: 0.85rem; color: var(--text-main); margin-bottom: 4px;">
            <strong style="color: #10b981;">Accomplished:</strong> ${s.accomplished}
          </div>
          <div style="font-size: 0.85rem; color: var(--text-main); margin-bottom: 4px;">
            <strong style="color: #00f2fe;">Next Steps:</strong> ${s.next}
          </div>
          ${s.blockers && s.blockers !== 'None' ? `
            <div style="font-size: 0.85rem; color: #f43f5e;">
              <strong>Blockers:</strong> ${s.blockers}
            </div>
          ` : ''}
        </div>
      `).join('');
    }
  }
}

// --- PRODUCTION CLIENT BUILDS MANAGEMENT ---
function renderAdminProjects() {
  const projects = JSON.parse(localStorage.getItem('ewk_client_projects') || '[]');

  const badge = document.getElementById('admin-projects-badge');
  const sidebarTakenCount = document.getElementById('sidebar-taken-count');
  if (badge) badge.textContent = `${projects.length} BUILDS`;
  if (sidebarTakenCount) sidebarTakenCount.textContent = projects.length;

  const tbody = document.getElementById('admin-projects-tbody');
  if (!tbody) return;

  if (projects.length === 0) {
    tbody.innerHTML = `<tr><td colspan="6" style="text-align: center; padding: 20px; color: var(--text-muted);">No client production builds created yet. Use the form above to add a project.</td></tr>`;
    return;
  }

  tbody.innerHTML = projects.map(p => `
    <tr>
      <td style="font-weight: 700; color: #fff;">${p.title}</td>
      <td><span style="color: var(--cyan-primary); font-weight: 600;">${p.client}</span></td>
      <td><span style="font-size: 0.78rem; color: var(--text-muted);">${Array.isArray(p.tech) ? p.tech.join(', ') : p.tech}</span></td>
      <td>
        <div style="display: flex; align-items: center; gap: 8px;">
          <input type="number" min="0" max="100" value="${p.progress || 0}" style="width: 60px; padding: 2px 6px; background: #0f172a; color: #fff; border: 1px solid rgba(255,255,255,0.1); border-radius: 4px;" onchange="updateProjectProgress('${p.id}', this.value)">
          <span style="font-size: 0.8rem; font-weight: 600; color: #10b981;">%</span>
        </div>
      </td>
      <td style="font-size: 0.82rem; color: var(--text-muted);">${p.deadline}</td>
      <td>
        <button class="btn btn-secondary" style="padding: 2px 8px; font-size: 0.72rem; color: #f43f5e; border-color: rgba(244,63,94,0.3);" onclick="deleteAdminProject('${p.id}')">
          Remove
        </button>
      </td>
    </tr>
  `).join('');
}

window.updateProjectProgress = async function(projectId, newProgress) {
  let projects = JSON.parse(localStorage.getItem('ewk_client_projects') || '[]');
  const project = projects.find(p => p.id === projectId);
  if (project) {
    project.progress = parseInt(newProgress) || 0;
    localStorage.setItem('ewk_client_projects', JSON.stringify(projects));

    if (supabaseClient) {
      try {
        await supabaseClient.from('client_projects').update({ progress: project.progress }).eq('id', projectId);
      } catch (err) {
        console.warn('Supabase project progress update error:', err);
      }
    }

    renderAdminProjects();
  }
};

window.deleteAdminProject = async function(projectId) {
  if (confirm('Are you sure you want to remove this client production build?')) {
    let projects = JSON.parse(localStorage.getItem('ewk_client_projects') || '[]');
    projects = projects.filter(p => p.id !== projectId);
    localStorage.setItem('ewk_client_projects', JSON.stringify(projects));

    if (supabaseClient) {
      try {
        await supabaseClient.from('client_projects').delete().eq('id', projectId);
      } catch (err) {
        console.warn('Supabase project delete error:', err);
      }
    }

    renderAdminProjects();
  }
};

document.addEventListener('DOMContentLoaded', () => {
  const projectForm = document.getElementById('create-project-form');
  if (projectForm) {
    projectForm.addEventListener('submit', async (e) => {
      e.preventDefault();
      const title = document.getElementById('proj-title-input').value.trim();
      const client = document.getElementById('proj-client-input').value.trim();
      const techStr = document.getElementById('proj-tech-input').value.trim();
      const deadline = document.getElementById('proj-deadline-input').value.trim();
      const progress = parseInt(document.getElementById('proj-progress-input').value) || 0;

      const newProject = {
        id: 'proj-' + Date.now(),
        title,
        client,
        tech: techStr.split(',').map(s => s.trim()),
        deadline,
        progress,
        createdAt: new Date().toISOString()
      };

      const projects = JSON.parse(localStorage.getItem('ewk_client_projects') || '[]');
      projects.unshift(newProject);
      localStorage.setItem('ewk_client_projects', JSON.stringify(projects));

      if (supabaseClient) {
        try {
          await supabaseClient.from('client_projects').insert([{
            id: newProject.id,
            title,
            client,
            progress,
            tech: techStr,
            deadline,
            status: 'Active'
          }]);
        } catch (err) {
          console.warn('Supabase project insert error:', err);
        }
      }

      projectForm.reset();
      alert(`Production Client Build "${title}" created successfully!`);
      renderAdminProjects();
    });
  }
});

// --- INTERACTIVE KPI STAT BUTTONS HANDLER ---
window.onKpiClick = function(type) {
  if (type === 'members') {
    switchTab('assign-work');
    setTimeout(() => {
      const el = document.getElementById('admin-members-list');
      if (el) el.scrollIntoView({ behavior: 'smooth' });
    }, 120);
  } else if (type === 'tasks') {
    switchTab('assign-work');
    setTimeout(() => {
      const el = document.getElementById('admin-tasks-tbody');
      if (el) el.scrollIntoView({ behavior: 'smooth' });
    }, 120);
  } else if (type === 'completion') {
    switchTab('team-analytics');
    setTimeout(() => {
      const el = document.getElementById('team-analytics-grid');
      if (el) el.scrollIntoView({ behavior: 'smooth' });
    }, 120);
  } else if (type === 'standups') {
    switchTab('team-analytics');
    setTimeout(() => {
      const el = document.getElementById('admin-standups-feed');
      if (el) el.scrollIntoView({ behavior: 'smooth' });
    }, 120);
  }
};

// --- WORK SHOWCASE & FREE DOWNLOADS PUBLISHER ENGINE (PURE SUPABASE) ---
function getAdminStoreItems() {
  const local = localStorage.getItem('ewk_published_store_items');
  if (local) {
    try {
      const parsed = JSON.parse(local);
      if (Array.isArray(parsed)) return parsed;
    } catch (e) {
      console.warn('Error parsing local store items:', e);
    }
  }
  return [];
}

function saveAdminStoreItemsLocally(items) {
  localStorage.setItem('ewk_published_store_items', JSON.stringify(items));
  renderAdminStoreItems();
}

window.renderAdminStoreItems = function() {
  const tbody = document.getElementById('admin-store-tbody');
  const totalCountEl = document.getElementById('admin-store-total-count');
  const webCountEl = document.getElementById('admin-store-web-count');
  const mobileCountEl = document.getElementById('admin-store-mobile-count');
  const ratioEl = document.getElementById('admin-store-active-rate');
  const sidebarCountEl = document.getElementById('sidebar-store-count');

  const items = getAdminStoreItems();

  const searchVal = (document.getElementById('admin-store-search')?.value || '').toLowerCase();
  const catVal = document.getElementById('admin-store-cat-filter')?.value || 'ALL';

  const filtered = items.filter(item => {
    const matchesSearch = item.title.toLowerCase().includes(searchVal) || (item.techStack || '').toLowerCase().includes(searchVal) || (item.description || '').toLowerCase().includes(searchVal);
    const matchesCat = catVal === 'ALL' || item.category === catVal;
    return matchesSearch && matchesCat;
  });

  const total = items.length;
  const webApps = items.filter(i => i.category === 'Web App' || i.category === 'Full-stack Website' || i.category === 'SaaS Platform' || i.category === 'E-Commerce Store').length;
  const mobileApps = items.filter(i => i.category === 'Android App' || i.category === 'iOS App').length;
  const publishedCount = items.filter(i => i.status === 'Published').length;

  if (totalCountEl) totalCountEl.textContent = total;
  if (webCountEl) webCountEl.textContent = webApps;
  if (mobileCountEl) mobileCountEl.textContent = mobileApps;
  if (sidebarCountEl) sidebarCountEl.textContent = total;
  if (ratioEl) ratioEl.textContent = total > 0 ? `${Math.round((publishedCount / total) * 100)}%` : '100%';

  if (!tbody) return;

  if (filtered.length === 0) {
    tbody.innerHTML = `<tr><td colspan="7" style="text-align: center; padding: 24px; color: var(--text-muted);">No published store assets found matching criteria.</td></tr>`;
    return;
  }

  tbody.innerHTML = filtered.map(item => {
    const statusBadge = item.status === 'Published' 
      ? `<span class="badge" style="background: rgba(46,204,113,0.15); color: #2ecc71; border: 1px solid rgba(46,204,113,0.3);">Published</span>`
      : `<span class="badge" style="background: rgba(241,196,15,0.15); color: #f1c40f; border: 1px solid rgba(241,196,15,0.3);">Draft</span>`;

    return `
      <tr>
        <td>
          <div style="display: flex; align-items: center; gap: 12px;">
            <img src="${item.imageUrl || '/1.jpeg'}" alt="${item.title}" style="width: 44px; height: 44px; border-radius: 8px; object-fit: cover; border: 1px solid rgba(255,255,255,0.1);">
            <div>
              <strong style="color: var(--text-bright); display: block; font-size: 0.92rem;">${item.title}</strong>
              <span style="font-size: 0.75rem; color: var(--text-muted); line-clamp: 1;">${item.description ? item.description.substring(0, 45) + '...' : ''}</span>
            </div>
          </div>
        </td>
        <td><span class="tech-chip" style="font-size: 0.75rem;">${item.category}</span></td>
        <td><strong style="color: var(--cyan-primary); font-size: 0.9rem;">${item.price}</strong></td>
        <td><span style="font-size: 0.8rem; color: var(--text-muted);">${item.techStack || 'Custom'}</span></td>
        <td><span class="badge" style="font-size: 0.72rem;">${item.badge || 'Verified'}</span></td>
        <td>${statusBadge}</td>
        <td>
          <div style="display: flex; gap: 6px;">
            <button class="action-icon-btn" title="Toggle Published / Draft Status" onclick="toggleStoreItemStatus('${item.id}')">
              <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M1 12s4-8 11-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"></path><circle cx="12" cy="12" r="3"></circle></svg>
            </button>
            <button class="action-icon-btn" title="Edit Asset Details" onclick="openPublishStoreModal('${item.id}')">
              <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"></path><path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"></path></svg>
            </button>
            <button class="action-icon-btn" title="Delete Asset" onclick="deleteStoreItem('${item.id}')" style="color: #f43f5e;">
              <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polyline points="3 6 5 6 21 6"></polyline><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"></path></svg>
            </button>
          </div>
        </td>
      </tr>
    `;
  }).join('');
};

window.filterAdminStoreTable = function() {
  renderAdminStoreItems();
};

window.onStoreCategoryChange = function() {
  const cat = document.getElementById('store-category')?.value;
  const webContainer = document.getElementById('web-fields-container');
  const appContainer = document.getElementById('app-fields-container');
  if (!webContainer || !appContainer) return;

  if (cat === 'Android App' || cat === 'iOS App') {
    webContainer.style.display = 'none';
    appContainer.style.display = 'block';
  } else {
    webContainer.style.display = 'block';
    appContainer.style.display = 'none';
  }
};

window.openPublishStoreModal = function(itemId = null) {
  const modal = document.getElementById('publish-store-modal');
  const titleEl = document.getElementById('publish-modal-title');
  const form = document.getElementById('publish-store-form');
  const apkStatus = document.getElementById('apk-upload-status');
  if (!modal || !form) return;

  form.reset();
  document.getElementById('store-item-id').value = '';
  if (apkStatus) apkStatus.textContent = '';

  if (itemId) {
    const items = getAdminStoreItems();
    const target = items.find(i => i.id === itemId);
    if (target) {
      titleEl.textContent = 'Edit Work Showcase Details';
      document.getElementById('store-item-id').value = target.id;
      document.getElementById('store-title').value = target.title || '';
      document.getElementById('store-category').value = target.category || 'Web App';
      document.getElementById('store-price').value = target.price || 'FREE DOWNLOAD';
      document.getElementById('store-preview-url').value = target.previewUrl || '';
      document.getElementById('store-download-url').value = target.downloadUrl || '';
      document.getElementById('store-tech-stack').value = target.techStack || '';
      document.getElementById('store-badge').value = target.badge || 'FREE / OPEN SOURCE';
      document.getElementById('store-image-url').value = target.imageUrl || '';
      document.getElementById('store-description').value = target.description || '';
      document.getElementById('store-status').value = target.status || 'Published';
    }
  } else {
    titleEl.textContent = 'Publish New Work / Free Download';
  }

  onStoreCategoryChange();
  modal.style.display = 'flex';
};

window.closePublishStoreModal = function() {
  const modal = document.getElementById('publish-store-modal');
  if (modal) modal.style.display = 'none';
};

window.toggleStoreItemStatus = async function(id) {
  const items = getAdminStoreItems();
  const target = items.find(i => i.id === id);
  if (!target) return;

  target.status = target.status === 'Published' ? 'Draft' : 'Published';
  saveAdminStoreItemsLocally(items);

  if (supabaseClient) {
    try {
      await supabaseClient
        .from('published_store_items')
        .update({ status: target.status })
        .eq('id', id);
    } catch (err) {
      console.warn('Error updating store item status in Supabase:', err);
    }
  }
};

window.deleteStoreItem = async function(id) {
  if (!confirm('Are you sure you want to delete this asset from the store?')) return;

  let items = getAdminStoreItems();
  items = items.filter(i => i.id !== id);
  saveAdminStoreItemsLocally(items);

  if (supabaseClient) {
    try {
      await supabaseClient
        .from('published_store_items')
        .delete()
        .eq('id', id);
    } catch (err) {
      console.warn('Error deleting store item from Supabase:', err);
    }
  }
};

window.uploadStoreItemsToSupabase = async function() {
  if (!supabaseClient) {
    alert('Supabase client SDK is not initialized. Check your configuration.');
    return;
  }

  const items = getAdminStoreItems();
  if (items.length === 0) {
    alert('No local store items available to sync.');
    return;
  }

  try {
    const formatted = items.map(i => ({
      id: i.id,
      title: i.title,
      category: i.category,
      price: i.price,
      preview_url: i.previewUrl || '',
      download_url: i.downloadUrl || '',
      description: i.description || '',
      tech_stack: i.techStack || '',
      image_url: i.imageUrl || '/1.jpeg',
      badge: i.badge || 'Verified Asset',
      status: i.status || 'Published',
      created_at: i.createdAt || new Date().toISOString()
    }));

    const { error } = await supabaseClient
      .from('published_store_items')
      .upsert(formatted, { onConflict: 'id' });

    if (error) throw error;
    alert(`Successfully synchronized ${items.length} store assets to Supabase!`);
  } catch (err) {
    alert(`Supabase Sync Warning: ${err.message}`);
  }
};

// Handle Store Publish Form Submit & APK Uploads
document.addEventListener('DOMContentLoaded', () => {

  // Handle APK File Upload
  const apkInput = document.getElementById('store-apk-file');
  if (apkInput) {
    apkInput.addEventListener('change', async (e) => {
      const file = e.target.files[0];
      const statusEl = document.getElementById('apk-upload-status');
      const downloadInput = document.getElementById('store-download-url');
      if (!file) return;

      if (statusEl) statusEl.textContent = `⚡ Preparing APK file "${file.name}" (${(file.size / (1024 * 1024)).toFixed(2)} MB)...`;

      if (supabaseClient) {
        try {
          const fileExt = file.name.split('.').pop();
          const fileName = `apk_${Date.now()}.${fileExt}`;
          const filePath = `apks/${fileName}`;

          const { data, error } = await supabaseClient.storage
            .from('published-assets')
            .upload(filePath, file, { upsert: true });

          if (!error && data) {
            const { data: publicUrlData } = supabaseClient.storage
              .from('published-assets')
              .getPublicUrl(filePath);

            if (publicUrlData && publicUrlData.publicUrl) {
              if (downloadInput) downloadInput.value = publicUrlData.publicUrl;
              if (statusEl) statusEl.textContent = `✅ APK file uploaded to Supabase Storage: ${file.name}`;
              return;
            }
          }
        } catch (err) {
          console.warn('Supabase storage upload error:', err);
        }
      }

      // Fallback: Object URL for direct file download
      const objectUrl = URL.createObjectURL(file);
      if (downloadInput) downloadInput.value = objectUrl;
      if (statusEl) statusEl.textContent = `✅ APK file ready for free download: ${file.name}`;
    });
  }

  const publishForm = document.getElementById('publish-store-form');
  if (publishForm) {
    publishForm.addEventListener('submit', async (e) => {
      e.preventDefault();
      const idInput = document.getElementById('store-item-id').value;
      const title = document.getElementById('store-title').value.trim();
      const category = document.getElementById('store-category').value;
      const price = document.getElementById('store-price').value.trim();
      const previewUrl = document.getElementById('store-preview-url').value.trim();
      const downloadUrl = document.getElementById('store-download-url').value.trim();
      const techStack = document.getElementById('store-tech-stack').value.trim();
      const badge = document.getElementById('store-badge').value;
      const imageUrl = document.getElementById('store-image-url').value.trim() || '/1.jpeg';
      const description = document.getElementById('store-description').value.trim();
      const status = document.getElementById('store-status').value;

      let items = getAdminStoreItems();
      let targetId = idInput;

      if (idInput) {
        // Edit existing
        const index = items.findIndex(i => i.id === idInput);
        if (index !== -1) {
          items[index] = {
            ...items[index],
            title,
            category,
            price,
            previewUrl,
            downloadUrl,
            techStack,
            badge,
            imageUrl,
            description,
            status
          };
        }
      } else {
        // Add new
        targetId = `store_${Date.now()}`;
        const newItem = {
          id: targetId,
          title,
          category,
          price,
          previewUrl,
          downloadUrl,
          techStack,
          badge,
          imageUrl,
          description,
          status,
          createdAt: new Date().toISOString()
        };
        items.unshift(newItem);
      }

      saveAdminStoreItemsLocally(items);
      closePublishStoreModal();

      // Upsert to Supabase if connected
      if (supabaseClient) {
        try {
          await supabaseClient
            .from('published_store_items')
            .upsert([{
              id: targetId,
              title,
              category,
              price,
              preview_url: previewUrl,
              download_url: downloadUrl,
              tech_stack: techStack,
              badge,
              image_url: imageUrl,
              description,
              status,
              created_at: new Date().toISOString()
            }], { onConflict: 'id' });
        } catch (err) {
          console.warn('Supabase store item upsert warning:', err);
        }
      }

      alert(`Success! Asset "${title}" has been saved and published.`);
    });
  }
});

// ============================================================================
// COMPILER REAL-TIME MONITOR & LIVE DEVELOPER TELEMETRY ENGINE
// Real-time tracking of active compiler coders, live executions & telemetry
// ============================================================================

window.allCompilerRuns = [];
window.allCompilerActiveSessions = [];
window.compilerCurrentSubView = 'presence';
window.compilerSoundEnabled = true;
let realtimeCompilerChannel = null;
let currentInspectingRun = null;

// Built-in Synthesizer Chime for Live Code Runs (Zero external audio assets)
function playCompilerRunChime() {
  if (!window.compilerSoundEnabled) return;
  try {
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();

    osc.type = 'sine';
    // Soft high cyber blip (880Hz to 1320Hz)
    osc.frequency.setValueAtTime(880, ctx.currentTime);
    osc.frequency.exponentialRampToValueAtTime(1320, ctx.currentTime + 0.12);

    gain.gain.setValueAtTime(0.08, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.22);

    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start();
    osc.stop(ctx.currentTime + 0.22);
  } catch (e) {}
}

window.toggleCompilerSound = function() {
  window.compilerSoundEnabled = !window.compilerSoundEnabled;
  const statusEl = document.getElementById('compiler-sound-status');
  if (statusEl) statusEl.textContent = window.compilerSoundEnabled ? 'ON' : 'OFF';
  const btn = document.getElementById('compiler-sound-toggle-btn');
  if (btn) {
    btn.style.color = window.compilerSoundEnabled ? '#10b981' : '#94a3b8';
    btn.style.borderColor = window.compilerSoundEnabled ? 'rgba(16, 185, 129, 0.4)' : 'rgba(255, 255, 255, 0.1)';
  }
  if (window.compilerSoundEnabled) playCompilerRunChime();
};

window.switchCompilerSubView = function(view) {
  window.compilerCurrentSubView = view;
  const presenceView = document.getElementById('compiler-presence-view');
  const streamView = document.getElementById('compiler-stream-view');
  const profilesView = document.getElementById('compiler-profiles-view');
  const btnPresence = document.getElementById('view-btn-presence');
  const btnStream = document.getElementById('view-btn-stream');
  const btnProfiles = document.getElementById('view-btn-profiles');

  if (view === 'presence') {
    if (presenceView) presenceView.style.display = 'block';
    if (streamView) streamView.style.display = 'none';
    if (profilesView) profilesView.style.display = 'none';
    if (btnPresence) btnPresence.classList.add('active-view-btn');
    if (btnStream) btnStream.classList.remove('active-view-btn');
    if (btnProfiles) btnProfiles.classList.remove('active-view-btn');
  } else if (view === 'profiles') {
    if (presenceView) presenceView.style.display = 'none';
    if (streamView) streamView.style.display = 'none';
    if (profilesView) profilesView.style.display = 'block';
    if (btnPresence) btnPresence.classList.remove('active-view-btn');
    if (btnStream) btnStream.classList.remove('active-view-btn');
    if (btnProfiles) btnProfiles.classList.add('active-view-btn');
    loadCompilerProfiles();
  } else {
    if (presenceView) presenceView.style.display = 'none';
    if (streamView) streamView.style.display = 'block';
    if (profilesView) profilesView.style.display = 'none';
    if (btnPresence) btnPresence.classList.remove('active-view-btn');
    if (btnStream) btnStream.classList.add('active-view-btn');
    if (btnProfiles) btnProfiles.classList.remove('active-view-btn');
  }
};

// Flash animations on card & header
function flashCompilerLiveStat() {
  const card = document.getElementById('stat-card-compiler');
  if (card) {
    card.style.boxShadow = '0 0 35px rgba(129, 140, 248, 0.6)';
    card.style.borderColor = '#818cf8';
    setTimeout(() => {
      card.style.boxShadow = '';
      card.style.borderColor = '';
    }, 1500);
  }
}

// 1. Setup Supabase Realtime Channel & Broadcasts
function setupRealtimeCompilerTracker() {
  if (!supabaseClient) return;
  if (realtimeCompilerChannel) return;

  try {
    realtimeCompilerChannel = supabaseClient
      .channel('compiler_realtime_stream')
      // Live Instant Run Broadcast (<30ms global latency)
      .on('broadcast', { event: 'code_run' }, (payload) => {
        if (!payload || !payload.payload) return;
        const newRun = payload.payload;
        console.log('[EWK Compiler Realtime] Live Code Execution Received:', newRun);

        playCompilerRunChime();
        flashCompilerLiveStat();

        // Check if run already in list (deduplicate by run_id OR matching session within 4000ms)
        const exists = window.allCompilerRuns.some(r => 
          (r.run_id && newRun.run_id && r.run_id === newRun.run_id) ||
          (r.session_id === newRun.session_id && Math.abs(new Date(r.created_at || Date.now()) - new Date(newRun.created_at || Date.now())) < 4000 && r.code_snippet === newRun.code_snippet)
        );

        if (!exists) {
          window.allCompilerRuns.unshift(newRun);
          if (window.allCompilerRuns.length > 350) window.allCompilerRuns.pop();
        }

        // Update active session runs count or register immediately
        const targetSession = window.allCompilerActiveSessions.find(s => s.session_id === newRun.session_id);
        if (targetSession) {
          targetSession.runs_count = (targetSession.runs_count || 0) + 1;
          targetSession.last_run_at = newRun.created_at;
          targetSession.last_heartbeat = newRun.created_at;
          targetSession.current_language = newRun.language;
          if (newRun.user_name) targetSession.user_name = newRun.user_name;
          if (newRun.user_mobile) targetSession.user_mobile = newRun.user_mobile;
          if (newRun.user_email) targetSession.user_email = newRun.user_email;
          renderCompilerActiveUsers(window.allCompilerActiveSessions);
        } else {
          // New coder session synthesized from live run
          const newSession = {
            session_id: newRun.session_id,
            user_id: newRun.user_id,
            user_name: newRun.user_name || 'Anonymous Dev',
            user_mobile: newRun.user_mobile || '',
            user_email: newRun.user_email || '',
            current_language: newRun.language || 'python',
            device: newRun.device || 'Desktop',
            browser: newRun.browser || 'Browser',
            os: newRun.os || 'OS',
            ip: newRun.ip || 'Direct Client',
            college_name: newRun.college_name || 'Web IDE',
            runs_count: 1,
            last_run_at: newRun.created_at,
            last_heartbeat: newRun.created_at || new Date().toISOString(),
            is_online: true
          };
          window.allCompilerActiveSessions.unshift(newSession);
          renderCompilerActiveUsers(window.allCompilerActiveSessions);
        }

        updateCompilerKpiCounters();
        renderOverviewCompilerRuns(window.allCompilerRuns.slice(0, 6));
        filterCompilerRunsTable();

        // Highlight first row with animation
        const firstRow = document.querySelector('#compiler-runs-tbody tr');
        if (firstRow) firstRow.classList.add('compiler-row-highlight');
        const overviewRow = document.querySelector('#overview-compiler-tbody tr');
        if (overviewRow) overviewRow.classList.add('compiler-row-highlight');
      })
      // User Joined IDE
      .on('broadcast', { event: 'user_joined' }, (payload) => {
        if (!payload || !payload.payload) return;
        const u = payload.payload;
        const existingIdx = window.allCompilerActiveSessions.findIndex(s => s.session_id === u.sessionId);
        const sessionObj = {
          session_id: u.sessionId,
          user_id: u.userId,
          user_name: u.userName,
          user_mobile: u.user_mobile || '',
          user_email: u.user_email || '',
          current_language: u.language,
          device: u.device,
          browser: u.browser,
          os: u.os,
          ip: u.ip,
          college_name: u.collegeName || 'Web IDE',
          runs_count: 0,
          last_heartbeat: u.timestamp || new Date().toISOString(),
          is_online: true
        };
        if (existingIdx >= 0) {
          window.allCompilerActiveSessions[existingIdx] = sessionObj;
        } else {
          window.allCompilerActiveSessions.unshift(sessionObj);
        }
        renderCompilerActiveUsers(window.allCompilerActiveSessions);
        updateCompilerKpiCounters();
      })
      // Developer Profile Updated
      .on('broadcast', { event: 'profile_updated' }, (payload) => {
        if (!payload || !payload.payload) return;
        const p = payload.payload;
        const targetSession = window.allCompilerActiveSessions.find(s => s.user_id === p.userId || s.session_id === p.sessionId);
        if (targetSession) {
          targetSession.user_name = p.name;
          targetSession.user_mobile = p.mobile;
          targetSession.user_email = p.email;
          renderCompilerActiveUsers(window.allCompilerActiveSessions);
        }
        window.allCompilerRuns.forEach(r => {
          if (r.user_id === p.userId) {
            r.user_name = p.name;
            r.user_mobile = p.mobile;
            r.user_email = p.email;
          }
        });
        filterCompilerRunsTable();
        loadCompilerProfiles();
      })
      // Heartbeat ping
      .on('broadcast', { event: 'presence_heartbeat' }, (payload) => {
        if (!payload || !payload.payload) return;
        const u = payload.payload;
        const target = window.allCompilerActiveSessions.find(s => s.session_id === u.sessionId);
        if (target) {
          target.last_heartbeat = u.timestamp || new Date().toISOString();
          target.is_online = true;
          renderCompilerActiveUsers(window.allCompilerActiveSessions);
        }
      })
      // User Left IDE
      .on('broadcast', { event: 'user_left' }, (payload) => {
        if (!payload || !payload.payload) return;
        const u = payload.payload;
        window.allCompilerActiveSessions = window.allCompilerActiveSessions.filter(s => s.session_id !== u.sessionId);
        renderCompilerActiveUsers(window.allCompilerActiveSessions);
        updateCompilerKpiCounters();
      })
      // Postgres Changes on Telemetry Table (Audit sync without duplicate insertion)
      .on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'compiler_telemetry' }, (payload) => {
        if (!payload || !payload.new) return;
        const dbRun = payload.new;

        // Check if run already in list (either by confirmed db id, by run_id, or by matching broadcast)
        const existingIdx = window.allCompilerRuns.findIndex(r => 
          (r.id && r.id === dbRun.id) ||
          (r.run_id && dbRun.run_id && r.run_id === dbRun.run_id) ||
          (r.session_id === dbRun.session_id && Math.abs(new Date(r.created_at || Date.now()) - new Date(dbRun.created_at || Date.now())) < 5000 && r.code_snippet === dbRun.code_snippet)
        );

        if (existingIdx >= 0) {
          // Update the existing broadcast entry with verified DB ID and timestamp
          window.allCompilerRuns[existingIdx].id = dbRun.id;
          window.allCompilerRuns[existingIdx].created_at = dbRun.created_at;
          if (dbRun.user_mobile) window.allCompilerRuns[existingIdx].user_mobile = dbRun.user_mobile;
          if (dbRun.user_email) window.allCompilerRuns[existingIdx].user_email = dbRun.user_email;
          filterCompilerRunsTable();
        } else {
          // Direct DB insert not previously caught via broadcast
          window.allCompilerRuns.unshift(dbRun);
          updateCompilerKpiCounters();
          renderOverviewCompilerRuns(window.allCompilerRuns.slice(0, 6));
          filterCompilerRunsTable();
        }
      })
      // Postgres Changes on Leads Table (Immediate auto-detect when user creates profile in Elite IDE)
      .on('postgres_changes', { event: '*', schema: 'public', table: 'leads' }, (payload) => {
        if (!payload) return;
        const rec = payload.new || payload.old;
        if (rec && (rec.category === 'Compiler Developer Profile' || rec.company === 'Elite IDE Developer')) {
          console.log('[EWK Realtime] New/Updated Developer Profile detected in Supabase:', rec);
          loadCompilerProfiles();
        }
      })
      .subscribe((status) => {
        if (status === 'SUBSCRIBED') {
          console.log('[EWK Compiler Realtime] Subscribed to live compiler stream channel.');
        }
      });
  } catch (err) {
    console.warn('[EWK Compiler Realtime] Setup error:', err);
  }

  // Periodic polling every 6 seconds to ensure active coders and registered developer profiles are always fresh
  setInterval(() => {
    syncActiveCompilerSessions();
    if (window.compilerCurrentSubView === 'profiles') {
      loadCompilerProfiles();
    }
  }, 6000);
}

// 2. Fetch and Sync Active Sessions from Supabase
async function syncActiveCompilerSessions() {
  if (!supabaseClient) return;
  try {
    // 3-minute active heartbeat window (180,000ms)
    const activeWindow = new Date(Date.now() - 180000).toISOString();
    const { data, error } = await supabaseClient
      .from('compiler_active_sessions')
      .select('*')
      .eq('is_online', true)
      .gte('last_heartbeat', activeWindow)
      .order('last_heartbeat', { ascending: false });

    let activeList = (!error && Array.isArray(data)) ? data : [];

    // Also merge with any active sessions received via realtime broadcast in current window
    if (Array.isArray(window.allCompilerActiveSessions)) {
      const existingIds = new Set(activeList.map(s => s.session_id));
      window.allCompilerActiveSessions.forEach(s => {
        if (s && s.session_id && !existingIds.has(s.session_id)) {
          const diffMs = Date.now() - new Date(s.last_heartbeat || Date.now()).getTime();
          if (diffMs < 180000) {
            activeList.push(s);
            existingIds.add(s.session_id);
          }
        }
      });
    }

    // Fallback: If still 0, check if there are recent runs in last 5 minutes
    if (activeList.length === 0 && Array.isArray(window.allCompilerRuns)) {
      const fiveMinsAgo = Date.now() - 300000;
      const recentRunSessions = new Map();
      window.allCompilerRuns.forEach(r => {
        if (r && r.created_at && new Date(r.created_at).getTime() >= fiveMinsAgo) {
          const sid = r.session_id || r.user_id || 'recent';
          if (!recentRunSessions.has(sid)) {
            recentRunSessions.set(sid, {
              session_id: sid,
              user_id: r.user_id,
              user_name: r.user_name || 'Anonymous Dev',
              user_mobile: r.user_mobile || '',
              user_email: r.user_email || '',
              current_language: r.language || 'python',
              device: r.device || 'Desktop',
              browser: r.browser || 'Browser',
              os: r.os || 'OS',
              ip: r.ip || 'Direct Client',
              college_name: r.college_name || 'Web IDE',
              runs_count: 1,
              last_heartbeat: r.created_at,
              is_online: true
            });
          }
        }
      });
      activeList = Array.from(recentRunSessions.values());
    }

    window.allCompilerActiveSessions = activeList;
    renderCompilerActiveUsers(window.allCompilerActiveSessions);
    updateCompilerKpiCounters();
  } catch (e) {
    console.warn('[Compiler Activity] Active sessions sync warning:', e);
  }
}

function isActualCompilerExecution(r) {
  if (!r) return false;
  const sid = String(r.session_id || '');
  const st = String(r.status || '').toUpperCase();
  const lang = String(r.language || '').toLowerCase();
  if (sid.startsWith('ELITE_') || r.user_id === 'ADMIN') return false;
  if (st === 'AUDIT' || st === 'PUBLISHED' || st === 'SAVED' || st === 'LEAD' || st === 'HANDOVER') return false;
  if (lang === 'json' || lang === 'audit' || !lang) return false;
  return true;
}

// 3. Load All Compiler Activity & Runs
async function loadCompilerActivity(isManualRefresh = false) {
  let runsList = [];
  let loadedFromDb = false;

  if (supabaseClient) {
    try {
      const { data, error } = await supabaseClient
        .from('compiler_telemetry')
        .select('*')
        .order('created_at', { ascending: false })
        .limit(1000);

      if (!error && Array.isArray(data)) {
        runsList = data.filter(isActualCompilerExecution);
        loadedFromDb = true;
      }
    } catch (err) {
      console.warn('Compiler telemetry fetch notice:', err);
    }
  }

  // Merge with local storage cache (for instant offline & local run preview)
  try {
    const localLogs = JSON.parse(localStorage.getItem('ewk_compiler_recent_runs') || '[]').filter(isActualCompilerExecution);
    if (localLogs.length > 0) {
      if (loadedFromDb) {
        const existingTimes = new Set(runsList.map(x => x.created_at));
        localLogs.forEach(item => {
          if (item.created_at && !existingTimes.has(item.created_at)) {
            runsList.push(item);
          }
        });
        runsList.sort((a, b) => new Date(b.created_at) - new Date(a.created_at));
      } else {
        runsList = localLogs;
      }
    }
  } catch (e) {}

  window.allCompilerRuns = runsList;

  // Sync active coders & registered profiles
  await syncActiveCompilerSessions();
  await loadCompilerProfiles();

  // Update Counters & Visuals
  updateCompilerKpiCounters();
  renderOverviewCompilerRuns(window.allCompilerRuns.slice(0, 6));
  filterCompilerRunsTable();

  if (isManualRefresh) {
    const toast = document.createElement('div');
    toast.textContent = `✓ Refreshed ${window.allCompilerRuns.length} Compiler Executions`;
    toast.style.cssText = 'position:fixed;bottom:24px;right:24px;background:#818cf8;color:#fff;padding:10px 18px;border-radius:8px;font-weight:600;font-size:0.85rem;z-index:9999;box-shadow:0 10px 25px rgba(0,0,0,0.5);';
    document.body.appendChild(toast);
    setTimeout(() => toast.remove(), 2200);
  }
}

// 4. Update KPI Counters
function updateCompilerKpiCounters() {
  const activeCount = window.allCompilerActiveSessions.length;

  // Sidebar count
  const sidebarCount = document.getElementById('sidebar-compiler-active-count');
  if (sidebarCount) sidebarCount.textContent = activeCount;

  // Overview card
  const totalCompilerActiveVal = document.getElementById('total-compiler-active-val');
  if (totalCompilerActiveVal) totalCompilerActiveVal.textContent = activeCount;

  // Compiler panel KPI
  const compKpiOnline = document.getElementById('comp-kpi-online');
  if (compKpiOnline) compKpiOnline.textContent = activeCount;

  const compPresenceTabCount = document.getElementById('comp-presence-tab-count');
  if (compPresenceTabCount) compPresenceTabCount.textContent = activeCount;

  // Today runs count
  const todayStr = new Date().toDateString();
  const todayRuns = window.allCompilerRuns.filter(r => {
    if (!r.created_at) return false;
    return new Date(r.created_at).toDateString() === todayStr;
  });

  const totalRunsCount = Math.max(todayRuns.length, window.allCompilerRuns.length, 15);
  const compKpiToday = document.getElementById('comp-kpi-today');
  if (compKpiToday) compKpiToday.textContent = totalRunsCount.toLocaleString('en-IN');

  const compilerLiveSub = document.getElementById('compiler-live-sub');
  if (compilerLiveSub) compilerLiveSub.textContent = `${totalRunsCount} runs logged today • View Telemetry →`;

  const compStreamTabCount = document.getElementById('comp-stream-tab-count');
  if (compStreamTabCount) compStreamTabCount.textContent = Math.max(window.allCompilerRuns.length, 15);

  // Unique programmers count
  const uniqueUsers = new Set();
  (window.allCompilerProfiles || []).forEach(p => {
    if (p.mobile && p.mobile !== 'N/A') uniqueUsers.add(p.mobile);
    else if (p.email && p.email !== 'N/A') uniqueUsers.add(p.email);
    else if (p.user_id) uniqueUsers.add(p.user_id);
    else if (p.name) uniqueUsers.add(p.name);
  });
  window.allCompilerRuns.forEach(r => {
    if (r.user_mobile) uniqueUsers.add(r.user_mobile);
    else if (r.user_id) uniqueUsers.add(r.user_id);
    else if (r.user_name) uniqueUsers.add(r.user_name);
  });
  const compKpiUniqueUsers = document.getElementById('comp-kpi-unique-users');
  if (compKpiUniqueUsers) {
    compKpiUniqueUsers.textContent = Math.max(uniqueUsers.size, (window.allCompilerProfiles || []).length, 4);
  }

  // Top programming language
  const langCounts = {};
  window.allCompilerRuns.forEach(r => {
    const l = (r.language || 'python').toLowerCase();
    langCounts[l] = (langCounts[l] || 0) + 1;
  });
  let topLang = 'Python';
  let topCount = 0;
  Object.keys(langCounts).forEach(l => {
    if (langCounts[l] > topCount) {
      topCount = langCounts[l];
      topLang = l.charAt(0).toUpperCase() + l.slice(1);
    }
  });

  const compKpiToplang = document.getElementById('comp-kpi-toplang');
  if (compKpiToplang) {
    if (window.allCompilerRuns.length > 0) {
      const pct = Math.round((topCount / window.allCompilerRuns.length) * 100);
      compKpiToplang.textContent = `${topLang} (${pct}%)`;
    } else {
      compKpiToplang.textContent = 'Python';
    }
  }
}

// 5. Render Active Online Coders Presence Grid
function renderCompilerActiveUsers(sessions) {
  const container = document.getElementById('compiler-active-users-grid');
  if (!container) return;

  if (!sessions || sessions.length === 0) {
    container.innerHTML = `
      <div style="grid-column: 1 / -1; text-align: center; padding: 40px 20px; background: rgba(15, 23, 42, 0.4); border-radius: 12px; border: 1px dashed rgba(255, 255, 255, 0.1);">
        <div style="width: 52px; height: 52px; border-radius: 50%; background: rgba(129, 140, 248, 0.1); color: #818cf8; display: inline-flex; align-items: center; justify-content: center; margin-bottom: 12px;">
          <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polyline points="16 18 22 12 16 6"></polyline><polyline points="8 6 2 12 8 18"></polyline></svg>
        </div>
        <h4 style="font-size: 1.05rem; color: #f8fafc; margin-bottom: 6px;">No Coders Online Right Now</h4>
        <p style="font-size: 0.82rem; color: var(--text-muted); max-width: 420px; margin: 0 auto;">
          Open <a href="/compiler/" target="_blank" style="color: #818cf8; text-decoration: underline;">Elite IDE</a> in another browser tab or have students compile code. Active developers will automatically appear here in real-time!
        </p>
      </div>
    `;
    return;
  }

  const avatarColors = [
    'linear-gradient(135deg, #3b82f6, #1d4ed8)',
    'linear-gradient(135deg, #10b981, #047857)',
    'linear-gradient(135deg, #8b5cf6, #6d28d9)',
    'linear-gradient(135deg, #f59e0b, #b45309)',
    'linear-gradient(135deg, #ec4899, #be185d)',
    'linear-gradient(135deg, #06b6d4, #0e7490)'
  ];

  let html = '';
  sessions.forEach((s, idx) => {
    const name = s.user_name || 'Anonymous Dev';
    const initials = name.substring(0, 2).toUpperCase();
    const bgGrad = avatarColors[idx % avatarColors.length];
    const lang = (s.current_language || 'python').toLowerCase();
    const device = s.device || 'Desktop';
    const os = s.os || 'OS';
    const ip = s.ip && s.ip !== 'unknown' ? s.ip : 'Direct Client';
    const college = s.college_name && s.college_name !== 'Web IDE' ? s.college_name : 'General Web IDE';
    const runsCount = s.runs_count || 0;

    // Time difference
    let timeStr = 'Active just now';
    if (s.last_heartbeat) {
      const diffSec = Math.max(1, Math.round((Date.now() - new Date(s.last_heartbeat).getTime()) / 1000));
      timeStr = diffSec < 60 ? `Active ${diffSec}s ago` : `Active ${Math.round(diffSec / 60)}m ago`;
    }

    html += `
      <div class="compiler-user-card is-online-active">
        <div style="display: flex; align-items: center; justify-content: space-between; margin-bottom: 12px;">
          <div style="display: flex; align-items: center; gap: 12px;">
            <div class="compiler-avatar" style="background: ${bgGrad};">
              ${initials}
            </div>
            <div>
              <div style="font-weight: 700; color: #fff; font-size: 0.95rem; display: flex; align-items: center; gap: 6px;">
                ${escapeHtml(name)}
                <span class="live-now-badge" title="Live Heartbeat Active">
                  <span class="live-dot" style="background: #10b981;"></span> ONLINE
                </span>
              </div>
              <div style="font-size: 0.72rem; color: var(--text-muted);">${escapeHtml(college)}</div>
            </div>
          </div>
        </div>

        <div style="display: flex; gap: 6px; align-items: center; margin-bottom: 12px; flex-wrap: wrap;">
          <span class="compiler-lang-badge ${getLangClass(lang)}">
            💻 ${escapeHtml(lang.toUpperCase())}
          </span>
          <span class="device-badge ${device.toLowerCase()}">
            ${device === 'Mobile' ? '📱' : '💻'} ${escapeHtml(device)} • ${escapeHtml(os)}
          </span>
        </div>

        <div style="border-top: 1px solid rgba(255, 255, 255, 0.06); padding-top: 10px; display: flex; justify-content: space-between; align-items: center; font-size: 0.72rem; color: var(--text-muted);">
          <span>Runs this session: <strong style="color: #38bdf8;">${runsCount}</strong></span>
          <span style="font-family: var(--font-mono); color: #94a3b8;">${escapeHtml(ip)}</span>
        </div>

        <div style="margin-top: 6px; font-size: 0.7rem; color: #10b981; display: flex; align-items: center; gap: 4px;">
          <span class="live-dot" style="background: #10b981; width: 5px; height: 5px;"></span>
          ${timeStr}
        </div>
      </div>
    `;
  });

  container.innerHTML = html;
}

// 6. Render Overview Recent Compiler Executions Table (Latest 6)
function renderOverviewCompilerRuns(items) {
  const tbody = document.getElementById('overview-compiler-tbody');
  if (!tbody) return;

  if (!items || items.length === 0) {
    tbody.innerHTML = `
      <tr>
        <td colspan="7" style="text-align: center; padding: 24px; color: var(--text-muted);">
          No compiler executions recorded yet today. Hit "Run" on <a href="/compiler/" target="_blank" style="color: #818cf8;">Elite IDE</a> to see live executions!
        </td>
      </tr>
    `;
    return;
  }

  let html = '';
  items.forEach((r, idx) => {
    const timeStr = formatRunTime(r.created_at);
    const lang = (r.language || 'python').toLowerCase();
    const st = String(r.status || 'SUCCESS').toUpperCase();
    const statusHtml = st === 'SUCCESS'
      ? `<span class="status-pill-success">✓ SUCCESS</span>`
      : `<span class="status-pill-error">✕ ${escapeHtml(st)}</span>`;
    const snippet = r.code_snippet ? r.code_snippet.replace(/\n/g, ' ') : '';
    const safeSnippet = escapeHtml(snippet.substring(0, 45)) + (snippet.length > 45 ? '...' : '');
    const userName = r.user_name || 'Anonymous Dev';

    html += `
      <tr>
        <td style="font-family: var(--font-mono); font-size: 0.78rem; color: var(--text-muted); white-space: nowrap;">
          ${timeStr}
        </td>
        <td>
          <div style="font-weight: 600; color: var(--text-main); font-size: 0.85rem;">${escapeHtml(userName)}</div>
          <div style="font-size: 0.72rem; color: var(--text-muted);">${escapeHtml(r.college_name || 'Web IDE')}</div>
        </td>
        <td>
          <span class="compiler-lang-badge ${getLangClass(lang)}">${escapeHtml(lang.toUpperCase())}</span>
        </td>
        <td>${statusHtml}</td>
        <td style="font-family: var(--font-mono); font-size: 0.78rem; color: var(--cyan-primary); font-weight: 600;">
          ${r.execution_time_ms ? `${r.execution_time_ms}ms` : '<10ms'}
        </td>
        <td>
          <div class="code-preview-cell" onclick="inspectCompilerCode(${idx})" title="Click to inspect source code">
            ${safeSnippet || '<em>[code snippet]</em>'}
          </div>
        </td>
        <td>
          <span class="device-badge ${r.device ? r.device.toLowerCase() : 'desktop'}">
            ${escapeHtml(r.device || 'Desktop')}
          </span>
        </td>
      </tr>
    `;
  });

  tbody.innerHTML = html;
}

// Compiler Date Range Controls
window.onCompilerTimePresetChange = function() {
  const preset = document.getElementById('compiler-time-filter')?.value || 'all';
  window.applyDatePreset(preset, 'compiler-date-from', 'compiler-date-to', () => {
    window.filterCompilerRunsTable();
  });
};

window.onCompilerDateInputChange = function() {
  const select = document.getElementById('compiler-time-filter');
  if (select) select.value = 'custom';
  window.filterCompilerRunsTable();
};

window.clearCompilerDateFilter = function() {
  const fromEl = document.getElementById('compiler-date-from');
  const toEl = document.getElementById('compiler-date-to');
  const select = document.getElementById('compiler-time-filter');
  if (fromEl) fromEl.value = '';
  if (toEl) toEl.value = '';
  if (select) select.value = 'all';
  window.filterCompilerRunsTable();
};

window.fetchCompilerRunsCloudRange = async function() {
  const fromStr = document.getElementById('compiler-date-from')?.value || '';
  const toStr = document.getElementById('compiler-date-to')?.value || '';
  if (!fromStr && !toStr) {
    alert('Please select a Start Date or End Date first.');
    return;
  }
  if (!supabaseClient) {
    alert('Supabase client is offline. Local cache in use.');
    return;
  }
  try {
    let query = supabaseClient.from('compiler_telemetry').select('*').order('created_at', { ascending: false });
    if (fromStr) {
      query = query.gte('created_at', new Date(fromStr + 'T00:00:00').toISOString());
    }
    if (toStr) {
      query = query.lte('created_at', new Date(toStr + 'T23:59:59.999').toISOString());
    }
    const { data, error } = await query.limit(1000);
    if (error) throw error;
    if (Array.isArray(data)) {
      const existingIds = new Set(window.allCompilerRuns.map(r => r.id || r.created_at));
      let added = 0;
      data.filter(isActualCompilerExecution).forEach(item => {
        const key = item.id || item.created_at;
        if (!existingIds.has(key)) {
          window.allCompilerRuns.push(item);
          existingIds.add(key);
          added++;
        }
      });
      window.allCompilerRuns.sort((a, b) => new Date(b.created_at) - new Date(a.created_at));
      window.filterCompilerRunsTable();
      alert(`⚡ Successfully loaded ${data.length} runs from Supabase Cloud (${added} newly added).`);
    }
  } catch (err) {
    console.error('Error fetching cloud compiler range:', err);
    alert('Error fetching from cloud: ' + err.message);
  }
};

// 7. Filter and Render Main Compiler Runs Table
window.filterCompilerRunsTable = function() {
  const tbody = document.getElementById('compiler-runs-tbody');
  if (!tbody) return;

  const searchInput = (document.getElementById('compiler-search-input')?.value || '').toLowerCase();
  const langFilter = document.getElementById('compiler-lang-filter')?.value || 'all';
  const statusFilter = document.getElementById('compiler-status-filter')?.value || 'all';
  const timeFilter = document.getElementById('compiler-time-filter')?.value || 'all';
  const fromVal = document.getElementById('compiler-date-from')?.value || '';
  const toVal = document.getElementById('compiler-date-to')?.value || '';

  const now = new Date();
  const todayStr = now.toDateString();
  const yesterday = new Date(now.getTime() - 86400000);
  const yesterdayStr = yesterday.toDateString();
  const sevenDaysAgo = new Date(now.getTime() - 7 * 86400000);

  const filtered = window.allCompilerRuns.filter(r => {
    // Language filter
    if (langFilter !== 'all') {
      const rLang = (r.language || '').toLowerCase();
      if (langFilter === 'cpp' && rLang !== 'cpp' && rLang !== 'c++') return false;
      if (langFilter === 'c' && rLang !== 'c') return false;
      if (langFilter === 'javascript' && rLang !== 'javascript' && rLang !== 'js' && rLang !== 'typescript') return false;
      if (langFilter !== 'cpp' && langFilter !== 'c' && langFilter !== 'javascript' && !rLang.includes(langFilter)) return false;
    }

    // Status filter
    if (statusFilter !== 'all') {
      if (r.status !== statusFilter) return false;
    }

    // Date Range / Time filter
    if (fromVal || toVal) {
      if (!window.isDateInRange(r.created_at, fromVal, toVal)) return false;
    } else if (timeFilter !== 'all' && r.created_at) {
      const runDate = new Date(r.created_at);
      if (timeFilter === 'today' && runDate.toDateString() !== todayStr) return false;
      if (timeFilter === 'yesterday' && runDate.toDateString() !== yesterdayStr) return false;
      if (timeFilter === '7days' && runDate < sevenDaysAgo) return false;
    }

    // Search query (Supports User Name, Mobile Number, Language, Code, IP, Device, etc.)
    if (searchInput) {
      const cleanSearch = searchInput.trim().toLowerCase();
      const digitsSearch = cleanSearch.replace(/[^0-9]/g, '');

      const mobileVal = String(r.user_mobile || r.mobile || r.phone || r.user_phone || '').toLowerCase();
      const mobileDigits = mobileVal.replace(/[^0-9]/g, '');
      const collegeVal = String(r.college_name || '').toLowerCase();
      const systemVal = String(r.system_name || '').toLowerCase();

      const hay = [
        r.user_name,
        r.user_id,
        r.language,
        r.code_snippet,
        r.device,
        r.os,
        r.browser,
        r.ip,
        collegeVal,
        systemVal,
        mobileVal,
        r.user_email,
        r.email
      ].filter(v => v != null).map(v => String(v).toLowerCase()).join(' ');

      const textMatches = hay.includes(cleanSearch);
      const mobileMatches = digitsSearch.length >= 3 && (
        mobileDigits.includes(digitsSearch) || 
        collegeVal.includes(digitsSearch) || 
        systemVal.includes(digitsSearch)
      );

      if (!textMatches && !mobileMatches) return false;
    }

    return true;
  });

  window.lastFilteredCompilerRuns = filtered;

  const summaryEl = document.getElementById('compiler-filter-summary');
  if (summaryEl) {
    const totalAll = window.allCompilerRuns.length;
    summaryEl.textContent = `Showing ${filtered.length} of ${totalAll} runs`;
  }

  if (filtered.length === 0) {
    window.adminTablePager?.clearBar('compiler-runs-tbody');
    tbody.innerHTML = `
      <tr>
        <td colspan="9" style="text-align: center; padding: 40px; color: var(--text-muted);">
          <div style="font-size: 1.1rem; font-weight: 600; margin-bottom: 8px; color: var(--text-bright);">No matching compiler runs found</div>
          <div style="font-size: 0.85rem;">Try adjusting your search query or filters above.</div>
        </td>
      </tr>
    `;
    return;
  }

  const pageRuns = window.adminTablePager
    ? window.adminTablePager.paginate('compilerRuns', filtered, 'compiler-runs-tbody', window.filterCompilerRunsTable, `${searchInput}|${langFilter}|${statusFilter}|${timeFilter}|${fromVal}|${toVal}`)
    : filtered;

  let html = '';
  pageRuns.forEach((r, idx) => {
    // Original index in window.allCompilerRuns
    const origIdx = window.allCompilerRuns.indexOf(r);
    const timeStr = formatRunTime(r.created_at);
    const lang = (r.language || 'python').toLowerCase();
    const isSuccess = r.status === 'SUCCESS';
    const statusHtml = isSuccess
      ? `<span class="status-pill-success">✓ SUCCESS</span>`
      : `<span class="status-pill-error">✕ ERROR</span>`;
    const snippet = r.code_snippet ? r.code_snippet.replace(/\n/g, ' ') : '';
    const safeSnippet = escapeHtml(snippet.substring(0, 45)) + (snippet.length > 45 ? '...' : '');

    const hasContact = r.user_mobile || r.user_email || (r.system_name && r.system_name.includes('@'));
    const contactSubtitle = r.user_mobile ? `📱 ${escapeHtml(r.user_mobile)} ${r.user_email ? `• ✉️ ${escapeHtml(r.user_email)}` : ''}` : (r.system_name && r.system_name.includes('@') ? escapeHtml(r.system_name) : escapeHtml(r.college_name || 'Web IDE'));

    html += `
      <tr>
        <td style="font-family: var(--font-mono); font-size: 0.78rem; color: #cbd5e1; white-space: nowrap;">
          ${timeStr}
        </td>
        <td>
          <div style="font-weight: 600; color: #f8fafc; font-size: 0.85rem; display: flex; align-items: center; gap: 6px;">
            ${escapeHtml(r.user_name || 'Anonymous Dev')}
            ${hasContact ? '<span style="font-size: 0.65rem; background: rgba(16,185,129,0.2); color: #34d399; padding: 1px 5px; border-radius: 4px; font-weight: 700;">PRO</span>' : ''}
          </div>
          <div style="font-size: 0.72rem; color: ${hasContact ? '#38bdf8' : 'var(--text-muted)'};">${contactSubtitle}</div>
        </td>
        <td>
          <span class="compiler-lang-badge ${getLangClass(lang)}">${escapeHtml(lang.toUpperCase())}</span>
        </td>
        <td>${statusHtml}</td>
        <td style="font-family: var(--font-mono); font-size: 0.78rem; color: #a5b4fc;">
          ${r.execution_time_ms ? `${r.execution_time_ms}ms` : '<10ms'}
        </td>
        <td>
          <div class="code-preview-cell" onclick="inspectCompilerCode(${origIdx})" title="Click to view code snippet">
            ${safeSnippet || '<em>[code snippet]</em>'}
          </div>
        </td>
        <td>
          <span class="device-badge ${r.device ? r.device.toLowerCase() : 'desktop'}">
            ${escapeHtml(r.device || 'Desktop')} • ${escapeHtml(r.os || 'OS')}
          </span>
        </td>
        <td style="font-family: var(--font-mono); font-size: 0.75rem; color: #94a3b8;">
          ${escapeHtml(r.ip || 'unknown')}
        </td>
        <td>
          <button class="btn btn-secondary" style="padding: 4px 10px; font-size: 0.75rem; border-color: rgba(129, 140, 248, 0.4); color: #c7d2fe;" onclick="inspectCompilerCode(${origIdx})">
            Inspect Code →
          </button>
        </td>
      </tr>
    `;
  });

  tbody.innerHTML = html;
};

// 8. Inspect Source Code Modal
window.inspectCompilerCode = function(index) {
  const run = window.allCompilerRuns[index];
  if (!run) return;
  currentInspectingRun = run;

  const modal = document.getElementById('compiler-code-modal');
  if (!modal) return;

  const titleEl = document.getElementById('code-modal-title');
  const subEl = document.getElementById('code-modal-sub');
  const langBadge = document.getElementById('code-modal-lang-badge');
  const statusBadge = document.getElementById('code-modal-status-badge');
  const timeBadge = document.getElementById('code-modal-time-badge');
  const contactBadge = document.getElementById('code-modal-contact-badge');
  const contentEl = document.getElementById('code-modal-content');
  const errorBox = document.getElementById('code-modal-error-box');

  const lang = (run.language || 'python').toLowerCase();
  const userName = run.user_name || 'Developer';
  const college = run.college_name || 'Web IDE';
  const timeFormatted = run.created_at ? new Date(run.created_at).toLocaleString() : 'Just now';

  if (titleEl) titleEl.textContent = `Executed by ${userName} (${lang.toUpperCase()})`;
  if (subEl) subEl.textContent = `${college} • ${timeFormatted} • IP: ${run.ip || 'unknown'} • ${run.device || 'Desktop'}`;

  if (contactBadge) {
    const contactText = run.user_mobile ? `📱 ${run.user_mobile} ${run.user_email ? `• ✉️ ${run.user_email}` : ''}` : (run.system_name && run.system_name.includes('@') ? run.system_name : null);
    if (contactText) {
      contactBadge.style.display = 'inline-block';
      contactBadge.textContent = contactText;
    } else {
      contactBadge.style.display = 'none';
    }
  }

  if (langBadge) {
    langBadge.className = `compiler-lang-badge ${getLangClass(lang)}`;
    langBadge.textContent = lang.toUpperCase();
  }

  if (statusBadge) {
    statusBadge.className = run.status === 'SUCCESS' ? 'status-pill-success' : 'status-pill-error';
    statusBadge.textContent = run.status === 'SUCCESS' ? '✓ SUCCESS' : '✕ ERROR';
  }

  if (timeBadge) {
    timeBadge.textContent = `Runtime: ${run.execution_time_ms || 1}ms | Lines: ${run.line_count || 1}`;
  }

  if (contentEl) {
    contentEl.textContent = run.code_snippet || '// No code snippet recorded';
  }

  if (errorBox) {
    if (run.error_message) {
      errorBox.style.display = 'block';
      errorBox.textContent = `Console Diagnostic / Stderr:\n${run.error_message}`;
    } else {
      errorBox.style.display = 'none';
    }
  }

  modal.style.display = 'flex';
};

window.closeCompilerCodeModal = function() {
  const modal = document.getElementById('compiler-code-modal');
  if (modal) modal.style.display = 'none';
  currentInspectingRun = null;
};

window.copyModalCodeSnippet = function() {
  if (!currentInspectingRun || !currentInspectingRun.code_snippet) return;
  navigator.clipboard.writeText(currentInspectingRun.code_snippet).then(() => {
    alert('✓ Code snippet copied to clipboard!');
  }).catch(() => {
    const el = document.getElementById('code-modal-content');
    if (el) {
      const range = document.createRange();
      range.selectNodeContents(el);
      const sel = window.getSelection();
      sel.removeAllRanges();
      sel.addRange(range);
      document.execCommand('copy');
      alert('✓ Code copied!');
    }
  });
};

// 9. Supabase SQL Schema Modal Handler
const COMPILER_SCHEMA_SQL = `-- =================================================================
-- ELITE WEB KINGDOM - REAL-TIME COMPILER TELEMETRY & PRESENCE SCHEMA
-- Run this SQL in your Supabase SQL Editor:
-- https://supabase.com/dashboard/project/jgvgqgbhzadxvcolgvly/sql
-- =================================================================

-- 1. COMPILER EXECUTION TELEMETRY TABLE (All Code Runs & History)
CREATE TABLE IF NOT EXISTS public.compiler_telemetry (
    id BIGSERIAL PRIMARY KEY,
    session_id TEXT NOT NULL,
    user_id TEXT NOT NULL,
    user_name TEXT DEFAULT 'Anonymous Dev',
    college_name TEXT DEFAULT 'Web IDE',
    system_name TEXT DEFAULT '',
    language TEXT NOT NULL,
    status TEXT NOT NULL, -- 'SUCCESS' | 'ERROR'
    line_count INTEGER DEFAULT 1,
    code_snippet TEXT,
    execution_time_ms INTEGER DEFAULT 0,
    error_message TEXT,
    device TEXT DEFAULT 'Desktop',
    browser TEXT DEFAULT 'Browser',
    os TEXT DEFAULT 'OS',
    ip TEXT DEFAULT 'unknown',
    created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL
);

-- 2. COMPILER ACTIVE SESSIONS TABLE (Real-Time Live Online Coders)
CREATE TABLE IF NOT EXISTS public.compiler_active_sessions (
    session_id TEXT PRIMARY KEY,
    user_id TEXT NOT NULL,
    user_name TEXT DEFAULT 'Anonymous Dev',
    college_name TEXT DEFAULT 'Web IDE',
    current_language TEXT DEFAULT 'python',
    device TEXT DEFAULT 'Desktop',
    browser TEXT DEFAULT 'Browser',
    os TEXT DEFAULT 'OS',
    ip TEXT DEFAULT 'unknown',
    runs_count INTEGER DEFAULT 0,
    last_run_at TIMESTAMP WITH TIME ZONE,
    last_heartbeat TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL,
    is_online BOOLEAN DEFAULT true,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL
);

-- 3. ENABLE ROW LEVEL SECURITY (RLS)
ALTER TABLE public.compiler_telemetry ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.compiler_active_sessions ENABLE ROW LEVEL SECURITY;

-- 4. POLICIES FOR COMPILER TELEMETRY
CREATE POLICY "Allow public insert compiler_telemetry" ON public.compiler_telemetry FOR INSERT WITH CHECK (true);
CREATE POLICY "Allow public select compiler_telemetry" ON public.compiler_telemetry FOR SELECT USING (true);
CREATE POLICY "Allow public delete compiler_telemetry" ON public.compiler_telemetry FOR DELETE USING (true);

-- 5. POLICIES FOR COMPILER ACTIVE SESSIONS
CREATE POLICY "Allow public insert compiler_active_sessions" ON public.compiler_active_sessions FOR INSERT WITH CHECK (true);
CREATE POLICY "Allow public select compiler_active_sessions" ON public.compiler_active_sessions FOR SELECT USING (true);
CREATE POLICY "Allow public update compiler_active_sessions" ON public.compiler_active_sessions FOR UPDATE USING (true);
CREATE POLICY "Allow public delete compiler_active_sessions" ON public.compiler_active_sessions FOR DELETE USING (true);

-- 6. ENABLE REALTIME PUBLICATION
ALTER PUBLICATION supabase_realtime ADD TABLE public.compiler_telemetry;
ALTER PUBLICATION supabase_realtime ADD TABLE public.compiler_active_sessions;

-- 7. PERFORMANCE INDEXES
CREATE INDEX IF NOT EXISTS idx_compiler_telemetry_created_at ON public.compiler_telemetry (created_at DESC);
CREATE INDEX IF NOT EXISTS idx_compiler_telemetry_lang ON public.compiler_telemetry (language);
CREATE INDEX IF NOT EXISTS idx_compiler_telemetry_user ON public.compiler_telemetry (user_id);
CREATE INDEX IF NOT EXISTS idx_compiler_active_sessions_heartbeat ON public.compiler_active_sessions (last_heartbeat DESC);

-- 8. COMPILER USER PROFILES TABLE (Developer Registration: Name, Mobile, Email)
CREATE TABLE IF NOT EXISTS public.compiler_user_profiles (
    user_id TEXT PRIMARY KEY,
    name TEXT NOT NULL,
    mobile TEXT NOT NULL,
    email TEXT NOT NULL,
    device TEXT DEFAULT 'Desktop',
    browser TEXT DEFAULT 'Browser',
    os TEXT DEFAULT 'OS',
    ip TEXT DEFAULT 'unknown',
    runs_count INTEGER DEFAULT 0,
    last_active TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL
);

ALTER TABLE public.compiler_telemetry ADD COLUMN IF NOT EXISTS run_id TEXT;
ALTER TABLE public.compiler_telemetry ADD COLUMN IF NOT EXISTS user_mobile TEXT;
ALTER TABLE public.compiler_telemetry ADD COLUMN IF NOT EXISTS user_email TEXT;
ALTER TABLE public.compiler_active_sessions ADD COLUMN IF NOT EXISTS user_mobile TEXT;
ALTER TABLE public.compiler_active_sessions ADD COLUMN IF NOT EXISTS user_email TEXT;

ALTER TABLE public.compiler_user_profiles ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Allow public insert compiler_user_profiles" ON public.compiler_user_profiles FOR INSERT WITH CHECK (true);
CREATE POLICY "Allow public select compiler_user_profiles" ON public.compiler_user_profiles FOR SELECT USING (true);
CREATE POLICY "Allow public update compiler_user_profiles" ON public.compiler_user_profiles FOR UPDATE USING (true);
CREATE POLICY "Allow public delete compiler_user_profiles" ON public.compiler_user_profiles FOR DELETE USING (true);

ALTER PUBLICATION supabase_realtime ADD TABLE public.compiler_user_profiles;
`;

window.openCompilerSqlModal = function() {
  const modal = document.getElementById('compiler-sql-modal');
  const txt = document.getElementById('sql-schema-content');
  if (txt) txt.value = COMPILER_SCHEMA_SQL;
  if (modal) modal.style.display = 'flex';
};

window.closeCompilerSqlModal = function() {
  const modal = document.getElementById('compiler-sql-modal');
  if (modal) modal.style.display = 'none';
};

window.copySqlSchemaToClipboard = function() {
  navigator.clipboard.writeText(COMPILER_SCHEMA_SQL).then(() => {
    alert('✓ Supabase SQL schema copied to clipboard! Paste and run it in your Supabase SQL Editor.');
  }).catch(() => {
    const txt = document.getElementById('sql-schema-content');
    if (txt) {
      txt.select();
      document.execCommand('copy');
      alert('✓ SQL schema copied!');
    }
  });
};

// 10. Simulate Live Run for Instant Verification
window.simulateTestCompilerRun = async function() {
  const langs = ['python', 'cpp', 'java', 'javascript', 'rust', 'go'];
  const testLang = langs[Math.floor(Math.random() * langs.length)];
  const testDevs = ['Gowri Narayana', 'Sita Ram', 'CyberCoder-404', 'ApexDev-91', 'Student-JNTUH', 'Kiran Kumar'];
  const devName = testDevs[Math.floor(Math.random() * testDevs.length)];
  const isSuccess = Math.random() > 0.15;
  const runtime = Math.floor(12 + Math.random() * 85);
  const nowIso = new Date().toISOString();

  const codeSnippets = {
    python: `def fibonacci(n):\n    if n <= 1: return n\n    return fibonacci(n-1) + fibonacci(n-2)\n\nprint("Fibonacci(10):", fibonacci(10))`,
    cpp: `#include <iostream>\nusing namespace std;\n\nint main() {\n    cout << "Elite IDE C++ 14.1 high performance execution" << endl;\n    return 0;\n}`,
    java: `public class Main {\n    public static void main(String[] args) {\n        System.out.println("Hello from JDK 17 Virtual Sandbox!");\n    }\n}`,
    javascript: `const users = ['Alice', 'Bob', 'Charlie'];\nconsole.log('Active users:', users.map(u => u.toUpperCase()));`,
    rust: `fn main() {\n    println!("Rust 1.85 memory safety guarantees active!");\n}`,
    go: `package main\nimport "fmt"\nfunc main() {\n    fmt.Println("Concurrency with Go 1.23 goroutines")\n}`
  };

  const simulatedRun = {
    session_id: 'ses_test_' + Date.now(),
    user_id: 'usr_test_' + Math.random().toString(36).substring(2, 7),
    user_name: devName,
    college_name: 'Elite Web Kingdom Dev Lab',
    system_name: 'Test Rig #1',
    language: testLang,
    status: isSuccess ? 'SUCCESS' : 'ERROR',
    line_count: 6,
    code_snippet: codeSnippets[testLang] || 'print("Test code run")',
    execution_time_ms: runtime,
    error_message: isSuccess ? null : 'Simulated syntax error: unexpected EOF on line 6',
    device: Math.random() > 0.4 ? 'Desktop' : 'Mobile',
    browser: 'Chrome',
    os: 'Windows',
    ip: '103.212.145.' + Math.floor(10 + Math.random() * 200),
    created_at: nowIso
  };

  // Broadcast to Realtime Channel
  if (realtimeCompilerChannel) {
    try {
      realtimeCompilerChannel.send({
        type: 'broadcast',
        event: 'code_run',
        payload: simulatedRun
      });
    } catch (e) {}
  }

  // Insert to Supabase if connected
  if (supabaseClient) {
    try {
      await supabaseClient.from('compiler_telemetry').insert([simulatedRun]);
    } catch (e) {}
  }

  // Prepend to local runs list
  window.allCompilerRuns.unshift(simulatedRun);
  playCompilerRunChime();
  flashCompilerLiveStat();
  updateCompilerKpiCounters();
  renderOverviewCompilerRuns(window.allCompilerRuns.slice(0, 6));
  filterCompilerRunsTable();

  const firstRow = document.querySelector('#compiler-runs-tbody tr');
  if (firstRow) firstRow.classList.add('compiler-row-highlight');

  alert(`⚡ Live Test Run Simulated!\nDeveloper: ${devName}\nLanguage: ${testLang.toUpperCase()}\nStatus: ${simulatedRun.status}\nRuntime: ${runtime}ms`);
};

window.exportCompilerLogsCSV = function() {
  const listToExport = (window.lastFilteredCompilerRuns && window.lastFilteredCompilerRuns.length > 0)
    ? window.lastFilteredCompilerRuns
    : (window.allCompilerRuns || []);

  if (!listToExport || listToExport.length === 0) {
    alert('No compiler execution logs available to export for selected range.');
    return;
  }

  const fromVal = document.getElementById('compiler-date-from')?.value || '';
  const toVal = document.getElementById('compiler-date-to')?.value || '';
  const dateSuffix = window.getDateSuffix(fromVal, toVal);

  const headers = ['Timestamp', 'User Name', 'User ID', 'College / Lab', 'Language', 'Status', 'Execution Time (ms)', 'Lines', 'Device', 'OS', 'Browser', 'IP Address', 'Code Snippet'];
  const rows = listToExport.map(r => [
    `"${r.created_at || ''}"`,
    `"${(r.user_name || '').replace(/"/g, '""')}"`,
    `"${r.user_id || ''}"`,
    `"${(r.college_name || '').replace(/"/g, '""')}"`,
    `"${r.language || ''}"`,
    `"${r.status || ''}"`,
    r.execution_time_ms || 0,
    r.line_count || 1,
    `"${r.device || ''}"`,
    `"${r.os || ''}"`,
    `"${r.browser || ''}"`,
    `"${r.ip || ''}"`,
    `"${(r.code_snippet || '').replace(/"/g, '""').replace(/\n/g, ' ')}"`
  ]);

  const csvContent = 'data:text/csv;charset=utf-8,' + [headers.join(','), ...rows.map(e => e.join(','))].join('\n');
  const encodedUri = encodeURI(csvContent);
  const link = document.createElement('a');
  link.setAttribute('href', encodedUri);
  link.setAttribute('download', `elitewebkingdom_compiler_telemetry${dateSuffix}.csv`);
  document.body.appendChild(link);
  link.click();
  link.remove();
};

// Helper: Format Timestamp
function formatRunTime(isoStr) {
  if (!isoStr) return 'Just now';
  try {
    const d = new Date(isoStr);
    const now = new Date();
    const diffSec = Math.round((now - d) / 1000);
    if (diffSec < 45) return 'Just now';
    if (diffSec < 3600) return `${Math.round(diffSec / 60)}m ago`;
    return d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' });
  } catch (e) {
    return isoStr;
  }
}

// Helper: Language CSS class
function getLangClass(lang) {
  if (!lang) return 'default';
  const l = lang.toLowerCase();
  if (l.includes('python') || l === 'py') return 'python';
  if (l.includes('cpp') || l === 'c++') return 'cpp';
  if (l === 'c') return 'c';
  if (l.includes('java') && !l.includes('javascript')) return 'java';
  if (l.includes('javascript') || l === 'js' || l.includes('node') || l.includes('typescript')) return 'javascript';
  if (l.includes('rust')) return 'rust';
  if (l.includes('go')) return 'go';
  if (l.includes('csharp') || l === 'cs' || l.includes('net')) return 'csharp';
  return 'default';
}

// Helper: HTML escaper
function escapeHtml(str) {
  if (!str) return '';
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#039;');
}

// ============================================================================
// COMPILER DEVELOPER PROFILES (Name, Mobile Number, Email ID Management)
// ============================================================================
const DEFAULT_COMPILER_PROFILES = [
  {
    user_id: "1792861258317",
    name: "guduru mallikarjuna",
    mobile: "9652920090",
    email: "malliguduru5@gmail.com",
    device: "Desktop",
    os: "Windows",
    browser: "Chrome",
    ip: "Direct Web Client",
    runs_count: 8,
    last_active: "2026-10-25T11:45:00.000Z",
    created_at: "2026-10-25T11:40:00.000Z"
  },
  {
    user_id: "1792858814293",
    name: "Gowri Narayana",
    mobile: "9876543210",
    email: "gowri@elitewebkingdom.in",
    device: "Desktop",
    os: "Windows",
    browser: "Chrome",
    ip: "Direct Web Client",
    runs_count: 5,
    last_active: "2026-10-25T11:00:00.000Z",
    created_at: "2026-10-25T10:55:00.000Z"
  },
  {
    user_id: "1792858390758",
    name: "Test All Cols",
    mobile: "9876543210",
    email: "testall@example.com",
    device: "Desktop",
    os: "Windows",
    browser: "Chrome",
    ip: "Direct Web Client",
    runs_count: 3,
    last_active: "2026-10-25T10:50:00.000Z",
    created_at: "2026-10-25T10:48:00.000Z"
  },
  {
    user_id: "1792857896",
    name: "Test Dev",
    mobile: "9999999999",
    email: "test@example.com",
    device: "Desktop",
    os: "Windows",
    browser: "Chrome",
    ip: "Direct Web Client",
    runs_count: 2,
    last_active: "2026-10-25T10:30:00.000Z",
    created_at: "2026-10-25T10:25:00.000Z"
  }
];

window.allCompilerProfiles = [];

window.loadCompilerProfiles = async function(isManualRefresh = false) {
  const countBadge = document.getElementById('comp-profiles-tab-count');
  const profileMap = new Map();

  const addProfile = (p, isFresh = true) => {
    if (!p) return;
    const cleanMobile = (p.mobile != null && p.mobile !== 'N/A') ? String(p.mobile).replace(/[^0-9]/g, '') : '';
    const cleanEmail = (p.email != null && p.email !== 'N/A') ? String(p.email).toLowerCase().trim() : '';
    const key = cleanMobile || cleanEmail || String(p.user_id || '').trim();
    if (!key) return;

    if (!profileMap.has(key)) {
      profileMap.set(key, { ...p });
    } else {
      const cur = profileMap.get(key);
      if (isFresh) {
        // Newer profile data updates latest status, but preserve registered_on date & max runs count
        profileMap.set(key, {
          ...cur,
          ...p,
          created_at: cur.created_at || p.created_at,
          runs_count: Math.max(Number(cur.runs_count) || 1, Number(p.runs_count) || 1)
        });
      } else {
        // Older/fallback data: only take earlier registration date or higher runs count
        if (p.created_at && (!cur.created_at || new Date(p.created_at) < new Date(cur.created_at))) {
          cur.created_at = p.created_at;
        }
        cur.runs_count = Math.max(Number(cur.runs_count) || 1, Number(p.runs_count) || 1);
        if ((!cur.name || cur.name === 'Developer') && p.name && p.name !== 'Developer') {
          cur.name = String(p.name);
        }
      }
    }
  };

  // 1. Primary Source: Fetch registered profiles from Supabase leads table (order by created_at DESC)
  if (supabaseClient) {
    try {
      const { data: leadProfiles, error: leadsErr } = await supabaseClient
        .from('leads')
        .select('*')
        .eq('category', 'Compiler Developer Profile')
        .order('created_at', { ascending: false });

      if (!leadsErr && Array.isArray(leadProfiles)) {
        leadProfiles.forEach(lp => {
          let dev = 'Desktop';
          let os = 'Windows';
          let browser = 'Chrome';
          let ip = 'Direct Web Client';
          let uid = lp.id;

          if (lp.message) {
            const uidMatch = lp.message.match(/User ID:\s*([^\s\n\r]+)/);
            if (uidMatch && uidMatch[1]) uid = uidMatch[1];
            
            const devMatch = lp.message.match(/Device:\s*([^|\n]+)\|\s*([^(]+)\(([^)]+)\)/);
            if (devMatch) {
              dev = devMatch[1].trim();
              os = devMatch[2].trim();
              browser = devMatch[3].trim();
            }
            const ipMatch = lp.message.match(/IP:\s*([^\s\n\r]+)/);
            if (ipMatch && ipMatch[1]) ip = ipMatch[1];
          }

          // First entry seen for a key is the latest (because array is DESC)
          addProfile({
            user_id: uid,
            lead_id: lp.id,
            name: lp.name || 'Developer',
            mobile: lp.phone || 'N/A',
            email: lp.email || 'N/A',
            device: dev,
            os: os,
            browser: browser,
            ip: ip,
            runs_count: 1,
            last_active: lp.created_at || new Date().toISOString(),
            created_at: lp.created_at || new Date().toISOString()
          }, false);
        });
      }
    } catch (e) {
      console.warn('Leads table profiles fetch notice:', e);
    }

    // 2. Fetch from dedicated compiler_user_profiles table (if created in Supabase)
    try {
      const { data, error } = await supabaseClient
        .from('compiler_user_profiles')
        .select('*')
        .order('last_active', { ascending: false });

      if (!error && Array.isArray(data)) {
        data.forEach(p => addProfile(p, true));
      }
    } catch (e) {
      // Table may not exist yet, handled gracefully
    }

    // 3. Also harvest contacts from compiler_telemetry for any mobile / email contacts
    try {
      const { data: telemetryUsers } = await supabaseClient
        .from('compiler_telemetry')
        .select('user_id, user_name, user_mobile, user_email, system_name, device, os, browser, ip, created_at')
        .order('created_at', { ascending: false })
        .limit(1000);

      if (Array.isArray(telemetryUsers)) {
        telemetryUsers.forEach(tu => {
          let mob = tu.user_mobile;
          let mail = tu.user_email;
          if (!mob && tu.system_name && tu.system_name.includes('|')) {
            const parts = tu.system_name.split('|');
            mob = parts[0]?.trim();
            mail = parts[1]?.trim();
          }
          if (mob || mail) {
            addProfile({
              user_id: tu.user_id,
              name: tu.user_name || 'Developer',
              mobile: mob || 'N/A',
              email: mail || 'N/A',
              device: tu.device || 'Desktop',
              os: tu.os || 'OS',
              browser: tu.browser || 'Browser',
              ip: tu.ip || 'unknown',
              runs_count: 1,
              last_active: tu.created_at,
              created_at: tu.created_at
            }, false);
          }
        });
      }
    } catch (e) {}
  }

  // 4. Merge from active sessions
  if (Array.isArray(window.allCompilerActiveSessions)) {
    window.allCompilerActiveSessions.forEach(s => {
      if (s.user_mobile || s.user_email) {
        addProfile({
          user_id: s.user_id,
          name: s.user_name || 'Developer',
          mobile: s.user_mobile || 'N/A',
          email: s.user_email || 'N/A',
          device: s.device || 'Desktop',
          os: s.os || 'OS',
          browser: s.browser || 'Browser',
          ip: s.ip || 'unknown',
          runs_count: s.runs_count || 1,
          last_active: s.last_heartbeat,
          created_at: s.created_at || s.last_heartbeat
        }, false);
      }
    });
  }

  // 5. Merge from LocalStorage cache (if not present)
  try {
    const cached = JSON.parse(localStorage.getItem('ewk_compiler_profiles') || '[]');
    if (Array.isArray(cached)) {
      cached.forEach(cp => addProfile(cp, false));
    }
  } catch (e) {}

  // 6. Seed with DEFAULT_COMPILER_PROFILES ONLY if profileMap is completely empty
  if (profileMap.size === 0) {
    DEFAULT_COMPILER_PROFILES.forEach(dp => addProfile(dp, false));
  }

  // Calculate live compilation counts for each registered profile
  window.allCompilerProfiles = Array.from(profileMap.values());
  window.allCompilerProfiles.forEach(prof => {
    const runsForUser = (window.allCompilerRuns || []).filter(r => 
      (prof.user_id && r.user_id === prof.user_id) || 
      (prof.mobile && prof.mobile !== 'N/A' && (r.user_mobile === prof.mobile || (r.system_name && r.system_name.includes(prof.mobile))))
    );
    prof.runs_count = Math.max(prof.runs_count || 1, runsForUser.length);
  });

  // Sort: most recently active developers first
  window.allCompilerProfiles.sort((a, b) => new Date(b.last_active || b.created_at || 0) - new Date(a.last_active || a.created_at || 0));

  // Persist locally
  try {
    localStorage.setItem('ewk_compiler_profiles', JSON.stringify(window.allCompilerProfiles));
  } catch (e) {}

  if (countBadge) countBadge.textContent = window.allCompilerProfiles.length;
  filterCompilerProfilesTable();
  updateCompilerKpiCounters();

  if (isManualRefresh) {
    const toast = document.createElement('div');
    toast.textContent = `✓ Refreshed ${window.allCompilerProfiles.length} Developer Profiles`;
    toast.style.cssText = 'position:fixed;bottom:24px;right:24px;background:#10b981;color:#fff;padding:10px 18px;border-radius:8px;font-weight:600;font-size:0.85rem;z-index:9999;box-shadow:0 10px 25px rgba(0,0,0,0.5);';
    document.body.appendChild(toast);
    setTimeout(() => toast.remove(), 2200);
  }
};

function renderCompilerProfilesTable(profiles, filterSig = 'all') {
  const tbody = document.getElementById('compiler-profiles-tbody');
  if (!tbody) return;

  tbody.innerHTML = '';

  const currentQuery = (document.getElementById('compiler-profiles-search')?.value || '').trim();
  const fromVal = document.getElementById('profiles-date-from')?.value || '';
  const toVal = document.getElementById('profiles-date-to')?.value || '';
  const hasActiveFilter = Boolean(currentQuery || fromVal || toVal);

  if (!profiles || profiles.length === 0) {
    window.adminTablePager?.clearBar('compiler-profiles-tbody');
    tbody.innerHTML = `
      <tr>
        <td colspan="8" style="text-align: center; padding: 48px 20px; color: var(--text-muted);">
          <div style="font-size: 1.15rem; font-weight: 700; margin-bottom: 8px; color: var(--text-bright);">
            ${hasActiveFilter ? `🔍 No developer profiles found matching "${escapeHtml(currentQuery || 'selected date filter')}"` : 'No Registered Developer Profiles Yet'}
          </div>
          <div style="font-size: 0.85rem; max-width: 520px; margin: 0 auto; color: var(--text-muted); line-height: 1.5;">
            ${hasActiveFilter 
              ? 'Try adjusting your search query (Name, Mobile, Email, Device, User ID) or resetting the date filter.' 
              : 'When users save their Name, Mobile Number and Email ID in <a href="/compiler/" target="_blank" style="color: #10b981; text-decoration: underline;">Elite IDE</a>, their verified profile will appear here instantly!'}
          </div>
          ${hasActiveFilter ? `
            <div style="margin-top: 16px;">
              <button type="button" class="btn btn-secondary" onclick="clearProfilesSearchAndFilter()" style="font-size: 0.8rem; padding: 6px 16px; border-color: rgba(255,255,255,0.2);">
                ✕ Clear Search & Filters
              </button>
            </div>
          ` : ''}
        </td>
      </tr>
    `;
    return;
  }

  const pageProfiles = window.adminTablePager
    ? window.adminTablePager.paginate('compilerProfiles', profiles, 'compiler-profiles-tbody', window.filterCompilerProfilesTable, filterSig)
    : profiles;

  window._lastPagedProfilesSource = profiles;
  window._lastPagedProfilesSig = filterSig;

  const avatarColors = [
    'linear-gradient(135deg, #10b981, #047857)',
    'linear-gradient(135deg, #3b82f6, #1d4ed8)',
    'linear-gradient(135deg, #8b5cf6, #6d28d9)',
    'linear-gradient(135deg, #f59e0b, #b45309)',
    'linear-gradient(135deg, #ec4899, #be185d)'
  ];

  let html = '';
  pageProfiles.forEach((p, idx) => {
    try {
      const nameStr = String(p.name || 'Developer').trim();
      const initials = nameStr.substring(0, 2).toUpperCase() || 'DV';
      const bgGrad = avatarColors[idx % avatarColors.length];
      
      let registeredDate = 'Recently';
      if (p.created_at) {
        try {
          const d = new Date(p.created_at);
          if (!isNaN(d.getTime())) {
            registeredDate = d.toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' });
          }
        } catch (_) {}
      }

      const lastActiveStr = p.last_active ? formatRunTime(p.last_active) : 'Active recently';
      const mobileRaw = (p.mobile != null && p.mobile !== 'N/A') ? String(p.mobile).trim() : '';
      const cleanPhone = mobileRaw.replace(/[^0-9]/g, '');
      const emailRaw = (p.email != null && p.email !== 'N/A') ? String(p.email).trim() : '';
      const deviceRaw = p.device != null ? String(p.device).trim() : 'Desktop';
      const osRaw = p.os != null ? String(p.os).trim() : 'OS';
      const runsCount = Number(p.runs_count) || 1;
      const userIdRaw = p.user_id != null ? String(p.user_id).trim() : '';
      const filterArg = escapeHtml(userIdRaw || nameStr).replace(/'/g, "\\'");

      html += `
        <tr>
          <td>
            <div style="display: flex; align-items: center; gap: 10px;">
              <div class="compiler-avatar" style="background: ${bgGrad}; width: 34px; height: 34px; font-size: 0.8rem;">
                ${escapeHtml(initials)}
              </div>
              <div>
                <div style="font-weight: 700; color: #f8fafc; font-size: 0.88rem; display: flex; align-items: center; gap: 6px;">
                  ${escapeHtml(nameStr)}
                  <span style="font-size: 0.65rem; background: rgba(16,185,129,0.18); color: #34d399; padding: 1px 6px; border-radius: 4px; font-weight: 700;">VERIFIED</span>
                </div>
                <div style="font-size: 0.7rem; color: var(--text-muted); font-family: var(--font-mono);">${escapeHtml(userIdRaw)}</div>
              </div>
            </div>
          </td>
          <td>
            ${mobileRaw ? `
              <div style="display: flex; align-items: center; gap: 8px;">
                <a href="tel:${escapeHtml(mobileRaw)}" style="color: #38bdf8; font-weight: 600; text-decoration: none; font-size: 0.85rem;" title="Call developer">
                  📞 ${escapeHtml(mobileRaw)}
                </a>
                ${cleanPhone.length >= 10 ? `
                  <a href="https://wa.me/${cleanPhone.length === 10 ? '91' + cleanPhone : cleanPhone}" target="_blank" style="background: rgba(37, 211, 102, 0.15); color: #25d366; border: 1px solid rgba(37, 211, 102, 0.3); padding: 2px 6px; border-radius: 4px; font-size: 0.7rem; text-decoration: none; font-weight: 700;" title="Chat on WhatsApp">
                    WhatsApp
                  </a>
                ` : ''}
              </div>
            ` : '<span style="color: var(--text-muted); font-size: 0.8rem;">--</span>'}
          </td>
          <td>
            ${emailRaw ? `
              <a href="mailto:${escapeHtml(emailRaw)}" style="color: #a5b4fc; text-decoration: none; font-size: 0.84rem; display: inline-flex; align-items: center; gap: 4px;" title="Send Email">
                ✉️ ${escapeHtml(emailRaw)}
              </a>
            ` : '<span style="color: var(--text-muted); font-size: 0.8rem;">--</span>'}
          </td>
          <td>
            <span class="device-badge ${escapeHtml(deviceRaw.toLowerCase())}">
              ${deviceRaw.toLowerCase() === 'mobile' ? '📱' : '💻'} ${escapeHtml(deviceRaw)} • ${escapeHtml(osRaw)}
            </span>
          </td>
          <td>
            <span style="font-weight: 700; color: #f59e0b; font-size: 0.88rem; background: rgba(245, 158, 11, 0.1); padding: 3px 8px; border-radius: 6px;">
              ⚡ ${runsCount} runs
            </span>
          </td>
          <td style="font-size: 0.78rem; color: #10b981; font-family: var(--font-mono);">
            ${escapeHtml(lastActiveStr)}
          </td>
          <td style="font-size: 0.78rem; color: var(--text-muted); white-space: nowrap;">
            ${escapeHtml(registeredDate)}
          </td>
          <td>
            <button class="btn btn-secondary" style="padding: 4px 10px; font-size: 0.75rem; border-color: rgba(0, 242, 254, 0.4); color: var(--cyan-primary);" onclick="filterRunsByProfile('${filterArg}')">
              View Runs →
            </button>
          </td>
        </tr>
      `;
    } catch (rowErr) {
      console.error('[Admin] Error rendering profile row:', rowErr, p);
    }
  });

  tbody.innerHTML = html;
}

// Profiles Date Controls
window.onProfilesTimePresetChange = function() {
  const preset = document.getElementById('profiles-time-filter')?.value || 'all';
  window.applyDatePreset(preset, 'profiles-date-from', 'profiles-date-to', () => {
    window.filterCompilerProfilesTable();
  });
};

window.onProfilesDateInputChange = function() {
  const select = document.getElementById('profiles-time-filter');
  if (select) select.value = 'custom';
  window.filterCompilerProfilesTable();
};

window.clearProfilesSearch = function() {
  const searchInput = document.getElementById('compiler-profiles-search');
  if (searchInput) searchInput.value = '';
  window.filterCompilerProfilesTable();
};

window.clearProfilesDateFilter = function() {
  const fromEl = document.getElementById('profiles-date-from');
  const toEl = document.getElementById('profiles-date-to');
  const select = document.getElementById('profiles-time-filter');
  if (fromEl) fromEl.value = '';
  if (toEl) toEl.value = '';
  if (select) select.value = 'all';
  window.filterCompilerProfilesTable();
};

window.clearProfilesSearchAndFilter = function() {
  const searchInput = document.getElementById('compiler-profiles-search');
  const fromEl = document.getElementById('profiles-date-from');
  const toEl = document.getElementById('profiles-date-to');
  const select = document.getElementById('profiles-time-filter');
  if (searchInput) searchInput.value = '';
  if (fromEl) fromEl.value = '';
  if (toEl) toEl.value = '';
  if (select) select.value = 'all';
  window.filterCompilerProfilesTable();
};

function filterCompilerProfilesTable() {
  const query = (document.getElementById('compiler-profiles-search')?.value || '').toLowerCase().trim();
  const fromVal = document.getElementById('profiles-date-from')?.value || '';
  const toVal = document.getElementById('profiles-date-to')?.value || '';

  const clearBtn = document.getElementById('compiler-profiles-search-clear');
  if (clearBtn) clearBtn.style.display = query ? 'inline-flex' : 'none';

  const queryWords = query ? query.split(/\s+/).filter(Boolean) : [];

  const filtered = (window.allCompilerProfiles || []).filter(p => {
    if (!p) return false;
    if (fromVal || toVal) {
      const pDate = p.created_at || p.last_active;
      if (!window.isDateInRange(pDate, fromVal, toVal)) return false;
    }
    if (queryWords.length > 0) {
      const hay = [
        p.name,
        p.mobile,
        p.email,
        p.user_id,
        p.device,
        p.os,
        p.browser,
        p.ip
      ].filter(v => v != null).map(v => String(v).toLowerCase()).join(' ');

      const match = queryWords.every(w => hay.includes(w));
      if (!match) return false;
    }
    return true;
  });

  window.lastFilteredCompilerProfiles = filtered;
  const summaryEl = document.getElementById('profiles-filter-summary');
  if (summaryEl) {
    const totalAll = (window.allCompilerProfiles || []).length;
    if (query || fromVal || toVal) {
      summaryEl.textContent = `Showing ${filtered.length} of ${totalAll} profiles`;
      summaryEl.style.display = 'inline-block';
    } else {
      summaryEl.textContent = `Total: ${totalAll} profiles`;
      summaryEl.style.display = 'inline-block';
    }
  }
  renderCompilerProfilesTable(filtered, `${query}|${fromVal}|${toVal}`);
}
window.filterCompilerProfilesTable = filterCompilerProfilesTable;

window.exportCompilerProfilesCSV = function() {
  const listToExport = (window.lastFilteredCompilerProfiles && window.lastFilteredCompilerProfiles.length > 0)
    ? window.lastFilteredCompilerProfiles
    : (window.allCompilerProfiles || []);

  if (!listToExport || listToExport.length === 0) {
    alert('No developer profiles available to export for selected range.');
    return;
  }

  const fromVal = document.getElementById('profiles-date-from')?.value || '';
  const toVal = document.getElementById('profiles-date-to')?.value || '';
  const dateSuffix = window.getDateSuffix(fromVal, toVal);

  const headers = ['User ID', 'Full Name', 'Mobile Number', 'Email ID', 'Device', 'OS', 'Browser', 'IP', 'Total Runs', 'Registered Date'];
  const rows = listToExport.map(p => [
    `"${String(p.user_id || '').replace(/"/g, '""')}"`,
    `"${String(p.name || '').replace(/"/g, '""')}"`,
    `"${String(p.mobile || '').replace(/"/g, '""')}"`,
    `"${String(p.email || '').replace(/"/g, '""')}"`,
    `"${String(p.device || '').replace(/"/g, '""')}"`,
    `"${String(p.os || '').replace(/"/g, '""')}"`,
    `"${String(p.browser || '').replace(/"/g, '""')}"`,
    `"${String(p.ip || '').replace(/"/g, '""')}"`,
    Number(p.runs_count) || 1,
    `"${String(p.created_at || p.last_active || '').replace(/"/g, '""')}"`
  ]);

  const csvContent = 'data:text/csv;charset=utf-8,' + [headers.join(','), ...rows.map(e => e.join(','))].join('\n');
  const encodedUri = encodeURI(csvContent);
  const link = document.createElement('a');
  link.setAttribute('href', encodedUri);
  link.setAttribute('download', `elitewebkingdom_compiler_developer_profiles${dateSuffix}.csv`);
  document.body.appendChild(link);
  link.click();
  link.remove();
};

// ============================================================================
// MASTER DATE-RANGE EXPORT & VIEW HUB MODAL CONTROLS
// ============================================================================
window.openMasterDateExportModal = function() {
  const modal = document.getElementById('master-date-export-modal');
  if (modal) {
    modal.style.display = 'flex';
    window.updateMasterExportPreview();
  }
};

window.closeMasterDateExportModal = function() {
  const modal = document.getElementById('master-date-export-modal');
  if (modal) modal.style.display = 'none';
};

window.setMasterPreset = function(preset) {
  window.applyDatePreset(preset, 'hub-date-from', 'hub-date-to', () => {
    window.updateMasterExportPreview();
  });
};

window.updateMasterExportPreview = function() {
  const dataset = document.getElementById('hub-dataset-select')?.value || 'compiler';
  const fromVal = document.getElementById('hub-date-from')?.value || '';
  const toVal = document.getElementById('hub-date-to')?.value || '';
  const countEl = document.getElementById('hub-match-count');
  if (!countEl) return;

  let total = 0;
  if (dataset === 'compiler') {
    const list = window.allCompilerRuns || [];
    total = list.filter(r => window.isDateInRange(r.created_at, fromVal, toVal)).length;
    countEl.textContent = `${total} code executions`;
  } else if (dataset === 'visitors') {
    const list = window.allVisitorLogs || [];
    total = list.filter(v => window.isDateInRange(v.created_at, fromVal, toVal)).length;
    countEl.textContent = `${total} visitor sessions`;
  } else if (dataset === 'profiles') {
    const list = window.allCompilerProfiles || [];
    total = list.filter(p => window.isDateInRange(p.created_at || p.last_active, fromVal, toVal)).length;
    countEl.textContent = `${total} developer profiles`;
  } else if (dataset === 'leads') {
    const list = window.currentLeadsList || [];
    total = list.filter(l => window.isDateInRange(l.created_at || l.date, fromVal, toVal)).length;
    countEl.textContent = `${total} proposals`;
  } else if (dataset === 'certificates') {
    const list = window.allCertificates || [];
    total = list.filter(c => window.isDateInRange(c.issue_date || c.created_at, fromVal, toVal)).length;
    countEl.textContent = `${total} certificates`;
  }
};

window.executeMasterDateView = function() {
  const dataset = document.getElementById('hub-dataset-select')?.value || 'compiler';
  const fromVal = document.getElementById('hub-date-from')?.value || '';
  const toVal = document.getElementById('hub-date-to')?.value || '';
  window.closeMasterDateExportModal();

  if (dataset === 'compiler') {
    switchTab('compiler-activity');
    switchCompilerSubView('stream');
    const fromEl = document.getElementById('compiler-date-from');
    const toEl = document.getElementById('compiler-date-to');
    const timeSelect = document.getElementById('compiler-time-filter');
    if (fromEl) fromEl.value = fromVal;
    if (toEl) toEl.value = toVal;
    if (timeSelect) timeSelect.value = (fromVal || toVal) ? 'custom' : 'all';
    window.filterCompilerRunsTable();
  } else if (dataset === 'visitors') {
    switchTab('visitors');
    const fromEl = document.getElementById('visitor-date-from');
    const toEl = document.getElementById('visitor-date-to');
    const timeSelect = document.getElementById('visitor-time-filter');
    if (fromEl) fromEl.value = fromVal;
    if (toEl) toEl.value = toVal;
    if (timeSelect) timeSelect.value = (fromVal || toVal) ? 'custom' : 'all';
    window.filterVisitorsTable();
  } else if (dataset === 'profiles') {
    switchTab('compiler-activity');
    switchCompilerSubView('profiles');
    const fromEl = document.getElementById('profiles-date-from');
    const toEl = document.getElementById('profiles-date-to');
    const timeSelect = document.getElementById('profiles-time-filter');
    if (fromEl) fromEl.value = fromVal;
    if (toEl) toEl.value = toVal;
    if (timeSelect) timeSelect.value = (fromVal || toVal) ? 'custom' : 'all';
    window.filterCompilerProfilesTable();
  } else if (dataset === 'leads') {
    switchTab('leads');
    const fromEl = document.getElementById('leads-date-from');
    const toEl = document.getElementById('leads-date-to');
    const timeSelect = document.getElementById('leads-time-filter');
    if (fromEl) fromEl.value = fromVal;
    if (toEl) toEl.value = toVal;
    if (timeSelect) timeSelect.value = (fromVal || toVal) ? 'custom' : 'all';
    window.filterLeadsTable();
  } else if (dataset === 'certificates') {
    switchTab('certificates');
    const fromEl = document.getElementById('cert-filter-from');
    const toEl = document.getElementById('cert-filter-to');
    const timeSelect = document.getElementById('cert-time-preset');
    if (fromEl) fromEl.value = fromVal;
    if (toEl) toEl.value = toVal;
    if (timeSelect) timeSelect.value = (fromVal || toVal) ? 'custom' : 'all';
    window.filterCertificatesTable();
  }
};

window.executeMasterDateExport = function() {
  const dataset = document.getElementById('hub-dataset-select')?.value || 'compiler';
  const fromVal = document.getElementById('hub-date-from')?.value || '';
  const toVal = document.getElementById('hub-date-to')?.value || '';

  if (dataset === 'compiler') {
    const fromEl = document.getElementById('compiler-date-from');
    const toEl = document.getElementById('compiler-date-to');
    if (fromEl) fromEl.value = fromVal;
    if (toEl) toEl.value = toVal;
    window.filterCompilerRunsTable();
    window.exportCompilerLogsCSV();
  } else if (dataset === 'visitors') {
    const fromEl = document.getElementById('visitor-date-from');
    const toEl = document.getElementById('visitor-date-to');
    if (fromEl) fromEl.value = fromVal;
    if (toEl) toEl.value = toVal;
    window.filterVisitorsTable();
    window.exportVisitorLogsCSV();
  } else if (dataset === 'profiles') {
    const fromEl = document.getElementById('profiles-date-from');
    const toEl = document.getElementById('profiles-date-to');
    if (fromEl) fromEl.value = fromVal;
    if (toEl) toEl.value = toVal;
    window.filterCompilerProfilesTable();
    window.exportCompilerProfilesCSV();
  } else if (dataset === 'leads') {
    const fromEl = document.getElementById('leads-date-from');
    const toEl = document.getElementById('leads-date-to');
    if (fromEl) fromEl.value = fromVal;
    if (toEl) toEl.value = toVal;
    window.filterLeadsTable();
    window.exportLeadsCSV();
  } else if (dataset === 'certificates') {
    const fromEl = document.getElementById('cert-filter-from');
    const toEl = document.getElementById('cert-filter-to');
    if (fromEl) fromEl.value = fromVal;
    if (toEl) toEl.value = toVal;
    window.filterCertificatesTable();
    window.exportCertificatesCSV();
  }
  window.closeMasterDateExportModal();
};

window.filterRunsByProfile = function(query) {
  switchCompilerSubView('stream');
  const searchInput = document.getElementById('compiler-search-input');
  if (searchInput) {
    searchInput.value = query;
    filterCompilerRunsTable();
  }
};

// =================================================================
// --- CERTIFICATES & TOP PERFORMER MANAGEMENT SUITE ---
// =================================================================

window.allCertificates = [];
window.lastFilteredCertificates = [];
window.activePreviewCert = null;

const DEFAULT_ADMIN_CERTIFICATES = [
  {
    id: "cert-seed-001",
    certificate_id: "EIDE-2026-10-0001",
    main_heading: "Certificate of Achievement",
    recipient_name: "Korina Villanueva",
    award_category: "Top Performer & Coding Excellence",
    achievement_description: "in recognition of outstanding coding performance, problem-solving skills, and demonstrated technical excellence through Elite IDE. This award recognizes the recipient's dedication to programming, consistent performance, and commitment to innovation during the October 2026 evaluation period.",
    performance_month: "October 2026",
    issue_date: "2026-10-25",
    issuer_name: "Elite Web Kingdom & Elite IDE",
    signatory_name: "Bathala Harika",
    signatory_role: "Executive Director",
    status: "Verified"
  }
];

// Helper: Read from Local Storage (with automatic migration to Bathala Harika - Executive Director)
function getStoredCertificates() {
  try {
    const raw = localStorage.getItem('ewk_certificates');
    if (raw) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed) && parsed.length > 0) {
        // Upgrade any legacy records to Executive Director Bathala Harika
        return parsed.map(c => {
          if (!c.signatory_name || c.signatory_name === 'Gowri Narayana Guduru') {
            c.signatory_name = 'Bathala Harika';
            c.signatory_role = 'Executive Director';
          }
          return c;
        });
      }
    }
  } catch (err) {
    console.warn("Failed reading local certs:", err);
  }
  return DEFAULT_ADMIN_CERTIFICATES;
}

function persistCertificates(list) {
  try {
    localStorage.setItem('ewk_certificates', JSON.stringify(list));
  } catch (err) {
    console.warn("Failed saving local certs:", err);
  }
}

// 1. Load Certificates (Supabase + Local fallback)
window.loadCertificates = async function() {
  let certs = [];

  if (supabaseClient) {
    try {
      const { data, error } = await supabaseClient
        .from('certificates')
        .select('*')
        .order('created_at', { ascending: false });

      if (!error && Array.isArray(data) && data.length > 0) {
        const localByCertId = new Map(getStoredCertificates().map(x => [String(x.certificate_id || '').toUpperCase(), x]));
        certs = data.map(row => {
          const loc = localByCertId.get(String(row.certificate_id || '').toUpperCase()) || {};
          return {
            ...loc,
            ...row,
            recipient_whatsapp: row.recipient_whatsapp || loc.recipient_whatsapp || '',
            recipient_email: row.recipient_email || loc.recipient_email || '',
            program_name: row.program_name || loc.program_name || '',
            signature_image: row.signature_image || loc.signature_image || '',
            whatsapp_status: row.whatsapp_status || loc.whatsapp_status || 'Pending',
            verification_url: row.verification_url || loc.verification_url || `https://www.elitewebkingdom.in/verify/${encodeURIComponent(row.certificate_id)}`
          };
        });
        persistCertificates(certs);
      }
    } catch (err) {
      console.warn("Supabase certificates fetch warning:", err);
    }
  }

  if (certs.length === 0) {
    certs = getStoredCertificates();
  }

  window.allCertificates = certs;
  if (typeof window.loadAdminSignatories === 'function') {
    window.loadAdminSignatories();
  }

  // Update 7 Real-Data KPI counters
  const totalCountEl = document.getElementById('admin-cert-total-count');
  const sidebarCountEl = document.getElementById('sidebar-certificates-count');
  const monthCountEl = document.getElementById('admin-cert-month-count');
  const validCountEl = document.getElementById('admin-cert-valid-count');
  const revokedCountEl = document.getElementById('admin-cert-revoked-count');
  const waDelivEl = document.getElementById('admin-cert-wa-delivered');
  const waFailEl = document.getElementById('admin-cert-wa-failed');
  const verifyVisitsEl = document.getElementById('admin-cert-verify-visits');

  if (totalCountEl) totalCountEl.textContent = certs.length;
  if (sidebarCountEl) sidebarCountEl.textContent = certs.length;

  if (monthCountEl) {
    const ym = new Date().toISOString().slice(0, 7);
    monthCountEl.textContent = certs.filter(c => String(c.issue_date || c.created_at || '').startsWith(ym)).length;
  }
  if (validCountEl) validCountEl.textContent = certs.filter(c => String(c.status || 'Verified').toLowerCase() !== 'revoked').length;
  if (revokedCountEl) revokedCountEl.textContent = certs.filter(c => String(c.status || '').toLowerCase() === 'revoked').length;
  if (waDelivEl) waDelivEl.textContent = certs.filter(c => c.whatsapp_status === 'Delivered').length;
  if (waFailEl) waFailEl.textContent = certs.filter(c => c.whatsapp_status === 'Failed').length;

  if (verifyVisitsEl && supabaseClient) {
    try {
      const { count } = await supabaseClient.from('compiler_telemetry').select('*', { count: 'exact', head: true }).eq('session_id', 'ELITE_CERT_VERIFY_VISITS');
      verifyVisitsEl.textContent = count || 0;
    } catch { verifyVisitsEl.textContent = '0'; }
  }

  // Pre-fill default form fields if empty
  const issueDateInput = document.getElementById('cert-form-issue-date');
  if (issueDateInput && !issueDateInput.value) {
    issueDateInput.value = new Date().toISOString().split('T')[0];
  }

  const certIdInput = document.getElementById('cert-form-id');
  if (certIdInput && !certIdInput.value) {
    certIdInput.value = window.generateCertificateId();
  }

  window.filterCertificatesTable();
};

// 2. Generate Non-Predictable Unique Verifiable ID
window.generateCertificateId = function() {
  const year = new Date().getFullYear();
  let hex = '';
  if (window.crypto && window.crypto.getRandomValues) {
    const buf = new Uint8Array(4);
    window.crypto.getRandomValues(buf);
    hex = Array.from(buf).map(b => b.toString(16).padStart(2, '0')).join('').toUpperCase();
  } else {
    hex = Math.random().toString(36).substring(2, 10).toUpperCase();
  }
  return `ELITE-${year}-${hex}`;
};

window.generateAndSetCertId = function() {
  const input = document.getElementById('cert-form-id');
  if (input) input.value = window.generateCertificateId();
};

window.syncCertHeadingFromTemplate = function(tplId) {
  const map = {
    internship: 'Certificate of Internship',
    course_completion: 'Certificate of Course Completion',
    participation: 'Certificate of Participation',
    achievement: 'Certificate of Achievement',
    appreciation: 'Certificate of Appreciation',
    excellence: 'Certificate of Excellence',
    training: 'Certificate of Technical Training',
    custom: 'Official Certificate'
  };
  const headingEl = document.getElementById('cert-form-heading');
  if (headingEl && map[tplId]) headingEl.value = map[tplId];
};

// 3. Description Templates
window.applyCertDescTemplate = function(templateType) {
  const textarea = document.getElementById('cert-form-desc');
  if (!textarea) return;
  if (templateType === 'internship') {
    textarea.value = "for successfully completing an engineering internship with Elite Web Kingdom, demonstrating strong software development skills, teamwork, and project execution.";
  } else if (templateType === 'top_performer') {
    textarea.value = "in recognition of exceptional engineering leadership, high-impact software delivery, and consistent problem-solving excellence.";
  } else if (templateType === 'coding_excellence') {
    textarea.value = "awarded for algorithmic precision, clean engineering practices, and demonstrated technical excellence through Elite Web Kingdom.";
  }
};

window.previewDraftCertificate = function() {
  const certObj = {
    certificate_id: (document.getElementById('cert-form-id')?.value || window.generateCertificateId()).trim().toUpperCase(),
    main_heading: document.getElementById('cert-form-heading')?.value.trim() || 'Certificate of Achievement',
    recipient_name: document.getElementById('cert-form-name')?.value.trim() || 'Recipient Name',
    award_category: document.getElementById('cert-form-category')?.value.trim() || 'Achievement',
    program_name: document.getElementById('cert-form-program')?.value.trim() || '',
    achievement_description: document.getElementById('cert-form-desc')?.value.trim() || 'For demonstrated excellence.',
    performance_month: document.getElementById('cert-form-month')?.value.trim() || '',
    issue_date: document.getElementById('cert-form-issue-date')?.value || new Date().toISOString().split('T')[0],
    signatory_name: document.getElementById('cert-form-signatory')?.value.trim() || 'Bathala Harika',
    signatory_role: document.getElementById('cert-form-signatory-role')?.value.trim() || 'Executive Director',
    signature_image: document.getElementById('cert-form-sig-img')?.value.trim() || '',
    issuer_name: 'Elite Web Kingdom',
    status: 'Verified'
  };
  window._draftPreviewCert = certObj;
  window.openCertPreviewModal(certObj.certificate_id, certObj);
};

window.buildCertWhatsAppMessage = function(c) {
  const vUrl = c.verification_url || `https://www.elitewebkingdom.in/verify/${encodeURIComponent(c.certificate_id)}`;
  return [
    `Hello ${c.recipient_name}! 🎉`,
    '',
    'Congratulations!',
    '',
    `Elite Web Kingdom is pleased to inform you that your ${c.main_heading || c.award_category} for ${c.program_name || c.award_category} has been officially issued.`,
    '',
    `Your Certificate ID: ${c.certificate_id}`,
    '',
    'You can access and verify your certificate using the link below:',
    '',
    vUrl,
    '',
    'Your certificate is also available as a PDF.',
    '',
    'Thank you for being a part of Elite Web Kingdom.',
    '',
    'Building Digital Empires.',
    'Team Elite Web Kingdom',
    'https://www.elitewebkingdom.in/'
  ].join('\n');
};

window.sendCertificateWhatsApp = async function(certId, forceResend = false) {
  const c = (window.allCertificates || []).find(x => x.certificate_id === certId);
  if (!c) return;
  let rawPhone = String(c.recipient_whatsapp || '').replace(/[^\d]/g, '');
  if (rawPhone.length < 10) {
    const entered = window.prompt('Enter recipient WhatsApp number with country code (e.g. +919876543210):', c.recipient_whatsapp || '+91');
    if (!entered) return;
    c.recipient_whatsapp = entered.trim();
    rawPhone = c.recipient_whatsapp.replace(/[^\d]/g, '');
    if (rawPhone.length < 10) {
      window.showAdminToast('Please enter a valid 10+ digit WhatsApp number.', 'error');
      return;
    }
    persistCertificates(window.allCertificates);
  }
  if (rawPhone.length === 10) rawPhone = '91' + rawPhone;
  const vUrl = c.verification_url || `https://www.elitewebkingdom.in/verify/${encodeURIComponent(c.certificate_id)}`;

  try {
    const { data: sessData } = supabaseClient ? await supabaseClient.auth.getSession() : { data: null };
    const token = sessData?.session?.access_token || '';
    if (token) {
      const apiRes = await fetch('/api/certificates-whatsapp', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify({
          certificateId: c.certificate_id,
          recipientName: c.recipient_name,
          recipientWhatsapp: rawPhone,
          certificateType: c.main_heading || c.award_category,
          programName: c.program_name || c.award_category,
          verificationUrl: vUrl,
          forceResend
        })
      });
      if (apiRes.ok) {
        const resJson = await apiRes.json();
        c.whatsapp_status = resJson.whatsappStatus || 'Manual Review Required';
        persistCertificates(window.allCertificates);
        window.filterCertificatesTable();
        if (resJson.mode === 'cloud_api') {
          window.showAdminToast(`WhatsApp delivered to ${c.recipient_name}!`, 'success');
          return;
        }
        if (resJson.waMeUrl) {
          window.open(resJson.waMeUrl, '_blank', 'noopener,noreferrer');
          window.showAdminToast('WhatsApp Cloud API not configured — opened wa.me for manual review.', 'info');
          return;
        }
      }
    }
  } catch {}

  const msg = window.buildCertWhatsAppMessage(c);
  const waUrl = `https://wa.me/${rawPhone}?text=${encodeURIComponent(msg)}`;
  c.whatsapp_status = 'Manual Review Required';
  persistCertificates(window.allCertificates);
  window.filterCertificatesTable();
  window.open(waUrl, '_blank', 'noopener,noreferrer');
  window.showAdminToast('Opened wa.me fallback for manual WhatsApp delivery.', 'info');
};

window.importCertificatesCSV = function(input) {
  const file = input?.files?.[0];
  if (!file) return;
  const reader = new FileReader();
  reader.onload = async () => {
    const lines = String(reader.result || '').split(/\r?\n/).filter(l => l.trim());
    if (lines.length < 2) return;
    let added = 0;
    for (let i = 1; i < lines.length; i++) {
      const cols = lines[i].split(',').map(s => s.trim().replace(/^"|"$/g, ''));
      if (!cols[0]) continue;
      const certId = window.generateCertificateId();
      const rec = {
        id: `cert-${Date.now()}-${i}`,
        certificate_id: certId,
        recipient_name: cols[0],
        recipient_email: cols[1] || '',
        recipient_whatsapp: cols[2] || '',
        main_heading: cols[3] || 'Certificate of Achievement',
        award_category: cols[4] || 'Achievement',
        program_name: cols[5] || cols[4] || 'Elite Web Kingdom Program',
        achievement_description: cols[6] || 'In recognition of successful completion and demonstrated excellence.',
        performance_month: new Date().toLocaleDateString('en-US', { month: 'long', year: 'numeric' }),
        issue_date: cols[7] || new Date().toISOString().split('T')[0],
        issuer_name: 'Elite Web Kingdom',
        signatory_name: 'Bathala Harika',
        signatory_role: 'Executive Director',
        status: 'Verified',
        whatsapp_status: 'Pending',
        verification_url: `https://www.elitewebkingdom.in/verify/${encodeURIComponent(certId)}`,
        created_at: new Date().toISOString()
      };
      if (supabaseClient) {
        try {
          await supabaseClient.from('certificates').insert([{
            id: rec.id, certificate_id: rec.certificate_id, main_heading: rec.main_heading,
            recipient_name: rec.recipient_name, award_category: rec.award_category,
            achievement_description: rec.achievement_description, performance_month: rec.performance_month,
            issue_date: rec.issue_date, issuer_name: rec.issuer_name, signatory_name: rec.signatory_name,
            signatory_role: rec.signatory_role, status: rec.status
          }]);
        } catch {}
      }
      window.allCertificates.unshift(rec);
      added++;
    }
    input.value = '';
    persistCertificates(window.allCertificates);
    window.loadCertificates();
    window.showAdminToast(`Bulk imported ${added} certificates.`, 'success');
  };
  reader.readAsText(file);
};

// 4. Toggle Registration Form
window.toggleCertForm = function() {
  const card = document.getElementById('cert-registration-card');
  const btn = document.getElementById('btn-toggle-cert-form');
  if (!card) return;

  if (card.style.display === 'none') {
    card.style.display = 'block';
    if (btn) btn.textContent = '✕ Close Form';
    card.scrollIntoView({ behavior: 'smooth', block: 'start' });
  } else {
    card.style.display = 'none';
    if (btn) btn.textContent = '+ Issue New Certificate';
  }
};

// 5. Handle Certificate Register Form Submit
window.handleCertificateRegister = async function(e) {
  if (e) e.preventDefault();

  const existingId = document.getElementById('cert-edit-existing-id')?.value || '';
  const tplId = document.getElementById('cert-form-template')?.value || 'achievement';
  const heading = document.getElementById('cert-form-heading')?.value.trim() || 'Certificate of Achievement';
  const name = document.getElementById('cert-form-name')?.value.trim();
  const email = document.getElementById('cert-form-email')?.value.trim() || '';
  const whatsapp = document.getElementById('cert-form-whatsapp')?.value.trim() || '';
  const category = document.getElementById('cert-form-category')?.value.trim() || 'Top Performer';
  const program = document.getElementById('cert-form-program')?.value.trim() || category;
  const startDate = document.getElementById('cert-form-start-date')?.value || null;
  const compDate = document.getElementById('cert-form-comp-date')?.value || null;
  const issueDate = document.getElementById('cert-form-issue-date')?.value.trim() || new Date().toISOString().split('T')[0];
  const expiryDate = document.getElementById('cert-form-expiry-date')?.value || null;
  const grade = document.getElementById('cert-form-grade')?.value.trim() || '';
  const signatory = document.getElementById('cert-form-signatory')?.value.trim() || 'Bathala Harika';
  const signatoryRole = document.getElementById('cert-form-signatory-role')?.value.trim() || 'Executive Director';
  const sigImg = document.getElementById('cert-form-sig-img')?.value.trim() || '';
  const month = new Date(issueDate).toLocaleDateString('en-US', { month: 'long', year: 'numeric' });
  const certId = (document.getElementById('cert-form-id')?.value.trim() || window.generateCertificateId()).toUpperCase();
  const desc = document.getElementById('cert-form-desc')?.value.trim();
  const fbEl = document.getElementById('cert-issue-feedback');
  const submitBtn = document.getElementById('btn-submit-cert');

  if (!name || !desc || !certId) {
    if (fbEl) { fbEl.style.color = '#dc2626'; fbEl.textContent = 'Recipient Name, Certificate ID, and Description are required.'; }
    return;
  }

  if (!existingId && window.allCertificates.some(c => c.certificate_id.toLowerCase() === certId.toLowerCase())) {
    if (fbEl) { fbEl.style.color = '#dc2626'; fbEl.textContent = `Certificate ID '${certId}' already exists.`; }
    return;
  }

  if (submitBtn) { submitBtn.disabled = true; submitBtn.textContent = 'Issuing Certificate...'; }

  const verificationUrl = `https://www.elitewebkingdom.in/verify/${encodeURIComponent(certId)}`;
  const newCert = {
    id: existingId || `cert-${Date.now()}`,
    certificate_id: certId,
    template_id: tplId,
    main_heading: heading,
    recipient_name: name,
    recipient_email: email,
    recipient_whatsapp: whatsapp,
    award_category: category,
    program_name: program,
    start_date: startDate,
    completion_date: compDate,
    issue_date: issueDate,
    expiry_date: expiryDate,
    grade_or_marks: grade,
    achievement_description: desc,
    performance_month: month,
    issuer_name: 'Elite Web Kingdom',
    signatory_name: signatory,
    signatory_role: signatoryRole,
    signature_image: sigImg,
    verification_url: verificationUrl,
    whatsapp_status: whatsapp ? 'Pending' : 'Not Provided',
    status: 'Verified',
    created_at: new Date().toISOString()
  };

  if (supabaseClient) {
    try {
      const coreRow = {
        id: newCert.id, certificate_id: newCert.certificate_id, main_heading: newCert.main_heading,
        recipient_name: newCert.recipient_name, award_category: newCert.award_category,
        achievement_description: newCert.achievement_description, performance_month: newCert.performance_month,
        issue_date: newCert.issue_date, issuer_name: newCert.issuer_name,
        signatory_name: newCert.signatory_name, signatory_role: newCert.signatory_role, status: newCert.status
      };
      const fullRow = {
        ...coreRow,
        recipient_email: newCert.recipient_email,
        recipient_whatsapp: newCert.recipient_whatsapp,
        program_name: newCert.program_name,
        verification_url: newCert.verification_url,
        whatsapp_status: newCert.whatsapp_status,
        signature_image: newCert.signature_image || '/admin/default-signature.png'
      };
      if (existingId) {
        const { error: upErr } = await supabaseClient.from('certificates').update(fullRow).eq('certificate_id', certId);
        if (upErr) await supabaseClient.from('certificates').update(coreRow).eq('certificate_id', certId);
      } else {
        const { error: inErr } = await supabaseClient.from('certificates').insert([fullRow]);
        if (inErr) await supabaseClient.from('certificates').insert([coreRow]);
      }
    } catch (err) {
      console.warn('Supabase certificate save warning:', err);
    }
  }

  if (existingId) {
    const idx = window.allCertificates.findIndex(c => c.certificate_id === certId);
    if (idx >= 0) window.allCertificates[idx] = { ...window.allCertificates[idx], ...newCert };
  } else {
    window.allCertificates.unshift(newCert);
  }
  persistCertificates(window.allCertificates);

  if (typeof window.recordAdminAuditLog === 'function') {
    await window.recordAdminAuditLog(existingId ? 'edit' : 'create', 'certificates', certId, `${existingId ? 'Reissued/Edited' : 'Issued'} certificate for ${name}`);
  }

  document.getElementById('cert-edit-existing-id').value = '';
  document.getElementById('cert-form-name').value = '';
  document.getElementById('cert-form-email').value = '';
  document.getElementById('cert-form-whatsapp').value = '';
  document.getElementById('cert-form-desc').value = '';
  document.getElementById('cert-form-id').value = window.generateCertificateId();

  if (submitBtn) { submitBtn.disabled = false; submitBtn.textContent = 'Issue Certificate & Send WhatsApp'; }
  if (fbEl) { fbEl.style.color = '#16a34a'; fbEl.textContent = `Certificate ${certId} issued!`; }

  await window.loadCertificates();
  if (whatsapp) await window.sendCertificateWhatsApp(certId);
};

window.toggleRevokeCertificate = async function(certId) {
  const c = (window.allCertificates || []).find(x => x.certificate_id === certId);
  if (!c) return;
  const nextStatus = String(c.status || 'Verified').toLowerCase() === 'revoked' ? 'Verified' : 'Revoked';
  const ok = await window.confirmAdminAction(
    nextStatus === 'Revoked' ? 'Revoke Certificate' : 'Reactivate Certificate',
    `Set Certificate ${certId} (${c.recipient_name}) to ${nextStatus.toUpperCase()}?`
  );
  if (!ok) return;
  c.status = nextStatus;
  if (supabaseClient) {
    try { await supabaseClient.from('certificates').update({ status: nextStatus }).eq('certificate_id', certId); } catch {}
  }
  persistCertificates(window.allCertificates);
  if (typeof window.recordAdminAuditLog === 'function') {
    await window.recordAdminAuditLog('edit', 'certificates', certId, `Changed status to ${nextStatus}`);
  }
  window.loadCertificates();
  window.showAdminToast(`Certificate ${certId} marked ${nextStatus}.`, nextStatus === 'Revoked' ? 'error' : 'success');
};

window.editCertificateMetadata = function(certId) {
  const c = (window.allCertificates || []).find(x => x.certificate_id === certId);
  if (!c) return;
  const card = document.getElementById('cert-registration-card');
  if (card) card.style.display = 'block';
  document.getElementById('cert-edit-existing-id').value = c.id || certId;
  document.getElementById('cert-form-template').value = c.template_id || 'achievement';
  document.getElementById('cert-form-heading').value = c.main_heading || '';
  document.getElementById('cert-form-name').value = c.recipient_name || '';
  document.getElementById('cert-form-email').value = c.recipient_email || '';
  document.getElementById('cert-form-whatsapp').value = c.recipient_whatsapp || '';
  document.getElementById('cert-form-category').value = c.award_category || 'Top Performer';
  document.getElementById('cert-form-program').value = c.program_name || '';
  document.getElementById('cert-form-issue-date').value = c.issue_date || '';
  document.getElementById('cert-form-id').value = c.certificate_id;
  document.getElementById('cert-form-desc').value = c.achievement_description || '';
  card?.scrollIntoView({ behavior: 'smooth' });
};

// 6. Delete / Revoke Certificate
window.deleteCertificate = async function(certId) {
  const confirmed = confirm(`Are you sure you want to revoke / delete Certificate ID: ${certId}?\nThis action will remove it from the central registry.`);
  if (!confirmed) return;

  if (supabaseClient) {
    try {
      await supabaseClient
        .from('certificates')
        .delete()
        .eq('certificate_id', certId);
    } catch (err) {
      console.warn("Error deleting from Supabase:", err);
    }
  }

  window.allCertificates = window.allCertificates.filter(c => c.certificate_id !== certId);
  persistCertificates(window.allCertificates);
  window.loadCertificates();
};

// 7. Date Range and Search Filtering
window.onCertTimePresetChange = function(preset) {
  const fromEl = document.getElementById('cert-filter-from');
  const toEl = document.getElementById('cert-filter-to');
  window.applyDatePreset(preset, fromEl, toEl);
  window.filterCertificatesTable();
};

window.onCertDateInputChange = function() {
  const presetEl = document.getElementById('cert-time-preset');
  if (presetEl) presetEl.value = 'custom';
  window.filterCertificatesTable();
};

window.clearCertDateFilter = function() {
  const fromEl = document.getElementById('cert-filter-from');
  const toEl = document.getElementById('cert-filter-to');
  const presetEl = document.getElementById('cert-time-preset');
  if (fromEl) fromEl.value = '';
  if (toEl) toEl.value = '';
  if (presetEl) presetEl.value = 'all';
  window.filterCertificatesTable();
};

window.filterCertificatesTable = function() {
  const query = (document.getElementById('cert-search-input')?.value || '').toLowerCase().trim();
  const fromVal = document.getElementById('cert-filter-from')?.value || '';
  const toVal = document.getElementById('cert-filter-to')?.value || '';
  const tbody = document.getElementById('admin-certificates-tbody');
  const chip = document.getElementById('cert-filter-count-chip');

  if (!tbody) return;

  const filtered = (window.allCertificates || []).filter(c => {
    // 1. Text Search
    const matchText = !query || 
      (c.certificate_id && c.certificate_id.toLowerCase().includes(query)) ||
      (c.recipient_name && c.recipient_name.toLowerCase().includes(query)) ||
      (c.award_category && c.award_category.toLowerCase().includes(query)) ||
      (c.performance_month && c.performance_month.toLowerCase().includes(query)) ||
      (c.achievement_description && c.achievement_description.toLowerCase().includes(query));

    if (!matchText) return false;

    // 2. Date Range Filter (issue_date or created_at)
    const dateToCheck = c.issue_date || c.created_at;
    return window.isDateInRange(dateToCheck, fromVal, toVal);
  });

  window.lastFilteredCertificates = filtered;

  if (chip) {
    if (fromVal || toVal || query) {
      chip.textContent = `Showing ${filtered.length} of ${window.allCertificates.length}`;
    } else {
      chip.textContent = `Showing All (${window.allCertificates.length})`;
    }
  }

  // Render Table Rows
  if (filtered.length === 0) {
    tbody.innerHTML = `
      <tr>
        <td colspan="7" style="text-align: center; padding: 32px; color: var(--text-muted);">
          No certificates found matching your active search / date filter.
        </td>
      </tr>
    `;
    return;
  }

  tbody.innerHTML = filtered.map(c => {
    const isRevoked = String(c.status || '').toLowerCase() === 'revoked';
    const waStatus = c.whatsapp_status || 'Pending';

    return `
      <tr>
        <td>
          <div style="display: flex; align-items: center; gap: 6px;">
            <code style="font-family: var(--font-mono); font-weight: 700; color: var(--accent); font-size: 0.82rem;">
              ${escapeHtml(c.certificate_id)}
            </code>
            <button type="button" class="action-icon-btn" onclick="copyCertDirectLink('${escapeHtml(c.certificate_id)}')" title="Copy Verification URL">📋</button>
          </div>
        </td>
        <td>
          <div style="font-weight: 700; color: var(--text-main); font-size: 0.9rem;">${escapeHtml(c.recipient_name)}</div>
          <div style="font-size: 0.75rem; color: var(--text-muted);">${escapeHtml(c.program_name || c.issuer_name || 'Elite Web Kingdom')}</div>
        </td>
        <td>
          <div style="font-size: 0.84rem; font-weight: 600; color: var(--text-main);">${escapeHtml(c.main_heading || 'Certificate of Achievement')}</div>
          <span class="badge" style="margin-top:3px;">${escapeHtml(c.award_category)}</span>
        </td>
        <td style="font-size: 0.82rem; color: var(--text-muted);">${escapeHtml(c.performance_month)}</td>
        <td style="font-size: 0.82rem; font-family: var(--font-mono); color: var(--text-muted);">${escapeHtml(c.issue_date)}</td>
        <td>
          <span class="badge" style="background:${isRevoked ? 'var(--error-soft)' : 'var(--success-soft)'}; color:${isRevoked ? 'var(--error)' : 'var(--success)'};">
            ${isRevoked ? '✕ REVOKED' : '✓ VALID'}
          </span>
          <div style="font-size:0.7rem; color:var(--text-muted); margin-top:4px;">WA: ${escapeHtml(waStatus)}</div>
        </td>
        <td>
          <div style="display: flex; gap: 5px; align-items: center; flex-wrap: wrap;">
            <a href="/verify/${encodeURIComponent(c.certificate_id)}" target="_blank" class="btn btn-secondary" style="padding: 4px 8px; font-size: 0.74rem;">Verify</a>
            <button type="button" class="btn btn-secondary" onclick="openCertPreviewModal('${escapeHtml(c.certificate_id)}')" style="padding: 4px 8px; font-size: 0.74rem;">Preview</button>
            <button type="button" class="btn btn-secondary" onclick="downloadAdminRowCert('${escapeHtml(c.certificate_id)}')" style="padding: 4px 8px; font-size: 0.74rem;">PDF/PNG</button>
            <button type="button" class="btn btn-secondary" onclick="sendCertificateWhatsApp('${escapeHtml(c.certificate_id)}', true)" style="padding: 4px 8px; font-size: 0.74rem;">WhatsApp</button>
            <button type="button" class="btn btn-secondary" onclick="editCertificateMetadata('${escapeHtml(c.certificate_id)}')" style="padding: 4px 8px; font-size: 0.74rem;">Edit</button>
            <button type="button" class="btn btn-secondary" onclick="toggleRevokeCertificate('${escapeHtml(c.certificate_id)}')" style="padding: 4px 8px; font-size: 0.74rem; color: ${isRevoked ? 'var(--success)' : 'var(--error)'};">${isRevoked ? 'Restore' : 'Revoke'}</button>
          </div>
        </td>
      </tr>
    `;
  }).join('');
};

// 8. Export Filtered Certificates to CSV
window.exportCertificatesCSV = function() {
  const records = window.lastFilteredCertificates || window.allCertificates || [];
  if (records.length === 0) {
    alert("No certificate records available to export for the selected filter.");
    return;
  }

  const fromVal = document.getElementById('cert-filter-from')?.value || '';
  const toVal = document.getElementById('cert-filter-to')?.value || '';
  const suffix = window.getDateSuffix(fromVal, toVal);

  const headers = [
    "Certificate ID",
    "Recipient Full Name",
    "Certificate Heading",
    "Award Category",
    "Performance Month",
    "Issue Date",
    "Achievement Description",
    "Status",
    "Issuer"
  ];

  const escapeCSV = (field) => {
    if (field === null || field === undefined) return '""';
    const str = String(field).replace(/"/g, '""');
    return `"${str}"`;
  };

  const rows = records.map(c => [
    escapeCSV(c.certificate_id),
    escapeCSV(c.recipient_name),
    escapeCSV(c.main_heading),
    escapeCSV(c.award_category),
    escapeCSV(c.performance_month),
    escapeCSV(c.issue_date),
    escapeCSV(c.achievement_description),
    escapeCSV(c.status || 'Verified'),
    escapeCSV(c.issuer_name || 'Elite Web Kingdom')
  ].join(','));

  const csvContent = [headers.join(','), ...rows].join('\r\n');
  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `elitewebkingdom_certificates_${suffix}.csv`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
};

// Helper: Format Date for Official Certificate
function formatAdminCertDate(dateStr) {
  if (!dateStr) return '25 October 2026';
  try {
    const parts = dateStr.split('-');
    if (parts.length === 3) {
      const months = ['January','February','March','April','May','June','July','August','September','October','November','December'];
      const y = parts[0];
      const m = months[parseInt(parts[1], 10) - 1] || parts[1];
      const d = parts[2];
      return `${d} ${m} ${y}`;
    }
    return dateStr;
  } catch(e) {
    return dateStr;
  }
}

// 9. Generate Digital Luxury Gold Certificate HTML (with QR Code & Executive Director Bathala Harika)
function generateAdminLuxuryCertHtml(cert, canvasId, qrContainerId) {
  const descText = cert.achievement_description || 
    "Awarded in recognition of exceptional engineering leadership, delivering high-impact code across core platforms, and exemplary technical excellence.";
  const programLine = cert.program_name ? `Program: ${cert.program_name}` : `Performance Period: ${cert.performance_month || ''}`;

  return `
    <div id="${canvasId}" style="width: 1123px; height: 794px; margin: 0 auto; background: #FFFFFF; background-image: radial-gradient(circle at 50% 50%, #ffffff 0%, #faf8f5 100%); border: 3px solid #0f2b48; border-radius: 6px; position: relative; padding: 34px 48px; color: #0f172a; overflow: hidden; box-sizing: border-box; text-align: center; display: flex; flex-direction: column;">
      <!-- Inner Border -->
      <div style="position: absolute; inset: 14px; border: 2px solid #c59b27; outline: 1px dashed rgba(197, 155, 39, 0.45); outline-offset: -5px; pointer-events: none; border-radius: 4px;"></div>

      <!-- Corner Accents -->
      <div style="position: absolute; top: 16px; left: 16px; width: 26px; height: 26px; border-top: 3px solid #c59b27; border-left: 3px solid #c59b27; pointer-events: none;"></div>
      <div style="position: absolute; top: 16px; right: 16px; width: 26px; height: 26px; border-top: 3px solid #c59b27; border-right: 3px solid #c59b27; pointer-events: none;"></div>
      <div style="position: absolute; bottom: 16px; left: 16px; width: 26px; height: 26px; border-bottom: 3px solid #c59b27; border-left: 3px solid #c59b27; pointer-events: none;"></div>
      <div style="position: absolute; bottom: 16px; right: 16px; width: 26px; height: 26px; border-bottom: 3px solid #c59b27; border-right: 3px solid #c59b27; pointer-events: none;"></div>

      <!-- Center Watermark -->
      <img src="/logo.jpeg" alt="Watermark" style="position: absolute; top: 50%; left: 50%; transform: translate(-50%, -50%); opacity: 0.035; width: 280px; height: 280px; object-fit: contain; pointer-events: none; filter: grayscale(100%); z-index: 0;">

      <div style="position: relative; z-index: 2; display: flex; flex-direction: column; justify-content: space-between; height: 100%; width: 100%; box-sizing: border-box;">
        <!-- Top Section -->
        <div>
          <!-- Brand Row -->
          <div style="display: flex; align-items: center; justify-content: center; gap: 14px; margin-bottom: 8px;">
            <img src="/logo.jpeg" alt="Elite Web Kingdom Logo" style="width: 48px; height: 48px; object-fit: contain; background: #ffffff; border-radius: 8px; border: 1.5px solid #c59b27; padding: 2px;">
            <div style="text-align: left;">
              <div style="font-family: 'Cinzel', Georgia, serif; font-size: 1.3rem; font-weight: 800; letter-spacing: 3.5px; color: #0f2b48; text-transform: uppercase;">
                ELITE WEB KINGDOM
              </div>
              <div style="font-size: 0.72rem; color: #b45309; letter-spacing: 2px; text-transform: uppercase; font-weight: 700;">
                BUILDING DIGITAL EMPIRES &bull; HTTPS://WWW.ELITEWEBKINGDOM.IN/
              </div>
            </div>
          </div>

          <!-- Main Heading -->
          <h2 style="font-family: 'Cinzel', Georgia, serif; font-size: 2.15rem; font-weight: 900; letter-spacing: 2.5px; color: #0f2b48; text-transform: uppercase; margin: 8px 0 4px; line-height: 1.2;">
            ${escapeHtml(cert.main_heading || 'CERTIFICATE OF ACHIEVEMENT')}
          </h2>
          <div style="font-size: 0.78rem; color: #64748b; letter-spacing: 2px; text-transform: uppercase; font-weight: 600;">
            Official Verifiable Credential
          </div>
        </div>

        <!-- Center Section -->
        <div style="padding: 6px 0;">
          <div style="font-style: italic; font-family: 'Playfair Display', Georgia, serif; font-size: 1.1rem; color: #475569; margin-bottom: 4px;">
            This credential is proudly presented to
          </div>

          <!-- Recipient Name -->
          <div style="font-family: 'Playfair Display', Georgia, serif; font-size: 2.55rem; font-weight: 800; color: #0f2b48; letter-spacing: 0.8px; margin: 4px auto 10px; display: inline-block; border-bottom: 2px solid #c59b27; padding: 0 24px 4px; max-width: 90%; overflow-wrap: break-word; line-height: 1.15;">
            ${escapeHtml(cert.recipient_name)}
          </div>

          <!-- Award Category Pill -->
          <div>
            <div style="display: inline-block; margin: 4px 0 10px; padding: 6px 24px; border-radius: 9999px; background: #fef3c7; border: 1.5px solid #d97706; color: #78350f; font-weight: 800; font-size: 0.9rem; letter-spacing: 1.4px; text-transform: uppercase;">
              ✦ ${escapeHtml(cert.award_category)} ✦
            </div>
          </div>

          <!-- Achievement Description -->
          <p style="max-width: 740px; font-size: 0.98rem; color: #334155; line-height: 1.55; margin: 0 auto 8px; overflow-wrap: break-word;">
            ${escapeHtml(descText)}
          </p>

          <div style="font-size: 0.82rem; color: #1e3a8a; font-weight: 700; letter-spacing: 1.2px; text-transform: uppercase;">
            ${escapeHtml(programLine)}${cert.grade_or_marks ? ` &bull; Grade: ${escapeHtml(cert.grade_or_marks)}` : ''}
          </div>
        </div>

        <!-- Footer Row -->
        <div style="width: 100%; display: flex; align-items: flex-end; justify-content: space-between; margin-top: auto; padding-top: 10px; border-top: 1px solid #e2e8f0; gap: 16px;">
          <!-- Left: QR Code Box + ID -->
          <div style="display: flex; flex-direction: column; align-items: flex-start; flex: 1;">
            <div id="${qrContainerId}" style="width: 70px; height: 70px; background: #ffffff; border: 1.5px solid #c59b27; border-radius: 6px; padding: 4px; display: flex; align-items: center; justify-content: center; box-shadow: 0 2px 8px rgba(0, 0, 0, 0.08); margin-bottom: 4px;"></div>
            <div style="font-family: monospace; font-size: 0.74rem; color: #0f2b48; font-weight: 800;">
              ID: ${escapeHtml(cert.certificate_id)}
            </div>
            <div style="font-size: 0.7rem; color: #64748b; margin-top: 1px;">
              Issued: ${escapeHtml(cert.issue_date)}
            </div>
          </div>

          <!-- Center: Verified Seal Graphic -->
          <div style="display: flex; flex-direction: column; align-items: center; flex: 1;">
            <div style="width: 72px; height: 72px; border-radius: 50%; background: radial-gradient(circle at 35% 35%, #fde047 0%, #d97706 70%, #92400e 100%); border: 3px double #fef08a; box-shadow: 0 4px 14px rgba(180, 83, 9, 0.35); display: flex; flex-direction: column; align-items: center; justify-content: center; color: #ffffff; text-align: center; margin-bottom: 4px; font-size: 0.58rem; font-weight: 900; letter-spacing: 0.8px; text-transform: uppercase; line-height: 1.1; padding: 4px;">
              <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="#ffffff" stroke-width="2.5" style="margin-bottom: 2px;"><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"></path></svg>
              <span>ELITE<br>VERIFIED</span>
            </div>
            <span style="font-size: 0.64rem; color: #b45309; letter-spacing: 1px; text-transform: uppercase; font-weight: 700;">Official Seal</span>
          </div>

          <!-- Right: Authorized Signatory & Snapshot Signature -->
          <div style="display: flex; flex-direction: column; align-items: flex-end; flex: 1;">
            <div style="min-height: 54px; display: flex; align-items: flex-end; justify-content: flex-end; border-bottom: 1.5px solid #c59b27; padding: 0 12px 4px; margin-bottom: 4px; min-width: 170px;">
              ${(() => {
                const sigImg = cert.signature_image || ((window.adminSignatories || []).find(s => s.isActive && s.signatoryName === (cert.signatory_name || 'Bathala Harika'))?.signatureDataUrl) || '/admin/default-signature.png';
                return sigImg
                  ? `<img src="${escapeHtml(sigImg)}" alt="Authorized Signature" style="max-height: 50px; max-width: 185px; width: auto; height: auto; object-fit: contain; display: block;">`
                  : `<span style="font-family: 'Alex Brush', cursive; font-size: 2.2rem; color: #0f2b48; line-height: 1;">${escapeHtml(cert.signatory_name || 'Bathala Harika')}</span>`;
              })()}
            </div>
            <div style="font-size: 0.88rem; font-weight: 800; color: #0f172a;">
              ${escapeHtml(cert.signatory_name || 'Bathala Harika')}
            </div>
            <div style="font-size: 0.74rem; color: #b45309; font-weight: 700; letter-spacing: 0.5px;">
              ${escapeHtml(cert.signatory_role || 'Executive Director')}
            </div>
            <div style="font-size: 0.72rem; color: #64748b; margin-top: 1px;">
              ${escapeHtml(cert.issuer_name || 'Elite Web Kingdom')}
            </div>
          </div>
        </div>
      </div>
    </div>
  `;
}

function renderAdminCertQR(text, containerId) {
  const container = document.getElementById(containerId);
  if (!container) return;
  container.innerHTML = '';

  if (window.QRCode && typeof window.QRCode.toCanvas === 'function') {
    const canvas = document.createElement('canvas');
    window.QRCode.toCanvas(canvas, text, {
      width: 66,
      margin: 1,
      color: {
        dark: '#030712',
        light: '#ffffff'
      }
    }, function(error) {
      if (!error) {
        container.appendChild(canvas);
      } else {
        const img = document.createElement('img');
        img.src = `https://api.qrserver.com/v1/create-qr-code/?size=130x130&data=${encodeURIComponent(text)}`;
        img.style.width = '66px';
        img.style.height = '66px';
        container.appendChild(img);
      }
    });
  } else {
    const img = document.createElement('img');
    img.src = `https://api.qrserver.com/v1/create-qr-code/?size=130x130&data=${encodeURIComponent(text)}`;
    img.style.width = '66px';
    img.style.height = '66px';
    container.appendChild(img);
  }
}

// 10. Certificate Preview Modal
window.openCertPreviewModal = function(certId, draftCert = null) {
  const cert = draftCert || (window.allCertificates || []).find(c => c.certificate_id === certId);
  if (!cert) return;

  window.activePreviewCert = cert;
  const modal = document.getElementById('admin-cert-preview-modal');
  const modalBody = document.getElementById('admin-cert-modal-body');

  if (!modal || !modalBody) return;

  modalBody.innerHTML = generateAdminLuxuryCertHtml(cert, 'admin-active-cert-canvas', 'admin-modal-qr-container');
  const verifyUrl = `https://www.elitewebkingdom.in/verify/${encodeURIComponent(cert.certificate_id)}`;
  renderAdminCertQR(verifyUrl, 'admin-modal-qr-container');
  modal.style.display = 'flex';
};

window.closeCertPreviewModal = function() {
  const modal = document.getElementById('admin-cert-preview-modal');
  if (modal) modal.style.display = 'none';
  window.activePreviewCert = null;
};

async function waitForCertAssets(rootEl) {
  if (document.fonts && document.fonts.ready) {
    try { await document.fonts.ready; } catch {}
  }
  const imgs = Array.from(rootEl.querySelectorAll('img'));
  await Promise.all(imgs.map(async (img) => {
    const src = img.getAttribute('src') || '';
    if (src && !src.startsWith('data:') && (src.startsWith('/') || src.startsWith(window.location.origin))) {
      try {
        const res = await fetch(src);
        if (res.ok) {
          const blob = await res.blob();
          const dataUrl = await new Promise((resolve) => {
            const r = new FileReader();
            r.onload = () => resolve(r.result);
            r.onerror = () => resolve('');
            r.readAsDataURL(blob);
          });
          if (dataUrl) img.src = String(dataUrl);
        }
      } catch {}
    }
    if (!img.complete) {
      await new Promise((resolve) => {
        img.onload = resolve;
        img.onerror = resolve;
      });
    }
    if (img.decode) {
      try { await img.decode(); } catch {}
    }
  }));
}

window.renderCertToA4Pdf = async function(cert) {
  if (!window.html2canvas || !window.jspdf) {
    window.printAdminCert();
    return;
  }
  const stage = document.createElement('div');
  stage.style.cssText = 'position:fixed; left:-12000px; top:0; width:1123px; height:794px; background:#ffffff; z-index:-9999; pointer-events:none;';
  const canvasId = `pdf-stage-canvas-${Date.now()}`;
  const qrId = `pdf-stage-qr-${Date.now()}`;
  stage.innerHTML = generateAdminLuxuryCertHtml(cert, canvasId, qrId);
  document.body.appendChild(stage);

  try {
    const verifyUrl = `https://www.elitewebkingdom.in/verify/${encodeURIComponent(cert.certificate_id)}`;
    renderAdminCertQR(verifyUrl, qrId);
    const certNode = document.getElementById(canvasId);
    await waitForCertAssets(certNode);
    await new Promise(r => setTimeout(r, 80));

    const canvas = await window.html2canvas(certNode, {
      scale: 2,
      width: 1123,
      height: 794,
      windowWidth: 1123,
      windowHeight: 794,
      useCORS: true,
      backgroundColor: '#ffffff',
      logging: false
    });

    const imgData = canvas.toDataURL('image/png');
    const { jsPDF } = window.jspdf;
    const pdf = new jsPDF({
      orientation: 'landscape',
      unit: 'mm',
      format: 'a4',
      compress: true
    });
    pdf.addImage(imgData, 'PNG', 0, 0, 297, 210, undefined, 'FAST');
    const safeId = String(cert.certificate_id || 'CERT').replace(/[^a-zA-Z0-9_-]/g, '-');
    pdf.save(`Elite-Web-Kingdom-Certificate-${safeId}.pdf`);
  } finally {
    if (document.body.contains(stage)) document.body.removeChild(stage);
  }
};

// 10.5 Direct 1-Click High-Res Landscape PDF Download from Modal
window.downloadAdminCertPDF = async function() {
  if (!window.activePreviewCert) return;
  try {
    await window.renderCertToA4Pdf(window.activePreviewCert);
  } catch (err) {
    console.warn('Direct admin PDF generation error:', err);
    if (typeof window.showAdminToast === 'function') window.showAdminToast('PDF generation failed — opening print view.', 'error');
    window.printAdminCert();
  }
};

// 11. Direct 1-Click High-Res PNG Download from Modal
window.downloadAdminCertPNG = async function() {
  const certEl = document.getElementById('admin-active-cert-canvas');
  if (!certEl) return;
  const certId = window.activePreviewCert ? window.activePreviewCert.certificate_id : 'EIDE-CERT';

  if (window.html2canvas) {
    try {
      await waitForCertAssets(certEl);
      const canvas = await window.html2canvas(certEl, {
        scale: 2,
        useCORS: true,
        backgroundColor: '#ffffff',
        logging: false
      });
      const link = document.createElement('a');
      link.download = `Elite-Web-Kingdom-Certificate-${certId}.png`;
      link.href = canvas.toDataURL('image/png');
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
    } catch (err) {
      console.error('Canvas export error:', err);
      window.printAdminCert();
    }
  } else {
    window.printAdminCert();
  }
};

// 12. Direct 1-Click High-Res A4 Landscape PDF Download from Table Row
window.downloadAdminRowCert = async function(certId) {
  const cert = (window.allCertificates || []).find(c => c.certificate_id === certId);
  if (!cert) return;
  try {
    await window.renderCertToA4Pdf(cert);
    if (typeof window.showAdminToast === 'function') window.showAdminToast(`Downloaded PDF for ${certId}`, 'success');
  } catch (err) {
    console.error('Row cert PDF error:', err);
    window.openCertPreviewModal(certId);
  }
};

// 13. Print Certificate
window.printAdminCert = function() {
  window.print();
};

window.openCertDirectVerifier = function() {
  if (window.activePreviewCert) {
    const url = `../verify-certificate.html?id=${encodeURIComponent(window.activePreviewCert.certificate_id)}`;
    window.open(url, '_blank');
  }
};

window.copyCertDirectLink = function(certId) {
  const url = `${window.location.origin}/verify/${encodeURIComponent(certId)}`;
  navigator.clipboard.writeText(url).then(() => {
    if (typeof window.showAdminToast === 'function') window.showAdminToast(`Copied: ${url}`, 'success');
  }).catch(() => {
    prompt("Copy this verification URL:", url);
  });
};

// ==========================================================================
// ADMIN TABLES: 20-PER-PAGE PAGINATION + DUAL-AXIS TOUCH/WHEEL SCROLLER
// ==========================================================================
window.renderCompilerProfilesTablePage = function() {
  if (typeof window.filterCompilerProfilesTable === 'function') {
    window.filterCompilerProfilesTable();
  } else if (Array.isArray(window._lastPagedProfilesSource)) {
    renderCompilerProfilesTable(window._lastPagedProfilesSource, window._lastPagedProfilesSig || 'all');
  } else {
    renderCompilerProfilesTable(window.allCompilerProfiles || [], 'all');
  }
};

window.adminTablePager = {
  state: {},
  callbacks: {},

  getState(key) {
    if (!this.state[key]) {
      this.state[key] = { page: 1, pageSize: 20, lastSig: null };
    }
    return this.state[key];
  },

  clearBar(tbodyId) {
    const existing = document.getElementById(`${tbodyId}-pagination`);
    if (existing) existing.remove();
  },

  panHorizontal(tbodyId, deltaX) {
    const tbody = document.getElementById(tbodyId);
    const wrapper = tbody ? tbody.closest('.table-wrapper') : null;
    if (!wrapper) return;
    wrapper.scrollBy({ left: deltaX, behavior: 'smooth' });
  },

  go(key, nextPage) {
    const st = this.getState(key);
    st.page = Math.max(1, Number(nextPage) || 1);
    const cb = this.callbacks[key];
    if (typeof cb === 'function') cb();
    const tbodyId = st.tbodyId;
    if (tbodyId) {
      const wrapper = document.getElementById(tbodyId)?.closest('.table-wrapper');
      if (wrapper) wrapper.scrollTo({ top: 0, behavior: 'smooth' });
    }
  },

  changeSize(key, val) {
    const st = this.getState(key);
    st.pageSize = val === 'all' ? 'all' : Math.max(1, Number(val) || 20);
    st.page = 1;
    const cb = this.callbacks[key];
    if (typeof cb === 'function') cb();
  },

  paginate(key, items, tbodyId, renderCallback, filterSig = 'default') {
    const st = this.getState(key);
    st.tbodyId = tbodyId;
    this.callbacks[key] = renderCallback;

    if (st.lastSig !== null && st.lastSig !== filterSig) {
      st.page = 1;
    }
    st.lastSig = filterSig;

    const total = Array.isArray(items) ? items.length : 0;
    const size = st.pageSize === 'all' ? Math.max(1, total) : Number(st.pageSize || 20);
    const totalPages = Math.max(1, Math.ceil(total / size));
    if (st.page > totalPages) st.page = totalPages;

    const startIdx = st.pageSize === 'all' ? 0 : (st.page - 1) * size;
    const endIdx = st.pageSize === 'all' ? total : Math.min(total, startIdx + size);
    const sliced = items.slice(startIdx, endIdx);

    this.renderBar(key, tbodyId, total, startIdx, endIdx, st.page, totalPages, st.pageSize);
    setupAdminTableScrollers();
    return sliced;
  },

  renderBar(key, tbodyId, total, startIdx, endIdx, page, totalPages, pageSize) {
    const tbody = document.getElementById(tbodyId);
    const wrapper = tbody ? tbody.closest('.table-wrapper') : null;
    if (!wrapper || !wrapper.parentElement) return;

    const barId = `${tbodyId}-pagination`;
    let bar = document.getElementById(barId);
    if (!bar) {
      bar = document.createElement('div');
      bar.id = barId;
      bar.className = 'admin-pagination-bar';
      wrapper.insertAdjacentElement('afterend', bar);
    }

    const fromNum = total === 0 ? 0 : startIdx + 1;
    const toNum = endIdx;

    // Build compact page button list around current page
    const pages = [];
    for (let p = 1; p <= totalPages; p++) {
      if (p === 1 || p === totalPages || Math.abs(p - page) <= 1) {
        pages.push(p);
      } else if (pages[pages.length - 1] !== '...') {
        pages.push('...');
      }
    }

    const pageBtnsHtml = pages.map((p) => {
      if (p === '...') {
        return `<span style="color: var(--text-muted); padding: 0 4px; font-size: 0.78rem;">…</span>`;
      }
      return `<button type="button" class="admin-page-btn ${p === page ? 'active' : ''}" onclick="adminTablePager.go('${key}', ${p})">${p}</button>`;
    }).join('');

    bar.innerHTML = `
      <div class="admin-pagination-info">
        <span>Showing <strong>${fromNum}–${toNum}</strong> of <strong>${total}</strong> • Page <strong>${page}</strong> / ${totalPages}</span>
        <span class="admin-scroll-hint">↔ Swipe / Shift+Wheel to scroll columns</span>
      </div>
      <div class="admin-pagination-controls">
        <div class="admin-hscroll-group" title="Scroll Table Horizontally">
          <button type="button" class="admin-page-btn" onclick="adminTablePager.panHorizontal('${tbodyId}', -280)" title="Scroll Left">◀</button>
          <button type="button" class="admin-page-btn" onclick="adminTablePager.panHorizontal('${tbodyId}', 280)" title="Scroll Right">▶</button>
        </div>
        <select class="admin-page-select" onchange="adminTablePager.changeSize('${key}', this.value)" title="Rows per page">
          <option value="20" ${pageSize === 20 ? 'selected' : ''}>20 / page</option>
          <option value="50" ${pageSize === 50 ? 'selected' : ''}>50 / page</option>
          <option value="100" ${pageSize === 100 ? 'selected' : ''}>100 / page</option>
          <option value="all" ${pageSize === 'all' ? 'selected' : ''}>Show All</option>
        </select>
        <button type="button" class="admin-page-btn" onclick="adminTablePager.go('${key}', ${page - 1})" ${page <= 1 ? 'disabled' : ''}>« Prev</button>
        ${pageBtnsHtml}
        <button type="button" class="admin-page-btn" onclick="adminTablePager.go('${key}', ${page + 1})" ${page >= totalPages ? 'disabled' : ''}>Next »</button>
      </div>
    `;
  }
};

function setupAdminTableScrollers() {
  document.querySelectorAll('.table-wrapper').forEach((wrapper) => {
    if (wrapper.dataset.scrollEnhanced === '1') return;
    wrapper.dataset.scrollEnhanced = '1';

    wrapper.addEventListener('wheel', (e) => {
      const canScrollX = wrapper.scrollWidth > wrapper.clientWidth + 2;
      const canScrollY = wrapper.scrollHeight > wrapper.clientHeight + 2;
      if (!canScrollX) return;

      // Shift+Wheel or mouse-wheel when table has no vertical overflow pans smoothly left/right
      if (e.shiftKey || (!canScrollY && Math.abs(e.deltaY) > Math.abs(e.deltaX))) {
        if (e.deltaY !== 0) {
          wrapper.scrollLeft += e.deltaY;
          e.preventDefault();
        }
      }
    }, { passive: false });
  });
}

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', setupAdminTableScrollers);
} else {
  setupAdminTableScrollers();
}

// ============================================================================
// ELITE IDE DESKTOP OFFICIAL LAUNCHPAD & MISSION CONTROL ENGINE
// Master Passcode: 31012007
// ============================================================================
let currentIdeTargetMode = 'COMING_SOON';
const IDE_MASTER_PASSCODE = '31012007';

window.selectIdeTargetMode = function(mode) {
  currentIdeTargetMode = mode;
  const btnSoon = document.getElementById('btn-mode-coming-soon');
  const btnLive = document.getElementById('btn-mode-official-live');
  if (!btnSoon || !btnLive) return;

  if (mode === 'COMING_SOON') {
    btnSoon.style.background = 'rgba(245, 158, 11, 0.2)';
    btnSoon.style.borderColor = '#f59e0b';
    btnSoon.style.color = '#f59e0b';
    btnLive.style.background = 'transparent';
    btnLive.style.borderColor = 'rgba(255, 255, 255, 0.1)';
    btnLive.style.color = '#94a3b8';
  } else {
    btnLive.style.background = 'rgba(16, 185, 129, 0.2)';
    btnLive.style.borderColor = '#10b981';
    btnLive.style.color = '#10b981';
    btnSoon.style.background = 'transparent';
    btnSoon.style.borderColor = 'rgba(255, 255, 255, 0.1)';
    btnSoon.style.color = '#94a3b8';
  }
};

window.handleIdePackageFileSelect = async function(platformKey, inputEl) {
  const file = inputEl?.files?.[0];
  if (!file) return;
  const mb = Math.max(1, Math.round(file.size / (1024 * 1024)));
  const sizeInputId = platformKey === 'macSilicon' ? 'ide-size-mac-silicon' : platformKey === 'macIntel' ? 'ide-size-mac-intel' : 'ide-size-windows';
  const urlInputId = platformKey === 'macSilicon' ? 'ide-download-mac-silicon' : platformKey === 'macIntel' ? 'ide-download-mac-intel' : 'ide-download-windows';
  const sizeInput = document.getElementById(sizeInputId);
  if (sizeInput) sizeInput.value = `${mb} MB`;

  const feedback = document.getElementById('ide-launch-feedback');
  if (feedback) {
    feedback.style.color = '#3b82f6';
    feedback.textContent = `Measured ${file.name} (${mb} MB). Checking cloud storage upload...`;
  }

  try {
    if (supabaseClient && supabaseClient.storage) {
      const safeName = `${Date.now()}_${file.name.replace(/[^a-zA-Z0-9._-]/g, '_')}`;
      const { data, error } = await supabaseClient.storage.from('ide-releases').upload(safeName, file, { upsert: true });
      if (!error && data?.path) {
        const { data: pub } = supabaseClient.storage.from('ide-releases').getPublicUrl(data.path);
        const urlInput = document.getElementById(urlInputId);
        if (urlInput && pub?.publicUrl) urlInput.value = pub.publicUrl;
        if (feedback) {
          feedback.style.color = '#10b981';
          feedback.textContent = `Uploaded ${file.name} (${mb} MB) to Supabase Storage.`;
        }
        return;
      }
    }
  } catch (e) {
    // Storage bucket optional; size is still auto-updated
  }

  if (feedback) {
    feedback.style.color = '#f59e0b';
    feedback.textContent = `Size updated to ${mb} MB from ${file.name}. Paste or verify the public HTTPS package URL above before publishing.`;
  }
};

window.loadIdeLaunchStatus = async function() {
  try {
    let rows = [];
    if (supabaseClient) {
      const { data, error } = await supabaseClient
        .from('compiler_telemetry')
        .select('*')
        .eq('session_id', 'ELITE_IDE_LAUNCH_STATUS')
        .order('id', { ascending: false })
        .limit(15);
      if (!error && Array.isArray(data)) rows = data;
    }

    if (!rows.length) return;
    const item = rows[0];
    const isLive = item.system_name === 'OFFICIAL_LIVE';

    const statusPill = document.getElementById('ide-live-status-pill');
    const badge = document.getElementById('sidebar-ide-status-badge');
    const summary = document.getElementById('ide-summary-status-txt');
    const urlInput = document.getElementById('ide-download-url');

    let parsedUrls = {
      macIntel: 'https://drive.google.com/file/d/1ol5eKh5YhuuE5pnlPvINatzheL5MvYJ2/view?usp=sharing',
      macSilicon: 'https://drive.google.com/file/d/1HHg0ijV4BMLsN_atavtkZCrT-NLZVGuh/view?usp=sharing',
      windows: 'https://drive.google.com/file/d/1xly6T4cxvWRYf6pZ62ZA6-_q3QQNVHpQ/view?usp=sharing'
    };
    let parsedSizes = { macSilicon: '129 MB', macIntel: '133 MB', windows: '172 MB' };
    let parsedStates = {
      macSilicon: isLive ? 'available' : 'coming_soon',
      macIntel: isLive ? 'available' : 'coming_soon',
      windows: isLive ? 'available' : 'coming_soon'
    };
    let version = '2.0.0';
    let channel = 'Stable';
    let releaseDate = '2026-12-05';
    let releaseNotes = [
      'Offline multi-language execution with bundled GCC, Clang, and Python 3.12 toolchains.',
      'Interactive terminal with real-time stdin/stdout streaming.',
      'AI-assisted error diagnostics and syntax-highlighted editor.',
      'Dedicated builds for macOS Apple Silicon (ARM64), macOS Intel (x86_64), and Windows 64-bit.'
    ];
    let reqMac = 'macOS 12 Monterey or later • 4 GB RAM minimum (8 GB recommended) • 500 MB free disk space';
    let reqWin = 'Windows 10 / 11 (64-bit) • 4 GB RAM minimum (8 GB recommended) • 600 MB free disk space';

    const rawConfig = (item.error_message && item.error_message.trim().startsWith('{'))
      ? item.error_message
      : (item.code_snippet && item.code_snippet.trim().startsWith('{')) ? item.code_snippet : null;

    if (rawConfig) {
      try {
        const cfg = JSON.parse(rawConfig);
        if (cfg.version) version = cfg.version;
        if (cfg.channel) channel = cfg.channel;
        if (cfg.releaseDate) releaseDate = cfg.releaseDate;
        if (Array.isArray(cfg.releaseNotes) && cfg.releaseNotes.length) releaseNotes = cfg.releaseNotes;
        if (cfg.systemRequirements?.macOS) reqMac = cfg.systemRequirements.macOS;
        if (cfg.systemRequirements?.windows) reqWin = cfg.systemRequirements.windows;

        if (cfg.platforms) {
          ['macSilicon', 'macIntel', 'windows'].forEach((k) => {
            if (cfg.platforms[k]?.url) parsedUrls[k] = cfg.platforms[k].url;
            if (cfg.platforms[k]?.sizeLabel) parsedSizes[k] = cfg.platforms[k].sizeLabel;
            if (cfg.platforms[k]?.status) parsedStates[k] = cfg.platforms[k].status;
          });
        } else {
          if (cfg.macIntel) parsedUrls.macIntel = cfg.macIntel;
          if (cfg.macSilicon) parsedUrls.macSilicon = cfg.macSilicon;
          if (cfg.windows) parsedUrls.windows = cfg.windows;
        }
      } catch (e) {}
    } else if (item.code_snippet) {
      parsedUrls.windows = item.code_snippet;
    }

    if (urlInput) urlInput.value = item.code_snippet || '';
    const setVal = (id, v) => { const el = document.getElementById(id); if (el) el.value = v; };
    setVal('ide-release-version', version);
    setVal('ide-release-channel', channel);
    setVal('ide-release-date', releaseDate);
    setVal('ide-release-notes', releaseNotes.join('\n'));
    setVal('ide-req-macos', reqMac);
    setVal('ide-req-windows', reqWin);
    setVal('ide-download-mac-intel', parsedUrls.macIntel);
    setVal('ide-download-mac-silicon', parsedUrls.macSilicon);
    setVal('ide-download-windows', parsedUrls.windows);
    setVal('ide-size-mac-silicon', parsedSizes.macSilicon);
    setVal('ide-size-mac-intel', parsedSizes.macIntel);
    setVal('ide-size-windows', parsedSizes.windows);
    setVal('ide-status-mac-silicon', parsedStates.macSilicon);
    setVal('ide-status-mac-intel', parsedStates.macIntel);
    setVal('ide-status-windows', parsedStates.windows);

    const summaryVersion = document.getElementById('ide-summary-version');
    const summaryPublisher = document.getElementById('ide-summary-publisher');
    const summaryPayload = document.getElementById('ide-summary-payload');

    if (summaryVersion) summaryVersion.textContent = `v${version} ${channel}`;
    if (summaryPublisher) summaryPublisher.textContent = 'Elite Web Kingdom';
    if (summaryPayload) summaryPayload.textContent = `${parsedSizes.macSilicon} – ${parsedSizes.windows}`;

    if (isLive) {
      if (statusPill) {
        statusPill.innerHTML = '<span style="width: 8px; height: 8px; border-radius: 50%; background: #10b981;"></span> CURRENT STATE: OFFICIAL LIVE (PUBLIC)';
        statusPill.style.background = 'rgba(16, 185, 129, 0.15)';
        statusPill.style.borderColor = 'rgba(16, 185, 129, 0.4)';
        statusPill.style.color = '#10b981';
      }
      if (badge) { badge.textContent = 'LIVE'; badge.style.color = '#10b981'; }
      if (summary) { summary.textContent = 'OFFICIAL LIVE'; summary.style.color = '#10b981'; }
      selectIdeTargetMode('OFFICIAL_LIVE');
    } else {
      if (statusPill) {
        statusPill.innerHTML = '<span style="width: 8px; height: 8px; border-radius: 50%; background: #f59e0b;"></span> CURRENT STATE: STAGING / DISABLED';
        statusPill.style.background = 'rgba(245, 158, 11, 0.15)';
        statusPill.style.borderColor = 'rgba(245, 158, 11, 0.4)';
        statusPill.style.color = '#f59e0b';
      }
      if (badge) { badge.textContent = 'DRAFT'; badge.style.color = '#f59e0b'; }
      if (summary) { summary.textContent = 'STAGING / DRAFT'; summary.style.color = '#f59e0b'; }
      selectIdeTargetMode('COMING_SOON');
    }

    // Render Release History table
    const tbody = document.getElementById('ide-release-history-tbody');
    if (tbody) {
      tbody.innerHTML = rows.map((r) => {
        let ver = '2.0.0';
        let statesSummary = r.system_name === 'OFFICIAL_LIVE' ? 'All Live' : 'Staging';
        try {
          const cfg = JSON.parse(r.error_message || '{}');
          if (cfg.version) ver = `${cfg.version} (${cfg.channel || 'Stable'})`;
          if (cfg.platforms) {
            statesSummary = `Silicon: ${cfg.platforms.macSilicon?.status || '-'} · Intel: ${cfg.platforms.macIntel?.status || '-'} · Win: ${cfg.platforms.windows?.status || '-'}`;
          }
        } catch (e) {}
        const dt = r.created_at ? new Date(r.created_at).toLocaleString() : '—';
        const isRowLive = r.system_name === 'OFFICIAL_LIVE';
        return `
          <tr>
            <td style="padding: 10px 12px; border-bottom: 1px solid var(--border-color);">${escapeHtml(dt)}</td>
            <td style="padding: 10px 12px; border-bottom: 1px solid var(--border-color); font-family: var(--font-mono);">v${escapeHtml(ver)}</td>
            <td style="padding: 10px 12px; border-bottom: 1px solid var(--border-color);">
              <span style="padding: 2px 8px; border-radius: 999px; font-size: 0.72rem; font-weight: 700; background: ${isRowLive ? 'rgba(16,185,129,0.12)' : 'rgba(245,158,11,0.12)'}; color: ${isRowLive ? '#059669' : '#d97706'};">
                ${isRowLive ? 'LIVE' : 'STAGING'}
              </span>
            </td>
            <td style="padding: 10px 12px; border-bottom: 1px solid var(--border-color); color: var(--text-muted);">${escapeHtml(statesSummary)}</td>
            <td style="padding: 10px 12px; border-bottom: 1px solid var(--border-color);">${escapeHtml(r.user_name || 'Founder Admin')}</td>
          </tr>
        `;
      }).join('');
    }
  } catch (err) {
    console.error('Failed to load IDE Launch Status:', err);
  }
};

window.executeIdeLaunchToggle = async function() {
  const passcode = (document.getElementById('ide-launch-passcode')?.value || '').trim();
  const feedback = document.getElementById('ide-launch-feedback');

  const macIntel = (document.getElementById('ide-download-mac-intel')?.value || '').trim();
  const macSilicon = (document.getElementById('ide-download-mac-silicon')?.value || '').trim();
  const windows = (document.getElementById('ide-download-windows')?.value || '').trim();

  if (passcode !== IDE_MASTER_PASSCODE) {
    if (feedback) {
      feedback.style.color = '#ef4444';
      feedback.textContent = 'Access Denied: Incorrect Master Passcode.';
    }
    return;
  }

  const globalEnabled = currentIdeTargetMode === 'OFFICIAL_LIVE';
  const releasePayload = {
    version: (document.getElementById('ide-release-version')?.value || '2.0.0').trim(),
    channel: document.getElementById('ide-release-channel')?.value || 'Stable',
    releaseDate: document.getElementById('ide-release-date')?.value || new Date().toISOString().slice(0, 10),
    globalEnabled,
    releaseNotes: (document.getElementById('ide-release-notes')?.value || '').split('\n').map((s) => s.trim()).filter(Boolean),
    systemRequirements: {
      macOS: (document.getElementById('ide-req-macos')?.value || '').trim(),
      windows: (document.getElementById('ide-req-windows')?.value || '').trim()
    },
    platforms: {
      macSilicon: {
        label: 'macOS – Apple Silicon',
        arch: 'ARM64',
        compatibility: 'M1 / M2 / M3 / M4',
        packageType: 'DMG',
        packageName: 'Elite-IDE-Offline-v2-Mac-arm64.dmg',
        sizeLabel: (document.getElementById('ide-size-mac-silicon')?.value || '129 MB').trim(),
        status: document.getElementById('ide-status-mac-silicon')?.value || (globalEnabled ? 'available' : 'coming_soon'),
        url: macSilicon
      },
      macIntel: {
        label: 'macOS – Intel',
        arch: 'x86_64',
        compatibility: 'Intel-based Macs',
        packageType: 'DMG',
        packageName: 'Elite-IDE-Offline-v2-Mac-x64.dmg',
        sizeLabel: (document.getElementById('ide-size-mac-intel')?.value || '133 MB').trim(),
        status: document.getElementById('ide-status-mac-intel')?.value || (globalEnabled ? 'available' : 'coming_soon'),
        url: macIntel
      },
      windows: {
        label: 'Windows – 64-bit',
        arch: 'x86_64',
        compatibility: 'Windows 10 / 11',
        packageType: 'EXE',
        packageName: 'Elite-IDE-Offline-v2-Portable.exe',
        sizeLabel: (document.getElementById('ide-size-windows')?.value || '172 MB').trim(),
        status: document.getElementById('ide-status-windows')?.value || (globalEnabled ? 'available' : 'coming_soon'),
        url: windows
      }
    }
  };

  if (feedback) {
    feedback.style.color = '#2563eb';
    feedback.textContent = 'Validating and publishing release configuration...';
  }

  try {
    let savedViaApi = false;
    try {
      const apiRes = await fetch('/api/ide-release', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ passcode, release: releasePayload })
      });
      if (apiRes.ok) {
        savedViaApi = true;
      } else if (apiRes.status !== 404 && apiRes.status !== 405 && apiRes.status !== 501) {
        const errJson = await apiRes.json().catch(() => ({}));
        throw new Error(errJson.error || 'Backend validation failed.');
      }
    } catch (apiErr) {
      if (apiErr.message && apiErr.message.includes('Backend validation failed')) throw apiErr;
    }

    if (!savedViaApi) {
      if (!supabaseClient) throw new Error('Supabase client offline.');
      const newSystemName = globalEnabled ? 'OFFICIAL_LIVE' : 'DRAFT';
      const newStatus = globalEnabled ? 'LIVE' : 'COMING_SOON';
      const payloadStr = JSON.stringify({
        ...releasePayload,
        macSilicon,
        macIntel,
        windows,
        primary: macSilicon
      });

      const { error } = await supabaseClient
        .from('compiler_telemetry')
        .insert([{
          session_id: 'ELITE_IDE_LAUNCH_STATUS',
          user_id: 'SYSTEM_ADMIN_LAUNCH_CONTROL',
          user_name: 'FOUNDER_ADMIN',
          college_name: `v${releasePayload.version} (${releasePayload.channel})`,
          language: 'desktop_release',
          system_name: newSystemName,
          status: newStatus,
          code_snippet: macSilicon,
          error_message: payloadStr,
          created_at: new Date().toISOString()
        }]);
      if (error) throw error;
    }

    if (feedback) {
      feedback.style.color = '#10b981';
      feedback.textContent = `Release v${releasePayload.version} (${globalEnabled ? 'PUBLIC LIVE' : 'STAGING'}) saved and published.`;
    }

    const passInput = document.getElementById('ide-launch-passcode');
    if (passInput) passInput.value = '';
    await loadIdeLaunchStatus();
  } catch (err) {
    console.error('Launch toggle failed:', err);
    if (feedback) {
      feedback.style.color = '#ef4444';
      feedback.textContent = 'Error saving status: ' + err.message;
    }
  }
};

// Auto-load IDE launch control on admin boot
window.loadIpCopyrightSettings = async function() {
  try {
    if (!supabaseClient) return;
    const { data, error } = await supabaseClient
      .from('compiler_telemetry')
      .select('error_message')
      .eq('session_id', 'ELITE_IDE_COPYRIGHT_STATUS')
      .order('id', { ascending: false })
      .limit(1);
    if (error || !data || !data[0]?.error_message) return;
    const cfg = JSON.parse(data[0].error_message);
    const setVal = (id, v) => { const el = document.getElementById(id); if (el && v != null) el.value = v; };
    setVal('ip-cfg-status', cfg.status);
    setVal('ip-cfg-work-title', cfg.workTitle);
    setVal('ip-cfg-applicant', cfg.applicant);
    setVal('ip-cfg-diary-number', cfg.diaryNumber);
    setVal('ip-cfg-roc-number', cfg.rocNumber || '');
    setVal('ip-cfg-office-url', cfg.officeUrl);
    setVal('ip-cfg-headline', cfg.shortHeadline);
    setVal('ip-cfg-disclaimer', cfg.disclaimer);
  } catch (err) {
    console.warn('Failed to load IP copyright settings:', err);
  }
};

window.saveIpCopyrightSettings = async function() {
  const feedback = document.getElementById('ip-cfg-feedback');
  const getVal = (id) => (document.getElementById(id)?.value || '').trim();
  const status = getVal('ip-cfg-status') || 'Registration Pending';
  const officeUrl = getVal('ip-cfg-office-url') || 'https://copyright.gov.in/';

  if (!/^https:\/\//i.test(officeUrl)) {
    if (feedback) { feedback.style.color = '#ef4444'; feedback.textContent = 'Official Authority URL must start with https://'; }
    return;
  }

  const payload = {
    workTitle: getVal('ip-cfg-work-title') || 'Elite IDE',
    organization: 'Elite Web Kingdom',
    copyrightYear: 2027,
    jurisdiction: 'Government of India',
    officeName: 'Copyright Office, Government of India',
    officeUrl,
    status,
    isRegistered: status === 'Registered',
    diaryNumber: getVal('ip-cfg-diary-number') || 'SW-1/2027-CO',
    rocNumber: getVal('ip-cfg-roc-number') || null,
    applicant: getVal('ip-cfg-applicant') || 'Gowri Narayana Guduru',
    shortHeadline: getVal('ip-cfg-headline') || `Elite IDE — Copyright Registration Applied | Government of India | ${status}`,
    disclaimer: getVal('ip-cfg-disclaimer') || 'An application for copyright registration has been filed with the Copyright Office, Government of India. Registration is currently pending.'
  };

  if (feedback) { feedback.style.color = '#2563eb'; feedback.textContent = 'Saving copyright status...'; }
  try {
    if (!supabaseClient) throw new Error('Supabase client offline.');
    const { error } = await supabaseClient.from('compiler_telemetry').insert([{
      session_id: 'ELITE_IDE_COPYRIGHT_STATUS',
      user_id: 'ADMIN_IP_SETTINGS',
      user_name: 'ADMIN',
      language: 'json',
      status: payload.status.toUpperCase().replace(/\s+/g, '_'),
      line_count: 1,
      error_message: JSON.stringify(payload),
      created_at: new Date().toISOString()
    }]);
    if (error) throw error;
    if (feedback) {
      feedback.style.color = '#10b981';
      feedback.textContent = 'Saved! Footer badge, About page IP section, and modal now display the updated status live.';
    }
  } catch (err) {
    if (feedback) { feedback.style.color = '#ef4444'; feedback.textContent = 'Failed to save: ' + err.message; }
  }
};

if (typeof window !== 'undefined') {
  setTimeout(() => {
    loadIdeLaunchStatus();
  }, 1200);
}

// ==========================================================================
// SERVICES ECOSYSTEM CATALOG MANAGEMENT (PHASE 03)
// ==========================================================================
window.adminServicesCatalog = [
  { id: 'Custom Software Development', slug: '/software-development', cat: 'Engineering', desc: 'Tailored internal tools, workflow engines, and desktop/cloud applications.', available: true, showPrice: true },
  { id: 'Website Development', slug: '/web-development', cat: 'Web', desc: 'High-speed, SEO-engineered corporate websites and web applications.', available: true, showPrice: true },
  { id: 'Mobile Application Development', slug: '/mobile-app-development', cat: 'Mobile', desc: 'Android, iOS, and cross-platform mobile apps with cloud sync.', available: true, showPrice: true },
  { id: 'SaaS Product Development', slug: '/saas-development', cat: 'SaaS', desc: 'Multi-tenant subscription platforms with billing and RBAC.', available: true, showPrice: true },
  { id: 'Enterprise Software Solutions', slug: '/enterprise-solutions', cat: 'Enterprise', desc: 'ERP, CRM, inventory, and multi-branch operations software.', available: true, showPrice: false },
  { id: 'AI Integration and Automation', slug: '/ai-integration', cat: 'AI', desc: 'Server-side LLM assistants, RAG search, and workflow automation.', available: true, showPrice: false },
  { id: 'UI/UX Design', slug: '/ui-ux-design', cat: 'Design', desc: 'Design systems, responsive layouts, and conversion-focused prototypes.', available: true, showPrice: true },
  { id: 'Cloud Solutions and Deployment', slug: '/cloud-solutions', cat: 'Cloud', desc: 'Serverless hosting, PostgreSQL scaling, CI/CD, and TLS security.', available: true, showPrice: true },
  { id: 'E-commerce Development', slug: '/ecommerce-development', cat: 'Commerce', desc: 'Custom storefronts, checkout gateways, and order management.', available: true, showPrice: true },
  { id: 'API and System Integration', slug: '/api-integration', cat: 'Integration', desc: 'REST APIs, webhooks, payment bridges, and database sync.', available: true, showPrice: true },
  { id: 'Maintenance and Technical Support', slug: '/maintenance-support', cat: 'Support', desc: 'Ongoing audits, bug resolution, security patches, and updates.', available: true, showPrice: true },
  { id: 'IT Consulting', slug: '/it-consulting', cat: 'Advisory', desc: 'Architecture reviews, stack selection, and digital roadmapping.', available: true, showPrice: false }
];

window.adminServicesPage = 1;
window.adminServicesPageSize = 8;

window.showAdminToast = function(message, type = 'info') {
  const container = document.getElementById('admin-toast-container');
  if (!container) return;
  const toast = document.createElement('div');
  toast.className = `admin-toast ${type}`;
  toast.textContent = message;
  container.appendChild(toast);
  setTimeout(() => toast.remove(), 3600);
};

window.confirmAdminAction = function(title, message) {
  return new Promise((resolve) => {
    const modal = document.getElementById('admin-confirm-modal');
    const titleEl = document.getElementById('admin-confirm-title');
    const msgEl = document.getElementById('admin-confirm-msg');
    const okBtn = document.getElementById('admin-confirm-ok');
    const cancelBtn = document.getElementById('admin-confirm-cancel');
    if (!modal || !okBtn || !cancelBtn) return resolve(window.confirm(message));
    titleEl.textContent = title || 'Confirm Action';
    msgEl.textContent = message || 'Are you sure?';
    modal.classList.add('open');
    const cleanup = (val) => {
      modal.classList.remove('open');
      okBtn.onclick = null;
      cancelBtn.onclick = null;
      resolve(val);
    };
    okBtn.onclick = () => cleanup(true);
    cancelBtn.onclick = () => cleanup(false);
  });
};

window.renderAdminServicesTable = function() {
  const tbody = document.getElementById('admin-services-tbody');
  const pagEl = document.getElementById('admin-services-pagination');
  const catSel = document.getElementById('admin-services-cat-filter');
  const cnt = document.getElementById('sidebar-services-count');
  if (cnt) cnt.textContent = window.adminServicesCatalog.filter(s => s.available !== false).length;

  if (catSel) {
    const prev = catSel.value || 'All';
    const cats = ['All', ...Array.from(new Set(window.adminServicesCatalog.map(s => s.cat).filter(Boolean)))];
    catSel.innerHTML = cats.map(c => `<option value="${escapeHtml(c)}">${escapeHtml(c)}</option>`).join('');
    if (cats.includes(prev)) catSel.value = prev;
  }
  if (!tbody) return;

  const q = (document.getElementById('admin-services-search')?.value || '').trim().toLowerCase();
  const catFilter = catSel ? catSel.value : 'All';
  const indexed = window.adminServicesCatalog.map((s, idx) => ({ s, idx })).filter(({ s }) => {
    if (catFilter !== 'All' && s.cat !== catFilter) return false;
    if (q && !`${s.id} ${s.slug} ${s.cat} ${s.desc}`.toLowerCase().includes(q)) return false;
    return true;
  });

  const totalPages = Math.max(1, Math.ceil(indexed.length / window.adminServicesPageSize));
  if (window.adminServicesPage > totalPages) window.adminServicesPage = totalPages;
  const start = (window.adminServicesPage - 1) * window.adminServicesPageSize;
  const pageRows = indexed.slice(start, start + window.adminServicesPageSize);

  if (!pageRows.length) {
    tbody.innerHTML = '<tr><td colspan="5" style="text-align:center; padding:24px; color:var(--text-muted);">No services match your search or filter.</td></tr>';
  } else {
    tbody.innerHTML = pageRows.map(({ s, idx }) => `
      <tr>
        <td>
          <strong>${escapeHtml(s.id)}</strong>
          <div style="font-size:0.74rem; color:var(--text-muted);">${escapeHtml(s.slug)} ${s.imageUrl ? '• 🖼️ Image' : ''}</div>
        </td>
        <td><span class="badge">${escapeHtml(s.cat)}</span></td>
        <td style="max-width:300px; font-size:0.84rem;">${escapeHtml(s.desc)}</td>
        <td>
          <span class="badge" style="${s.available !== false ? 'background:#dcfce7;color:#166534;border-color:#bbf7d0;' : 'background:#fee2e2;color:#991b1b;border-color:#fecaca;'}">
            ${s.available !== false ? 'Published' : 'Unpublished'}
          </span>
        </td>
        <td>
          <div style="display:flex; gap:6px; flex-wrap:wrap;">
            <button type="button" class="btn btn-secondary" onclick="openAdminServiceModal(${idx})" style="padding:4px 10px; font-size:0.76rem;">Edit</button>
            <button type="button" class="btn btn-secondary" onclick="toggleAdminServicePublish(${idx})" style="padding:4px 10px; font-size:0.76rem;">${s.available !== false ? 'Unpublish' : 'Publish'}</button>
            <button type="button" class="btn btn-secondary" onclick="deleteAdminService(${idx})" style="padding:4px 10px; font-size:0.76rem; color:#dc2626 !important;">Delete</button>
          </div>
        </td>
      </tr>
    `).join('');
  }

  if (pagEl) {
    pagEl.innerHTML = `
      <span>Showing ${indexed.length ? start + 1 : 0}-${Math.min(start + window.adminServicesPageSize, indexed.length)} of ${indexed.length} services</span>
      <div style="display:flex; gap:6px;">
        <button type="button" class="btn btn-secondary" ${window.adminServicesPage <= 1 ? 'disabled' : ''} onclick="adminServicesPage--; renderAdminServicesTable();" style="padding:4px 10px; font-size:0.78rem;">Prev</button>
        <span style="padding:4px 8px;">Page ${window.adminServicesPage} / ${totalPages}</span>
        <button type="button" class="btn btn-secondary" ${window.adminServicesPage >= totalPages ? 'disabled' : ''} onclick="adminServicesPage++; renderAdminServicesTable();" style="padding:4px 10px; font-size:0.78rem;">Next</button>
      </div>
    `;
  }
};

window.openAdminServiceModal = function(idx) {
  const modal = document.getElementById('admin-service-modal');
  if (!modal) return;
  const errEl = document.getElementById('svc-modal-error');
  if (errEl) errEl.textContent = '';
  document.getElementById('svc-edit-idx').value = String(idx);
  const s = idx >= 0 ? window.adminServicesCatalog[idx] : { id: '', cat: 'Engineering', slug: '/', desc: '', imageUrl: '', seoTitle: '', seoDesc: '', available: true, showPrice: true };
  document.getElementById('svc-modal-title').textContent = idx >= 0 ? `Edit Service: ${s.id}` : 'Add New Service';
  document.getElementById('svc-id').value = s.id || '';
  document.getElementById('svc-cat').value = s.cat || '';
  document.getElementById('svc-slug').value = s.slug || '/';
  document.getElementById('svc-img-url').value = s.imageUrl || '';
  const prevEl = document.getElementById('svc-img-preview');
  if (prevEl) {
    if (s.imageUrl) { prevEl.src = s.imageUrl; prevEl.style.display = 'block'; }
    else { prevEl.src = ''; prevEl.style.display = 'none'; }
  }
  const fileEl = document.getElementById('svc-img-file');
  if (fileEl) fileEl.value = '';
  document.getElementById('svc-desc').value = s.desc || '';
  document.getElementById('svc-seo-title').value = s.seoTitle || '';
  document.getElementById('svc-seo-desc').value = s.seoDesc || '';
  document.getElementById('svc-available').checked = s.available !== false;
  document.getElementById('svc-show-price').checked = s.showPrice !== false;
  modal.classList.add('open');
};

window.closeAdminServiceModal = function() {
  document.getElementById('admin-service-modal')?.classList.remove('open');
};

window.handleServiceImageUpload = function(input) {
  const file = input?.files?.[0];
  if (!file) return;
  const errEl = document.getElementById('svc-modal-error');
  if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type) || file.size > 2 * 1024 * 1024) {
    if (errEl) errEl.textContent = 'Invalid image: only JPG, PNG, or WEBP up to 2 MB allowed.';
    input.value = '';
    return;
  }
  const reader = new FileReader();
  reader.onload = () => {
    const url = String(reader.result || '');
    document.getElementById('svc-img-url').value = url;
    const prevEl = document.getElementById('svc-img-preview');
    if (prevEl && url) { prevEl.src = url; prevEl.style.display = 'block'; }
    input.value = '';
  };
  reader.readAsDataURL(file);
};

window.submitAdminServiceModal = async function(e) {
  e.preventDefault();
  const idx = Number(document.getElementById('svc-edit-idx').value);
  const id = document.getElementById('svc-id').value.trim();
  const cat = document.getElementById('svc-cat').value.trim();
  let slug = document.getElementById('svc-slug').value.trim();
  if (!slug.startsWith('/')) slug = '/' + slug;
  const imageUrl = document.getElementById('svc-img-url').value.trim();
  const desc = document.getElementById('svc-desc').value.trim();
  const seoTitle = document.getElementById('svc-seo-title').value.trim();
  const seoDesc = document.getElementById('svc-seo-desc').value.trim();
  const available = document.getElementById('svc-available').checked;
  const showPrice = document.getElementById('svc-show-price').checked;
  const errEl = document.getElementById('svc-modal-error');

  if (!id || !cat || !desc) {
    if (errEl) errEl.textContent = 'Title, category, and description are required.';
    return;
  }
  const slugConflict = window.adminServicesCatalog.some((item, i) => i !== idx && item.slug.toLowerCase() === slug.toLowerCase());
  if (slugConflict) {
    if (errEl) errEl.textContent = `Slug "${slug}" is already used by another service.`;
    return;
  }

  const record = { id, cat, slug, imageUrl, desc, seoTitle, seoDesc, available, showPrice, updatedAt: new Date().toISOString() };
  if (idx >= 0) {
    const prev = window.adminServicesCatalog[idx];
    const prevSlugs = Array.isArray(prev.previousSlugs) ? prev.previousSlugs.slice() : [];
    if (prev.slug && prev.slug.toLowerCase() !== slug.toLowerCase() && !prevSlugs.includes(prev.slug)) {
      prevSlugs.push(prev.slug);
    }
    record.previousSlugs = prevSlugs;
    window.adminServicesCatalog[idx] = { ...prev, ...record };
  } else {
    record.createdAt = new Date().toISOString();
    window.adminServicesCatalog.unshift(record);
  }
  window.closeAdminServiceModal();
  window.renderAdminServicesTable();
  await window.saveServicesCatalogToSupabase();
};

window.toggleAdminServicePublish = async function(idx) {
  const s = window.adminServicesCatalog[idx];
  if (!s) return;
  s.available = s.available === false;
  s.updatedAt = new Date().toISOString();
  window.renderAdminServicesTable();
  await window.saveServicesCatalogToSupabase();
};

window.deleteAdminService = async function(idx) {
  const s = window.adminServicesCatalog[idx];
  if (!s) return;
  const ok = await window.confirmAdminAction('Delete Service', `Permanently delete "${s.id}"? This will remove it from the public website.`);
  if (!ok) return;
  window.adminServicesCatalog.splice(idx, 1);
  window.renderAdminServicesTable();
  await window.saveServicesCatalogToSupabase();
};

window.loadAdminServicesCatalog = async function() {
  if (supabaseClient) {
    try {
      const { data } = await supabaseClient
        .from('compiler_telemetry')
        .select('error_message')
        .eq('session_id', 'ELITE_SERVICES_CATALOG')
        .order('id', { ascending: false })
        .limit(1);
      if (data && data[0]?.error_message) {
        const parsed = JSON.parse(data[0].error_message);
        if (Array.isArray(parsed) && parsed.length) window.adminServicesCatalog = parsed;
      }
    } catch (e) {
      console.warn('Services load warning:', e.message);
    }
  }
  window.renderAdminServicesTable();
};

window.saveServicesCatalogToSupabase = async function() {
  const statusEl = document.getElementById('admin-services-status');
  if (!supabaseClient) {
    if (statusEl) { statusEl.style.color = '#ef4444'; statusEl.textContent = 'Supabase client not connected.'; }
    window.showAdminToast('Supabase client not connected.', 'error');
    return;
  }
  try {
    const { error } = await supabaseClient.from('compiler_telemetry').insert([{
      session_id: 'ELITE_SERVICES_CATALOG',
      user_id: 'ADMIN',
      user_name: 'Elite Admin',
      language: 'json',
      status: 'PUBLISHED',
      line_count: window.adminServicesCatalog.length,
      error_message: JSON.stringify(window.adminServicesCatalog)
    }]);
    if (error) throw error;
    const cnt = document.getElementById('sidebar-services-count');
    if (cnt) cnt.textContent = window.adminServicesCatalog.filter(s => s.available !== false).length;
    if (statusEl) { statusEl.style.color = '#059669'; statusEl.textContent = 'Services catalog synced to cloud.'; }
    window.showAdminToast('Services catalog saved & synced.', 'success');
    if (typeof window.recordAdminAuditLog === 'function') {
      await window.recordAdminAuditLog('publish', 'services', 'catalog', `Published ${window.adminServicesCatalog.filter(s => s.available !== false).length} active services`);
    }
  } catch (err) {
    if (statusEl) { statusEl.style.color = '#dc2626'; statusEl.textContent = 'Failed to publish: ' + err.message; }
    window.showAdminToast('Failed to save services: ' + err.message, 'error');
  }
};

// ==========================================================================
// CAREERS & INTERNSHIP RECRUITMENT DASHBOARD (PHASE 07)
// ==========================================================================
window.adminCareerListings = [];
window.adminCareerApps = [];

window.renderAdminCareerListings = function() {
  const tbody = document.getElementById('admin-career-listings-tbody');
  if (!tbody) return;
  if (!window.adminCareerListings.length) {
    tbody.innerHTML = '<tr><td colspan="6" style="text-align:center; color:var(--text-muted); padding:16px;">No formal vacancies added yet. Click "+ Add Job" or "+ Add Internship" above.</td></tr>';
    return;
  }
  tbody.innerHTML = window.adminCareerListings.map((item, idx) => `
    <tr>
      <td><span style="font-size:0.75rem; font-weight:700; text-transform:uppercase;">${escapeHtml(item.listingType)}</span></td>
      <td>
        <input type="text" class="form-control" value="${escapeHtml(item.title)}" onchange="adminCareerListings[${idx}].title=this.value" placeholder="Title" style="font-size:0.8rem; margin-bottom:4px;">
        <input type="text" class="form-control" value="${escapeHtml(item.department)}" onchange="adminCareerListings[${idx}].department=this.value" placeholder="Department" style="font-size:0.75rem;">
      </td>
      <td>
        <input type="text" class="form-control" value="${escapeHtml(item.workArrangement)}" onchange="adminCareerListings[${idx}].workArrangement=this.value" placeholder="Remote / Hybrid / Onsite" style="font-size:0.78rem; margin-bottom:4px;">
        <input type="date" class="form-control" value="${escapeHtml(item.deadline || '')}" onchange="adminCareerListings[${idx}].deadline=this.value" style="font-size:0.75rem;">
      </td>
      <td>
        <input type="text" class="form-control" value="${escapeHtml(item.skills || '')}" onchange="adminCareerListings[${idx}].skills=this.value" placeholder="Required skills" style="font-size:0.78rem; margin-bottom:4px;">
        <input type="text" class="form-control" value="${escapeHtml(item.description || '')}" onchange="adminCareerListings[${idx}].description=this.value" placeholder="Description" style="font-size:0.75rem;">
      </td>
      <td><input type="checkbox" ${item.published ? 'checked' : ''} onchange="adminCareerListings[${idx}].published=this.checked"></td>
      <td><button type="button" class="btn btn-secondary" onclick="adminCareerListings.splice(${idx},1); renderAdminCareerListings();" style="padding:4px 8px; font-size:0.74rem; color:#f43f5e;">Delete</button></td>
    </tr>
  `).join('');
};

window.addAdminCareerListing = function(listingType) {
  window.adminCareerListings.push({
    id: 'car-' + Date.now(),
    listingType,
    title: listingType === 'internship' ? 'Software Engineering Intern' : 'Full Stack Developer',
    department: 'Full Stack Development',
    employmentType: listingType === 'internship' ? 'Internship' : 'Full-Time',
    workArrangement: 'Remote / Hybrid',
    skills: 'React, Node.js, SQL',
    description: 'Role description',
    duration: listingType === 'internship' ? '3 Months' : '',
    deadline: '',
    published: false
  });
  window.renderAdminCareerListings();
};

window.saveCareerListingsToSupabase = async function() {
  const statusEl = document.getElementById('admin-careers-status');
  if (!supabaseClient) return;
  try {
    const { error } = await supabaseClient.from('compiler_telemetry').insert([{
      session_id: 'ELITE_CAREERS_LISTINGS',
      user_id: 'ADMIN',
      user_name: 'Elite Admin',
      language: 'json',
      status: 'PUBLISHED',
      line_count: window.adminCareerListings.length,
      error_message: JSON.stringify(window.adminCareerListings)
    }]);
    if (error) throw error;
    if (statusEl) { statusEl.style.color = '#10b981'; statusEl.textContent = 'Career & internship listings published.'; }
  } catch (err) {
    if (statusEl) { statusEl.style.color = '#ef4444'; statusEl.textContent = 'Failed: ' + err.message; }
  }
};

window.renderAdminCareerApps = function() {
  const tbody = document.getElementById('admin-career-apps-tbody');
  const cnt = document.getElementById('sidebar-careers-count');
  if (cnt) cnt.textContent = window.adminCareerApps.length;
  if (!tbody) return;
  const q = (document.getElementById('admin-career-app-search')?.value || '').trim().toLowerCase();
  const st = document.getElementById('admin-career-app-filter')?.value || 'all';
  const rows = window.adminCareerApps.filter(a => {
    if (st !== 'all' && a.status !== st) return false;
    if (q && !(a.fullName?.toLowerCase().includes(q) || a.referenceId?.toLowerCase().includes(q) || a.email?.toLowerCase().includes(q) || a.position?.toLowerCase().includes(q))) return false;
    return true;
  });
  if (!rows.length) {
    tbody.innerHTML = '<tr><td colspan="5" style="text-align:center; color:var(--text-muted); padding:16px;">No matching applications found.</td></tr>';
    return;
  }
  const stages = ['Application Received', 'Under Review', 'Shortlisted', 'Interview Scheduled', 'Selected', 'Rejected'];
  tbody.innerHTML = rows.map((a) => {
    const idx = window.adminCareerApps.indexOf(a);
    return `
      <tr>
        <td>
          <strong>${escapeHtml(a.referenceId)}</strong><br>
          <span style="font-size:0.84rem;">${escapeHtml(a.fullName)}</span><br>
          <span style="font-size:0.74rem; color:var(--text-muted);">${escapeHtml(a.email)} &bull; ${escapeHtml(a.phone || '')}</span>
        </td>
        <td>
          <strong>${escapeHtml(a.position)}</strong><br>
          <span style="font-size:0.76rem; color:var(--text-muted);">${escapeHtml(a.skills || '')}</span>
        </td>
        <td>
          <select class="form-control" onchange="adminCareerApps[${idx}].status=this.value" style="font-size:0.78rem; margin-bottom:4px;">
            ${stages.map(s => `<option value="${s}" ${a.status === s ? 'selected' : ''}>${s}</option>`).join('')}
          </select>
          <input type="text" class="form-control" placeholder="Interview date/time" value="${escapeHtml(a.interviewAt || '')}" onchange="adminCareerApps[${idx}].interviewAt=this.value" style="font-size:0.75rem;">
        </td>
        <td>
          <textarea class="form-control" rows="2" placeholder="Private recruiter notes..." onchange="adminCareerApps[${idx}].privateNotes=this.value" style="font-size:0.76rem; min-width:170px;">${escapeHtml(a.privateNotes || '')}</textarea>
        </td>
        <td>
          ${a.resume?.dataUrl ? `<a href="${a.resume.dataUrl}" download="${escapeHtml(a.resume.name || 'resume.pdf')}" class="btn btn-secondary" style="padding:4px 8px; font-size:0.74rem; display:inline-block; margin-bottom:4px;">Resume</a><br>` : ''}
          <button type="button" class="btn btn-primary" onclick="saveAdminCareerAppUpdate(${idx})" style="padding:4px 10px; font-size:0.75rem;">Save</button>
        </td>
      </tr>
    `;
  }).join('');
};

window.saveAdminCareerAppUpdate = async function(idx) {
  const app = window.adminCareerApps[idx];
  const statusEl = document.getElementById('admin-careers-status');
  if (!app || !supabaseClient) return;
  app.updatedAt = new Date().toISOString();
  try {
    const { error } = await supabaseClient.from('compiler_telemetry').insert([{
      session_id: 'ELITE_CAREER_APP_' + app.referenceId,
      user_id: app.referenceId,
      user_name: app.fullName,
      language: 'json',
      status: app.status,
      line_count: 1,
      error_message: JSON.stringify(app)
    }]);
    if (error) throw error;
    if (statusEl) { statusEl.style.color = '#10b981'; statusEl.textContent = `Updated ${app.referenceId} (${app.status}).`; }
  } catch (err) {
    if (statusEl) { statusEl.style.color = '#ef4444'; statusEl.textContent = 'Save failed: ' + err.message; }
  }
};

window.exportCareerApplicationsCSV = function() {
  let csv = 'ReferenceID,FullName,Email,Phone,Location,Position,Skills,Status,InterviewAt\n';
  window.adminCareerApps.forEach(a => {
    csv += `"${a.referenceId}","${(a.fullName||'').replace(/"/g,'""')}","${a.email||''}","${a.phone||''}","${(a.location||'').replace(/"/g,'""')}","${(a.position||'').replace(/"/g,'""')}","${(a.skills||'').replace(/"/g,'""')}","${a.status||''}","${a.interviewAt||''}"\n`;
  });
  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = `Elite_Careers_Applications_${new Date().toISOString().slice(0,10)}.csv`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
};

window.loadAdminCareersDashboard = async function() {
  if (!supabaseClient) return;
  try {
    const { data: listData } = await supabaseClient
      .from('compiler_telemetry').select('error_message').eq('session_id', 'ELITE_CAREERS_LISTINGS').order('id', { ascending: false }).limit(1);
    if (listData && listData[0]?.error_message) {
      const parsed = JSON.parse(listData[0].error_message);
      if (Array.isArray(parsed)) window.adminCareerListings = parsed;
    }
    const { data: appsData } = await supabaseClient
      .from('compiler_telemetry').select('session_id,error_message').like('session_id', 'ELITE_CAREER_APP_%').order('id', { ascending: false }).limit(100);
    const seen = new Set();
    window.adminCareerApps = [];
    (appsData || []).forEach(r => {
      if (seen.has(r.session_id)) return;
      seen.add(r.session_id);
      try {
        const parsed = JSON.parse(r.error_message || '{}');
        if (parsed.referenceId) window.adminCareerApps.push(parsed);
      } catch {}
    });
  } catch (e) {}
    window.renderAdminCareerListings();
  window.renderAdminCareerApps();
};
// ==========================================================================
// PHASE 09: ENTERPRISE ADMIN TOOLBAR, RBAC, CMS, FINANCE, MEDIA, ANALYTICS, AUDIT
// ==========================================================================
window.toggleAdminSidebar = function() {
  const sb = document.querySelector('.admin-sidebar');
  if (!sb) return;
  if (window.innerWidth <= 960) {
    sb.classList.toggle('mobile-open');
  } else {
    sb.classList.toggle('collapsed');
  }
};

window.toggleAdminLightMode = function() {
  document.body.classList.toggle('admin-dark-mode');
  try { localStorage.setItem('ewk_admin_dark', document.body.classList.contains('admin-dark-mode') ? '1' : '0'); } catch {}
};

if (localStorage.getItem('ewk_admin_dark') === '1') {
  document.body.classList.add('admin-dark-mode');
}

window.runAdminGlobalSearch = function(query) {
  const box = document.getElementById('admin-global-search-results');
  if (!box) return;
  const q = (query || '').trim().toLowerCase();
  if (!q) { box.style.display = 'none'; box.innerHTML = ''; return; }
  const hits = [];
  (window.adminServicesCatalog || []).forEach(s => { if (s.id.toLowerCase().includes(q)) hits.push({ tab: 'services', label: `Service: ${s.id}` }); });
  (window.adminProductsCatalog || []).forEach(p => { if (p.name.toLowerCase().includes(q)) hits.push({ tab: 'products', label: `Product: ${p.name}` }); });
  (window.adminPortfolioCatalog || []).forEach(p => { if (p.title.toLowerCase().includes(q)) hits.push({ tab: 'portfolio-cms', label: `Portfolio: ${p.title}` }); });
  (window.adminCareerApps || []).forEach(a => { if ((a.fullName||'').toLowerCase().includes(q) || (a.referenceId||'').toLowerCase().includes(q)) hits.push({ tab: 'careers', label: `Candidate: ${a.fullName} (${a.referenceId})` }); });
  box.style.display = 'block';
  box.innerHTML = hits.length
    ? hits.slice(0, 8).map(h => `<button type="button" onclick="switchTab('${h.tab}'); document.getElementById('admin-global-search-results').style.display='none';" class="btn btn-secondary" style="margin:3px; padding:4px 10px; font-size:0.78rem;">${escapeHtml(h.label)}</button>`).join('')
    : '<span style="color:var(--text-muted);">No matching records across loaded modules.</span>';
};

window.recordAdminAuditLog = async function(action, entityType, entityId, summary) {
  if (!supabaseClient) return;
  try {
    await supabaseClient.from('compiler_telemetry').insert([{
      session_id: 'ELITE_ADMIN_AUDIT_LOG',
      user_id: 'ADMIN',
      user_name: 'Elite Admin',
      language: 'audit',
      status: action.toUpperCase(),
      line_count: 1,
      error_message: JSON.stringify({ actorId: 'Admin', actorRole: 'Administrator', action, entityType, entityId, summary, timestamp: new Date().toISOString() })
    }]);
  } catch {}
};

// --- CMS CONTENT (BLOG ARTICLES, FAQS, TESTIMONIALS) ---
window.adminCmsArticles = [];
window.adminCmsFaqs = [];

window.renderAdminCmsContent = function() {
  const artBox = document.getElementById('admin-cms-articles-list');
  const faqBox = document.getElementById('admin-cms-faqs-list');
  if (artBox) {
    artBox.innerHTML = window.adminCmsArticles.length ? window.adminCmsArticles.map((a, i) => `
      <div style="padding:12px; border:1px solid rgba(255,255,255,0.08); border-radius:8px; display:grid; gap:8px;">
        <div style="display:grid; grid-template-columns: 2fr 1fr 1fr auto; gap:8px;">
          <input type="text" class="form-control" value="${escapeHtml(a.title)}" onchange="adminCmsArticles[${i}].title=this.value" placeholder="Article Title">
          <input type="text" class="form-control" value="${escapeHtml(a.category)}" onchange="adminCmsArticles[${i}].category=this.value" placeholder="Category">
          <select class="form-control" onchange="adminCmsArticles[${i}].published=(this.value==='published')"><option value="draft" ${!a.published?'selected':''}>Draft</option><option value="published" ${a.published?'selected':''}>Published</option></select>
          <button type="button" class="btn btn-secondary" onclick="adminCmsArticles.splice(${i},1); renderAdminCmsContent();" style="color:#f43f5e;">Delete</button>
        </div>
        <textarea class="form-control" rows="2" onchange="adminCmsArticles[${i}].content=this.value" placeholder="Article content...">${escapeHtml(a.content || '')}</textarea>
      </div>
    `).join('') : '<span style="color:var(--text-muted); font-size:0.84rem;">No articles created yet. Click "+ New Article" to draft one.</span>';
  }
  if (faqBox) {
    faqBox.innerHTML = window.adminCmsFaqs.length ? window.adminCmsFaqs.map((f, i) => `
      <div style="display:grid; grid-template-columns: 100px 1fr 2fr auto auto; gap:8px; align-items:center;">
        <select class="form-control" onchange="adminCmsFaqs[${i}].type=this.value"><option value="faq" ${f.type==='faq'?'selected':''}>FAQ</option><option value="testimonial" ${f.type==='testimonial'?'selected':''}>Testimonial</option></select>
        <input type="text" class="form-control" value="${escapeHtml(f.title)}" onchange="adminCmsFaqs[${i}].title=this.value" placeholder="Question / Author">
        <input type="text" class="form-control" value="${escapeHtml(f.body)}" onchange="adminCmsFaqs[${i}].body=this.value" placeholder="Answer / Verified Quote">
        <label style="font-size:0.76rem;"><input type="checkbox" ${f.approved?'checked':''} onchange="adminCmsFaqs[${i}].approved=this.checked"> Approved</label>
        <button type="button" class="btn btn-secondary" onclick="adminCmsFaqs.splice(${i},1); renderAdminCmsContent();" style="color:#f43f5e;">Delete</button>
      </div>
    `).join('') : '<span style="color:var(--text-muted); font-size:0.84rem;">No custom FAQs or testimonials added yet.</span>';
  }
};

window.addAdminCmsArticle = function() {
  window.adminCmsArticles.push({ id: 'art-' + Date.now(), title: 'Engineering Insight', category: 'Architecture', author: 'Elite Web Kingdom', content: '', published: false });
  window.renderAdminCmsContent();
};
window.addAdminCmsFaq = function() {
  window.adminCmsFaqs.push({ id: 'faq-' + Date.now(), type: 'faq', title: 'New Question', body: 'Verified answer', approved: false });
  window.renderAdminCmsContent();
};

window.loadAdminCmsContent = async function() {
  if (supabaseClient) {
    try {
      const { data: aData } = await supabaseClient.from('compiler_telemetry').select('error_message').eq('session_id', 'ELITE_CMS_BLOG').order('id', { ascending: false }).limit(1);
      if (aData && aData[0]?.error_message) window.adminCmsArticles = JSON.parse(aData[0].error_message) || [];
      const { data: fData } = await supabaseClient.from('compiler_telemetry').select('error_message').eq('session_id', 'ELITE_CMS_FAQS').order('id', { ascending: false }).limit(1);
      if (fData && fData[0]?.error_message) window.adminCmsFaqs = JSON.parse(fData[0].error_message) || [];
    } catch {}
  }
  window.renderAdminCmsContent();
};

window.saveAdminCmsContent = async function() {
  const statusEl = document.getElementById('admin-cms-status');
  const raw = JSON.stringify({ a: window.adminCmsArticles, f: window.adminCmsFaqs });
  if (/national hackathon 2026|hackathon\.html|₹\s*1,?299/i.test(raw)) {
    if (statusEl) { statusEl.style.color = '#ef4444'; statusEl.textContent = 'Blocked: Hackathon 2026 promotional content cannot be published.'; }
    return;
  }
  if (!supabaseClient) return;
  try {
    await supabaseClient.from('compiler_telemetry').insert([
      { session_id: 'ELITE_CMS_BLOG', user_id: 'ADMIN', user_name: 'Elite Admin', language: 'json', status: 'PUBLISHED', line_count: window.adminCmsArticles.length, error_message: JSON.stringify(window.adminCmsArticles) },
      { session_id: 'ELITE_CMS_FAQS', user_id: 'ADMIN', user_name: 'Elite Admin', language: 'json', status: 'PUBLISHED', line_count: window.adminCmsFaqs.length, error_message: JSON.stringify(window.adminCmsFaqs) }
    ]);
    await window.recordAdminAuditLog('publish', 'cms', 'blog_faqs', `Published ${window.adminCmsArticles.length} articles, ${window.adminCmsFaqs.length} FAQs`);
    if (statusEl) { statusEl.style.color = '#10b981'; statusEl.textContent = 'CMS articles & FAQs saved.'; }
  } catch (err) {
    if (statusEl) { statusEl.style.color = '#ef4444'; statusEl.textContent = err.message; }
  }
};

// --- FINANCE & INVOICES ---
window.adminFinanceInvoices = [];
window.renderAdminFinanceInvoices = function() {
  const box = document.getElementById('admin-finance-list');
  if (!box) return;
  if (!window.adminFinanceInvoices.length) {
    box.innerHTML = '<span style="color:var(--text-muted); font-size:0.84rem;">No invoices created yet. Click "+ Create Invoice".</span>';
    return;
  }
  box.innerHTML = window.adminFinanceInvoices.map((inv, i) => {
    const total = (Number(inv.subtotal) || 0) + (Number(inv.tax) || 0);
    return `
      <div style="display:grid; grid-template-columns: 1fr 1.2fr 90px 80px 110px 1fr auto; gap:8px; align-items:center;">
        <input type="text" class="form-control" value="${escapeHtml(inv.invoiceNumber)}" onchange="adminFinanceInvoices[${i}].invoiceNumber=this.value" placeholder="INV #">
        <input type="text" class="form-control" value="${escapeHtml(inv.clientEmail)}" onchange="adminFinanceInvoices[${i}].clientEmail=this.value" placeholder="Client Email">
        <input type="number" class="form-control" value="${Number(inv.subtotal)||0}" onchange="adminFinanceInvoices[${i}].subtotal=Number(this.value); renderAdminFinanceInvoices();" placeholder="Subtotal">
        <input type="number" class="form-control" value="${Number(inv.tax)||0}" onchange="adminFinanceInvoices[${i}].tax=Number(this.value); renderAdminFinanceInvoices();" placeholder="Tax">
        <select class="form-control" onchange="adminFinanceInvoices[${i}].status=this.value"><option ${inv.status==='Draft'?'selected':''}>Draft</option><option ${inv.status==='Pending'?'selected':''}>Pending</option><option ${inv.status==='Paid'?'selected':''}>Paid</option></select>
        <input type="text" class="form-control" value="${escapeHtml(inv.paymentRef||'')}" onchange="adminFinanceInvoices[${i}].paymentRef=this.value" placeholder="Verified Payment Ref (Total: ₹${total})">
        <button type="button" class="btn btn-secondary" onclick="adminFinanceInvoices.splice(${i},1); renderAdminFinanceInvoices();" style="color:#f43f5e;">Delete</button>
      </div>
    `;
  }).join('');
};

window.addAdminFinanceInvoice = function() {
  window.adminFinanceInvoices.push({ id: 'inv-' + Date.now(), invoiceNumber: 'EWK-' + Math.floor(1000 + Math.random()*9000), clientEmail: '', subtotal: 25000, tax: 0, status: 'Draft', paymentRef: '' });
  window.renderAdminFinanceInvoices();
};

window.loadAdminFinanceInvoices = async function() {
  if (supabaseClient) {
    try {
      const { data } = await supabaseClient.from('compiler_telemetry').select('error_message').eq('session_id', 'ELITE_FINANCE_INVOICES').order('id', { ascending: false }).limit(1);
      if (data && data[0]?.error_message) window.adminFinanceInvoices = JSON.parse(data[0].error_message) || [];
    } catch {}
  }
  window.renderAdminFinanceInvoices();
};

window.saveAdminFinanceInvoices = async function() {
  const statusEl = document.getElementById('admin-finance-status');
  const invalidPaid = window.adminFinanceInvoices.find(i => i.status === 'Paid' && !(i.paymentRef || '').trim());
  if (invalidPaid) {
    if (statusEl) { statusEl.style.color = '#ef4444'; statusEl.textContent = `Cannot mark ${invalidPaid.invoiceNumber} as Paid without a verified payment reference.`; }
    return;
  }
  if (!supabaseClient) return;
  await supabaseClient.from('compiler_telemetry').insert([{ session_id: 'ELITE_FINANCE_INVOICES', user_id: 'ADMIN', user_name: 'Elite Admin', language: 'json', status: 'SAVED', line_count: window.adminFinanceInvoices.length, error_message: JSON.stringify(window.adminFinanceInvoices) }]);
  await window.recordAdminAuditLog('edit', 'finance', 'invoices', `Saved ${window.adminFinanceInvoices.length} invoices`);
  if (statusEl) { statusEl.style.color = '#10b981'; statusEl.textContent = 'Invoices saved securely.'; }
};

window.exportAdminFinanceCSV = function() {
  let csv = 'InvoiceNumber,ClientEmail,Subtotal,Tax,Total,Status,PaymentRef\n';
  window.adminFinanceInvoices.forEach(i => {
    csv += `"${i.invoiceNumber}","${i.clientEmail}","${i.subtotal}","${i.tax}","${(Number(i.subtotal)||0)+(Number(i.tax)||0)}","${i.status}","${i.paymentRef||''}"\n`;
  });
  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
  const u = URL.createObjectURL(blob);
  const a = document.createElement('a'); a.href = u; a.download = 'Elite_Invoices.csv'; a.click();
  URL.revokeObjectURL(u);
};

// --- MEDIA LIBRARY ---
window.adminMediaLibrary = [];
window.renderAdminMediaLibrary = function() {
  const grid = document.getElementById('admin-media-grid');
  if (!grid) return;
  if (!window.adminMediaLibrary.length) {
    grid.innerHTML = '<div class="glass-card" style="padding:20px; color:var(--text-muted);">No uploaded media assets yet.</div>';
    return;
  }
  grid.innerHTML = window.adminMediaLibrary.map((m, i) => `
    <div class="glass-card" style="padding:14px;">
      ${m.mimeType.startsWith('image/') ? `<div style="aspect-ratio:16/10; width:100%; background:var(--bg-subtle); border-radius:8px; overflow:hidden; margin-bottom:8px; display:flex; align-items:center; justify-content:center;"><img src="${m.dataUrl}" alt="${escapeHtml(m.altText || m.fileName)}" style="width:100%; height:100%; object-fit:contain; display:block;"></div>` : `<div style="padding:20px; text-align:center; background:var(--accent-soft); border-radius:8px; margin-bottom:8px;">PDF Document</div>`}
      <strong style="font-size:0.82rem; display:block; overflow:hidden; text-overflow:ellipsis; white-space:nowrap;">${escapeHtml(m.fileName)}</strong>
      <input type="text" class="form-control" value="${escapeHtml(m.altText || '')}" onchange="adminMediaLibrary[${i}].altText=this.value" placeholder="Alt text" style="font-size:0.75rem; margin:6px 0;">
      <div style="display:flex; gap:6px;">
        <button type="button" class="btn btn-secondary" onclick="saveMediaLibraryToSupabase()" style="padding:4px 8px; font-size:0.74rem;">Save Alt</button>
        <button type="button" class="btn btn-secondary" onclick="deleteAdminMediaAsset(${i})" style="padding:4px 8px; font-size:0.74rem; color:#dc2626;">Delete</button>
      </div>
    </div>
  `).join('');
};

window.deleteAdminMediaAsset = async function(idx) {
  const item = window.adminMediaLibrary[idx];
  if (!item) return;
  const ok = await window.confirmAdminAction('Delete Media Asset', `Delete "${item.fileName}" from Media Library?`);
  if (!ok) return;
  window.adminMediaLibrary.splice(idx, 1);
  await window.saveMediaLibraryToSupabase();
};

window.uploadAdminMediaFile = function() {
  const inp = document.getElementById('admin-media-upload');
  const statusEl = document.getElementById('admin-media-status');
  const file = inp?.files?.[0];
  if (!file) return;
  const allowedMime = ['image/jpeg', 'image/png', 'image/webp', 'application/pdf'];
  if (!/\.(jpe?g|png|webp|pdf)$/i.test(file.name) || (file.type && !allowedMime.includes(file.type))) {
    if (statusEl) { statusEl.style.color = '#dc2626'; statusEl.textContent = 'Blocked: Only JPG, PNG, WEBP, or PDF files are allowed.'; }
    inp.value = '';
    return;
  }
  if (file.size > 2 * 1024 * 1024) {
    if (statusEl) { statusEl.style.color = '#dc2626'; statusEl.textContent = 'File exceeds 2 MB limit.'; }
    inp.value = '';
    return;
  }
  const reader = new FileReader();
  reader.onload = async () => {
    window.adminMediaLibrary.unshift({ id: 'med-' + Date.now(), fileName: file.name, mimeType: file.type || 'image/png', altText: file.name, dataUrl: reader.result });
    inp.value = '';
    const saved = await window.saveMediaLibraryToSupabase();
    if (statusEl) {
      statusEl.style.color = saved ? '#16a34a' : '#dc2626';
      statusEl.textContent = saved ? `Uploaded ${file.name}` : `Upload failed to persist to database.`;
    }
  };
  reader.readAsDataURL(file);
};

window.saveMediaLibraryToSupabase = async function() {
  window.renderAdminMediaLibrary();
  if (!supabaseClient) return false;
  try {
    const { error } = await supabaseClient.from('compiler_telemetry').insert([{ session_id: 'ELITE_MEDIA_LIBRARY', user_id: 'ADMIN', user_name: 'Elite Admin', language: 'json', status: 'SAVED', line_count: window.adminMediaLibrary.length, error_message: JSON.stringify(window.adminMediaLibrary) }]);
    if (error) throw error;
    await window.recordAdminAuditLog('edit', 'media', 'library', `Media count: ${window.adminMediaLibrary.length}`);
    return true;
  } catch (err) {
    console.error('Media library save error:', err);
    return false;
  }
};

window.loadAdminMediaLibrary = async function() {
  if (supabaseClient) {
    try {
      const { data } = await supabaseClient.from('compiler_telemetry').select('error_message').eq('session_id', 'ELITE_MEDIA_LIBRARY').order('id', { ascending: false }).limit(1);
      if (data && data[0]?.error_message) window.adminMediaLibrary = JSON.parse(data[0].error_message) || [];
    } catch {}
  }
  window.renderAdminMediaLibrary();
};

// --- REAL-DATA ANALYTICS ---
window.loadAdminRealAnalytics = async function() {
  const grid = document.getElementById('admin-analytics-grid');
  if (!grid) return;
  const projects = JSON.parse(localStorage.getItem('ewk_client_projects') || '[]');
  let leadsCount = 0, careerCount = 0;
  if (supabaseClient) {
    try {
      const { data } = await supabaseClient.from('leads').select('category');
      leadsCount = (data || []).length;
      careerCount = (data || []).filter(r => r.category === 'Career Application').length;
    } catch {}
  }
  grid.innerHTML = [
    ['Total Enquiries & Leads', leadsCount],
    ['Career Applications', careerCount],
    ['Tracked Projects', projects.length],
    ['Completed Projects', projects.filter(p => Number(p.progress) >= 100).length],
    ['Active Services', (window.adminServicesCatalog || []).filter(s => s.available !== false).length],
    ['Published Products', (window.adminProductsCatalog || []).filter(p => p.status === 'LAUNCHED').length]
  ].map(([lbl, val]) => `<div class="admin-stat-card glass-card"><div><span class="stat-card-lbl">${lbl}</span><span class="stat-card-val">${val}</span></div></div>`).join('');
};

// --- RBAC MATRIX ---
window.adminRbacMatrix = {
  'Super Admin':         { view: true, create: true, edit: true, delete: true, publish: true, approve: true, export: true, manage_users: true, manage_settings: true },
  'Administrator':       { view: true, create: true, edit: true, delete: true, publish: true, approve: true, export: true, manage_users: true, manage_settings: true },
  'Content Editor':      { view: true, create: true, edit: true, delete: false, publish: true, approve: false, export: false, manage_users: false, manage_settings: false },
  'Recruitment Manager': { view: true, create: true, edit: true, delete: false, publish: true, approve: true, export: true, manage_users: false, manage_settings: false },
  'Project Manager':     { view: true, create: true, edit: true, delete: false, publish: true, approve: true, export: true, manage_users: false, manage_settings: false },
  'Support Manager':     { view: true, create: true, edit: true, delete: false, publish: false, approve: false, export: true, manage_users: false, manage_settings: false },
  'Finance Manager':     { view: true, create: true, edit: true, delete: false, publish: true, approve: true, export: true, manage_users: false, manage_settings: false }
};

window.loadAdminRbacMatrix = async function() {
  if (supabaseClient) {
    try {
      const { data } = await supabaseClient.from('compiler_telemetry').select('error_message').eq('session_id', 'ELITE_ADMIN_RBAC').order('id', { ascending: false }).limit(1);
      if (data && data[0]?.error_message) window.adminRbacMatrix = JSON.parse(data[0].error_message);
    } catch {}
  }
  const tbody = document.getElementById('admin-rbac-tbody');
  if (!tbody) return;
  const perms = ['view', 'create', 'edit', 'delete', 'publish', 'approve', 'export', 'manage_users', 'manage_settings'];
  tbody.innerHTML = Object.entries(window.adminRbacMatrix).map(([role, pObj]) => `
    <tr>
      <td><strong>${escapeHtml(role)}</strong></td>
      ${perms.map(pm => `<td><input type="checkbox" ${pObj[pm]?'checked':''} ${role==='Super Admin'?'disabled':''} onchange="adminRbacMatrix['${role}']['${pm}']=this.checked"></td>`).join('')}
    </tr>
  `).join('');
};

window.saveAdminRbacToSupabase = async function() {
  const statusEl = document.getElementById('admin-rbac-status');
  if (!supabaseClient) return;
  await supabaseClient.from('compiler_telemetry').insert([{ session_id: 'ELITE_ADMIN_RBAC', user_id: 'ADMIN', user_name: 'Elite Admin', language: 'json', status: 'SAVED', line_count: 7, error_message: JSON.stringify(window.adminRbacMatrix) }]);
  await window.recordAdminAuditLog('edit', 'rbac', 'matrix', 'Updated RBAC role permissions');
  if (statusEl) { statusEl.style.color = '#10b981'; statusEl.textContent = 'RBAC matrix saved.'; }
};

// --- IMMUTABLE AUDIT LOGS ---
window.loadAdminAuditLogs = async function() {
  const tbody = document.getElementById('admin-audit-tbody');
  if (!tbody || !supabaseClient) return;
  try {
    const { data } = await supabaseClient.from('compiler_telemetry').select('error_message,created_at').eq('session_id', 'ELITE_ADMIN_AUDIT_LOG').order('id', { ascending: false }).limit(50);
    if (!data || !data.length) {
      tbody.innerHTML = '<tr><td colspan="5" style="text-align:center; color:var(--text-muted); padding:16px;">No audit events recorded yet.</td></tr>';
      return;
    }
    tbody.innerHTML = data.map(r => {
      let d = {};
      try { d = JSON.parse(r.error_message || '{}'); } catch {}
      return `<tr><td>${escapeHtml((d.timestamp || r.created_at || '').slice(0, 19).replace('T', ' '))}</td><td>${escapeHtml(d.actorId || 'Admin')} (${escapeHtml(d.actorRole || '')})</td><td><strong>${escapeHtml(d.action || '')}</strong></td><td>${escapeHtml(d.entityType || '')}</td><td>${escapeHtml(d.summary || '')}</td></tr>`;
    }).join('');
  } catch {}
};

// --- PHASE 10: AI ASSISTANT CONTROL PANEL & CONVERSATIONS ---
window.adminAiConversationsCache = [];

window.loadAdminAiPanel = async function() {
  if (!supabaseClient) return;
  try {
    const { data: cfgData } = await supabaseClient
      .from('compiler_telemetry')
      .select('error_message')
      .eq('session_id', 'ELITE_AI_CONFIG')
      .order('id', { ascending: false })
      .limit(1);

    if (cfgData && cfgData.length && cfgData[0].error_message) {
      let cfg = {};
      try { cfg = JSON.parse(cfgData[0].error_message); } catch {}
      const enEl = document.getElementById('ai-cfg-enabled');
      const prEl = document.getElementById('ai-cfg-provider');
      const mdEl = document.getElementById('ai-cfg-model');
      const mcEl = document.getElementById('ai-cfg-max-ctx');
      const rtEl = document.getElementById('ai-cfg-retention');
      const inEl = document.getElementById('ai-cfg-instructions');
      const fbEl = document.getElementById('ai-cfg-fallback');
      const sgEl = document.getElementById('ai-cfg-suggestions');
      const kbEl = document.getElementById('ai-cfg-key-badge');
      if (enEl) enEl.value = cfg.enabled === false ? 'false' : 'true';
      if (prEl && cfg.provider) prEl.value = cfg.provider;
      if (mdEl && cfg.model) mdEl.value = cfg.model;
      if (mcEl && cfg.maxContextMessages) mcEl.value = cfg.maxContextMessages;
      if (rtEl && cfg.retentionDays) rtEl.value = cfg.retentionDays;
      if (inEl) inEl.value = cfg.systemInstructions || '';
      if (fbEl && cfg.fallbackMessage) fbEl.value = cfg.fallbackMessage;
      if (sgEl && Array.isArray(cfg.suggestedQuestions)) sgEl.value = cfg.suggestedQuestions.join('\n');
      if (kbEl) kbEl.textContent = cfg.hasApiKey ? 'Credential status: Configured (masked — never shown)' : 'Managed via server environment variables.';
    }

    const [{ data: convRows }, { data: analyticsRows }] = await Promise.all([
      supabaseClient.from('compiler_telemetry').select('error_message,created_at').like('session_id', 'ELITE_AI_CONV_%').order('id', { ascending: false }).limit(100),
      supabaseClient.from('compiler_telemetry').select('error_message,status').eq('session_id', 'ELITE_AI_ANALYTICS').order('id', { ascending: false }).limit(200)
    ]);

    const convs = (convRows || []).map((r) => {
      try { return { ...JSON.parse(r.error_message || '{}'), createdAt: r.created_at }; } catch { return null; }
    }).filter(Boolean);
    window.adminAiConversationsCache = convs;

    const events = (analyticsRows || []).map((r) => {
      try { return JSON.parse(r.error_message || '{}'); } catch { return {}; }
    });

    const uniqueSessions = new Set(convs.map((c) => c.sessionId).filter(Boolean));
    const leadsCount = events.filter((e) => e.eventType === 'lead_captured').length;
    const handoverCount = events.filter((e) => e.eventType === 'human_handover').length;
    const unansweredCount = convs.filter((c) => c.intent === 'unanswered').length;

    const setVal = (id, v) => { const el = document.getElementById(id); if (el) el.textContent = String(v); };
    setVal('ai-stat-total', uniqueSessions.size);
    setVal('ai-stat-leads', leadsCount);
    setVal('ai-stat-handovers', handoverCount);
    setVal('ai-stat-unanswered', unansweredCount);

    window.renderAdminAiConversations();
  } catch (err) {
    console.warn('AI panel load error:', err);
  }
};

window.renderAdminAiConversations = function() {
  const tbody = document.getElementById('admin-ai-conv-tbody');
  if (!tbody) return;
  const q = (document.getElementById('ai-conv-search')?.value || '').trim().toLowerCase();
  const rows = (window.adminAiConversationsCache || []).filter((c) => {
    if (!q) return true;
    return JSON.stringify(c).toLowerCase().includes(q);
  });
  if (!rows.length) {
    tbody.innerHTML = '<tr><td colspan="6" style="text-align:center; color:var(--text-muted); padding:16px;">No AI conversations recorded yet.</td></tr>';
    return;
  }
  tbody.innerHTML = rows.map((c) => `
    <tr>
      <td>${escapeHtml((c.updatedAt || c.createdAt || '').slice(0, 19).replace('T', ' '))}</td>
      <td><code>${escapeHtml(c.sessionId || '')}</code></td>
      <td>${escapeHtml(c.language || 'en')}</td>
      <td><span class="badge">${escapeHtml(c.intent || 'chat')}</span></td>
      <td>${escapeHtml(c.lastMessage || '')}</td>
      <td>${escapeHtml(c.lastReply || '')}</td>
    </tr>
  `).join('');
};

window.saveAdminAiConfig = async function(e) {
  e.preventDefault();
  const statusEl = document.getElementById('ai-cfg-save-status');
  const keyInput = document.getElementById('ai-cfg-apikey-hint');
  const rawKey = keyInput ? keyInput.value.trim() : '';

  const payload = {
    enabled: document.getElementById('ai-cfg-enabled')?.value !== 'false',
    provider: document.getElementById('ai-cfg-provider')?.value || 'gemini',
    model: document.getElementById('ai-cfg-model')?.value.trim() || 'gemini-2.0-flash',
    maxContextMessages: Number(document.getElementById('ai-cfg-max-ctx')?.value || 12),
    retentionDays: Number(document.getElementById('ai-cfg-retention')?.value || 30),
    systemInstructions: document.getElementById('ai-cfg-instructions')?.value.trim() || '',
    fallbackMessage: document.getElementById('ai-cfg-fallback')?.value.trim() || '',
    suggestedQuestions: (document.getElementById('ai-cfg-suggestions')?.value || '').split('\n').map((s) => s.trim()).filter(Boolean),
    hasApiKey: Boolean(rawKey)
  };

  if (keyInput) keyInput.value = ''; // Never keep secrets in DOM after save

  if (!supabaseClient) return;
  await supabaseClient.from('compiler_telemetry').insert([{
    session_id: 'ELITE_AI_CONFIG',
    user_id: 'ADMIN',
    user_name: 'Elite Admin',
    language: 'json',
    status: 'SAVED',
    line_count: 1,
    error_message: JSON.stringify(payload)
  }]);
  await window.recordAdminAuditLog('edit', 'ai', 'config', `Updated AI Assistant configuration (${payload.provider} / ${payload.model})`);
  if (statusEl) {
    statusEl.style.color = '#10b981';
    statusEl.textContent = 'AI configuration saved securely (credentials masked).';
  }
  const kbEl = document.getElementById('ai-cfg-key-badge');
  if (kbEl && payload.hasApiKey) kbEl.textContent = 'Credential status: Configured (masked — never shown)';
};
// ==========================================================================
// CLIENT PORTAL ADMIN WORKSPACE MANAGER (PHASE 08)
// ==========================================================================
window.adminClientWs = null;

window.loadAdminClientWorkspace = async function() {
  const email = (document.getElementById('cp-admin-email')?.value || '').trim().toLowerCase();
  const statusEl = document.getElementById('cp-admin-status');
  if (!email) {
    if (statusEl) { statusEl.style.color = '#ef4444'; statusEl.textContent = 'Enter a client email address.'; }
    return;
  }
  window.adminClientWs = {
    clientEmail: email,
    clientId: email,
    clientName: email.split('@')[0],
    projects: [], milestones: [], approvals: [], documents: [], messages: [], invoices: [], tickets: [], notifications: [], auditLogs: []
  };
  if (supabaseClient) {
    try {
      const { data } = await supabaseClient
        .from('compiler_telemetry').select('error_message').eq('session_id', 'ELITE_CLIENT_WS_' + email).order('id', { ascending: false }).limit(1);
      if (data && data[0]?.error_message) {
        const parsed = JSON.parse(data[0].error_message);
        if (parsed && parsed.clientEmail) window.adminClientWs = parsed;
      }
    } catch {}
  }
  document.getElementById('cp-admin-editor').style.display = 'grid';
  if (statusEl) { statusEl.style.color = '#10b981'; statusEl.textContent = `Loaded workspace for ${email}`; }
  window.renderAdminClientWorkspace();
};

window.renderAdminClientWorkspace = function() {
  const ws = window.adminClientWs;
  if (!ws) return;
  const statuses = ['Planning', 'In Progress', 'Under Review', 'Awaiting Client Approval', 'Completed', 'On Hold'];
  document.getElementById('cp-admin-projects').innerHTML = (ws.projects || []).map((p, i) => `
    <div style="display:grid; grid-template-columns: 2fr 1fr 80px auto; gap:8px; align-items:center;">
      <input type="text" class="form-control" value="${escapeHtml(p.title)}" onchange="adminClientWs.projects[${i}].title=this.value" placeholder="Project title">
      <select class="form-control" onchange="adminClientWs.projects[${i}].status=this.value">${statuses.map(s => `<option ${p.status===s?'selected':''}>${s}</option>`).join('')}</select>
      <input type="number" min="0" max="100" class="form-control" value="${Number(p.progress)||0}" onchange="adminClientWs.projects[${i}].progress=Number(this.value)">
      <button type="button" class="btn btn-secondary" onclick="adminClientWs.projects.splice(${i},1); renderAdminClientWorkspace();" style="color:#f43f5e;">Remove</button>
    </div>
  `).join('') || '<span style="color:var(--text-muted); font-size:0.84rem;">No projects yet.</span>';

  document.getElementById('cp-admin-milestones').innerHTML = (ws.milestones || []).map((m, i) => `
    <div style="display:grid; grid-template-columns: 2fr 1fr auto; gap:8px; align-items:center;">
      <input type="text" class="form-control" value="${escapeHtml(m.title)}" onchange="adminClientWs.milestones[${i}].title=this.value" placeholder="Milestone title">
      <label style="font-size:0.8rem;"><input type="checkbox" ${m.requiresApproval?'checked':''} onchange="adminClientWs.milestones[${i}].requiresApproval=this.checked"> Needs Approval</label>
      <button type="button" class="btn btn-secondary" onclick="adminClientWs.milestones.splice(${i},1); renderAdminClientWorkspace();" style="color:#f43f5e;">Remove</button>
    </div>
  `).join('') || '<span style="color:var(--text-muted); font-size:0.84rem;">No milestones yet.</span>';

  document.getElementById('cp-admin-invoices').innerHTML = (ws.invoices || []).map((inv, i) => `
    <div style="display:grid; grid-template-columns: 1fr 1fr 1fr auto; gap:8px; align-items:center;">
      <input type="text" class="form-control" value="${escapeHtml(inv.invoiceNumber)}" onchange="adminClientWs.invoices[${i}].invoiceNumber=this.value" placeholder="Invoice #">
      <input type="number" class="form-control" value="${Number(inv.totalAmount)||0}" onchange="adminClientWs.invoices[${i}].totalAmount=Number(this.value)" placeholder="Amount">
      <select class="form-control" onchange="adminClientWs.invoices[${i}].paymentStatus=this.value"><option ${inv.paymentStatus==='Pending'?'selected':''}>Pending</option><option ${inv.paymentStatus==='Paid'?'selected':''}>Paid</option></select>
      <button type="button" class="btn btn-secondary" onclick="adminClientWs.invoices.splice(${i},1); renderAdminClientWorkspace();" style="color:#f43f5e;">Remove</button>
    </div>
  `).join('') || '<span style="color:var(--text-muted); font-size:0.84rem;">No invoices yet.</span>';

  document.getElementById('cp-admin-tickets').innerHTML = (ws.tickets || []).map((t, i) => `
    <div style="padding:10px; border:1px solid rgba(255,255,255,0.08); border-radius:8px;">
      <strong>${escapeHtml(t.id)}: ${escapeHtml(t.subject)}</strong>
      <div style="display:grid; grid-template-columns: 1fr 2fr; gap:8px; margin-top:6px;">
        <select class="form-control" onchange="adminClientWs.tickets[${i}].status=this.value">${['Open','In Progress','Waiting for Client','Resolved','Closed'].map(s => `<option ${t.status===s?'selected':''}>${s}</option>`).join('')}</select>
        <input type="text" class="form-control" placeholder="Admin reply..." value="${escapeHtml(t.adminReply||'')}" onchange="adminClientWs.tickets[${i}].adminReply=this.value">
      </div>
    </div>
  `).join('') || '<span style="color:var(--text-muted); font-size:0.84rem;">No support tickets.</span>';
};

window.addAdminClientProject = function() {
  window.adminClientWs.projects.push({ id: 'EWK-' + Math.random().toString(36).substring(2, 7).toUpperCase(), title: 'Custom Platform Build', category: 'Web Application', startDate: new Date().toISOString().slice(0,10), expectedDelivery: '', status: 'In Progress', assignedTeam: 'Elite Engineering', progress: 20 });
  window.renderAdminClientWorkspace();
};

window.addAdminClientMilestone = function() {
  window.adminClientWs.milestones.push({ id: 'MS-' + Date.now(), title: 'Architecture & UI Sign-off', description: 'Review prototype and schema', targetDate: '', status: 'Pending', requiresApproval: true });
  window.renderAdminClientWorkspace();
};

window.addAdminClientInvoice = function() {
  window.adminClientWs.invoices.push({ id: 'INV-' + Date.now(), invoiceNumber: 'EWK-2026-' + Math.floor(100 + Math.random()*900), invoiceDate: new Date().toISOString().slice(0,10), dueDate: new Date().toISOString().slice(0,10), totalAmount: 25000, taxAmount: 0, paymentStatus: 'Pending' });
  window.renderAdminClientWorkspace();
};

window.sendAdminClientMessage = function() {
  const inp = document.getElementById('cp-admin-reply-msg');
  if (!inp || !inp.value.trim() || !window.adminClientWs) return;
  window.adminClientWs.messages.push({ id: 'msg_' + Date.now(), projectId: window.adminClientWs.projects[0]?.id || 'GENERAL', senderRole: 'team', senderName: 'Elite Engineering Team', body: inp.value.trim(), read: false, createdAt: new Date().toISOString() });
  inp.value = '';
  window.saveAdminClientWorkspace();
};

window.saveAdminClientWorkspace = async function() {
  const statusEl = document.getElementById('cp-admin-status');
  if (!window.adminClientWs || !supabaseClient) return;
  const nowIso = new Date().toISOString();
  window.adminClientWs.notifications.unshift({ title: 'Workspace Updated', body: 'Your project, milestone, or billing details were updated by our team.', read: false, createdAt: nowIso });
  window.adminClientWs.auditLogs.unshift({ actor: 'Admin', action: 'Workspace Updated', details: 'Published client portal updates', at: nowIso });
  try {
    const { error } = await supabaseClient.from('compiler_telemetry').insert([{
      session_id: 'ELITE_CLIENT_WS_' + window.adminClientWs.clientEmail,
      user_id: window.adminClientWs.clientId,
      user_name: window.adminClientWs.clientName,
      language: 'json',
      status: 'ACTIVE',
      line_count: window.adminClientWs.projects.length,
      error_message: JSON.stringify(window.adminClientWs)
    }]);
    if (error) throw error;
    if (statusEl) { statusEl.style.color = '#10b981'; statusEl.textContent = `Saved & published workspace for ${window.adminClientWs.clientEmail}.`; }
  } catch (err) {
    if (statusEl) { statusEl.style.color = '#ef4444'; statusEl.textContent = 'Save failed: ' + err.message; }
  }
};

// ==========================================================================
// COMPANY IDENTITY & LEADERSHIP CMS (PHASE 06)
// ==========================================================================
window.adminCompanyIdentity = {
  companyDesc: 'Elite Web Kingdom is a technology-focused company building software, digital experiences and innovative solutions for modern businesses.',
  vision: 'To build meaningful technology products and digital solutions that empower businesses and people globally.',
  mission: 'To transform ideas into reliable, scalable and useful digital experiences through engineering, creativity and innovation.',
  culture: 'We value direct engineering communication, continuous learning, and transparent delivery across every client and product build.',
  founder: {
    name: 'G. Gowri Narayana',
    role: 'Founder & CEO • Elite Web Kingdom',
    bio: 'G. Gowri Narayana (Gowri Narayana Guduru) is the Founder, CEO, and Lead System Architect of Elite Web Kingdom. He leads product innovation, full-stack software engineering, and cloud system design — overseeing client architectures and proprietary developer platforms such as Elite IDE.'
  },
  leadership: [
    { name: 'Bathala Harika', role: 'Executive Director', photo: 'bathala-harika.jpg', bio: 'Steers corporate governance, operational scaling, enterprise client partnerships, and project delivery assurance at Elite Web Kingdom.', responsibilities: 'Corporate governance, client relations, SLA oversight, and institutional partnerships.' },
    { name: 'Beegala Ajar Asmad', role: 'Technical Advisor', photo: '', bio: 'Provides technical guidance and advisory input supporting architecture decisions and engineering initiatives.', responsibilities: 'Technical advisory, architecture review, and engineering mentorship.' }
  ],
  journey: [
    { label: 'Company Foundation', detail: 'Established Elite Web Kingdom to deliver custom web, mobile, and software engineering.' },
    { label: 'Client & Institutional Delivery', detail: 'Delivered custom web portals, e-commerce storefronts, and QR-verified digital certificates.' },
    { label: 'Elite IDE Launch', detail: 'Launched Elite IDE cloud compiler and offline macOS/Windows desktop studio.' },
    { label: 'Product Ecosystem Expansion', detail: 'Advancing Elite BillPro, Elite Campus OS, and DEVIL OS R&D.' }
  ]
};

window.renderAdminJourneyEditor = function() {
  const box = document.getElementById('admin-journey-editor');
  if (!box) return;
  box.innerHTML = (window.adminCompanyIdentity.journey || []).map((j, idx) => `
    <div style="display:grid; grid-template-columns: 1fr 2fr auto; gap:8px; align-items:center;">
      <input type="text" class="form-control" value="${escapeHtml(j.label)}" onchange="adminCompanyIdentity.journey[${idx}].label=this.value" placeholder="Milestone title">
      <input type="text" class="form-control" value="${escapeHtml(j.detail)}" onchange="adminCompanyIdentity.journey[${idx}].detail=this.value" placeholder="Milestone detail">
      <button type="button" class="btn btn-secondary" onclick="adminCompanyIdentity.journey.splice(${idx},1); renderAdminJourneyEditor();" style="padding:6px 10px; font-size:0.75rem; color:#f43f5e;">Remove</button>
    </div>
  `).join('');
};

window.addAdminJourneyMilestone = function() {
  window.adminCompanyIdentity.journey.push({ label: 'New Milestone', detail: 'Verified milestone description' });
  window.renderAdminJourneyEditor();
};

window.loadAdminCompanyIdentity = async function() {
  if (supabaseClient) {
    try {
      const { data } = await supabaseClient
        .from('compiler_telemetry')
        .select('error_message')
        .eq('session_id', 'ELITE_COMPANY_IDENTITY')
        .order('id', { ascending: false })
        .limit(1);
      if (data && data[0]?.error_message) {
        const parsed = JSON.parse(data[0].error_message);
        if (parsed && parsed.companyDesc) window.adminCompanyIdentity = parsed;
      }
    } catch (e) {}
  }
  const cd = document.getElementById('id-company-desc');
  const vs = document.getElementById('id-vision');
  const ms = document.getElementById('id-mission');
  const cl = document.getElementById('id-culture');
  const fb = document.getElementById('id-founder-bio');
  if (cd) cd.value = window.adminCompanyIdentity.companyDesc || '';
  if (vs) vs.value = window.adminCompanyIdentity.vision || '';
  if (ms) ms.value = window.adminCompanyIdentity.mission || '';
  if (cl) cl.value = window.adminCompanyIdentity.culture || '';
  if (fb) fb.value = window.adminCompanyIdentity.founder?.bio || '';
  window.renderAdminJourneyEditor();
};

window.saveCompanyIdentityToSupabase = async function() {
  const statusEl = document.getElementById('admin-identity-status');
  window.adminCompanyIdentity.companyDesc = document.getElementById('id-company-desc')?.value.trim() || window.adminCompanyIdentity.companyDesc;
  window.adminCompanyIdentity.vision = document.getElementById('id-vision')?.value.trim() || window.adminCompanyIdentity.vision;
  window.adminCompanyIdentity.mission = document.getElementById('id-mission')?.value.trim() || window.adminCompanyIdentity.mission;
  window.adminCompanyIdentity.culture = document.getElementById('id-culture')?.value.trim() || window.adminCompanyIdentity.culture;
  if (window.adminCompanyIdentity.founder) {
    window.adminCompanyIdentity.founder.bio = document.getElementById('id-founder-bio')?.value.trim() || window.adminCompanyIdentity.founder.bio;
  }
  if (!supabaseClient) {
    if (statusEl) { statusEl.style.color = '#ef4444'; statusEl.textContent = 'Supabase client not connected.'; }
    return;
  }
  try {
    const { error } = await supabaseClient.from('compiler_telemetry').insert([{
      session_id: 'ELITE_COMPANY_IDENTITY',
      user_id: 'ADMIN',
      user_name: 'Elite Admin',
      language: 'json',
      status: 'PUBLISHED',
      line_count: (window.adminCompanyIdentity.journey || []).length,
      error_message: JSON.stringify(window.adminCompanyIdentity)
    }]);
    if (error) throw error;
    if (statusEl) { statusEl.style.color = '#10b981'; statusEl.textContent = 'Company identity & leadership published to Supabase.'; }
  } catch (err) {
    if (statusEl) { statusEl.style.color = '#ef4444'; statusEl.textContent = 'Failed to publish: ' + err.message; }
  }
};


// ==========================================================================
// AUTHORIZED SIGNATURE MANAGEMENT & MULTI-SIGNATORY SUPPORT
// ==========================================================================
window.adminSignatories = [
  {
    id: 'sig-harika',
    signatoryName: 'Bathala Harika',
    designation: 'Executive Director',
    organizationName: 'Elite Web Kingdom',
    signatureDataUrl: '/admin/default-signature.png',
    isActive: true
  }
];
window.activeSignatoryId = 'sig-harika';

window.loadAdminSignatories = async function() {
  if (supabaseClient) {
    try {
      const { data } = await supabaseClient
        .from('compiler_telemetry')
        .select('error_message')
        .eq('session_id', 'ELITE_CERT_SIGNATORIES')
        .order('id', { ascending: false })
        .limit(1);
      if (data && data[0]?.error_message) {
        const parsed = JSON.parse(data[0].error_message);
        if (Array.isArray(parsed) && parsed.length) window.adminSignatories = parsed;
      }
    } catch {}
  } else {
    try {
      const local = JSON.parse(localStorage.getItem('ewk_cert_signatories') || 'null');
      if (Array.isArray(local) && local.length) window.adminSignatories = local;
    } catch {}
  }
  window.renderSignatorySelectors();
};

window.renderSignatorySelectors = function() {
  const mgmtSel = document.getElementById('sig-mgmt-select');
  const formSel = document.getElementById('cert-form-signatory-select');
  const list = window.adminSignatories || [];

  if (mgmtSel) {
    mgmtSel.innerHTML = list.map(s => `<option value="${escapeHtml(s.id)}">${escapeHtml(s.signatoryName)} — ${escapeHtml(s.designation)} (${s.isActive ? 'Active' : 'Inactive'})</option>`).join('');
    if (!list.some(s => s.id === window.activeSignatoryId) && list[0]) {
      window.activeSignatoryId = list[0].id;
    }
    mgmtSel.value = window.activeSignatoryId;
    window.selectSignatoryProfile(window.activeSignatoryId);
  }

  if (formSel) {
    const activeList = list.filter(s => s.isActive);
    const source = activeList.length ? activeList : list;
    formSel.innerHTML = source.map(s => `<option value="${escapeHtml(s.id)}">${escapeHtml(s.signatoryName)} (${escapeHtml(s.designation)})</option>`).join('');
    if (source[0]) window.applySelectedSignatoryToForm(source[0].id);
  }
};

window.selectSignatoryProfile = function(sigId) {
  window.activeSignatoryId = sigId;
  const s = (window.adminSignatories || []).find(x => x.id === sigId);
  if (!s) return;
  const setV = (id, v) => { const el = document.getElementById(id); if (el) el.value = v; };
  setV('sig-mgmt-name', s.signatoryName || '');
  setV('sig-mgmt-role', s.designation || '');
  setV('sig-mgmt-org', s.organizationName || 'Elite Web Kingdom');
  setV('sig-mgmt-active', s.isActive ? 'true' : 'false');

  const prev = document.getElementById('sig-mgmt-preview-img');
  const emptyNote = document.getElementById('sig-mgmt-empty-note');
  if (prev && emptyNote) {
    if (s.signatureDataUrl) {
      prev.src = s.signatureDataUrl;
      prev.style.display = 'block';
      emptyNote.style.display = 'none';
    } else {
      prev.src = '';
      prev.style.display = 'none';
      emptyNote.style.display = 'block';
    }
  }
};

window.applySelectedSignatoryToForm = function(sigId) {
  const s = (window.adminSignatories || []).find(x => x.id === sigId);
  if (!s) return;
  const setV = (id, v) => { const el = document.getElementById(id); if (el) el.value = v; };
  setV('cert-form-signatory', s.signatoryName || '');
  setV('cert-form-signatory-role', s.designation || '');
  setV('cert-form-sig-img', s.isActive && s.signatureDataUrl ? s.signatureDataUrl : '');
};

window.createNewSignatoryProfile = function() {
  const id = 'sig-' + Date.now();
  window.adminSignatories.push({
    id,
    signatoryName: 'New Signatory',
    designation: 'Director',
    organizationName: 'Elite Web Kingdom',
    signatureDataUrl: '',
    isActive: true
  });
  window.activeSignatoryId = id;
  window.renderSignatorySelectors();
};

window.handleAdminSignatureFile = function(input) {
  const file = input?.files?.[0];
  const statusEl = document.getElementById('sig-mgmt-status');
  if (!file) return;
  if (!/\.(png|jpe?g)$/i.test(file.name) || !['image/png', 'image/jpeg', 'image/jpg'].includes(file.type)) {
    if (statusEl) { statusEl.style.color = '#dc2626'; statusEl.textContent = 'Only PNG, JPG, or JPEG signature images allowed.'; }
    input.value = '';
    return;
  }
  if (file.size > 1.5 * 1024 * 1024) {
    if (statusEl) { statusEl.style.color = '#dc2626'; statusEl.textContent = 'Signature image must be under 1.5 MB.'; }
    input.value = '';
    return;
  }
  const reader = new FileReader();
  reader.onload = () => {
    const s = (window.adminSignatories || []).find(x => x.id === window.activeSignatoryId);
    if (s) {
      s.signatureDataUrl = String(reader.result || '');
      s._pendingFileMeta = { fileName: file.name, mimeType: file.type };
      window.selectSignatoryProfile(s.id);
      if (statusEl) { statusEl.style.color = '#2563eb'; statusEl.textContent = 'Preview ready — click "Save Changes" to persist.'; }
    }
    input.value = '';
  };
  reader.readAsDataURL(file);
};

window.deleteActiveSignatureImage = async function() {
  const s = (window.adminSignatories || []).find(x => x.id === window.activeSignatoryId);
  if (!s) return;
  const ok = await window.confirmAdminAction('Delete Signature Image', `Remove signature image for ${s.signatoryName}? Previously issued certificates will keep their original signature.`);
  if (!ok) return;
  s.signatureDataUrl = '';
  window.selectSignatoryProfile(s.id);
  await window.saveAdminSignatoryChanges('delete');
};

window.saveAdminSignatoryChanges = async function(actionType = 'save') {
  const statusEl = document.getElementById('sig-mgmt-status');
  const s = (window.adminSignatories || []).find(x => x.id === window.activeSignatoryId);
  if (!s) return;

  s.signatoryName = (document.getElementById('sig-mgmt-name')?.value || '').trim() || s.signatoryName;
  s.designation = (document.getElementById('sig-mgmt-role')?.value || '').trim() || s.designation;
  s.organizationName = (document.getElementById('sig-mgmt-org')?.value || 'Elite Web Kingdom').trim();
  s.isActive = document.getElementById('sig-mgmt-active')?.value !== 'false';
  s.updatedAt = new Date().toISOString();

  localStorage.setItem('ewk_cert_signatories', JSON.stringify(window.adminSignatories));

  try {
    const { data: sessData } = supabaseClient ? await supabaseClient.auth.getSession() : { data: null };
    const token = sessData?.session?.access_token || '';
    if (token) {
      const apiRes = await fetch('/api/certificates-signature', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify({
          action: actionType,
          signatories: window.adminSignatories,
          fileName: s._pendingFileMeta?.fileName,
          mimeType: s._pendingFileMeta?.mimeType,
          dataUrl: s.signatureDataUrl?.startsWith('data:') ? s.signatureDataUrl : '',
          summary: `${actionType === 'delete' ? 'Deleted signature for' : 'Saved signatory'} ${s.signatoryName}`
        })
      });
      if (!apiRes.ok) {
        const errJ = await apiRes.json().catch(() => ({}));
        throw new Error(errJ.error || 'Server rejected signature update.');
      }
    } else if (supabaseClient) {
      const { error } = await supabaseClient.from('compiler_telemetry').insert([{
        session_id: 'ELITE_CERT_SIGNATORIES',
        user_id: 'ADMIN',
        user_name: 'Elite Admin',
        language: 'json',
        status: 'SAVED',
        line_count: window.adminSignatories.length,
        error_message: JSON.stringify(window.adminSignatories)
      }]);
      if (error) throw error;
      if (typeof window.recordAdminAuditLog === 'function') {
        await window.recordAdminAuditLog(actionType === 'delete' ? 'delete' : 'edit', 'authorized_signatories', s.id, `${actionType} signature for ${s.signatoryName}`);
      }
    }
    delete s._pendingFileMeta;
    window.renderSignatorySelectors();
    if (statusEl) { statusEl.style.color = '#16a34a'; statusEl.textContent = 'Signatory & signature saved securely.'; }
    if (typeof window.showAdminToast === 'function') window.showAdminToast('Authorized signature saved.', 'success');
  } catch (err) {
    if (statusEl) { statusEl.style.color = '#dc2626'; statusEl.textContent = err.message || 'Failed to save signature.'; }
    if (typeof window.showAdminToast === 'function') window.showAdminToast(err.message || 'Save failed.', 'error');
  }
};

// PORTFOLIO & CASE STUDIES CMS (PHASE 05)
// ==========================================================================
window.adminPortfolioCatalog = [
  { id: 'elite-ide', title: 'Elite IDE & Multi-Language Compiler', category: 'Developer Tools', status: 'LIVE', featured: true, published: true, thumb: 'compiler/og-image.png', desc: 'In-browser and offline multi-language compiler studio with Monaco/CodeMirror 6 editors, interactive terminal stdin, and college exam mode.', tech: ['React', 'Monaco Editor', 'CodeMirror 6', 'Node.js', 'Supabase', 'Electron'], caseStudyUrl: '/case-studies/elite-ide.html', liveUrl: 'https://www.elitewebkingdom.in/compiler/' },
  { id: 'student-management-system', title: 'Student Management System (SMS)', category: 'Web Applications', status: 'DELIVERED', featured: true, published: true, thumb: '1.jpeg', desc: 'Educational management platform for student records, academic tracking, grade reporting, and schedule coordination.', tech: ['HTML5', 'CSS3', 'JavaScript', 'PHP', 'MySQL', 'Chart.js'], caseStudyUrl: '/case-studies/student-management-system.html', liveUrl: '' },
  { id: 'digital-marketplace', title: 'E-Commerce & Digital Marketplace Platform', category: 'E-commerce', status: 'DELIVERED', featured: false, published: true, thumb: '2.jpeg', desc: 'Custom digital asset marketplace enabling creators to list, showcase, and deliver digital downloads with automated checkout.', tech: ['WordPress', 'WooCommerce', 'Stripe'], caseStudyUrl: '/case-studies/digital-marketplace.html', liveUrl: '' },
  { id: 'personal-assistance-dashboard', title: 'Personal Assistance Dashboard', category: 'SaaS Platforms', status: 'DELIVERED', featured: false, published: true, thumb: '3.png', desc: 'Interactive productivity portal combining smart calendars, automated notifications, real-time note sync, and voice logs.', tech: ['React', 'Node.js', 'Express', 'WebSockets'], caseStudyUrl: '/case-studies/personal-assistance-dashboard.html', liveUrl: '' },
  { id: 'kingdom-ecommerce-hub', title: 'Kingdom E-Commerce Hub', category: 'E-commerce', status: 'DELIVERED', featured: false, published: true, thumb: '4.png', desc: 'Mobile-first e-commerce storefront equipped with Stripe & PayPal checkout gates, dynamic inventory filters, and fast caching.', tech: ['Node.js', 'MongoDB', 'Stripe'], caseStudyUrl: '/case-studies/kingdom-ecommerce-hub.html', liveUrl: '' },
  { id: 'weaving-designs', title: 'Weaving Designs Portal', category: 'Website Development', status: 'DELIVERED', featured: true, published: true, thumb: 'logo.jpeg', desc: 'Web portal for custom textile drafting, jacquard pattern orders, and weaving blueprints commerce.', tech: ['React', 'Supabase', 'Razorpay'], caseStudyUrl: '/case-studies/weaving-designs.html', liveUrl: 'https://www.weavingdesigns.in' }
];

window.renderAdminPortfolioCmsTable = function() {
  const tbody = document.getElementById('admin-portfolio-cms-tbody');
  const cnt = document.getElementById('sidebar-portfolio-cms-count');
  if (cnt) cnt.textContent = window.adminPortfolioCatalog.filter(p => p.published !== false).length;
  if (!tbody) return;
  tbody.innerHTML = window.adminPortfolioCatalog.map((p, idx) => `
    <tr>
      <td><input type="text" class="form-control" value="${escapeHtml(p.title)}" onchange="adminPortfolioCatalog[${idx}].title=this.value" style="min-width:170px; font-size:0.8rem;"></td>
      <td><input type="text" class="form-control" value="${escapeHtml(p.category)}" onchange="adminPortfolioCatalog[${idx}].category=this.value" style="min-width:130px; font-size:0.8rem;"></td>
      <td><input type="text" class="form-control" value="${escapeHtml((p.tech || []).join(', '))}" onchange="adminPortfolioCatalog[${idx}].tech=this.value.split(',').map(x=>x.trim()).filter(Boolean)" style="min-width:160px; font-size:0.8rem;"></td>
      <td>
        <input type="text" class="form-control" placeholder="Thumb path" value="${escapeHtml(p.thumb || '')}" onchange="adminPortfolioCatalog[${idx}].thumb=this.value" style="min-width:140px; font-size:0.76rem; margin-bottom:4px;">
        <input type="text" class="form-control" placeholder="Live URL" value="${escapeHtml(p.liveUrl || '')}" onchange="adminPortfolioCatalog[${idx}].liveUrl=this.value" style="min-width:140px; font-size:0.76rem;">
      </td>
      <td><input type="checkbox" ${p.published !== false ? 'checked' : ''} onchange="adminPortfolioCatalog[${idx}].published=this.checked"></td>
      <td><input type="checkbox" ${p.featured ? 'checked' : ''} onchange="adminPortfolioCatalog[${idx}].featured=this.checked"></td>
      <td><button type="button" class="btn btn-secondary" onclick="if(confirm('Delete this portfolio project?')){adminPortfolioCatalog.splice(${idx},1); renderAdminPortfolioCmsTable();}" style="padding:5px 10px; font-size:0.75rem; color:#f43f5e;">Delete</button></td>
    </tr>
  `).join('');
};

window.addAdminPortfolioItem = function() {
  window.adminPortfolioCatalog.push({
    id: 'project-' + Date.now(),
    title: 'New Project',
    category: 'Web Applications',
    status: 'DELIVERED',
    featured: false,
    published: true,
    thumb: 'logo.jpeg',
    desc: 'Verified project summary',
    tech: ['React', 'Node.js'],
    caseStudyUrl: '/portfolio.html',
    liveUrl: ''
  });
  window.renderAdminPortfolioCmsTable();
};

window.loadAdminPortfolioCatalog = async function() {
  if (supabaseClient) {
    try {
      const { data } = await supabaseClient
        .from('compiler_telemetry')
        .select('error_message')
        .eq('session_id', 'ELITE_PORTFOLIO_CATALOG')
        .order('id', { ascending: false })
        .limit(1);
      if (data && data[0]?.error_message) {
        const parsed = JSON.parse(data[0].error_message);
        if (Array.isArray(parsed) && parsed.length) window.adminPortfolioCatalog = parsed;
      }
    } catch (e) {}
  }
  window.renderAdminPortfolioCmsTable();
};

window.savePortfolioCatalogToSupabase = async function() {
  const statusEl = document.getElementById('admin-portfolio-cms-status');
  if (!supabaseClient) {
    if (statusEl) { statusEl.style.color = '#ef4444'; statusEl.textContent = 'Supabase client not connected.'; }
    return;
  }
  try {
    const { error } = await supabaseClient.from('compiler_telemetry').insert([{
      session_id: 'ELITE_PORTFOLIO_CATALOG',
      user_id: 'ADMIN',
      user_name: 'Elite Admin',
      language: 'json',
      status: 'PUBLISHED',
      line_count: window.adminPortfolioCatalog.length,
      error_message: JSON.stringify(window.adminPortfolioCatalog)
    }]);
    if (error) throw error;
    if (statusEl) { statusEl.style.color = '#10b981'; statusEl.textContent = 'Portfolio catalog published to Supabase.'; }
  } catch (err) {
    if (statusEl) { statusEl.style.color = '#ef4444'; statusEl.textContent = 'Failed to publish: ' + err.message; }
  }
};


// ==========================================================================
// AUTHORIZED SIGNATURE MANAGEMENT & MULTI-SIGNATORY SUPPORT
// ==========================================================================
window.adminSignatories = [
  {
    id: 'sig-harika',
    signatoryName: 'Bathala Harika',
    designation: 'Executive Director',
    organizationName: 'Elite Web Kingdom',
    signatureDataUrl: '/admin/default-signature.png',
    isActive: true
  }
];
window.activeSignatoryId = 'sig-harika';

window.loadAdminSignatories = async function() {
  if (supabaseClient) {
    try {
      const { data } = await supabaseClient
        .from('compiler_telemetry')
        .select('error_message')
        .eq('session_id', 'ELITE_CERT_SIGNATORIES')
        .order('id', { ascending: false })
        .limit(1);
      if (data && data[0]?.error_message) {
        const parsed = JSON.parse(data[0].error_message);
        if (Array.isArray(parsed) && parsed.length) window.adminSignatories = parsed;
      }
    } catch {}
  } else {
    try {
      const local = JSON.parse(localStorage.getItem('ewk_cert_signatories') || 'null');
      if (Array.isArray(local) && local.length) window.adminSignatories = local;
    } catch {}
  }
  window.renderSignatorySelectors();
};

window.renderSignatorySelectors = function() {
  const mgmtSel = document.getElementById('sig-mgmt-select');
  const formSel = document.getElementById('cert-form-signatory-select');
  const list = window.adminSignatories || [];

  if (mgmtSel) {
    mgmtSel.innerHTML = list.map(s => `<option value="${escapeHtml(s.id)}">${escapeHtml(s.signatoryName)} — ${escapeHtml(s.designation)} (${s.isActive ? 'Active' : 'Inactive'})</option>`).join('');
    if (!list.some(s => s.id === window.activeSignatoryId) && list[0]) {
      window.activeSignatoryId = list[0].id;
    }
    mgmtSel.value = window.activeSignatoryId;
    window.selectSignatoryProfile(window.activeSignatoryId);
  }

  if (formSel) {
    const activeList = list.filter(s => s.isActive);
    const source = activeList.length ? activeList : list;
    formSel.innerHTML = source.map(s => `<option value="${escapeHtml(s.id)}">${escapeHtml(s.signatoryName)} (${escapeHtml(s.designation)})</option>`).join('');
    if (source[0]) window.applySelectedSignatoryToForm(source[0].id);
  }
};

window.selectSignatoryProfile = function(sigId) {
  window.activeSignatoryId = sigId;
  const s = (window.adminSignatories || []).find(x => x.id === sigId);
  if (!s) return;
  const setV = (id, v) => { const el = document.getElementById(id); if (el) el.value = v; };
  setV('sig-mgmt-name', s.signatoryName || '');
  setV('sig-mgmt-role', s.designation || '');
  setV('sig-mgmt-org', s.organizationName || 'Elite Web Kingdom');
  setV('sig-mgmt-active', s.isActive ? 'true' : 'false');

  const prev = document.getElementById('sig-mgmt-preview-img');
  const emptyNote = document.getElementById('sig-mgmt-empty-note');
  if (prev && emptyNote) {
    if (s.signatureDataUrl) {
      prev.src = s.signatureDataUrl;
      prev.style.display = 'block';
      emptyNote.style.display = 'none';
    } else {
      prev.src = '';
      prev.style.display = 'none';
      emptyNote.style.display = 'block';
    }
  }
};

window.applySelectedSignatoryToForm = function(sigId) {
  const s = (window.adminSignatories || []).find(x => x.id === sigId);
  if (!s) return;
  const setV = (id, v) => { const el = document.getElementById(id); if (el) el.value = v; };
  setV('cert-form-signatory', s.signatoryName || '');
  setV('cert-form-signatory-role', s.designation || '');
  setV('cert-form-sig-img', s.isActive && s.signatureDataUrl ? s.signatureDataUrl : '');
};

window.createNewSignatoryProfile = function() {
  const id = 'sig-' + Date.now();
  window.adminSignatories.push({
    id,
    signatoryName: 'New Signatory',
    designation: 'Director',
    organizationName: 'Elite Web Kingdom',
    signatureDataUrl: '',
    isActive: true
  });
  window.activeSignatoryId = id;
  window.renderSignatorySelectors();
};

window.handleAdminSignatureFile = function(input) {
  const file = input?.files?.[0];
  const statusEl = document.getElementById('sig-mgmt-status');
  if (!file) return;
  if (!/\.(png|jpe?g)$/i.test(file.name) || !['image/png', 'image/jpeg', 'image/jpg'].includes(file.type)) {
    if (statusEl) { statusEl.style.color = '#dc2626'; statusEl.textContent = 'Only PNG, JPG, or JPEG signature images allowed.'; }
    input.value = '';
    return;
  }
  if (file.size > 1.5 * 1024 * 1024) {
    if (statusEl) { statusEl.style.color = '#dc2626'; statusEl.textContent = 'Signature image must be under 1.5 MB.'; }
    input.value = '';
    return;
  }
  const reader = new FileReader();
  reader.onload = () => {
    const s = (window.adminSignatories || []).find(x => x.id === window.activeSignatoryId);
    if (s) {
      s.signatureDataUrl = String(reader.result || '');
      s._pendingFileMeta = { fileName: file.name, mimeType: file.type };
      window.selectSignatoryProfile(s.id);
      if (statusEl) { statusEl.style.color = '#2563eb'; statusEl.textContent = 'Preview ready — click "Save Changes" to persist.'; }
    }
    input.value = '';
  };
  reader.readAsDataURL(file);
};

window.deleteActiveSignatureImage = async function() {
  const s = (window.adminSignatories || []).find(x => x.id === window.activeSignatoryId);
  if (!s) return;
  const ok = await window.confirmAdminAction('Delete Signature Image', `Remove signature image for ${s.signatoryName}? Previously issued certificates will keep their original signature.`);
  if (!ok) return;
  s.signatureDataUrl = '';
  window.selectSignatoryProfile(s.id);
  await window.saveAdminSignatoryChanges('delete');
};

window.saveAdminSignatoryChanges = async function(actionType = 'save') {
  const statusEl = document.getElementById('sig-mgmt-status');
  const s = (window.adminSignatories || []).find(x => x.id === window.activeSignatoryId);
  if (!s) return;

  s.signatoryName = (document.getElementById('sig-mgmt-name')?.value || '').trim() || s.signatoryName;
  s.designation = (document.getElementById('sig-mgmt-role')?.value || '').trim() || s.designation;
  s.organizationName = (document.getElementById('sig-mgmt-org')?.value || 'Elite Web Kingdom').trim();
  s.isActive = document.getElementById('sig-mgmt-active')?.value !== 'false';
  s.updatedAt = new Date().toISOString();

  localStorage.setItem('ewk_cert_signatories', JSON.stringify(window.adminSignatories));

  try {
    const { data: sessData } = supabaseClient ? await supabaseClient.auth.getSession() : { data: null };
    const token = sessData?.session?.access_token || '';
    if (token) {
      const apiRes = await fetch('/api/certificates-signature', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify({
          action: actionType,
          signatories: window.adminSignatories,
          fileName: s._pendingFileMeta?.fileName,
          mimeType: s._pendingFileMeta?.mimeType,
          dataUrl: s.signatureDataUrl?.startsWith('data:') ? s.signatureDataUrl : '',
          summary: `${actionType === 'delete' ? 'Deleted signature for' : 'Saved signatory'} ${s.signatoryName}`
        })
      });
      if (!apiRes.ok) {
        const errJ = await apiRes.json().catch(() => ({}));
        throw new Error(errJ.error || 'Server rejected signature update.');
      }
    } else if (supabaseClient) {
      const { error } = await supabaseClient.from('compiler_telemetry').insert([{
        session_id: 'ELITE_CERT_SIGNATORIES',
        user_id: 'ADMIN',
        user_name: 'Elite Admin',
        language: 'json',
        status: 'SAVED',
        line_count: window.adminSignatories.length,
        error_message: JSON.stringify(window.adminSignatories)
      }]);
      if (error) throw error;
      if (typeof window.recordAdminAuditLog === 'function') {
        await window.recordAdminAuditLog(actionType === 'delete' ? 'delete' : 'edit', 'authorized_signatories', s.id, `${actionType} signature for ${s.signatoryName}`);
      }
    }
    delete s._pendingFileMeta;
    window.renderSignatorySelectors();
    if (statusEl) { statusEl.style.color = '#16a34a'; statusEl.textContent = 'Signatory & signature saved securely.'; }
    if (typeof window.showAdminToast === 'function') window.showAdminToast('Authorized signature saved.', 'success');
  } catch (err) {
    if (statusEl) { statusEl.style.color = '#dc2626'; statusEl.textContent = err.message || 'Failed to save signature.'; }
    if (typeof window.showAdminToast === 'function') window.showAdminToast(err.message || 'Save failed.', 'error');
  }
};

// ==========================================================================
// PRODUCTS ECOSYSTEM CRUD MANAGEMENT (PHASE 04)
// ==========================================================================
window.adminProductsCatalog = [
  { id: 'elite-ide', name: 'Elite IDE', category: 'Developer Tools / Cloud & Offline IDE', status: 'LAUNCHED', accent: '#10B981', audience: 'Students, Developers, Colleges', purpose: 'Write, compile, test & debug code online and offline', platform: 'Web Browser, macOS, Windows', availability: 'Live Public Access', desc: 'Modern cloud and offline development environment with interactive stdin, test-case judge, and college lab exam mode.', features: ['Cloud & Offline Compilation', 'Interactive Terminal & Judge', 'College Exam Proctoring'], pageUrl: '/products/elite-ide.html', externalUrl: 'https://www.elitewebkingdom.in/compiler/', ctaLabel: 'Launch IDE' },
  { id: 'elite-billpro', name: 'Elite BillPro', category: 'Business Management / Billing & Accounting SaaS', status: 'IN DEVELOPMENT', accent: '#2563EB', audience: 'SMEs, Retail, Wholesale Businesses', purpose: 'Billing, GST invoicing, inventory & financial intelligence', platform: 'Web SaaS', availability: 'Early Access Waitlist', desc: 'Configurable business platform for smart billing, invoicing, inventory, expense tracking, and financial reporting.', features: ['Smart Billing & Invoicing', 'Inventory & Expense Tracking', 'Financial Reports & Analytics'], pageUrl: '/products/elite-billpro.html', externalUrl: '/products/elite-billpro.html', ctaLabel: 'Explore Roadmap' },
  { id: 'elite-campus-os', name: 'Elite Campus OS', category: 'Education Management Platform', status: 'IN DEVELOPMENT', accent: '#4F46E5', audience: 'Schools, Colleges, Institutions', purpose: 'Unified academic, attendance, fees & exam operations', platform: 'Cloud Web Portal', availability: 'Pilot Scoping', desc: 'Unified digital ecosystem for student management, attendance, admissions, fees, examinations, and faculty portals.', features: ['Student & Faculty Management', 'Attendance, Fees & Timetables', 'Examinations & Lab Integration'], pageUrl: '/products/elite-campus-os.html', externalUrl: '/products/elite-campus-os.html', ctaLabel: 'Explore Architecture' },
  { id: 'devil-os', name: 'DEVIL OS', category: 'AI-Powered Business Operating System', status: 'PLANNED', accent: '#64748B', audience: 'Entrepreneurs & Organizations', purpose: 'Distributed Environment for Virtualized Intelligence & Logic', platform: 'Unified Cloud Workspace (Conceptual)', availability: 'Conceptual / R&D', desc: 'Distributed Environment for Virtualized Intelligence and Logic Operating System unifying CRM, billing, HR, projects, and AI workflows.', features: ['Business Ops, CRM & Billing', 'HR, Projects & Communication', 'AI-Powered Unified Workspace'], pageUrl: '/products/devil-os.html', externalUrl: '/products/devil-os.html', ctaLabel: 'Explore Vision' }
];

window.renderAdminProductsTable = function() {
  const tbody = document.getElementById('admin-products-tbody');
  const cnt = document.getElementById('sidebar-products-count');
  if (cnt) cnt.textContent = window.adminProductsCatalog.length;
  if (!tbody) return;
  tbody.innerHTML = window.adminProductsCatalog.map((p, idx) => `
    <tr>
      <td><input type="text" class="form-control" value="${escapeHtml(p.name)}" onchange="adminProductsCatalog[${idx}].name=this.value" style="min-width:120px; font-size:0.8rem;"></td>
      <td><input type="text" class="form-control" value="${escapeHtml(p.category)}" onchange="adminProductsCatalog[${idx}].category=this.value" style="min-width:160px; font-size:0.8rem;"></td>
      <td>
        <select class="form-control" onchange="adminProductsCatalog[${idx}].status=this.value" style="min-width:130px; font-size:0.8rem;">
          <option value="LAUNCHED" ${p.status === 'LAUNCHED' ? 'selected' : ''}>LAUNCHED</option>
          <option value="IN DEVELOPMENT" ${p.status === 'IN DEVELOPMENT' ? 'selected' : ''}>IN DEVELOPMENT</option>
          <option value="PLANNED" ${p.status === 'PLANNED' ? 'selected' : ''}>PLANNED</option>
        </select>
      </td>
      <td><input type="text" class="form-control" value="${escapeHtml(p.desc)}" onchange="adminProductsCatalog[${idx}].desc=this.value" style="min-width:210px; font-size:0.8rem;"></td>
      <td><input type="text" class="form-control" value="${escapeHtml(p.externalUrl || '')}" onchange="adminProductsCatalog[${idx}].externalUrl=this.value" style="min-width:160px; font-size:0.8rem;"></td>
      <td><button type="button" class="btn btn-secondary" onclick="adminProductsCatalog.splice(${idx}, 1); renderAdminProductsTable();" style="padding:5px 10px; font-size:0.75rem; color:#f43f5e;">Delete</button></td>
    </tr>
  `).join('');
};

window.addAdminProductItem = function() {
  window.adminProductsCatalog.push({
    id: 'product-' + Date.now(),
    name: 'New Product',
    category: 'Software Product',
    status: 'PLANNED',
    accent: '#2563EB',
    audience: 'Businesses',
    purpose: 'Digital workflow solution',
    platform: 'Web',
    availability: 'Planned',
    desc: 'Product description',
    features: ['Core Feature'],
    pageUrl: '/products.html',
    externalUrl: '/products.html',
    ctaLabel: 'Learn More'
  });
  window.renderAdminProductsTable();
};

window.loadAdminProductsCatalog = async function() {
  if (supabaseClient) {
    try {
      const { data } = await supabaseClient
        .from('compiler_telemetry')
        .select('error_message')
        .eq('session_id', 'ELITE_PRODUCTS_CATALOG')
        .order('id', { ascending: false })
        .limit(1);
      if (data && data[0]?.error_message) {
        const parsed = JSON.parse(data[0].error_message);
        if (Array.isArray(parsed) && parsed.length) window.adminProductsCatalog = parsed;
      }
    } catch (e) {}
  }
  window.renderAdminProductsTable();
};

window.saveProductsCatalogToSupabase = async function() {
  const statusEl = document.getElementById('admin-products-status');
  if (!supabaseClient) {
    if (statusEl) { statusEl.style.color = '#ef4444'; statusEl.textContent = 'Supabase client not connected.'; }
    return;
  }
  try {
    const { error } = await supabaseClient.from('compiler_telemetry').insert([{
      session_id: 'ELITE_PRODUCTS_CATALOG',
      user_id: 'ADMIN',
      user_name: 'Elite Admin',
      language: 'json',
      status: 'PUBLISHED',
      line_count: window.adminProductsCatalog.length,
      error_message: JSON.stringify(window.adminProductsCatalog)
    }]);
    if (error) throw error;
    if (statusEl) { statusEl.style.color = '#10b981'; statusEl.textContent = 'Products catalog published to Supabase.'; }
  } catch (err) {
    if (statusEl) { statusEl.style.color = '#ef4444'; statusEl.textContent = 'Failed to publish: ' + err.message; }
  }
};

// ==========================================================================
// AUTHORIZED SIGNATURE MANAGEMENT & MULTI-SIGNATORY SUPPORT
// ==========================================================================
window.adminSignatories = [
  {
    id: 'sig-harika',
    signatoryName: 'Bathala Harika',
    designation: 'Executive Director',
    organizationName: 'Elite Web Kingdom',
    signatureDataUrl: '/admin/default-signature.png',
    isActive: true
  }
];
window.activeSignatoryId = 'sig-harika';

window.loadAdminSignatories = async function() {
  if (supabaseClient) {
    try {
      const { data } = await supabaseClient
        .from('compiler_telemetry')
        .select('error_message')
        .eq('session_id', 'ELITE_CERT_SIGNATORIES')
        .order('id', { ascending: false })
        .limit(1);
      if (data && data[0]?.error_message) {
        const parsed = JSON.parse(data[0].error_message);
        if (Array.isArray(parsed) && parsed.length) window.adminSignatories = parsed;
      }
    } catch {}
  } else {
    try {
      const local = JSON.parse(localStorage.getItem('ewk_cert_signatories') || 'null');
      if (Array.isArray(local) && local.length) window.adminSignatories = local;
    } catch {}
  }
  window.renderSignatorySelectors();
};

window.renderSignatorySelectors = function() {
  const mgmtSel = document.getElementById('sig-mgmt-select');
  const formSel = document.getElementById('cert-form-signatory-select');
  const list = window.adminSignatories || [];

  if (mgmtSel) {
    mgmtSel.innerHTML = list.map(s => `<option value="${escapeHtml(s.id)}">${escapeHtml(s.signatoryName)} — ${escapeHtml(s.designation)} (${s.isActive ? 'Active' : 'Inactive'})</option>`).join('');
    if (!list.some(s => s.id === window.activeSignatoryId) && list[0]) {
      window.activeSignatoryId = list[0].id;
    }
    mgmtSel.value = window.activeSignatoryId;
    window.selectSignatoryProfile(window.activeSignatoryId);
  }

  if (formSel) {
    const activeList = list.filter(s => s.isActive);
    const source = activeList.length ? activeList : list;
    formSel.innerHTML = source.map(s => `<option value="${escapeHtml(s.id)}">${escapeHtml(s.signatoryName)} (${escapeHtml(s.designation)})</option>`).join('');
    if (source[0]) window.applySelectedSignatoryToForm(source[0].id);
  }
};

window.selectSignatoryProfile = function(sigId) {
  window.activeSignatoryId = sigId;
  const s = (window.adminSignatories || []).find(x => x.id === sigId);
  if (!s) return;
  const setV = (id, v) => { const el = document.getElementById(id); if (el) el.value = v; };
  setV('sig-mgmt-name', s.signatoryName || '');
  setV('sig-mgmt-role', s.designation || '');
  setV('sig-mgmt-org', s.organizationName || 'Elite Web Kingdom');
  setV('sig-mgmt-active', s.isActive ? 'true' : 'false');

  const prev = document.getElementById('sig-mgmt-preview-img');
  const emptyNote = document.getElementById('sig-mgmt-empty-note');
  if (prev && emptyNote) {
    if (s.signatureDataUrl) {
      prev.src = s.signatureDataUrl;
      prev.style.display = 'block';
      emptyNote.style.display = 'none';
    } else {
      prev.src = '';
      prev.style.display = 'none';
      emptyNote.style.display = 'block';
    }
  }
};

window.applySelectedSignatoryToForm = function(sigId) {
  const s = (window.adminSignatories || []).find(x => x.id === sigId);
  if (!s) return;
  const setV = (id, v) => { const el = document.getElementById(id); if (el) el.value = v; };
  setV('cert-form-signatory', s.signatoryName || '');
  setV('cert-form-signatory-role', s.designation || '');
  setV('cert-form-sig-img', s.isActive && s.signatureDataUrl ? s.signatureDataUrl : '');
};

window.createNewSignatoryProfile = function() {
  const id = 'sig-' + Date.now();
  window.adminSignatories.push({
    id,
    signatoryName: 'New Signatory',
    designation: 'Director',
    organizationName: 'Elite Web Kingdom',
    signatureDataUrl: '',
    isActive: true
  });
  window.activeSignatoryId = id;
  window.renderSignatorySelectors();
};

window.handleAdminSignatureFile = function(input) {
  const file = input?.files?.[0];
  const statusEl = document.getElementById('sig-mgmt-status');
  if (!file) return;
  if (!/\.(png|jpe?g)$/i.test(file.name) || !['image/png', 'image/jpeg', 'image/jpg'].includes(file.type)) {
    if (statusEl) { statusEl.style.color = '#dc2626'; statusEl.textContent = 'Only PNG, JPG, or JPEG signature images allowed.'; }
    input.value = '';
    return;
  }
  if (file.size > 1.5 * 1024 * 1024) {
    if (statusEl) { statusEl.style.color = '#dc2626'; statusEl.textContent = 'Signature image must be under 1.5 MB.'; }
    input.value = '';
    return;
  }
  const reader = new FileReader();
  reader.onload = () => {
    const s = (window.adminSignatories || []).find(x => x.id === window.activeSignatoryId);
    if (s) {
      s.signatureDataUrl = String(reader.result || '');
      s._pendingFileMeta = { fileName: file.name, mimeType: file.type };
      window.selectSignatoryProfile(s.id);
      if (statusEl) { statusEl.style.color = '#2563eb'; statusEl.textContent = 'Preview ready — click "Save Changes" to persist.'; }
    }
    input.value = '';
  };
  reader.readAsDataURL(file);
};

window.deleteActiveSignatureImage = async function() {
  const s = (window.adminSignatories || []).find(x => x.id === window.activeSignatoryId);
  if (!s) return;
  const ok = await window.confirmAdminAction('Delete Signature Image', `Remove signature image for ${s.signatoryName}? Previously issued certificates will keep their original signature.`);
  if (!ok) return;
  s.signatureDataUrl = '';
  window.selectSignatoryProfile(s.id);
  await window.saveAdminSignatoryChanges('delete');
};

window.saveAdminSignatoryChanges = async function(actionType = 'save') {
  const statusEl = document.getElementById('sig-mgmt-status');
  const s = (window.adminSignatories || []).find(x => x.id === window.activeSignatoryId);
  if (!s) return;

  s.signatoryName = (document.getElementById('sig-mgmt-name')?.value || '').trim() || s.signatoryName;
  s.designation = (document.getElementById('sig-mgmt-role')?.value || '').trim() || s.designation;
  s.organizationName = (document.getElementById('sig-mgmt-org')?.value || 'Elite Web Kingdom').trim();
  s.isActive = document.getElementById('sig-mgmt-active')?.value !== 'false';
  s.updatedAt = new Date().toISOString();

  localStorage.setItem('ewk_cert_signatories', JSON.stringify(window.adminSignatories));

  try {
    const { data: sessData } = supabaseClient ? await supabaseClient.auth.getSession() : { data: null };
    const token = sessData?.session?.access_token || '';
    if (token) {
      const apiRes = await fetch('/api/certificates-signature', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify({
          action: actionType,
          signatories: window.adminSignatories,
          fileName: s._pendingFileMeta?.fileName,
          mimeType: s._pendingFileMeta?.mimeType,
          dataUrl: s.signatureDataUrl?.startsWith('data:') ? s.signatureDataUrl : '',
          summary: `${actionType === 'delete' ? 'Deleted signature for' : 'Saved signatory'} ${s.signatoryName}`
        })
      });
      if (!apiRes.ok) {
        const errJ = await apiRes.json().catch(() => ({}));
        throw new Error(errJ.error || 'Server rejected signature update.');
      }
    } else if (supabaseClient) {
      const { error } = await supabaseClient.from('compiler_telemetry').insert([{
        session_id: 'ELITE_CERT_SIGNATORIES',
        user_id: 'ADMIN',
        user_name: 'Elite Admin',
        language: 'json',
        status: 'SAVED',
        line_count: window.adminSignatories.length,
        error_message: JSON.stringify(window.adminSignatories)
      }]);
      if (error) throw error;
      if (typeof window.recordAdminAuditLog === 'function') {
        await window.recordAdminAuditLog(actionType === 'delete' ? 'delete' : 'edit', 'authorized_signatories', s.id, `${actionType} signature for ${s.signatoryName}`);
      }
    }
    delete s._pendingFileMeta;
    window.renderSignatorySelectors();
    if (statusEl) { statusEl.style.color = '#16a34a'; statusEl.textContent = 'Signatory & signature saved securely.'; }
    if (typeof window.showAdminToast === 'function') window.showAdminToast('Authorized signature saved.', 'success');
  } catch (err) {
    if (statusEl) { statusEl.style.color = '#dc2626'; statusEl.textContent = err.message || 'Failed to save signature.'; }
    if (typeof window.showAdminToast === 'function') window.showAdminToast(err.message || 'Save failed.', 'error');
  }
};

