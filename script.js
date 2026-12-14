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
  version: '2.0.0',
  channel: 'Stable',
  releaseDate: '2026-12-05',
  releaseNotes: [
    'Offline multi-language execution with bundled GCC, Clang, and Python 3.12 toolchains.',
    'Interactive terminal with real-time stdin/stdout streaming.',
    'AI-assisted error diagnostics and syntax-highlighted editor.',
    'Dedicated builds for macOS Apple Silicon (ARM64), macOS Intel (x86_64), and Windows 64-bit.'
  ],
  systemRequirements: {
    macOS: 'macOS 12 Monterey or later • 4 GB RAM minimum (8 GB recommended) • 500 MB free disk space',
    windows: 'Windows 10 / 11 (64-bit) • 4 GB RAM minimum (8 GB recommended) • 600 MB free disk space'
  },
  platforms: {
    macSilicon: {
      label: 'macOS – Apple Silicon',
      arch: 'ARM64',
      packageType: 'DMG',
      sizeLabel: '129 MB',
      status: 'coming_soon',
      url: null
    },
    macIntel: {
      label: 'macOS – Intel',
      arch: 'x86_64',
      packageType: 'DMG',
      sizeLabel: '133 MB',
      status: 'coming_soon',
      url: null
    },
    windows: {
      label: 'Windows – 64-bit',
      arch: 'x86_64',
      packageType: 'EXE',
      sizeLabel: '172 MB',
      status: 'coming_soon',
      url: null
    }
  }
};

function sanitizePublicReleaseUrl(url) {
  if (!url || typeof url !== 'string') return null;
  const trimmed = url.trim();
  if (!/^https:\/\//i.test(trimmed)) return null;
  if (/file:\/\/|\/Users\/|\/var\/|\/etc\/|C:\\|localhost|127\.0\.0\.1/i.test(trimmed)) return null;
  return trimmed;
}

function applyReleasePayloadToState(cfg, isGlobalLive) {
  eliteIdeLaunchState.isLive = Boolean(isGlobalLive);
  if (!cfg || typeof cfg !== 'object') return;

  if (cfg.version) eliteIdeLaunchState.version = String(cfg.version);
  if (cfg.channel) eliteIdeLaunchState.channel = String(cfg.channel);
  if (cfg.releaseDate) eliteIdeLaunchState.releaseDate = String(cfg.releaseDate);
  if (typeof cfg.globalEnabled === 'boolean') eliteIdeLaunchState.isLive = cfg.globalEnabled;
  if (Array.isArray(cfg.releaseNotes) && cfg.releaseNotes.length) {
    eliteIdeLaunchState.releaseNotes = cfg.releaseNotes;
  }
  if (cfg.systemRequirements && typeof cfg.systemRequirements === 'object') {
    if (cfg.systemRequirements.macOS) eliteIdeLaunchState.systemRequirements.macOS = cfg.systemRequirements.macOS;
    if (cfg.systemRequirements.windows) eliteIdeLaunchState.systemRequirements.windows = cfg.systemRequirements.windows;
  }

  ['macSilicon', 'macIntel', 'windows'].forEach((key) => {
    const target = eliteIdeLaunchState.platforms[key];
    if (cfg.platforms && cfg.platforms[key]) {
      const p = cfg.platforms[key];
      target.status = p.status || (eliteIdeLaunchState.isLive ? 'available' : 'coming_soon');
      if (p.sizeLabel) target.sizeLabel = p.sizeLabel;
      // Only keep URL in client state if globally enabled and platform is available
      target.url = (eliteIdeLaunchState.isLive && target.status === 'available') ? sanitizePublicReleaseUrl(p.url) : null;
    } else {
      target.status = eliteIdeLaunchState.isLive ? 'available' : 'coming_soon';
      target.url = (eliteIdeLaunchState.isLive && cfg[key]) ? sanitizePublicReleaseUrl(cfg[key]) : null;
    }
  });
}

async function initEliteIdeLaunchSync() {
  applyEliteIdeUIState();

  // 1. Prefer backend API /api/ide-release (masks unreleased URLs server-side)
  try {
    const apiRes = await fetch('/api/ide-release', { cache: 'no-store' });
    if (apiRes.ok) {
      const data = await apiRes.json();
      if (data?.release) {
        applyReleasePayloadToState(data.release, Boolean(data.release.globalEnabled));
        applyEliteIdeUIState();
      }
    }
  } catch (e) {
    // Static preview without serverless functions falls back to Supabase below
  }

  // 2. Sync & subscribe via Supabase Realtime for instant Founder Launch Control updates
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

    if (!error && data && data.length > 0) {
      const record = data[0];
      const isLive = (record.system_name === 'OFFICIAL_LIVE' || record.status === 'LIVE' || record.status === 'ACTIVE_LIVE') &&
        record.status !== 'COMING_SOON' && record.system_name !== 'DRAFT';
      const rawConfig = (record.error_message && record.error_message.trim().startsWith('{'))
        ? record.error_message
        : (record.code_snippet && record.code_snippet.trim().startsWith('{')) ? record.code_snippet : null;
      if (rawConfig) {
        try {
          applyReleasePayloadToState(JSON.parse(rawConfig), isLive);
        } catch (e) {
          applyReleasePayloadToState(null, isLive);
        }
      } else {
        applyReleasePayloadToState(null, isLive);
      }
      applyEliteIdeUIState();
    }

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
            const liveNow = (rec.system_name === 'OFFICIAL_LIVE' || rec.status === 'LIVE' || rec.status === 'ACTIVE_LIVE') &&
              rec.status !== 'COMING_SOON' && rec.system_name !== 'DRAFT';
            const rawCfg = (rec.error_message && rec.error_message.trim().startsWith('{')) ? rec.error_message : null;
            if (rawCfg) {
              try {
                applyReleasePayloadToState(JSON.parse(rawCfg), liveNow);
              } catch (e) {
                applyReleasePayloadToState(null, liveNow);
              }
            } else {
              applyReleasePayloadToState(null, liveNow);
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
  }
}

function getPlatformActionMarkup(platformKey, platform, isGlobalLive, isModal) {
  const effectiveStatus = !isGlobalLive && platform.status === 'available' ? 'disabled' : platform.status;

  if (isGlobalLive && effectiveStatus === 'available' && platform.url) {
    const label = platform.packageType === 'EXE' ? 'Download EXE' : 'Download DMG';
    const cls = isModal ? 'ide-os-action' : 'ide-download-cta';
    const style = isModal
      ? 'padding: 9px 18px; font-size: 0.84rem; font-weight: 700; border-radius: 10px; display: inline-flex; align-items: center; gap: 6px; background: #2563eb; color: #ffffff; text-decoration: none; border: none;'
      : '';
    return `<a href="${platform.url}" target="_blank" rel="noopener noreferrer" class="${cls}" style="${style}" onclick="trackIdeDownloadEvent('${platformKey}')">
      <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" aria-hidden="true"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"></path><polyline points="7 10 12 15 17 10"></polyline><line x1="12" y1="15" x2="12" y2="3"></line></svg>
      <span>${label} (${platform.sizeLabel})</span>
    </a>`;
  }

  const stateMap = {
    coming_soon: { text: 'Coming Soon', cls: 'ide-state-soon' },
    maintenance: { text: 'Temporarily Unavailable', cls: 'ide-state-maintenance' },
    unreleased: { text: 'Not Yet Released', cls: 'ide-state-unreleased' },
    disabled: { text: 'Downloads Paused by Founder', cls: 'ide-state-disabled' },
    available: { text: 'Unavailable', cls: 'ide-state-soon' }
  };
  const info = stateMap[effectiveStatus] || stateMap.coming_soon;

  if (isModal) {
    return `<span class="ide-os-action" style="padding: 8px 14px; font-size: 0.8rem; font-weight: 700; border-radius: 10px; background: rgba(255,255,255,0.06); color: #cbd5e1; border: 1px solid rgba(255,255,255,0.12); cursor: default;">${info.text}</span>`;
  }
  return `<span class="ide-state-badge ${info.cls}">${info.text}</span>`;
}

window.trackIdeDownloadEvent = function(target) {
  if (typeof gtag === 'function') {
    gtag('event', 'ide_download', {
      event_category: 'downloads',
      event_label: target || 'standalone_package'
    });
  }
};

function applyEliteIdeUIState() {
  const isLive = eliteIdeLaunchState.isLive;
  const anyAvailable = isLive && Object.values(eliteIdeLaunchState.platforms).some((p) => p.status === 'available' && p.url);

  // 1. Navbar & Hero badges (index.html)
  const navBadge = document.getElementById('nav-ide-badge');
  if (navBadge) {
    navBadge.textContent = anyAvailable ? `v${eliteIdeLaunchState.version}` : 'SOON';
    navBadge.style.background = anyAvailable ? '#ECFDF5' : '#FEF3C7';
    navBadge.style.borderColor = anyAvailable ? '#A7F3D0' : '#FDE68A';
    navBadge.style.color = anyAvailable ? '#059669' : '#D97706';
  }

  const heroBadge = document.getElementById('hero-ide-badge');
  const heroText = document.getElementById('hero-ide-btn-text');
  if (heroBadge) {
    heroBadge.textContent = anyAvailable ? `v${eliteIdeLaunchState.version} LIVE` : 'SOON';
    heroBadge.style.background = anyAvailable ? '#ECFDF5' : '#FEF3C7';
    heroBadge.style.borderColor = anyAvailable ? '#A7F3D0' : '#FDE68A';
    heroBadge.style.color = anyAvailable ? '#059669' : '#D97706';
  }
  if (heroText) {
    heroText.textContent = anyAvailable ? 'Download Elite IDE' : 'Elite IDE Offline Studio';
  }

  const cardStatusPill = document.getElementById('card-ide-status-pill');
  if (cardStatusPill) {
    cardStatusPill.textContent = anyAvailable ? `v${eliteIdeLaunchState.version} ${eliteIdeLaunchState.channel.toUpperCase()}` : 'STAGING';
    cardStatusPill.style.color = anyAvailable ? '#047857' : '#d97706';
    cardStatusPill.style.background = anyAvailable ? '#DCFCE7' : '#FEF3C7';
    cardStatusPill.style.borderColor = anyAvailable ? '#86EFAC' : '#FDE68A';
  }

  // 2. Modal (index.html)
  const modalBadge = document.getElementById('modal-ide-status-badge');
  const modalVersion = document.getElementById('modal-ide-version-badge');
  const modalNotice = document.getElementById('modal-ide-launch-notice');
  if (modalVersion) modalVersion.textContent = `v${eliteIdeLaunchState.version}`;
  if (modalBadge) {
    modalBadge.textContent = anyAvailable ? 'OFFICIAL RELEASE' : 'COMING SOON';
    modalBadge.style.color = anyAvailable ? '#10b981' : '#f59e0b';
    modalBadge.style.background = anyAvailable ? 'rgba(16, 185, 129, 0.15)' : 'rgba(245, 158, 11, 0.15)';
    modalBadge.style.borderColor = anyAvailable ? 'rgba(16, 185, 129, 0.35)' : 'rgba(245, 158, 11, 0.35)';
  }
  if (modalNotice) {
    modalNotice.style.display = 'block';
    if (anyAvailable) {
      modalNotice.style.background = 'rgba(16, 185, 129, 0.12)';
      modalNotice.style.borderColor = 'rgba(16, 185, 129, 0.35)';
      modalNotice.style.color = '#6EE7B7';
      modalNotice.innerHTML = `<strong>Official v${eliteIdeLaunchState.version} Release:</strong> Verified offline packages are available below for your operating system.`;
    } else {
      modalNotice.style.background = 'rgba(245, 158, 11, 0.1)';
      modalNotice.style.borderColor = 'rgba(245, 158, 11, 0.25)';
      modalNotice.style.color = '#fcd34d';
      modalNotice.innerHTML = '<strong>Release Status:</strong> Elite IDE Offline Studio packages are currently staged. Direct downloads activate automatically once published by the Founder.';
    }
  }

  ['macSilicon', 'macIntel', 'windows'].forEach((key) => {
    const p = eliteIdeLaunchState.platforms[key];
    const modalWrap = document.getElementById(`modal-action-wrap-${key}`);
    if (modalWrap) {
      modalWrap.innerHTML = getPlatformActionMarkup(key, p, isLive, true);
    }
    const modalMetaId = key === 'macSilicon' ? 'modal-meta-mac-silicon' : key === 'macIntel' ? 'modal-meta-mac-intel' : 'modal-meta-windows';
    const modalMeta = document.getElementById(modalMetaId);
    if (modalMeta) modalMeta.textContent = `${p.packageType} • ${p.sizeLabel}`;

    // 3. Dedicated Download Page (products/elite-ide.html)
    const pageSize = document.getElementById(`page-size-${key}`);
    if (pageSize) pageSize.textContent = p.sizeLabel;
    const pageAction = document.getElementById(`page-action-${key}`);
    if (pageAction) pageAction.innerHTML = getPlatformActionMarkup(key, p, isLive, false);
  });

  // Page-specific metadata & release info (products/elite-ide.html)
  const eyebrow = document.getElementById('ide-page-eyebrow');
  if (eyebrow) eyebrow.textContent = `ELITE IDE OFFLINE STUDIO · VERSION ${eliteIdeLaunchState.version}`;

  const pageGlobalBadge = document.getElementById('ide-page-global-badge');
  if (pageGlobalBadge) {
    pageGlobalBadge.textContent = anyAvailable ? `v${eliteIdeLaunchState.version} ${eliteIdeLaunchState.channel} · Active` : 'Release Staged / Paused';
    pageGlobalBadge.className = `ide-release-pill ${anyAvailable ? 'ide-release-pill-live' : 'ide-release-pill-staging'}`;
  }

  const pageNotice = document.getElementById('ide-page-global-notice');
  if (pageNotice) {
    if (!isLive) {
      pageNotice.style.display = 'block';
      pageNotice.textContent = 'Public desktop downloads are currently paused by Founder Launch Control. You can continue using the Cloud IDE in your browser without interruption.';
    } else {
      pageNotice.style.display = 'none';
    }
  }

  const infoVersion = document.getElementById('ide-info-version');
  if (infoVersion) infoVersion.textContent = eliteIdeLaunchState.version;
  const infoChannel = document.getElementById('ide-info-channel');
  if (infoChannel) infoChannel.textContent = eliteIdeLaunchState.channel;
  const infoDate = document.getElementById('ide-info-date');
  if (infoDate) infoDate.textContent = eliteIdeLaunchState.releaseDate;

  const changelogEl = document.getElementById('ide-info-changelog');
  if (changelogEl && Array.isArray(eliteIdeLaunchState.releaseNotes)) {
    changelogEl.innerHTML = '';
    eliteIdeLaunchState.releaseNotes.forEach((note) => {
      const li = document.createElement('li');
      li.textContent = note;
      changelogEl.appendChild(li);
    });
  }

  const reqMac = document.getElementById('ide-info-req-mac');
  if (reqMac) reqMac.textContent = eliteIdeLaunchState.systemRequirements.macOS;
  const reqWin = document.getElementById('ide-info-req-win');
  if (reqWin) reqWin.textContent = eliteIdeLaunchState.systemRequirements.windows;

  applyDetectedEnvironmentToPage();
}

function detectClientEnvironment() {
  const ua = (navigator.userAgent || '').toLowerCase();
  const platform = (navigator.platform || '').toLowerCase();
  const isMac = platform.includes('mac') || ua.includes('macintosh') || ua.includes('mac os');
  const isWindows = platform.includes('win') || ua.includes('windows');
  const isLinux = platform.includes('linux') || ua.includes('linux') || ua.includes('x11');

  if (isMac) {
    let chip = 'unknown';
    try {
      const canvas = document.createElement('canvas');
      const gl = canvas.getContext('webgl') || canvas.getContext('experimental-webgl');
      if (gl) {
        const dbg = gl.getExtension('WEBGL_debug_renderer_info');
        if (dbg) {
          const renderer = String(gl.getParameter(dbg.UNMASKED_RENDERER_WEBGL) || '').toLowerCase();
          if (renderer.includes('apple m') || renderer.includes('apple gpu')) chip = 'apple_silicon';
          else if (renderer.includes('intel') || renderer.includes('amd') || renderer.includes('radeon')) chip = 'intel';
        }
      }
    } catch (e) {}

    if (chip === 'apple_silicon') {
      return {
        recommendedKey: 'macSilicon',
        title: 'Detected macOS (Apple Silicon)',
        detail: 'Recommended: macOS – Apple Silicon (ARM64, DMG). Select Intel if you are downloading for an Intel-based Mac.'
      };
    }
    if (chip === 'intel') {
      return {
        recommendedKey: 'macIntel',
        title: 'Detected macOS (Intel)',
        detail: 'Recommended: macOS – Intel (x86_64, DMG). Select Apple Silicon if you are downloading for an M1–M4 Mac.'
      };
    }
    return {
      recommendedKey: 'macSilicon',
      title: 'Detected macOS',
      detail: 'Apple Silicon (M1–M4) is recommended for Macs released in 2020 or later; choose Intel (x86_64) for older Intel-based Macs.'
    };
  }

  if (isWindows) {
    return {
      recommendedKey: 'windows',
      title: 'Detected Windows (64-bit)',
      detail: 'Recommended: Windows – 64-bit (x86_64, EXE) for Windows 10 and Windows 11.'
    };
  }

  if (isLinux) {
    return {
      recommendedKey: null,
      title: 'Linux / Unsupported Desktop Package',
      detail: 'Native Linux offline installers are not currently packaged. You can use the Cloud IDE directly in your browser.'
    };
  }

  return {
    recommendedKey: null,
    title: 'Select Your Operating System',
    detail: 'Choose the matching macOS or Windows package below, or launch the Cloud IDE in your browser.'
  };
}

function applyDetectedEnvironmentToPage() {
  const env = detectClientEnvironment();

  const pageText = document.getElementById('ide-page-detection-text');
  if (pageText) {
    pageText.innerHTML = `<strong>${env.title}</strong> &mdash; ${env.detail}`;
  }

  ['macSilicon', 'macIntel', 'windows'].forEach((key) => {
    const card = document.getElementById(`page-card-${key}`);
    const rec = document.getElementById(`page-rec-${key}`);
    const isRec = env.recommendedKey === key;
    if (card) card.classList.toggle('is-recommended', isRec);
    if (rec) rec.style.display = isRec ? 'inline-block' : 'none';
  });

  const modalText = document.getElementById('ide-detected-system-text');
  if (modalText) {
    modalText.innerHTML = `<strong>${env.title}</strong> &mdash; ${env.detail}`;
  }

  const modalCards = {
    macSilicon: document.getElementById('card-dl-mac-silicon'),
    macIntel: document.getElementById('card-dl-mac-intel'),
    windows: document.getElementById('card-dl-windows')
  };
  Object.entries(modalCards).forEach(([key, el]) => {
    if (el) el.classList.toggle('ide-os-recommended', env.recommendedKey === key);
  });
}

window.handleEliteIdeDownloadClick = function(e) {
  if (e && e.preventDefault) e.preventDefault();
  const modal = document.getElementById('ide-coming-soon-modal');
  if (modal) {
    modal.style.display = 'flex';
    applyDetectedEnvironmentToPage();
  }
};

window.triggerIdeDownload = function(target) {
  const p = eliteIdeLaunchState.platforms[target];
  if (!eliteIdeLaunchState.isLive || !p || p.status !== 'available' || !p.url) {
    return;
  }
  window.trackIdeDownloadEvent(target);
  const a = document.createElement('a');
  a.href = p.url;
  a.target = '_blank';
  a.rel = 'noopener noreferrer';
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
};

// Auto-initialize on pages with IDE download sections (index.html & products/elite-ide.html)
if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', () => {
    if (document.getElementById('download-center') || document.getElementById('ide-coming-soon-modal')) {
      initEliteIdeLaunchSync();
    }
  });
} else if (document.getElementById('download-center') || document.getElementById('ide-coming-soon-modal')) {
  initEliteIdeLaunchSync();
}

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

