// Safe Local & Session Storage wrappers for iOS Safari / Private Browsing / WebViews
const SafeStorage = {
  get(type, key, defaultValue = null) {
    try {
      const storage = window[type];
      if (!storage) return defaultValue;
      const val = storage.getItem(key);
      return val !== null ? val : defaultValue;
    } catch (e) {
      return defaultValue;
    }
  },
  set(type, key, value) {
    try {
      const storage = window[type];
      if (storage) storage.setItem(key, value);
    } catch (e) {}
  }
};

document.addEventListener('DOMContentLoaded', () => {
  // --- SUPABASE CLIENT INITIALIZATION ---
  const SUPABASE_URL = "https://jgvgqgbhzadxvcolgvly.supabase.co";
  const SUPABASE_KEY = "sb_publishable_5ToLoZzsP_B3FQoYBzTnEA_re1QwPPv";
  let supabase = null;
  
  try {
    if (window.supabase && typeof window.supabase.createClient === 'function') {
      supabase = window.supabase.createClient(SUPABASE_URL, SUPABASE_KEY);
    }
  } catch (err) {
    console.error('Failed to initialize Supabase client:', err);
  }

  // --- REAL VISITORS TRACKER (TELEMETRY & REAL-TIME LOGS) ---
  function detectVisitorDevice() {
    const ua = navigator.userAgent || '';
    if (/(tablet|ipad|playbook|silk)|(android(?!.*mobi))/i.test(ua)) return 'Tablet';
    if (/Mobile|Android|iP(hone|od)|IEMobile|BlackBerry|Kindle|Silk-Accelerated|(hpw|web)OS|Opera M(obi|ini)/i.test(ua)) return 'Mobile';
    return 'Desktop';
  }

  function detectVisitorBrowser() {
    const ua = navigator.userAgent || '';
    if (/edg\//i.test(ua)) return 'Edge';
    if (/opr\/|opera/i.test(ua)) return 'Opera';
    if (/chrome|crios/i.test(ua)) return 'Chrome';
    if (/firefox|fxios/i.test(ua)) return 'Firefox';
    if (/safari/i.test(ua) && !/chrome/i.test(ua)) return 'Safari';
    return 'Browser';
  }

  function detectVisitorOS() {
    const ua = navigator.userAgent || '';
    if (/windows nt/i.test(ua)) return 'Windows';
    if (/android/i.test(ua)) return 'Android';
    if (/iphone|ipad|ipod/i.test(ua)) return 'iOS';
    if (/macintosh|mac os x/i.test(ua)) return 'macOS';
    if (/linux/i.test(ua)) return 'Linux';
    return 'Other OS';
  }

  async function trackRealVisitor() {
    try {
      const hostname = window.location.hostname.toLowerCase();
      const pathname = window.location.pathname.toLowerCase();

      // Exclude internal Admin portal or Team management views
      if (pathname.includes('/admin') || pathname.includes('/team')) {
        return;
      }

      // Count each unique visitor session once per browser tab/session
      if (!SafeStorage.get('sessionStorage', 'ewk_session_counted')) {
        SafeStorage.set('sessionStorage', 'ewk_session_counted', 'true');

        let count = parseInt(SafeStorage.get('localStorage', 'ewk_real_visitors', '0') || '0');
        count += 1;
        SafeStorage.set('localStorage', 'ewk_real_visitors', count.toString());

        const device = detectVisitorDevice();
        const browser = detectVisitorBrowser();
        const os = detectVisitorOS();
        const pageUrl = window.location.pathname || '/';
        const referrer = document.referrer ? document.referrer.substring(0, 200) : 'direct';
        const timestamp = new Date().toISOString();
        const isAdminRoute = String(pageUrl || '').toLowerCase().startsWith('/admin');
        const isLocalDev = /^(localhost|127\.0\.0\.1|0\.0\.0\.0)$/i.test(hostname || '') || location.protocol === 'file:';

        // Skip admin routes & localhost/dev traffic from public production visitor stats
        if (isAdminRoute || isLocalDev) {
          return;
        }

        // Prevent duplicate event counting on rapid refresh within 30s per page
        try {
          const pvKey = 'ewk_pv_' + pageUrl;
          const lastPv = Number(sessionStorage.getItem(pvKey) || 0);
          if (Date.now() - lastPv < 30000) return;
          sessionStorage.setItem(pvKey, String(Date.now()));
        } catch {}

        // Local cache for instant admin offline preview
        try {
          const cachedLogs = JSON.parse(localStorage.getItem('ewk_visitor_cache') || '[]');
          cachedLogs.unshift({
            url: pageUrl,
            hostname: hostname || 'elitewebkingdom.in',
            user_agent: (navigator.userAgent || '').substring(0, 250),
            referrer: referrer,
            device: device,
            browser: browser,
            os: os,
            created_at: timestamp
          });
          if (cachedLogs.length > 50) cachedLogs.pop();
          localStorage.setItem('ewk_visitor_cache', JSON.stringify(cachedLogs));
        } catch (e) {}

        if (supabase) {
          try {
            // First attempt with extended telemetry columns
            const { error } = await supabase.from('pageviews').insert([{
              url: pageUrl,
              hostname: hostname || 'elitewebkingdom.in',
              user_agent: (navigator.userAgent || '').substring(0, 250),
              referrer: referrer,
              device: device,
              browser: browser,
              os: os,
              created_at: timestamp
            }]);
            
            if (error) {
              // Fallback to basic schema columns if custom columns do not exist yet
              await supabase.from('pageviews').insert([{
                url: pageUrl,
                hostname: hostname || 'elitewebkingdom.in',
                user_agent: (navigator.userAgent || '').substring(0, 250),
                referrer: referrer,
                created_at: timestamp
              }]);
            }
          } catch (err) {
            console.warn('Pageview tracking log:', err);
          }
        }
      }
    } catch (e) {
      console.warn('Visitor tracking error:', e);
    }
  }
  // Run visitor tracking during idle time after paint
  if ('requestIdleCallback' in window) {
    requestIdleCallback(() => trackRealVisitor());
  } else {
    setTimeout(trackRealVisitor, 1200);
  }

  // --- CURSOR SPOTLIGHT & CARD MOUSE TRACKING ---
  const spotlight = document.getElementById('spotlight');
  if (spotlight && window.matchMedia('(hover: hover) and (pointer: fine)').matches) {
    let mouseTicking = false;
    document.addEventListener('mousemove', (e) => {
      if (!mouseTicking) {
        window.requestAnimationFrame(() => {
          spotlight.style.left = `${e.clientX}px`;
          spotlight.style.top = `${e.clientY}px`;
          
          const cards = document.querySelectorAll('.glass-card');
          cards.forEach(card => {
            const rect = card.getBoundingClientRect();
            const x = e.clientX - rect.left;
            const y = e.clientY - rect.top;
            card.style.setProperty('--mouse-x', `${x}px`);
            card.style.setProperty('--mouse-y', `${y}px`);
          });
          mouseTicking = false;
        });
        mouseTicking = true;
      }
    }, { passive: true });
  }

  // --- HEADER SCROLL, PROGRESS BAR & BACK TO TOP (THROTTLED WITH RAF) ---
  const header = document.getElementById('header');
  const backToTopBtn = document.getElementById('back-to-top');
  const scrollProgress = document.getElementById('scroll-progress');
  let scrollTicking = false;

  window.addEventListener('scroll', () => {
    if (!scrollTicking) {
      window.requestAnimationFrame(() => {
        const scrollY = window.pageYOffset || document.documentElement.scrollTop || 0;
        if (scrollProgress) {
          const docHeight = document.documentElement.scrollHeight - window.innerHeight;
          const pct = docHeight > 0 ? Math.min(100, (scrollY / docHeight) * 100) : 0;
          scrollProgress.style.width = `${pct}%`;
        }
        if (scrollY > 50) {
          header?.classList.add('scrolled');
          if (backToTopBtn) backToTopBtn.style.opacity = '1';
        } else {
          header?.classList.remove('scrolled');
          if (backToTopBtn) backToTopBtn.style.opacity = '0';
        }
        scrollTicking = false;
      });
      scrollTicking = true;
    }
  }, { passive: true });

  if (backToTopBtn) {
    backToTopBtn.addEventListener('click', () => {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    });
  }

  // --- MOBILE MENU TOGGLE ---
  const menuToggle = document.getElementById('menu-toggle');
  const navMenu = document.getElementById('nav-menu');
  const navLinks = document.querySelectorAll('.nav-link, .mobile-cta-btn');

  if (menuToggle && navMenu) {
    menuToggle.addEventListener('click', (e) => {
      e.stopPropagation();
      menuToggle.classList.toggle('open');
      navMenu.classList.toggle('open');
    });

    navLinks.forEach(link => {
      link.addEventListener('click', () => {
        menuToggle.classList.remove('open');
        navMenu.classList.remove('open');
      });
    });

    document.addEventListener('click', (e) => {
      if (!navMenu.contains(e.target) && !menuToggle.contains(e.target)) {
        menuToggle.classList.remove('open');
        navMenu.classList.remove('open');
      }
    });
  }

  // --- SCROLL REVEAL ANIMATIONS (WITH SAFARI COMPATIBILITY) ---
  const revealElements = document.querySelectorAll('.reveal');
  if ('IntersectionObserver' in window) {
    const revealOnScroll = new IntersectionObserver((entries, observer) => {
      entries.forEach(entry => {
        if (entry.isIntersecting) {
          entry.target.classList.add('active');
          observer.unobserve(entry.target);
        }
      });
    }, { threshold: 0.05, rootMargin: '0px 0px 50px 0px' });

    revealElements.forEach(el => revealOnScroll.observe(el));
  } else {
    revealElements.forEach(el => el.classList.add('active'));
  }

  // --- HERO INTERACTIVE TAB PREVIEW ---
  const tabBtns = document.querySelectorAll('.preview-tabs .tab-btn');
  const previewTabContent = document.getElementById('preview-tab-content');

  const tabContents = {
    web: `
      <div class="code-line"><span class="code-keyword">const</span> enterpriseCluster = <span class="code-keyword">new</span> SystemArchitecture({</div>
      <div class="code-line" style="padding-left: 20px;">framework: <span class="code-str">'React / Next.js Micro-Frontends'</span>,</div>
      <div class="code-line" style="padding-left: 20px;">latency: <span class="code-num">0.8</span>, <span class="code-str">// seconds</span></div>
      <div class="code-line" style="padding-left: 20px;">security: <span class="code-str">'A+ Zero-Trust Encryption'</span>,</div>
      <div class="code-line" style="padding-left: 20px;">status: <span class="code-str">'ENTERPRISE PRODUCTION READY'</span></div>
      <div class="code-line">});</div>
      <div class="code-line" style="margin-top: 15px; color: var(--emerald-accent);">// ⚡ Status: 100% Core Nodes Operational</div>
    `,
    mobile: `
      <div class="code-line"><span class="code-keyword">class</span> MobileApp <span class="code-keyword">extends</span> NativeComponent {</div>
      <div class="code-line" style="padding-left: 20px;">platform: [<span class="code-str">'Android (Kotlin)'</span>, <span class="code-str">'iOS (Swift)'</span>],</div>
      <div class="code-line" style="padding-left: 20px;">uiEngine: <span class="code-str">'Jetpack Compose / SwiftUI'</span>,</div>
      <div class="code-line" style="padding-left: 20px;">storeReady: <span class="code-keyword">true</span></div>
      <div class="code-line">}</div>
      <div class="code-line" style="margin-top: 15px; color: var(--cyan-primary);">// 📱 60 FPS Fluid Gesture Engine Active</div>
    `,
    cloud: `
      <div class="code-line"><span class="code-keyword">service</span> CloudRealm {</div>
      <div class="code-line" style="padding-left: 20px;">database: <span class="code-str">'Supabase PostgreSQL'</span>,</div>
      <div class="code-line" style="padding-left: 20px;">auth: <span class="code-str">'JWT & Multi-Factor'</span>,</div>
      <div class="code-line" style="padding-left: 20px;">hosting: <span class="code-str">'AWS Edge Gateway'</span></div>
      <div class="code-line">}</div>
      <div class="code-line" style="margin-top: 15px; color: var(--violet-primary);">// ☁️ Distributed Server Response: 12ms</div>
    `
  };

  tabBtns.forEach(btn => {
    btn.addEventListener('click', () => {
      tabBtns.forEach(b => b.classList.remove('active'));
      btn.classList.add('active');
      const tabKey = btn.getAttribute('data-tab');
      if (previewTabContent && tabContents[tabKey]) {
        previewTabContent.innerHTML = tabContents[tabKey];
      }
    });
  });

  // --- PORTFOLIO FILTER LOGIC ---
  const filterBtns = document.querySelectorAll('.filter-btn');
  const portfolioCards = document.querySelectorAll('.portfolio-card');

  filterBtns.forEach(btn => {
    btn.addEventListener('click', () => {
      filterBtns.forEach(b => b.classList.remove('active'));
      btn.classList.add('active');
      const filterValue = btn.getAttribute('data-filter');

      portfolioCards.forEach(card => {
        const cardCat = card.getAttribute('data-category');
        if (filterValue === 'all' || cardCat === filterValue) {
          card.style.display = 'flex';
          card.classList.add('active');
        } else {
          card.style.display = 'none';
        }
      });
    });
  });

  // --- INSTANT COST ESTIMATOR LOGIC ---
  const estService = document.getElementById('est-service');
  const estScale = document.getElementById('est-scale');
  const estTimeline = document.getElementById('est-timeline');
  const estResultPrice = document.getElementById('est-result-price');
  const estResultTime = document.getElementById('est-result-time');
  const estApplyBtn = document.getElementById('est-apply-btn');

  function calculateEstimate() {
    if (!estService || !estScale || !estTimeline) return;
    const selectedOption = estService.options[estService.selectedIndex];
    const basePrice = parseInt(selectedOption.getAttribute('data-price') || 25000);
    const baseTime = selectedOption.getAttribute('data-time') || '2-3 Weeks';

    const scaleMult = parseFloat(estScale.options[estScale.selectedIndex].getAttribute('data-mult') || 1.0);
    const timeMult = parseFloat(estTimeline.options[estTimeline.selectedIndex].getAttribute('data-mult') || 1.0);

    const calculatedPrice = Math.round(basePrice * scaleMult * timeMult);
    const minPrice = Math.round(calculatedPrice * 0.9);
    const maxPrice = Math.round(calculatedPrice * 1.15);

    if (estResultPrice) {
      estResultPrice.textContent = `₹${minPrice.toLocaleString('en-IN')} - ₹${maxPrice.toLocaleString('en-IN')}`;
    }
    if (estResultTime) {
      estResultTime.textContent = baseTime;
    }
  }

  [estService, estScale, estTimeline].forEach(select => {
    select?.addEventListener('change', calculateEstimate);
  });
  calculateEstimate();

  if (estApplyBtn) {
    estApplyBtn.addEventListener('click', () => {
      const selectedService = estService.value;
      const priceText = estResultPrice.textContent;
      const timelineText = estResultTime.textContent;

      const categorySelect = document.getElementById('category');
      const budgetSelect = document.getElementById('budget');
      const messageTextarea = document.getElementById('message');

      if (categorySelect) categorySelect.value = selectedService;
      
      // Match budget select
      if (budgetSelect) {
        if (priceText.includes('25,000') || priceText.includes('35,000')) {
          budgetSelect.value = '₹25,000 - ₹50,000';
        } else if (priceText.includes('50,000') || priceText.includes('60,000')) {
          budgetSelect.value = '₹50,000 - ₹1,00,000';
        } else if (priceText.includes('1,00,000')) {
          budgetSelect.value = '₹1,00,000 - ₹2,50,000';
        }
      }

      if (messageTextarea) {
        messageTextarea.value = `Applied Estimate: Service: ${selectedService} | Estimated Range: ${priceText} | Expected Timeline: ${timelineText}.\n\nAdditional Requirements: `;
      }

      document.getElementById('contact')?.scrollIntoView({ behavior: 'smooth' });
    });
  }

  const estWhatsAppBtn = document.getElementById('est-whatsapp-btn');
  if (estWhatsAppBtn) {
    estWhatsAppBtn.addEventListener('click', () => {
      const selectedService = estService ? estService.value : 'Custom Solution';
      const selectedScale = estScale ? estScale.value : 'Standard Scope';
      const priceText = estResultPrice ? estResultPrice.textContent : '₹25,000+';
      const timelineText = estResultTime ? estResultTime.textContent : '2-3 Weeks';

      const msg = encodeURIComponent(
        `Hello Gowri Narayana! 👋\nI calculated my project estimate on Elite Web Kingdom:\n` +
        `• Service: ${selectedService}\n` +
        `• Architecture Scope: ${selectedScale}\n` +
        `• Estimated Investment: ${priceText}\n` +
        `• Delivery Timeline: ${timelineText}\n\n` +
        `Let's discuss this project!`
      );
      window.open(`https://wa.me/919985369590?text=${msg}`, '_blank');
    });
  }

  // --- PROJECT TRACKER LOGIC ---
  const trackerInput = document.getElementById('tracker-id-input');
  const trackBtn = document.getElementById('track-btn');
  const trackerError = document.getElementById('tracker-search-error');
  const trackerResults = document.getElementById('tracker-results');
  const demoChips = document.querySelectorAll('.demo-chip');

  const mockTrackerDb = {
    'EWK8F27A': {
      client: 'Acme Enterprise Solutions',
      type: 'Full Stack Web Platform',
      status: 'in_progress',
      statusLabel: 'In Progress (80%)',
      memo: 'Sprint 4 complete. React micro-frontends deployed to staging server. Final API security audit underway.'
    },
    'DEMO101': {
      client: 'Kingdom Retail Network',
      type: 'Native Android & iOS App',
      status: 'completed',
      statusLabel: 'Production Live',
      memo: 'App Store & Play Store approval confirmed. Production build live on Google Play & Apple App Store.'
    }
  };

  function updateTrackerUI(data) {
    if (!data) return;
    document.getElementById('track-client-name').textContent = data.client || '-';
    document.getElementById('track-project-type').textContent = data.type || '-';
    document.getElementById('track-current-status').textContent = data.statusLabel || data.status || '-';
    document.getElementById('track-status-memo').textContent = data.memo || 'No active developer notes.';

    // Stepper progress logic
    const steps = ['new', 'under-review', 'accepted', 'in-progress', 'completed'];
    const stepElements = {
      'new': document.getElementById('step-new'),
      'under-review': document.getElementById('step-under-review'),
      'accepted': document.getElementById('step-accepted'),
      'in-progress': document.getElementById('step-in-progress'),
      'completed': document.getElementById('step-completed')
    };

    const statusMap = {
      'new': 0,
      'under_review': 1,
      'under-review': 1,
      'accepted': 2,
      'in_progress': 3,
      'in-progress': 3,
      'completed': 4
    };

    const activeIndex = statusMap[data.status] ?? 0;
    const progressWidths = ['0%', '25%', '50%', '75%', '100%'];
    
    const progressBar = document.getElementById('stepper-progress-bar');
    if (progressBar) progressBar.style.width = progressWidths[activeIndex];

    steps.forEach((stepKey, idx) => {
      const el = stepElements[stepKey];
      if (el) {
        el.classList.remove('completed', 'active');
        if (idx < activeIndex) {
          el.classList.add('completed');
        } else if (idx === activeIndex) {
          el.classList.add('active');
        }
      }
    });

    if (trackerResults) trackerResults.style.display = 'block';
    if (trackerError) trackerError.style.display = 'none';
  }

  async function searchProject(id) {
    const cleanId = id.trim().toUpperCase();
    if (!cleanId) return;

    if (trackerError) trackerError.style.display = 'none';

    // Check Supabase first if available
    if (supabase) {
      try {
        const { data, error } = await supabase.from('leads').select('*').eq('id', cleanId).single();
        if (data && !error) {
          updateTrackerUI({
            client: data.name || data.company || 'Client Project',
            type: data.category || 'Software Solution',
            status: data.status || 'new',
            statusLabel: (data.status || 'Received').replace('_', ' ').replace('-', ' ').toUpperCase(),
            memo: data.message ? `Requirements: "${data.message.substring(0, 80)}..."` : `Project proposal logged on ${new Date(data.created_at).toLocaleDateString()}.`
          });
          return;
        }
      } catch (err) {
        console.log('Supabase lookup note:', err);
      }
    }

    // Check LocalStorage cache
    try {
      const localLeads = JSON.parse(localStorage.getItem('ewk_leads')) || [];
      const foundLead = localLeads.find(l => l.id && l.id.toUpperCase() === cleanId);
      if (foundLead) {
        updateTrackerUI({
          client: foundLead.name || foundLead.company || 'Client Project',
          type: foundLead.category || 'Software Solution',
          status: foundLead.status || 'new',
          statusLabel: (foundLead.status || 'Received').replace('_', ' ').replace('-', ' ').toUpperCase(),
          memo: foundLead.message ? `Requirements: "${foundLead.message.substring(0, 80)}..."` : `Project proposal logged.`
        });
        return;
      }
    } catch (e) {}

    // Fallback to mock DB
    if (mockTrackerDb[cleanId]) {
      updateTrackerUI(mockTrackerDb[cleanId]);
    } else {
      if (trackerResults) trackerResults.style.display = 'none';
      if (trackerError) {
        trackerError.textContent = `Project ID "${cleanId}" not found in current staging registry. Please verify your ID or contact support.`;
        trackerError.style.display = 'block';
      }
    }
  }

  if (trackBtn && trackerInput) {
    trackBtn.addEventListener('click', () => searchProject(trackerInput.value));
    trackerInput.addEventListener('keypress', (e) => {
      if (e.key === 'Enter') searchProject(trackerInput.value);
    });
  }

  demoChips.forEach(chip => {
    chip.addEventListener('click', () => {
      const demoId = chip.getAttribute('data-id');
      if (trackerInput && demoId) {
        trackerInput.value = demoId;
        searchProject(demoId);
      }
    });
  });

  // --- CONTACT FORM SUBMISSION HANDLER ---
  const contactForm = document.getElementById('contact-form');
  const formStatus = document.getElementById('form-status');
  const submitBtn = document.getElementById('submit-btn');

  if (contactForm) {
    contactForm.addEventListener('submit', async (e) => {
      e.preventDefault();

      const name = document.getElementById('name').value.trim();
      const email = document.getElementById('email').value.trim();
      const phone = document.getElementById('phone').value.trim();
      const company = document.getElementById('company')?.value?.trim() || 'N/A';
      const category = document.getElementById('category').value;
      const budget = document.getElementById('budget').value;
      const timeline = document.getElementById('timeline')?.value || 'Standard (2-4 Weeks)';
      const message = document.getElementById('message').value.trim();

      if (submitBtn) {
        submitBtn.disabled = true;
        submitBtn.innerHTML = 'Architecting Scope Proposal...';
      }

      const generatedId = 'EWK' + Math.random().toString(36).substring(2, 8).toUpperCase();
      const nowIso = new Date().toISOString();
      const leadPayload = {
        id: generatedId,
        name,
        email,
        phone: phone || 'N/A',
        company: company || 'N/A',
        category,
        budget,
        timeline,
        message,
        status: 'new',
        created_at: nowIso
      };

      let savedToSupabase = false;

      // 1. Insert into Supabase table 'leads'
      if (supabase) {
        try {
          const { error } = await supabase.from('leads').insert([leadPayload]);
          if (!error) {
            savedToSupabase = true;
          } else {
            console.error('Supabase lead insertion error:', error);
          }
        } catch (err) {
          console.error('Supabase proposal insertion error:', err);
        }
      }

      // 2. LocalStorage backup (ewk_leads) so Admin can immediately view proposal
      try {
        let localLeads = JSON.parse(localStorage.getItem('ewk_leads')) || [];
        localLeads.unshift({
          id: generatedId,
          name,
          email,
          phone: phone || 'N/A',
          company: company || 'N/A',
          category,
          budget,
          timeline,
          message,
          date: new Date().toLocaleDateString(),
          status: 'new'
        });
        localStorage.setItem('ewk_leads', JSON.stringify(localLeads));
      } catch (lsErr) {
        console.warn('LocalStorage lead backup error:', lsErr);
      }

      // Always display success alert with project ID & WhatsApp direct handoff
      if (formStatus) {
        formStatus.className = 'form-status success';
        formStatus.innerHTML = `
          <strong>Proposal Submitted Successfully!</strong><br>
          Your assigned Project Tracking ID is: <strong style="color: var(--cyan-primary); font-family: var(--font-mono);">${generatedId}</strong><br>
          <span style="font-size: 0.85rem;">Lead Architect Gowri Narayana Guduru will review your requirements shortly.</span>
          <div style="margin-top: 12px;">
            <a href="https://wa.me/919985369590?text=Hello%20Gowri%20Narayana,%20I%20just%20submitted%20a%20proposal%20request%20with%20ID:%20${generatedId}" target="_blank" rel="noopener noreferrer" class="btn btn-whatsapp" style="padding: 8px 16px; font-size: 0.82rem;">
              Connect on WhatsApp with ID: ${generatedId}
            </a>
          </div>
        `;
        formStatus.style.display = 'block';
      }

      // Track key conversion event in Google Analytics 4
      if (typeof gtag === 'function') {
        gtag('event', 'generate_lead', {
          event_category: 'conversions',
          event_label: category,
          value: 25000,
          currency: 'INR'
        });
      }

      contactForm.reset();
      if (submitBtn) {
        submitBtn.disabled = false;
        submitBtn.innerHTML = `
          Submit Proposal Request
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><line x1="22" y1="2" x2="11" y2="13"></line><polygon points="22 2 15 22 11 13 2 9 22 2"></polygon></svg>
        `;
      }
    });
  }

  // --- NEWSLETTER FORM ---
  const newsletterForm = document.getElementById('newsletter-form');
  if (newsletterForm) {
    newsletterForm.addEventListener('submit', (e) => {
      e.preventDefault();
      alert('Thank you for subscribing to Elite Web Kingdom Architecture Insights!');
      newsletterForm.reset();
    });
  }
});

// Handle asset prefill from showcase portal
document.addEventListener('DOMContentLoaded', () => {
  const urlParams = new URLSearchParams(window.location.search);
  const assetName = urlParams.get('asset');
  if (assetName) {
    const messageInput = document.getElementById('message');
    const categoryInput = document.getElementById('category');
    if (categoryInput) categoryInput.value = 'Web Architecture';
    if (messageInput) {
      messageInput.value = `Hello Elite Web Kingdom, I am interested in your showcase work: "${assetName}". Please provide details for custom development.`;
    }
  }
});

// ============================================================================
// ELITE IDE DESKTOP OFFICIAL LAUNCH CONTROL & CLIENT RUNTIME
// Syncs dynamically with Supabase Launch Control state (DRAFT vs OFFICIAL_LIVE)
// ONLY shows LIVE when explicitly launched via Admin Control panel!
// ============================================================================
let eliteIdeLaunchState = {
  isLive: false,
  downloadUrl: 'https://drive.google.com/file/d/1xly6T4cxvWRYf6pZ62ZA6-_q3QQNVHpQ/view?usp=sharing',
  downloads: {
    macIntel: 'https://drive.google.com/file/d/1ol5eKh5YhuuE5pnlPvINatzheL5MvYJ2/view?usp=sharing',
    macSilicon: 'https://drive.google.com/file/d/1HHg0ijV4BMLsN_atavtkZCrT-NLZVGuh/view?usp=sharing',
    windows: 'https://drive.google.com/file/d/1xly6T4cxvWRYf6pZ62ZA6-_q3QQNVHpQ/view?usp=sharing'
  }
};

async function initEliteIdeLaunchSync() {
  // 1. Immediately apply default UI state (defaults to SOON/DRAFT until Admin confirms LIVE)
  applyEliteIdeUIState();

  try {
    const SUPABASE_URL = "https://jgvgqgbhzadxvcolgvly.supabase.co";
    const SUPABASE_KEY = "sb_publishable_5ToLoZzsP_B3FQoYBzTnEA_re1QwPPv";
    
    let client = null;
    if (window.supabase && typeof window.supabase.createClient === 'function') {
      client = window.supabase.createClient(SUPABASE_URL, SUPABASE_KEY);
    }

    if (!client) return;

    const { data, error } = await client
      .from('compiler_telemetry')
      .select('*')
      .eq('session_id', 'ELITE_IDE_LAUNCH_STATUS')
      .order('id', { ascending: false })
      .limit(1);

    if (error || !data || data.length === 0) {
      applyEliteIdeUIState();
      return;
    }

    const record = data[0];
    // STRICT ADMIN LAUNCH CHECK:
    // Only becomes LIVE when Admin explicitly publishes OFFICIAL_LIVE or LIVE in Admin Panel!
    const isLive = (record.system_name === 'OFFICIAL_LIVE' || record.status === 'LIVE' || record.status === 'ACTIVE_LIVE') && record.status !== 'COMING_SOON' && record.system_name !== 'DRAFT';
    eliteIdeLaunchState.isLive = !!isLive;

    if (record.code_snippet && !record.code_snippet.trim().startsWith('{')) {
      eliteIdeLaunchState.downloadUrl = record.code_snippet;
    }
    const rawConfig = (record.error_message && record.error_message.trim().startsWith('{'))
      ? record.error_message
      : (record.code_snippet && record.code_snippet.trim().startsWith('{')) ? record.code_snippet : null;
    if (rawConfig) {
      try {
        const cfg = JSON.parse(rawConfig);
        if (cfg.macIntel) eliteIdeLaunchState.downloads.macIntel = cfg.macIntel;
        if (cfg.macSilicon) eliteIdeLaunchState.downloads.macSilicon = cfg.macSilicon;
        if (cfg.windows) eliteIdeLaunchState.downloads.windows = cfg.windows;
      } catch (e) {}
    }

    applyEliteIdeUIState();

    // Subscribe to realtime launch status updates from Admin Panel
    try {
      client
        .channel('elite_ide_launch_realtime')
        .on('postgres_changes', {
          event: 'INSERT',
          schema: 'public',
          table: 'compiler_telemetry',
          filter: 'session_id=eq.ELITE_IDE_LAUNCH_STATUS'
        }, (payload) => {
          if (payload && payload.new) {
            const rec = payload.new;
            const liveNow = (rec.system_name === 'OFFICIAL_LIVE' || rec.status === 'LIVE' || rec.status === 'ACTIVE_LIVE') && rec.status !== 'COMING_SOON' && rec.system_name !== 'DRAFT';
            eliteIdeLaunchState.isLive = !!liveNow;
            if (rec.code_snippet && !rec.code_snippet.trim().startsWith('{')) {
              eliteIdeLaunchState.downloadUrl = rec.code_snippet;
            }
            applyEliteIdeUIState();
          }
        })
        .subscribe();
    } catch (realtimeErr) {
      console.warn('Realtime sync skipped:', realtimeErr);
    }
  } catch (err) {
    console.warn('Elite IDE Launch Sync failed:', err);
    applyEliteIdeUIState();
  }
}

function applyEliteIdeUIState() {
  const isLive = eliteIdeLaunchState.isLive;

  // 1. Navbar Badge & Text
  const navBadge = document.getElementById('nav-ide-badge');
  if (navBadge) {
    if (isLive) {
      navBadge.textContent = 'V2.0 LIVE';
      navBadge.style.background = '#ECFDF5';
      navBadge.style.borderColor = '#A7F3D0';
      navBadge.style.color = '#059669';
    } else {
      navBadge.textContent = 'SOON';
      navBadge.style.background = '#FEF3C7';
      navBadge.style.borderColor = '#FDE68A';
      navBadge.style.color = '#D97706';
    }
  }

  // 2. Hero Section Badge & Text
  const heroBadge = document.getElementById('hero-ide-badge');
  const heroText = document.getElementById('hero-ide-btn-text');
  if (heroBadge) {
    if (isLive) {
      heroBadge.textContent = 'V2.0 LIVE';
      heroBadge.style.background = '#ECFDF5';
      heroBadge.style.borderColor = '#A7F3D0';
      heroBadge.style.color = '#059669';
    } else {
      heroBadge.textContent = 'SOON';
      heroBadge.style.background = '#FEF3C7';
      heroBadge.style.borderColor = '#FDE68A';
      heroBadge.style.color = '#D97706';
    }
  }
  if (heroText) {
    heroText.textContent = isLive ? 'Download Elite IDE' : 'Elite IDE Offline Studio';
  }

  // 3. Portfolio Card Elements
  const cardBadge = document.getElementById('card-ide-badge');
  const cardText = document.getElementById('card-ide-btn-text');
  const cardStatusPill = document.getElementById('card-ide-status-pill');

  if (cardBadge) {
    if (isLive) {
      cardBadge.textContent = 'LIVE';
      cardBadge.style.background = '#ECFDF5';
      cardBadge.style.borderColor = '#A7F3D0';
      cardBadge.style.color = '#059669';
    } else {
      cardBadge.textContent = 'SOON';
      cardBadge.style.background = '#FEF3C7';
      cardBadge.style.borderColor = '#FDE68A';
      cardBadge.style.color = '#D97706';
    }
  }
  if (cardText) {
    cardText.textContent = isLive ? 'Download Desktop Studio' : 'Elite IDE Offline Studio';
  }

  const dls = eliteIdeLaunchState.downloads || {};
  const links = {
    macSilicon: dls.macSilicon || 'https://drive.google.com/file/d/1HHg0ijV4BMLsN_atavtkZCrT-NLZVGuh/view?usp=sharing',
    macIntel: dls.macIntel || 'https://drive.google.com/file/d/1ol5eKh5YhuuE5pnlPvINatzheL5MvYJ2/view?usp=sharing',
    windows: dls.windows || 'https://drive.google.com/file/d/1xly6T4cxvWRYf6pZ62ZA6-_q3QQNVHpQ/view?usp=sharing'
  };

  const cardSilicon = document.getElementById('card-dl-link-mac-silicon');
  const cardIntel = document.getElementById('card-dl-link-mac-intel');
  const cardWin = document.getElementById('card-dl-link-windows');
  const modalSilicon = document.getElementById('modal-btn-mac-silicon');
  const modalIntel = document.getElementById('modal-btn-mac-intel');
  const modalWin = document.getElementById('modal-btn-windows');
  const modalBadge = document.getElementById('modal-ide-status-badge');
  const modalNotice = document.getElementById('modal-ide-launch-notice');

  if (isLive) {
    // ==========================================
    // OFFICIAL LIVE MODE: ACTIVE DOWNLOADS
    // ==========================================
    if (cardStatusPill) {
      cardStatusPill.textContent = 'v2.0.0 STABLE • LIVE';
      cardStatusPill.style.color = '#047857';
      cardStatusPill.style.background = '#DCFCE7';
      cardStatusPill.style.borderColor = '#86EFAC';
    }

    if (modalBadge) {
      modalBadge.textContent = 'OFFICIAL DESKTOP RELEASE';
      modalBadge.style.color = '#10b981';
      modalBadge.style.background = 'rgba(16, 185, 129, 0.15)';
      modalBadge.style.borderColor = 'rgba(16, 185, 129, 0.35)';
    }
    if (modalNotice) {
      modalNotice.style.display = 'block';
      modalNotice.style.background = 'rgba(16, 185, 129, 0.12)';
      modalNotice.style.borderColor = 'rgba(16, 185, 129, 0.35)';
      modalNotice.style.color = '#6EE7B7';
      modalNotice.innerHTML = '<strong>⚡ Official v2.0.0 Desktop Release:</strong> Standalone binaries for macOS (Apple Silicon &amp; Intel) and Windows are verified, virus-scanned, and ready for instant direct download.';
    }

    const liveBtnStyle = 'padding: 9px 16px; font-size: 0.84rem; border-radius: 9px; background: linear-gradient(135deg, #10b981 0%, #059669 100%); color: #FFFFFF; border: none; display: inline-flex; align-items: center; gap: 7px; text-decoration: none; font-weight: 700; box-shadow: 0 2px 8px rgba(16, 185, 129, 0.25); cursor: pointer;';

    if (cardSilicon) {
      cardSilicon.href = links.macSilicon;
      cardSilicon.target = '_blank';
      cardSilicon.removeAttribute('onclick');
      cardSilicon.setAttribute('style', liveBtnStyle);
      cardSilicon.innerHTML = '<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"></path><polyline points="7 10 12 15 17 10"></polyline><line x1="12" y1="15" x2="12" y2="3"></line></svg><span>🍎 Mac (Apple Silicon M-Series)</span>';
    }
    if (cardIntel) {
      cardIntel.href = links.macIntel;
      cardIntel.target = '_blank';
      cardIntel.removeAttribute('onclick');
      cardIntel.setAttribute('style', liveBtnStyle);
      cardIntel.innerHTML = '<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"></path><polyline points="7 10 12 15 17 10"></polyline><line x1="12" y1="15" x2="12" y2="3"></line></svg><span>💻 Mac (Intel Core)</span>';
    }
    if (cardWin) {
      cardWin.href = links.windows;
      cardWin.target = '_blank';
      cardWin.removeAttribute('onclick');
      cardWin.setAttribute('style', liveBtnStyle);
      cardWin.innerHTML = '<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"></path><polyline points="7 10 12 15 17 10"></polyline><line x1="12" y1="15" x2="12" y2="3"></line></svg><span>🪟 Windows (64-bit)</span>';
    }

    const modalLiveBtnStyle = 'padding: 9px 18px; font-size: 0.84rem; font-weight: 700; border-radius: 10px; display: inline-flex; align-items: center; gap: 6px; flex-shrink: 0; background: linear-gradient(135deg, #10b981 0%, #059669 100%); color: #FFFFFF; text-decoration: none; border: none; box-shadow: 0 4px 12px rgba(16, 185, 129, 0.35); cursor: pointer;';

    if (modalSilicon) {
      modalSilicon.href = links.macSilicon;
      modalSilicon.target = '_blank';
      modalSilicon.removeAttribute('onclick');
      modalSilicon.setAttribute('style', modalLiveBtnStyle);
      modalSilicon.innerHTML = '<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"></path><polyline points="7 10 12 15 17 10"></polyline><line x1="12" y1="15" x2="12" y2="3"></line></svg> Download DMG';
    }
    if (modalIntel) {
      modalIntel.href = links.macIntel;
      modalIntel.target = '_blank';
      modalIntel.removeAttribute('onclick');
      modalIntel.setAttribute('style', modalLiveBtnStyle);
      modalIntel.innerHTML = '<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"></path><polyline points="7 10 12 15 17 10"></polyline><line x1="12" y1="15" x2="12" y2="3"></line></svg> Download DMG';
    }
    if (modalWin) {
      modalWin.href = links.windows;
      modalWin.target = '_blank';
      modalWin.removeAttribute('onclick');
      modalWin.setAttribute('style', modalLiveBtnStyle);
      modalWin.innerHTML = '<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"></path><polyline points="7 10 12 15 17 10"></polyline><line x1="12" y1="15" x2="12" y2="3"></line></svg> Download EXE';
    }
  } else {
    // ==========================================
    // DRAFT / COMING SOON MODE: DOWNLOADS LOCKED
    // ==========================================
    if (cardStatusPill) {
      cardStatusPill.textContent = 'COMING SOON (DRAFT)';
      cardStatusPill.style.color = '#d97706';
      cardStatusPill.style.background = '#FEF3C7';
      cardStatusPill.style.borderColor = '#FDE68A';
    }

    if (modalBadge) {
      modalBadge.textContent = 'PRE-LAUNCH / COMING SOON';
      modalBadge.style.color = '#f59e0b';
      modalBadge.style.background = 'rgba(245, 158, 11, 0.15)';
      modalBadge.style.borderColor = 'rgba(245, 158, 11, 0.35)';
    }
    if (modalNotice) {
      modalNotice.style.display = 'block';
    }

    const draftBtnStyle = 'padding: 9px 16px; font-size: 0.84rem; border-radius: 9px; background: #F1F5F9; color: #64748B; border: 1px solid #CBD5E1; display: inline-flex; align-items: center; gap: 7px; text-decoration: none; font-weight: 700; cursor: pointer; transition: all 0.2s;';

    if (cardSilicon) {
      cardSilicon.removeAttribute('href');
      cardSilicon.removeAttribute('target');
      cardSilicon.setAttribute('onclick', 'handleEliteIdeDownloadClick(event)');
      cardSilicon.setAttribute('style', draftBtnStyle);
      cardSilicon.innerHTML = '<span>⏳ 🍎 Mac Silicon (Coming Soon)</span>';
    }
    if (cardIntel) {
      cardIntel.removeAttribute('href');
      cardIntel.removeAttribute('target');
      cardIntel.setAttribute('onclick', 'handleEliteIdeDownloadClick(event)');
      cardIntel.setAttribute('style', draftBtnStyle);
      cardIntel.innerHTML = '<span>⏳ 💻 Mac Intel (Coming Soon)</span>';
    }
    if (cardWin) {
      cardWin.removeAttribute('href');
      cardWin.removeAttribute('target');
      cardWin.setAttribute('onclick', 'handleEliteIdeDownloadClick(event)');
      cardWin.setAttribute('style', draftBtnStyle);
      cardWin.innerHTML = '<span>⏳ 🪟 Windows (Coming Soon)</span>';
    }

    const modalDraftBtnStyle = 'padding: 9px 18px; font-size: 0.84rem; font-weight: 700; border-radius: 10px; display: inline-flex; align-items: center; gap: 6px; flex-shrink: 0; background: rgba(255, 255, 255, 0.08); color: #94a3b8; text-decoration: none; border: 1px solid rgba(255,255,255,0.15); cursor: pointer;';

    if (modalSilicon) {
      modalSilicon.removeAttribute('href');
      modalSilicon.removeAttribute('target');
      modalSilicon.setAttribute('onclick', "triggerIdeDownload('macSilicon')");
      modalSilicon.setAttribute('style', modalDraftBtnStyle);
      modalSilicon.innerHTML = '⏳ Coming Soon';
    }
    if (modalIntel) {
      modalIntel.removeAttribute('href');
      modalIntel.removeAttribute('target');
      modalIntel.setAttribute('onclick', "triggerIdeDownload('macIntel')");
      modalIntel.setAttribute('style', modalDraftBtnStyle);
      modalIntel.innerHTML = '⏳ Coming Soon';
    }
    if (modalWin) {
      modalWin.removeAttribute('href');
      modalWin.removeAttribute('target');
      modalWin.setAttribute('onclick', "triggerIdeDownload('windows')");
      modalWin.setAttribute('style', modalDraftBtnStyle);
      modalWin.innerHTML = '⏳ Coming Soon';
    }
  }
}

function detectClientEnvironment() {
  const ua = (navigator.userAgent || '').toLowerCase();
  const platform = (navigator.platform || '').toLowerCase();
  const isMac = platform.includes('mac') || ua.includes('macintosh') || ua.includes('mac os');
  const isWindows = platform.includes('win') || ua.includes('windows');

  if (isMac) {
    return { os: 'mac', text: 'Detected System: macOS', hint: 'Select Apple Silicon or Intel Core below' };
  } else if (isWindows) {
    return { os: 'windows', text: 'Detected System: Windows (64-bit)', hint: 'Windows 10 / 11' };
  }
  return { os: 'other', text: 'Detected System: Desktop', hint: 'Select your preferred platform' };
}

window.handleEliteIdeDownloadClick = function(e) {
  if (e && e.preventDefault) e.preventDefault();

  const modal = document.getElementById('ide-coming-soon-modal');
  if (modal) {
    modal.style.display = 'flex';
    
    // Highlight detected system
    const env = detectClientEnvironment();
    const bannerText = document.getElementById('ide-detected-system-text');
    if (bannerText) {
      bannerText.innerHTML = `<strong>${env.text}</strong> — ${env.hint}`;
    }

    const macSiliconCard = document.getElementById('card-dl-mac-silicon');
    const macIntelCard = document.getElementById('card-dl-mac-intel');
    const winCard = document.getElementById('card-dl-windows');

    if (env.os === 'mac') {
      if (macSiliconCard) macSiliconCard.classList.add('ide-os-recommended');
      if (macIntelCard) macIntelCard.style.borderColor = 'rgba(56, 189, 248, 0.45)';
    } else if (env.os === 'windows') {
      if (winCard) winCard.classList.add('ide-os-recommended');
    }
  }
};

window.triggerIdeDownload = function(target) {
  if (!eliteIdeLaunchState.isLive) {
    alert("⚡ Elite IDE Offline Studio is currently in Pre-Launch Staging. Official direct downloads will activate instantly upon Founder Launch from Admin Control.");
    return;
  }

  let url = '';
  if (target === 'macIntel') {
    url = eliteIdeLaunchState.downloads.macIntel || 'https://drive.google.com/file/d/1ol5eKh5YhuuE5pnlPvINatzheL5MvYJ2/view?usp=sharing';
  } else if (target === 'macSilicon') {
    url = eliteIdeLaunchState.downloads.macSilicon || 'https://drive.google.com/file/d/1HHg0ijV4BMLsN_atavtkZCrT-NLZVGuh/view?usp=sharing';
  } else if (target === 'windows') {
    url = eliteIdeLaunchState.downloads.windows || 'https://drive.google.com/file/d/1xly6T4cxvWRYf6pZ62ZA6-_q3QQNVHpQ/view?usp=sharing';
  } else {
    url = eliteIdeLaunchState.downloadUrl || eliteIdeLaunchState.downloads.macSilicon;
  }

  if (url) {
    if (typeof gtag === 'function') {
      gtag('event', 'ide_download', {
        event_category: 'downloads',
        event_label: target || 'standalone_package'
      });
    }

    const a = document.createElement('a');
    a.href = url;
    a.target = '_blank';
    a.rel = 'noopener noreferrer';
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
  }
};

window.closeIdeComingSoonModal = function() {
  const modal = document.getElementById('ide-coming-soon-modal');
  if (modal) modal.style.display = 'none';
};

document.addEventListener('keydown', (e) => {
  if (e.key === 'Escape') {
    window.closeIdeComingSoonModal();
  }
});

// ============================================================================
// GOOGLE CONSENT MODE V2 & PRIVACY BANNER CONTROLLER
// ============================================================================
function initCookieConsent() {
  const banner = document.getElementById('cookie-consent-banner');
  const acceptBtn = document.getElementById('cookie-accept-btn');
  const rejectBtn = document.getElementById('cookie-reject-btn');
  const consentState = localStorage.getItem('ewk_consent_state');

  if (consentState === 'granted') {
    if (typeof gtag === 'function') {
      gtag('consent', 'update', {
        'analytics_storage': 'granted',
        'ad_storage': 'granted',
        'ad_user_data': 'granted',
        'ad_personalization': 'granted'
      });
    }
  } else if (!consentState && banner) {
    setTimeout(() => {
      banner.style.display = 'block';
    }, 1000);
  }

  if (acceptBtn) {
    acceptBtn.addEventListener('click', () => {
      localStorage.setItem('ewk_consent_state', 'granted');
      if (typeof gtag === 'function') {
        gtag('consent', 'update', {
          'analytics_storage': 'granted',
          'ad_storage': 'granted',
          'ad_user_data': 'granted',
          'ad_personalization': 'granted'
        });
        gtag('event', 'consent_granted', { event_category: 'compliance' });
      }
      if (banner) banner.style.display = 'none';
    });
  }

  if (rejectBtn) {
    rejectBtn.addEventListener('click', () => {
      localStorage.setItem('ewk_consent_state', 'denied');
      if (typeof gtag === 'function') {
        gtag('consent', 'update', {
          'analytics_storage': 'denied',
          'ad_storage': 'denied',
          'ad_user_data': 'denied',
          'ad_personalization': 'denied'
        });
      }
      if (banner) banner.style.display = 'none';
    });
  }
}

function initEwkAiAssistant() {
  // Handled by dedicated Phase 10 /ai-assistant.js module
  return;
}

function initNavDropdownsAndActiveSpy() {
  const dropdowns = document.querySelectorAll('.nav-dropdown');
  dropdowns.forEach((dd) => {
    const toggle = dd.querySelector('.nav-dropdown-toggle');
    if (!toggle) return;
    toggle.addEventListener('click', (e) => {
      if (window.innerWidth <= 960) {
        e.preventDefault();
        const isOpen = dd.classList.toggle('open');
        toggle.setAttribute('aria-expanded', String(isOpen));
      }
    });
    toggle.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') {
        dd.classList.remove('open');
        toggle.setAttribute('aria-expanded', 'false');
        toggle.focus();
      }
    });
  });

  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') {
      dropdowns.forEach((dd) => {
        dd.classList.remove('open');
        dd.querySelector('.nav-dropdown-toggle')?.setAttribute('aria-expanded', 'false');
      });
    }
  });

  const sections = document.querySelectorAll('section[id]');
  const navLinks = document.querySelectorAll('.nav-menu > li > a.nav-link[href^="#"]');
  if ('IntersectionObserver' in window && sections.length && navLinks.length) {
    const observer = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        if (!entry.isIntersecting) return;
        const id = entry.target.getAttribute('id');
        navLinks.forEach((link) => {
          link.classList.toggle('active', link.getAttribute('href') === `#${id}`);
        });
      });
    }, { rootMargin: '-35% 0px -55% 0px' });
    sections.forEach((sec) => observer.observe(sec));
  }
}

async function syncHomepageServicesFromCatalog() {
  const grid = document.querySelector('#services .services-grid');
  if (!grid || !window.supabase) return;
  try {
    const sb = window.supabase.createClient(
      'https://jgvgqgbhzadxvcolgvly.supabase.co',
      'sb_publishable_5ToLoZzsP_B3FQoYBzTnEA_re1QwPPv'
    );
    const { data } = await sb
      .from('compiler_telemetry')
      .select('error_message')
      .eq('session_id', 'ELITE_SERVICES_CATALOG')
      .order('id', { ascending: false })
      .limit(1);
    if (!data || !data[0]?.error_message) return;
    const parsed = JSON.parse(data[0].error_message);
    if (!Array.isArray(parsed) || !parsed.length) return;

    const visible = parsed.filter(s => s.available !== false);
    const staticSlugs = new Set([
      '/software-development', '/web-development', '/mobile-app-development', '/saas-development',
      '/enterprise-solutions', '/ai-integration', '/ui-ux-design', '/cloud-solutions',
      '/ecommerce-development', '/api-integration', '/maintenance-support', '/it-consulting'
    ]);
    const esc = (v) => String(v || '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
    grid.innerHTML = visible.map((s) => {
      const cleanSlug = String(s.slug || '').replace(/\.html$/, '');
      const detailHref = staticSlugs.has(cleanSlug)
        ? cleanSlug + '.html'
        : `/services.html?detail=${encodeURIComponent(s.slug || s.id)}`;
      return `
      <div class="service-card glass-card">
        ${s.imageUrl ? `<div style="aspect-ratio:16/10; width:100%; border-radius:10px; overflow:hidden; background:#f8fafc; border:1px solid #e2e8f0; margin-bottom:12px;"><img src="${esc(s.imageUrl)}" alt="${esc(s.id)}" loading="lazy" style="width:100%; height:100%; object-fit:cover; object-position:center; display:block;"></div>` : ''}
        <span style="font-size:0.72rem; font-weight:800; color:var(--primary-blue); text-transform:uppercase;">${esc(s.cat)}</span>
        <h3 style="margin:6px 0 8px;">${esc(s.id)}</h3>
        <p>${esc(s.desc)}</p>
        <div style="display:flex; gap:10px; flex-wrap:wrap; margin-top:14px;">
          <a href="${esc(detailHref)}" class="service-link">View Details &rarr;</a>
          <a href="/services.html?service=${encodeURIComponent(s.id)}#enquiry" class="service-link" style="color:var(--text-dark);">Request Quote</a>
        </div>
      </div>`;
    }).join('');
  } catch (err) {
    console.warn('Services sync skipped:', err.message);
  }
}

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', () => {
    initEliteIdeLaunchSync();
    initCookieConsent();
    initEwkAiAssistant();
    initNavDropdownsAndActiveSpy();
    syncHomepageServicesFromCatalog();
  });
} else {
  initEliteIdeLaunchSync();
  initCookieConsent();
  initEwkAiAssistant();
  initNavDropdownsAndActiveSpy();
  syncHomepageServicesFromCatalog();
}

