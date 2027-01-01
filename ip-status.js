/* Centralized Copyright Registration Application Configuration & Modal
 * Update status, isRegistered, and rocNumber here once official registration is granted.
 */
window.ELITE_IDE_COPYRIGHT_CONFIG = {
  workTitle: 'Elite IDE',
  organization: 'Elite Web Kingdom',
  copyrightYear: 2027,
  jurisdiction: 'Government of India',
  officeName: 'Copyright Office, Government of India',
  officeUrl: 'https://copyright.gov.in/',
  status: 'Registration Pending',
  isRegistered: false,
  diaryNumber: 'SW-1/2027-CO',
  rocNumber: null,
  applicant: 'Gowri Narayana Guduru',
  shortHeadline: 'Elite IDE — Copyright Registration Applied | Government of India | Registration Pending',
  disclaimer:
    'An application for copyright registration has been filed with the Copyright Office, Government of India. Registration is currently pending.'
};

(function () {
  var cfg = window.ELITE_IDE_COPYRIGHT_CONFIG;

  // Professional shield outline icon WITHOUT any verification checkmark
  var SHIELD_ICON =
    '<svg class="ewk-ip-icon" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' +
    '<path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"></path>' +
    '<line x1="12" y1="8" x2="12" y2="12"></line>' +
    '<line x1="12" y1="15" x2="12.01" y2="15"></line>' +
    '</svg>';

  function esc(str) {
    return String(str == null ? '' : str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  function ensureModal() {
    var existing = document.getElementById('ewk-ip-modal');
    if (existing) return existing;

    var overlay = document.createElement('div');
    overlay.id = 'ewk-ip-modal';
    overlay.className = 'ewk-ip-modal-overlay';
    overlay.setAttribute('aria-hidden', 'true');

    var rocRow = cfg.rocNumber
      ? '<div class="ewk-ip-detail-row"><dt>ROC Number</dt><dd class="ewk-ip-mono">' + esc(cfg.rocNumber) + '</dd></div>'
      : '';

    overlay.innerHTML =
      '<div class="ewk-ip-modal-dialog" role="dialog" aria-modal="true" aria-labelledby="ewk-ip-modal-title">' +
        '<button type="button" class="ewk-ip-modal-close" aria-label="Close application details">&times;</button>' +
        '<div class="ewk-ip-modal-head">' +
          '<div class="ewk-ip-modal-icon">' + SHIELD_ICON + '</div>' +
          '<div>' +
            '<span class="ewk-ip-status-pill"><span class="ewk-ip-amber-dot" aria-hidden="true"></span>' + esc(cfg.status) + '</span>' +
            '<h2 id="ewk-ip-modal-title" class="ewk-ip-modal-title">' + esc(cfg.workTitle) + ' — Copyright Application</h2>' +
          '</div>' +
        '</div>' +
        '<dl class="ewk-ip-detail-list">' +
          '<div class="ewk-ip-detail-row"><dt>Work Title</dt><dd>' + esc(cfg.workTitle) + '</dd></div>' +
          '<div class="ewk-ip-detail-row"><dt>Applicant</dt><dd>' + esc(cfg.applicant) + '</dd></div>' +
          '<div class="ewk-ip-detail-row"><dt>Diary Number</dt><dd class="ewk-ip-mono">' + esc(cfg.diaryNumber) + '</dd></div>' +
          rocRow +
          '<div class="ewk-ip-detail-row"><dt>Authority</dt><dd>' + esc(cfg.officeName) + '</dd></div>' +
          '<div class="ewk-ip-detail-row"><dt>Status</dt><dd><span class="ewk-ip-status-inline"><span class="ewk-ip-amber-dot" aria-hidden="true"></span>' + esc(cfg.status) + '</span></dd></div>' +
        '</dl>' +
        '<p class="ewk-ip-disclaimer">' + esc(cfg.disclaimer) + '</p>' +
        '<div class="ewk-ip-modal-actions">' +
          '<a href="' + esc(cfg.officeUrl) + '" target="_blank" rel="noopener noreferrer" class="ewk-ip-office-link">' +
            'Official Copyright Office (copyright.gov.in) &rarr;' +
          '</a>' +
          '<button type="button" class="ewk-ip-close-btn">Close</button>' +
        '</div>' +
      '</div>';

    document.body.appendChild(overlay);

    function close() {
      overlay.classList.remove('is-open');
      overlay.setAttribute('aria-hidden', 'true');
    }

    overlay.addEventListener('click', function (e) {
      if (e.target === overlay) close();
    });
    overlay.querySelector('.ewk-ip-modal-close').addEventListener('click', close);
    overlay.querySelector('.ewk-ip-close-btn').addEventListener('click', close);
    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && overlay.classList.contains('is-open')) close();
    });

    return overlay;
  }

  window.openEliteIpModal = function () {
    var modal = ensureModal();
    modal.classList.add('is-open');
    modal.setAttribute('aria-hidden', 'false');
    var closeBtn = modal.querySelector('.ewk-ip-modal-close');
    if (closeBtn) closeBtn.focus();
  };

  function renderBadge(el) {
    el.innerHTML =
      '<div class="ewk-ip-footer-badge">' +
        '<div class="ewk-ip-badge-icon">' + SHIELD_ICON + '</div>' +
        '<div class="ewk-ip-badge-copy">' +
          '<p class="ewk-ip-badge-line"><strong>' + esc(cfg.workTitle) + ' — Copyright Registration Applied</strong></p>' +
          '<p class="ewk-ip-badge-meta">' +
            '<span>' + esc(cfg.jurisdiction) + '</span>' +
            '<span class="ewk-ip-sep" aria-hidden="true">|</span>' +
            '<span class="ewk-ip-status-inline"><span class="ewk-ip-amber-dot" aria-hidden="true"></span>' + esc(cfg.status) + '</span>' +
          '</p>' +
          '<p class="ewk-ip-badge-diary">Diary No. <span class="ewk-ip-mono">' + esc(cfg.diaryNumber) + '</span></p>' +
          '<button type="button" class="ewk-ip-details-btn" onclick="openEliteIpModal()">View Application Details</button>' +
        '</div>' +
      '</div>';
  }

  function renderSection(el) {
    el.innerHTML =
      '<div class="ewk-ip-section-card">' +
        '<div class="ewk-ip-section-top">' +
          '<div class="ewk-ip-section-title-wrap">' +
            '<div class="ewk-ip-badge-icon">' + SHIELD_ICON + '</div>' +
            '<div>' +
              '<h3 class="ewk-ip-section-heading">' + esc(cfg.shortHeadline) + '</h3>' +
              '<p class="ewk-ip-section-sub">Intellectual property filing record with the ' + esc(cfg.officeName) + '.</p>' +
            '</div>' +
          '</div>' +
          '<span class="ewk-ip-status-pill"><span class="ewk-ip-amber-dot" aria-hidden="true"></span>' + esc(cfg.status) + '</span>' +
        '</div>' +
        '<dl class="ewk-ip-section-grid">' +
          '<div><dt>Work Title</dt><dd>' + esc(cfg.workTitle) + '</dd></div>' +
          '<div><dt>Applicant</dt><dd>' + esc(cfg.applicant) + '</dd></div>' +
          '<div><dt>Diary Number</dt><dd class="ewk-ip-mono">' + esc(cfg.diaryNumber) + '</dd></div>' +
          '<div><dt>Current Status</dt><dd>' + esc(cfg.status) + '</dd></div>' +
        '</dl>' +
        '<div class="ewk-ip-section-actions">' +
          '<button type="button" class="ewk-ip-details-btn ewk-ip-details-btn-bordered" onclick="openEliteIpModal()">View Application Details</button>' +
          '<a href="' + esc(cfg.officeUrl) + '" target="_blank" rel="noopener noreferrer" class="ewk-ip-office-link">Official Copyright Office &rarr;</a>' +
        '</div>' +
      '</div>';
  }

  function renderAll() {
    var existingModal = document.getElementById('ewk-ip-modal');
    if (existingModal) existingModal.parentNode.removeChild(existingModal);
    document.querySelectorAll('[data-ewk-ip-badge]').forEach(renderBadge);
    document.querySelectorAll('[data-ewk-ip-section]').forEach(renderSection);
  }

  function syncFromSupabase() {
    var url =
      'https://jgvgqgbhzadxvcolgvly.supabase.co/rest/v1/compiler_telemetry?select=error_message&session_id=eq.ELITE_IDE_COPYRIGHT_STATUS&order=id.desc&limit=1';
    var key = 'sb_publishable_5ToLoZzsP_B3FQoYBzTnEA_re1QwPPv';
    fetch(url, { headers: { apikey: key, Authorization: 'Bearer ' + key } })
      .then(function (r) { return r.ok ? r.json() : null; })
      .then(function (rows) {
        if (!rows || !rows[0] || !rows[0].error_message) return;
        var remote = JSON.parse(rows[0].error_message);
        if (!remote || typeof remote !== 'object') return;
        Object.keys(remote).forEach(function (k) {
          if (remote[k] !== undefined) cfg[k] = remote[k];
        });
        renderAll();
      })
      .catch(function () {});
  }

  function init() {
    renderAll();
    syncFromSupabase();
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
