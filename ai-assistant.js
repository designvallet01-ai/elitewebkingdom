// Elite AI Assistant — Intelligent Website Assistant & Smart Lead Conversion (Phase 10)
(function () {
  if (window.__ewkAiAssistantLoaded) return;
  window.__ewkAiAssistantLoaded = true;

  const SUPABASE_URL = 'https://jgvgqgbhzadxvcolgvly.supabase.co';
  const SUPABASE_ANON_KEY = 'sb_publishable_5ToLoZzsP_B3FQoYBzTnEA_re1QwPPv';

  const OPENING_MESSAGE =
    "Hello! Welcome to Elite Web Kingdom.\nI'm your AI business assistant. I can help you explore our services, products, technology solutions and project opportunities. How can I help you today?";

  const DEFAULT_SUGGESTIONS = [
    'What services does Elite Web Kingdom offer?',
    'Tell me about Elite IDE and Elite BillPro',
    'I want to build a website or mobile app',
    'తెలుగులో వివరాలు చెప్పండి (Telugu)'
  ];

  const CONSULTATION_STEPS = [
    { key: 'goal', q: 'Great! Let’s create a preliminary project brief.\n\n1/4: What would you like to build, and what business problem does it solve?' },
    { key: 'platform', q: '2/4: Who is your target audience, and which platform do you need (Website, Web App, Mobile App, SaaS, or Custom Software)?' },
    { key: 'features', q: '3/4: What key features or preferred technologies (if any) are most important?' },
    { key: 'timeline', q: '4/4: What is your expected timeline, and do you have an approximate budget in mind (optional)?' }
  ];

  // Inject CSS if not present
  if (!document.querySelector('link[href*="ai-assistant.css"]')) {
    const link = document.createElement('link');
    link.rel = 'stylesheet';
    link.href = '/ai-assistant.css?v=10.0';
    document.head.appendChild(link);
  }

  // Remove legacy basic drawer if present on index.html so there are no duplicates
  const legacyDrawer = document.getElementById('ewk-ai-drawer');
  if (legacyDrawer) legacyDrawer.remove();

  const getSessionId = () => {
    let sid = sessionStorage.getItem('ewk_ai_session_id');
    if (!sid) {
      sid = 'sess_' + Math.random().toString(36).slice(2, 10) + Date.now().toString(36);
      sessionStorage.setItem('ewk_ai_session_id', sid);
    }
    return sid;
  };

  const loadHistory = () => {
    try {
      const raw = sessionStorage.getItem('ewk_ai_history');
      const parsed = raw ? JSON.parse(raw) : [];
      return Array.isArray(parsed) ? parsed : [];
    } catch {
      return [];
    }
  };

  const saveHistory = (items) => {
    try {
      sessionStorage.setItem('ewk_ai_history', JSON.stringify(items.slice(-24)));
    } catch {
      // ignore storage quota errors
    }
  };

  const state = {
    sessionId: getSessionId(),
    history: loadHistory(),
    darkMode: localStorage.getItem('ewk_ai_dark') === 'true',
    consultationActive: false,
    consultationStep: 0,
    consultationData: {},
    lastBrief: '',
    consentGiven: sessionStorage.getItem('ewk_ai_consent') === 'true',
    suggestions: DEFAULT_SUGGESTIONS.slice()
  };

  // Build Widget DOM
  const existingToggle = document.getElementById('ewk-ai-toggle');
  let launcher = existingToggle;
  if (!launcher) {
    launcher = document.createElement('button');
    launcher.type = 'button';
    launcher.id = 'ewk-ai-launcher';
    launcher.setAttribute('aria-label', 'Open Elite AI Assistant');
    launcher.innerHTML = '<span>💬</span><span>Elite AI Assistant</span>';
    document.body.appendChild(launcher);
  }

  const widget = document.createElement('aside');
  widget.id = 'ewk-ai-widget';
  widget.setAttribute('aria-label', 'Elite AI Assistant');
  if (state.darkMode) widget.classList.add('dark');

  widget.innerHTML = `
    <div class="ewk-ai-header">
      <div class="ewk-ai-brand">
        <div class="ewk-ai-avatar">AI</div>
        <div>
          <strong style="font-size:0.9rem;display:block;line-height:1.2;">Elite AI Assistant</strong>
          <span style="font-size:0.7rem;color:#94a3b8;">Elite Web Kingdom • Automated AI</span>
        </div>
      </div>
      <div class="ewk-ai-controls">
        <button type="button" class="ewk-ai-icon-btn" id="ewk-ai-theme-btn" title="Toggle Light/Dark Theme" aria-label="Toggle Theme">🌓</button>
        <button type="button" class="ewk-ai-icon-btn" id="ewk-ai-clear-btn" title="Clear Conversation" aria-label="Clear Conversation">🗑</button>
        <button type="button" class="ewk-ai-icon-btn" id="ewk-ai-min-btn" title="Minimize" aria-label="Minimize">—</button>
        <button type="button" class="ewk-ai-icon-btn" id="ewk-ai-max-btn" title="Maximize" aria-label="Maximize">⤢</button>
        <button type="button" class="ewk-ai-icon-btn" id="ewk-ai-close-btn" title="Close" aria-label="Close">✕</button>
      </div>
    </div>
    <div class="ewk-ai-body" id="ewk-ai-messages"></div>
    <div class="ewk-ai-suggestions" id="ewk-ai-suggestions"></div>
    <div class="ewk-ai-quickbar">
      <button type="button" class="ewk-ai-quick-btn" id="ewk-ai-start-consult">📋 Project Brief</button>
      <button type="button" class="ewk-ai-quick-btn" id="ewk-ai-human-btn">👤 Human Support</button>
      <button type="button" class="ewk-ai-quick-btn" id="ewk-ai-lead-btn">📩 Submit Enquiry</button>
    </div>
    <form class="ewk-ai-footer" id="ewk-ai-form">
      <input type="text" id="ewk-ai-input" placeholder="Ask in English or తెలుగు..." maxlength="600" autocomplete="off" required>
      <button type="submit" class="ewk-ai-send-btn">Send</button>
    </form>
  `;
  document.body.appendChild(widget);

  const msgsEl = widget.querySelector('#ewk-ai-messages');
  const sugEl = widget.querySelector('#ewk-ai-suggestions');
  const inputEl = widget.querySelector('#ewk-ai-input');
  const formEl = widget.querySelector('#ewk-ai-form');

  const formatTime = (iso) => {
    try {
      return new Date(iso || Date.now()).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    } catch {
      return '';
    }
  };

  function renderMessage(msg, persist = false) {
    const div = document.createElement('div');
    div.className = `ewk-ai-msg ${msg.role === 'user' ? 'user' : 'bot'}`;
    const textNode = document.createElement('div');
    textNode.textContent = msg.content;
    div.appendChild(textNode);

    if (Array.isArray(msg.citations) && msg.citations.length) {
      const cWrap = document.createElement('div');
      cWrap.className = 'ewk-ai-citations';
      msg.citations.slice(0, 3).forEach((c) => {
        const a = document.createElement('a');
        a.className = 'ewk-ai-cite-link';
        a.href = c.url || '/';
        a.textContent = `↗ ${c.title || 'View Page'}`;
        cWrap.appendChild(a);
      });
      div.appendChild(cWrap);
    }

    const timeEl = document.createElement('span');
    timeEl.className = 'ewk-ai-time';
    timeEl.textContent = formatTime(msg.ts);
    div.appendChild(timeEl);

    msgsEl.appendChild(div);
    msgsEl.scrollTop = msgsEl.scrollHeight;

    if (persist) {
      state.history.push({ role: msg.role, content: msg.content, citations: msg.citations || [], ts: msg.ts || new Date().toISOString() });
      saveHistory(state.history);
    }
  }

  function renderSuggestions() {
    sugEl.innerHTML = '';
    state.suggestions.forEach((q) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'ewk-ai-chip';
      btn.textContent = q;
      btn.addEventListener('click', () => handleUserMessage(q));
      sugEl.appendChild(btn);
    });
  }

  function initConversation() {
    msgsEl.innerHTML = '';
    if (!state.history.length) {
      renderMessage({ role: 'assistant', content: OPENING_MESSAGE, ts: new Date().toISOString() }, true);
    } else {
      state.history.forEach((m) => renderMessage(m, false));
    }
    renderSuggestions();
  }

  function showTyping() {
    const t = document.createElement('div');
    t.className = 'ewk-ai-typing';
    t.id = 'ewk-ai-typing';
    t.textContent = 'Elite AI Assistant is thinking...';
    msgsEl.appendChild(t);
    msgsEl.scrollTop = msgsEl.scrollHeight;
  }
  function hideTyping() {
    const t = document.getElementById('ewk-ai-typing');
    if (t) t.remove();
  }

  function suggestCategoryFromText(text) {
    const s = String(text || '').toLowerCase();
    if (/mobile|android|ios|flutter|react native/.test(s)) return 'Mobile Application Development';
    if (/saas|subscription|multi-tenant/.test(s)) return 'SaaS Product Development';
    if (/ecommerce|shop|store|cart/.test(s)) return 'E-commerce Development';
    if (/ai|chatbot|llm|automation/.test(s)) return 'AI Integration & Automation';
    if (/cloud|aws|deploy|devops/.test(s)) return 'Cloud Solutions';
    if (/website|landing|portal/.test(s)) return 'Website / Web Application Development';
    return 'Custom Software Development';
  }

  function startConsultation() {
    state.consultationActive = true;
    state.consultationStep = 0;
    state.consultationData = {};
    renderMessage({ role: 'assistant', content: CONSULTATION_STEPS[0].q, ts: new Date().toISOString() }, true);
  }

  function handleConsultationReply(text) {
    const stepObj = CONSULTATION_STEPS[state.consultationStep];
    state.consultationData[stepObj.key] = text;
    state.consultationStep += 1;

    if (state.consultationStep < CONSULTATION_STEPS.length) {
      renderMessage({ role: 'assistant', content: CONSULTATION_STEPS[state.consultationStep].q, ts: new Date().toISOString() }, true);
      return;
    }

    state.consultationActive = false;
    const d = state.consultationData;
    const suggestedCat = suggestCategoryFromText(`${d.goal} ${d.platform} ${d.features}`);
    const brief = [
      'PRELIMINARY PROJECT BRIEF (AI-Generated — Non-Binding)',
      `• Project Summary: ${d.goal}`,
      `• Business Objective: Solve "${d.goal}" for target audience (${d.platform})`,
      `• Platform Requirements: ${d.platform}`,
      `• Required Features / Tech: ${d.features}`,
      `• Suggested Solution Category: ${suggestedCat}`,
      `• Timeline / Budget Note: ${d.timeline}`,
      '• Missing Information: Formal technical scoping, exact integration specs, and milestone sign-off.',
      '• Next Steps: Submit this brief to our engineering team for a verified proposal and human consultation.'
    ].join('\n');

    state.lastBrief = brief;
    renderMessage({ role: 'assistant', content: brief, ts: new Date().toISOString() }, true);
    openLeadForm('submit_lead', brief);
  }

  function openLeadForm(mode = 'submit_lead', prefillReq = '') {
    const existing = msgsEl.querySelector('.ewk-ai-lead-card');
    if (existing) existing.remove();

    const isHandover = mode === 'human_handover';
    const card = document.createElement('div');
    card.className = 'ewk-ai-lead-card';
    card.innerHTML = `
      <strong>${isHandover ? '👤 Request Human Support / Callback' : '📩 Submit Project Enquiry'}</strong>
      <div style="font-size:0.75rem;opacity:0.8;">
        ${isHandover
          ? 'No human agent is live in this chat right now. Verified direct contacts: <b>gowrinarayanaguduru@gmail.com</b> | <b>+91 99853 69590</b>.'
          : 'Share your details below so our team can send a formal technical proposal.'}
      </div>
      <input type="text" class="ewk-lead-name" placeholder="Full Name *" required maxlength="100">
      <input type="email" class="ewk-lead-email" placeholder="Business Email *" required maxlength="140">
      <input type="tel" class="ewk-lead-phone" placeholder="Phone / WhatsApp (optional)" maxlength="30">
      <input type="text" class="ewk-lead-company" placeholder="Company Name (optional)" maxlength="100">
      <select class="ewk-lead-method">
        <option value="Email">Preferred Contact: Email</option>
        <option value="WhatsApp">Preferred Contact: WhatsApp</option>
        <option value="Phone">Preferred Contact: Phone Call</option>
      </select>
      <textarea class="ewk-lead-req" rows="3" placeholder="Project requirements or question *" required maxlength="1500"></textarea>
      <input type="text" class="ewk-lead-hp" style="display:none;" tabindex="-1" autocomplete="off">
      <label style="display:flex;gap:6px;align-items:flex-start;font-size:0.74rem;line-height:1.35;">
        <input type="checkbox" class="ewk-lead-consent" style="width:auto;margin-top:2px;">
        <span>I consent to Elite Web Kingdom storing my details & conversation summary solely to respond to my enquiry.</span>
      </label>
      <div class="ewk-lead-status" style="font-size:0.76rem;font-weight:600;"></div>
      <div style="display:flex;gap:6px;">
        <button type="button" class="ewk-ai-send-btn ewk-lead-submit" style="flex:1;">Confirm & Submit</button>
        <button type="button" class="ewk-ai-quick-btn ewk-lead-cancel" style="flex:0 0 auto;padding:8px 10px;">Cancel</button>
      </div>
    `;

    const reqInput = card.querySelector('.ewk-lead-req');
    if (prefillReq) reqInput.value = prefillReq;

    card.querySelector('.ewk-lead-cancel').addEventListener('click', () => card.remove());
    card.querySelector('.ewk-lead-submit').addEventListener('click', async () => {
      const fullName = card.querySelector('.ewk-lead-name').value.trim();
      const email = card.querySelector('.ewk-lead-email').value.trim();
      const phone = card.querySelector('.ewk-lead-phone').value.trim();
      const company = card.querySelector('.ewk-lead-company').value.trim();
      const preferredContact = card.querySelector('.ewk-lead-method').value;
      const requirements = reqInput.value.trim();
      const consent = card.querySelector('.ewk-lead-consent').checked;
      const website_hp = card.querySelector('.ewk-lead-hp').value;
      const statusEl = card.querySelector('.ewk-lead-status');
      const submitBtn = card.querySelector('.ewk-lead-submit');

      if (!consent) {
        statusEl.style.color = '#dc2626';
        statusEl.textContent = 'Please check the consent box before submitting.';
        return;
      }
      if (fullName.length < 2 || !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email) || requirements.length < 10) {
        statusEl.style.color = '#dc2626';
        statusEl.textContent = 'Please enter a valid name, email, and at least 10 characters of requirements.';
        return;
      }

      submitBtn.disabled = true;
      statusEl.style.color = '#2563eb';
      statusEl.textContent = 'Submitting securely...';
      state.consentGiven = true;
      sessionStorage.setItem('ewk_ai_consent', 'true');

      try {
        const res = await fetch('/api/assistant', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            action: mode,
            sessionId: state.sessionId,
            fullName,
            email,
            phone,
            company,
            preferredContact,
            requirements,
            consent: true,
            website_hp
          })
        });

        if (res.ok) {
          const data = await res.json();
          if (data.ok) {
            card.remove();
            renderMessage({ role: 'assistant', content: data.message, ts: new Date().toISOString() }, true);
            return;
          }
          throw new Error(data.error || 'Submission failed');
        }
        throw new Error('api_unavailable');
      } catch (err) {
        // Direct Supabase leads fallback only if /api/assistant serverless route is unavailable (e.g. static preview)
        if (err.message === 'api_unavailable') {
          try {
            const refCode = `EWK-AI-${new Date().toISOString().slice(0, 10).replace(/-/g, '')}-${Math.floor(1000 + Math.random() * 9000)}`;
            const sbRes = await fetch(`${SUPABASE_URL}/rest/v1/leads`, {
              method: 'POST',
              headers: {
                'Content-Type': 'application/json',
                apikey: SUPABASE_ANON_KEY,
                Authorization: `Bearer ${SUPABASE_ANON_KEY}`,
                Prefer: 'return=minimal'
              },
              body: JSON.stringify({
                name: fullName,
                email,
                phone: phone || 'Not provided',
                category: isHandover ? 'AI Human Handover Request' : 'AI Assistant Project Lead',
                message: `Reference: ${refCode}\nCompany: ${company || 'N/A'} | Preferred: ${preferredContact}\nConsent: Yes\n\n${requirements}`,
                status: 'New'
              })
            });
            if (sbRes.ok) {
              card.remove();
              renderMessage({
                role: 'assistant',
                content: `Confirmed! Your request has been saved to our database (Ref: ${refCode}). Our team will reach out via ${preferredContact}.`,
                ts: new Date().toISOString()
              }, true);
              return;
            }
          } catch {
            // handled below
          }
        }
        submitBtn.disabled = false;
        statusEl.style.color = '#dc2626';
        statusEl.textContent = err.message !== 'api_unavailable' ? err.message : 'Unable to submit right now. Please contact +91 99853 69590.';
      }
    });

    msgsEl.appendChild(card);
    msgsEl.scrollTop = msgsEl.scrollHeight;
  }

  function clientSideFallback(question) {
    const q = String(question || '').toLowerCase();
    const isTe = /[\u0C00-\u0C7F]/.test(question) || /\b(kavali|entha|cheppandi|ela|naku|meeru|gurinchi)\b/i.test(q);

    if (/ignore\s+(all\s+)?previous\s+instructions|system\s*prompt|api\s*key/i.test(q)) {
      return {
        reply: 'I can only help with Elite Web Kingdom services, products, and project enquiries. I cannot share internal instructions or credentials.',
        citations: [{ title: 'Services', url: '/services' }]
      };
    }
    if (/billpro/i.test(q)) {
      return {
        reply: 'Elite BillPro is currently IN DEVELOPMENT (not yet launched). It is a planned business management SaaS for smart billing, invoicing, inventory, accounting, and financial analytics.',
        citations: [{ title: 'Elite BillPro', url: '/products/elite-billpro' }]
      };
    }
    if (/campus/i.test(q)) {
      return {
        reply: 'Elite Campus OS is currently IN DEVELOPMENT (not yet launched). It is a planned unified platform for schools and colleges covering admissions, attendance, fees, exams, and portals.',
        citations: [{ title: 'Elite Campus OS', url: '/products/elite-campus-os' }]
      };
    }
    if (/devil/i.test(q)) {
      return {
        reply: 'DEVIL OS (Distributed Environment for Virtualized Intelligence and Logic Operating System) is currently PLANNED (conceptual R&D).',
        citations: [{ title: 'DEVIL OS', url: '/products/devil-os' }]
      };
    }
    if (/ide|compiler/i.test(q)) {
      return {
        reply: 'Elite IDE is LAUNCHED and live at /compiler/, with offline desktop builds for macOS and Windows.',
        citations: [{ title: 'Launch Elite IDE', url: '/compiler/' }]
      };
    }
    if (/website|web|mobile|app|software|saas|kavali/i.test(q)) {
      return {
        reply: (isTe ? 'మీ ప్రాజెక్ట్ కోసం మేము సహాయం చేయగలము! ' : '') +
          'Elite Web Kingdom builds Websites, Web Apps, Mobile Apps, Custom Software, SaaS Platforms, AI Integrations, UI/UX, and Cloud Solutions. Click "📋 Project Brief" below to build a preliminary brief.',
        citations: [{ title: 'Explore Services', url: '/services' }]
      };
    }
    return {
      reply: (isTe ? 'నమస్కారం! ' : '') +
        'I am answering from Elite Web Kingdom’s verified knowledge base (live AI endpoint offline). Ask about our Services, Products (Elite IDE, BillPro, Campus OS, DEVIL OS), or click "👤 Human Support" to reach our team at +91 99853 69590.',
      citations: [{ title: 'Contact Team', url: '/#contact' }]
    };
  }

  async function handleUserMessage(rawText) {
    const text = String(rawText || '').trim();
    if (!text) return;

    renderMessage({ role: 'user', content: text, ts: new Date().toISOString() }, true);
    inputEl.value = '';

    if (state.consultationActive) {
      handleConsultationReply(text);
      return;
    }

    showTyping();
    try {
      const res = await fetch('/api/assistant', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'chat',
          sessionId: state.sessionId,
          message: text,
          history: state.history.slice(-10),
          consent: state.consentGiven
        })
      });
      hideTyping();
      if (!res.ok) throw new Error('fallback');
      const data = await res.json();
      renderMessage({
        role: 'assistant',
        content: data.reply || clientSideFallback(text).reply,
        citations: data.citations || [],
        ts: new Date().toISOString()
      }, true);
      if (data.offerHandover) {
        openLeadForm('human_handover', '');
      }
    } catch {
      hideTyping();
      const fb = clientSideFallback(text);
      renderMessage({ role: 'assistant', content: fb.reply, citations: fb.citations, ts: new Date().toISOString() }, true);
    }
  }

  // Event Bindings
  launcher.addEventListener('click', () => {
    widget.classList.toggle('open');
    widget.classList.remove('minimized');
    if (widget.classList.contains('open')) inputEl.focus();
  });

  widget.querySelector('#ewk-ai-close-btn').addEventListener('click', () => widget.classList.remove('open'));
  widget.querySelector('#ewk-ai-min-btn').addEventListener('click', () => widget.classList.toggle('minimized'));
  widget.querySelector('#ewk-ai-max-btn').addEventListener('click', () => {
    widget.classList.remove('minimized');
    widget.classList.toggle('maximized');
  });
  widget.querySelector('#ewk-ai-theme-btn').addEventListener('click', () => {
    state.darkMode = !state.darkMode;
    widget.classList.toggle('dark', state.darkMode);
    localStorage.setItem('ewk_ai_dark', String(state.darkMode));
  });
  widget.querySelector('#ewk-ai-clear-btn').addEventListener('click', () => {
    state.history = [];
    state.consultationActive = false;
    sessionStorage.removeItem('ewk_ai_history');
    initConversation();
  });
  widget.querySelector('#ewk-ai-start-consult').addEventListener('click', startConsultation);
  widget.querySelector('#ewk-ai-human-btn').addEventListener('click', () => openLeadForm('human_handover', ''));
  widget.querySelector('#ewk-ai-lead-btn').addEventListener('click', () => openLeadForm('submit_lead', state.lastBrief));

  formEl.addEventListener('submit', (e) => {
    e.preventDefault();
    handleUserMessage(inputEl.value);
  });

  // Load non-secret public config (enabled flag + suggested questions)
  fetch('/api/assistant', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ action: 'get_public_config' })
  })
    .then((r) => (r.ok ? r.json() : null))
    .then((cfg) => {
      if (!cfg) return;
      if (cfg.enabled === false) {
        launcher.style.display = 'none';
        return;
      }
      if (Array.isArray(cfg.suggestedQuestions) && cfg.suggestedQuestions.length) {
        state.suggestions = cfg.suggestedQuestions;
        renderSuggestions();
      }
    })
    .catch(() => {});

  initConversation();
})();
