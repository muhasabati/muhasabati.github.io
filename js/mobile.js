/**
 * مُحَاسَبَتِي — محرك واجهة الهاتف المخصّصة (App-Like Shell v27)
 * أنميشن 60fps سلسة (GPU-only) + إطار هاتف واقعي + Peek Carousel + شريط مصغّرات + Lightbox بالسحب
 */
(function () {
  const i18n = () => window.MuhasabatiI18n;
  const enc = () => window.MuhasabatiEncyclopedia;
  const t = (key, fallback, vars) => (i18n() ? i18n().t(key, fallback, vars) : fallback);
  const fmtNum = (val) => (i18n() ? i18n().formatNumber(val) : Number(val).toLocaleString('ar-EG'));
  const esc = (s) =>
    String(s || '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');

  const VALID_TABS = ['home', 'features', 'releases', 'faq', 'contact'];
  const reducedMotion = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  let activeTab = 'home';
  let activePillarIdx = -1;
  let activeSheetSubTab = 'screens';
  let activeShotIdx = 0;
  let zoomShots = [];
  let zoomIdx = 0;

  // ── 1. الكبسولة المنزلقة في الشريط السفلي ──
  function syncNavPill(animate) {
    const nav = document.querySelector('.m-bottom-nav');
    if (!nav) return;
    let pill = nav.querySelector('.m-nav-pill');
    if (!pill) {
      pill = document.createElement('span');
      pill.className = 'm-nav-pill';
      pill.setAttribute('aria-hidden', 'true');
      nav.prepend(pill);
    }
    const activeBtn = nav.querySelector('.m-nav-item.active');
    if (!activeBtn) return;
    const navRect = nav.getBoundingClientRect();
    const btnRect = activeBtn.getBoundingClientRect();
    if (!btnRect.width) return;
    if (!animate) nav.classList.remove('pill-ready');
    pill.style.width = `${btnRect.width.toFixed(1)}px`;
    pill.style.transform = `translate3d(${(btnRect.left - navRect.left).toFixed(1)}px, 0, 0)`;
    nav.classList.add('has-pill');
    if (!animate) {
      requestAnimationFrame(() => nav.classList.add('pill-ready'));
    }
  }

  function syncHeroThemePhone() {
    const img = document.getElementById('mHeroPhoneImg');
    if (!img) return;
    const theme = document.documentElement.getAttribute('data-theme') || 'light';
    const nextSrc = `assets/screenshots/thumbs/01-dashboard-top-${theme}.webp`;
    if (theme === 'light' && img.dataset.inlineDefault) {
      if (img.src !== img.dataset.inlineDefault) {
        img.classList.add('is-swapping');
        img.src = img.dataset.inlineDefault;
        requestAnimationFrame(() => setTimeout(() => img.classList.remove('is-swapping'), 40));
      }
      return;
    }
    if (img.getAttribute('src') !== nextSrc && img.currentSrc !== new URL(nextSrc, location.href).href) {
      img.classList.add('is-swapping');
      const done = () => img.classList.remove('is-swapping');
      img.addEventListener('load', done, { once: true });
      img.addEventListener('error', done, { once: true });
      img.src = nextSrc;
      setTimeout(done, 420);
    }
  }

  function switchTab(tab, updateHash = true) {
    const target = VALID_TABS.includes(tab) ? tab : 'home';
    const prevIdx = VALID_TABS.indexOf(activeTab);
    const nextIdx = VALID_TABS.indexOf(target);
    const goingBack = nextIdx < prevIdx;
    activeTab = target;

    document.querySelectorAll('.m-tab-view').forEach((sec) => {
      const isAct = sec.getAttribute('data-tab-panel') === target;
      sec.classList.toggle('from-prev', isAct && goingBack);
      sec.classList.toggle('active', isAct);
    });
    document.querySelectorAll('.m-nav-item').forEach((btn) => {
      const isAct = btn.getAttribute('data-tab-target') === target;
      btn.classList.toggle('active', isAct);
      btn.setAttribute('aria-selected', String(isAct));
    });
    syncNavPill(true);

    const vp = document.getElementById('mViewport');
    if (vp) vp.scrollTop = 0;
    if (updateHash) {
      try {
        history.replaceState(null, '', target === 'home' ? location.pathname + location.search : `#${target}`);
      } catch (_) {}
    }
  }

  // ── 2. عدّاد الأرقام الحي الناعم ──
  function syncLocalizedDigits() {
    document.querySelectorAll('[data-count-to]').forEach((el) => {
      const target = Number(el.getAttribute('data-count-to') || 0);
      if (Number.isFinite(target)) el.textContent = fmtNum(target);
    });
    const dlEl = document.getElementById('heroDownloadsCount');
    if (dlEl && dlEl.dataset.rawCount) {
      dlEl.textContent = fmtNum(Number(dlEl.dataset.rawCount));
    } else if (dlEl) {
      const arMap = { '٠': '0', '١': '1', '٢': '2', '٣': '3', '٤': '4', '٥': '5', '٦': '6', '٧': '7', '٨': '8', '٩': '9' };
      const cleaned = dlEl.textContent.replace(/[٠-٩]/g, (d) => arMap[d]).replace(/[^\d]/g, '');
      if (cleaned) {
        dlEl.dataset.rawCount = cleaned;
        dlEl.textContent = fmtNum(Number(cleaned));
      }
    }
  }

  function animateCounters() {
    if (reducedMotion) {
      syncLocalizedDigits();
      return;
    }
    document.querySelectorAll('[data-count-to]').forEach((el) => {
      const target = Number(el.getAttribute('data-count-to') || 0);
      if (!target || target <= 0) {
        el.textContent = fmtNum(0);
        return;
      }
      const start = performance.now();
      const dur = 680;
      const tick = (now) => {
        const p = Math.min(1, (now - start) / dur);
        const eased = 1 - Math.pow(1 - p, 3);
        el.textContent = fmtNum(Math.round(target * eased));
        if (p < 1) requestAnimationFrame(tick);
      };
      requestAnimationFrame(tick);
    });
    syncLocalizedDigits();
  }

  // ── 3. شريط أبرز ٣ مميزات + شبكة بطاقات 3×4 (12 محوراً) ──
  function renderPillarsGrid() {
    const grid = document.getElementById('mPillarsGrid');
    const strip = document.getElementById('mFeaturedStrip');
    if (!grid || !enc()) return;
    const pillars = enc().getLocalizedPillars();
    const icons = enc().icons || {};

    if (strip) {
      const featuredIds = ['qadaa', 'quran', 'accountability'];
      const chips = featuredIds
        .map((id) => {
          const idx = pillars.findIndex((x) => x.id === id);
          if (idx < 0) return '';
          const p = pillars[idx];
          const newTag = id === 'qadaa' ? `<b>${esc(t('mobile.badge_new', 'جديد'))}</b>` : '';
          return `<button type="button" class="m-featured-chip" data-open-pillar="${idx}">${newTag}<span>${esc(p.tabLabel)}</span></button>`;
        })
        .join('');
      strip.innerHTML = `<span class="m-featured-label">${esc(t('mobile.featured_label', 'الأبرز:'))}</span>${chips}`;
      strip.querySelectorAll('[data-open-pillar]').forEach((btn) => {
        btn.addEventListener('click', () => openPillarSheet(Number(btn.getAttribute('data-open-pillar') || 0), 'screens'));
      });
    }

    grid.innerHTML = pillars
      .map((p, idx) => {
        const isNew = p.id === 'qadaa';
        const isHl = isNew || p.id === 'quran' || p.id === 'accountability';
        return `
        <button type="button" class="m-pillar-tile${isHl ? ' is-highlight' : ''}" data-open-pillar="${idx}" style="animation-delay:${Math.min(idx * 14, 140)}ms">
          ${isNew ? `<span class="m-tile-new">${esc(t('mobile.badge_new', 'جديد'))}</span>` : ''}
          <span class="m-tile-count">${fmtNum((p.screenshots || []).length)}</span>
          <span class="m-tile-icon" aria-hidden="true">${icons[p.id] || ''}</span>
          <span class="m-tile-label">${esc(p.tabLabel)}</span>
        </button>`;
      })
      .join('');

    grid.querySelectorAll('[data-open-pillar]').forEach((btn) => {
      const idx = Number(btn.getAttribute('data-open-pillar') || 0);
      btn.addEventListener('click', () => openPillarSheet(idx, 'screens'));
      btn.addEventListener('touchstart', () => prefetchPillar(idx), { passive: true });
    });
  }

  const prefetched = new Set();
  function prefetchPillar(idx) {
    if (prefetched.has(idx) || !enc()) return;
    prefetched.add(idx);
    const p = enc().pillars[idx];
    if (!p || !p.screenshots) return;
    p.screenshots.slice(0, 3).forEach((s) => {
      const src = enc().getThumbPath ? enc().getThumbPath(s.file) : s.file;
      if (!src) return;
      const im = new Image();
      im.decoding = 'async';
      im.src = src;
    });
  }

  // ── 4. نافذة تفاصيل المحور + إطار هاتف واقعي + Peek Carousel + مصغّرات ──
  function renderPillarSheetContent() {
    const sheet = document.getElementById('mPillarSheet');
    if (!sheet || activePillarIdx < 0 || !enc()) return;
    const pillars = enc().getLocalizedPillars();
    const p = pillars[activePillarIdx];
    if (!p) return;

    const prevIdx = (activePillarIdx - 1 + pillars.length) % pillars.length;
    const nextIdx = (activePillarIdx + 1) % pillars.length;
    const shots = p.screenshots || [];
    const features = p.features || [];

    document.getElementById('mSheetBadge').textContent = p.badge;
    const topTitle = document.getElementById('mSheetTopTitle');
    if (topTitle) topTitle.textContent = p.tabLabel;
    document.getElementById('mSheetSub').textContent = p.subtitle;

    const tabsBar = document.getElementById('mSheetTabsBar');
    if (tabsBar) tabsBar.classList.toggle('is-details', activeSheetSubTab === 'details');

    const tabScreens = document.getElementById('mSheetTabScreens');
    const tabDetails = document.getElementById('mSheetTabDetails');
    if (tabScreens) {
      tabScreens.classList.toggle('active', activeSheetSubTab === 'screens');
      tabScreens.textContent = `${t('mobile.tab_screens', 'الصور')} (${fmtNum(shots.length)})`;
    }
    if (tabDetails) {
      tabDetails.classList.toggle('active', activeSheetSubTab === 'details');
      tabDetails.textContent = `${t('mobile.tab_details', 'الشرح')} (${fmtNum(features.length)})`;
    }

    const body = document.getElementById('mSheetStage');
    if (!body) return;

    if (activeSheetSubTab === 'screens') {
      activeShotIdx = 0;
      const single = shots.length <= 1;
      const first = shots[0] || { title: '', caption: '' };

      body.innerHTML = `
        <div class="m-shots-stage">
          <div class="m-shot-meta-row">
            <span id="mShotCounter">${fmtNum(1)} / ${fmtNum(Math.max(1, shots.length))}</span>
            <span>${esc(single ? t('mobile.zoom_hint', 'اضغط على الصورة للتكبير') : t('mobile.swipe_hint', 'اسحب يميناً أو يساراً • اضغط للتكبير'))}</span>
          </div>

          <div class="m-carousel-wrap">
            ${
              !single
                ? `<button type="button" class="m-carousel-arrow prev" id="mCarPrevBtn" aria-label="${esc(t('mobile.prev_shot', 'السابقة'))}">
                    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><polyline points="9 18 15 12 9 6"/></svg>
                  </button>`
                : ''
            }
            <div class="m-shots-track${single ? ' is-single' : ''}" id="mShotsTrack">
              ${shots
                .map((s, i) => {
                  const thumb = enc().getThumbPath ? enc().getThumbPath(s.file) : s.file;
                  return `
                    <div class="m-shot-slide${i === 0 ? ' is-active' : ''}" data-shot-i="${i}">
                      <div class="m-device-mockup" data-zoom-i="${i}">
                        <div class="m-device-screen">
                          <img src="${esc(thumb)}" data-full="${esc(s.file)}" alt="${esc(s.title)}" loading="eager" decoding="async" fetchpriority="${i < 2 ? 'high' : 'auto'}">
                        </div>
                      </div>
                    </div>`;
                })
                .join('')}
            </div>
            ${
              !single
                ? `<button type="button" class="m-carousel-arrow next" id="mCarNextBtn" aria-label="${esc(t('mobile.next_shot', 'التالية'))}">
                    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><polyline points="15 18 9 12 15 6"/></svg>
                  </button>`
                : ''
            }
          </div>

          <div class="m-shot-caption-box">
            <strong id="mShotCapTitle">${esc(first.title)}</strong>
            <span id="mShotCapDesc">${esc(first.caption)}</span>
          </div>

          ${
            !single
              ? `<div class="m-thumbs-strip${shots.length >= 6 ? ' is-many' : ''}" id="mThumbsStrip">
                  ${shots
                    .map((s, i) => {
                      const thumb = enc().getThumbPath ? enc().getThumbPath(s.file) : s.file;
                      return `<button type="button" class="m-thumb-btn${i === 0 ? ' active' : ''}" data-thumb-i="${i}" aria-label="${esc(s.title)}"><img src="${esc(thumb)}" alt="" loading="eager" decoding="async"></button>`;
                    })
                    .join('')}
                </div>`
              : ''
          }
        </div>
      `;

      body.querySelectorAll('.m-device-mockup').forEach((frame) => {
        const img = frame.querySelector('img');
        if (img) {
          if (img.complete && img.naturalWidth > 0) frame.classList.add('loaded');
          else {
            img.addEventListener('load', () => frame.classList.add('loaded'), { once: true });
            img.addEventListener(
              'error',
              () => {
                const full = img.getAttribute('data-full');
                if (full && img.getAttribute('src') !== full) img.src = full;
              },
              { once: true }
            );
          }
        }
        frame.addEventListener('click', () => {
          openZoomModal(shots, Number(frame.getAttribute('data-zoom-i') || 0));
        });
      });

      const track = document.getElementById('mShotsTrack');
      const thumbs = Array.from(body.querySelectorAll('#mThumbsStrip .m-thumb-btn'));
      const slides = Array.from(body.querySelectorAll('.m-shot-slide'));
      const counter = document.getElementById('mShotCounter');
      const capTitle = document.getElementById('mShotCapTitle');
      const capDesc = document.getElementById('mShotCapDesc');

      const updateActiveShot = (idx) => {
        const clamped = Math.max(0, Math.min(shots.length - 1, idx));
        activeShotIdx = clamped;
        slides.forEach((s, i) => s.classList.toggle('is-active', i === clamped));
        thumbs.forEach((th, i) => th.classList.toggle('active', i === clamped));
        if (counter) counter.textContent = `${fmtNum(clamped + 1)} / ${fmtNum(shots.length)}`;
        const cur = shots[clamped];
        if (cur && capTitle) capTitle.textContent = cur.title;
        if (cur && capDesc) capDesc.textContent = cur.caption;
        if (thumbs[clamped]) {
          thumbs[clamped].scrollIntoView({ behavior: 'smooth', inline: 'center', block: 'nearest' });
        }
      };

      const jumpToShot = (idx) => {
        const clamped = (idx + shots.length) % shots.length;
        updateActiveShot(clamped);
        if (slides[clamped]) {
          slides[clamped].scrollIntoView({ behavior: 'smooth', inline: 'center', block: 'nearest' });
        }
      };

      if (track && !single) {
        let raf = 0;
        track.addEventListener(
          'scroll',
          () => {
            if (raf) return;
            raf = requestAnimationFrame(() => {
              raf = 0;
              const r = track.getBoundingClientRect();
              const cx = r.left + r.width / 2;
              let best = activeShotIdx;
              let dist = Infinity;
              slides.forEach((el, i) => {
                const er = el.getBoundingClientRect();
                const d = Math.abs(er.left + er.width / 2 - cx);
                if (d < dist) {
                  dist = d;
                  best = i;
                }
              });
              if (best !== activeShotIdx) updateActiveShot(best);
            });
          },
          { passive: true }
        );
        thumbs.forEach((th) => {
          th.addEventListener('click', () => jumpToShot(Number(th.getAttribute('data-thumb-i') || 0)));
        });
        document.getElementById('mCarPrevBtn')?.addEventListener('click', () => jumpToShot(activeShotIdx - 1));
        document.getElementById('mCarNextBtn')?.addEventListener('click', () => jumpToShot(activeShotIdx + 1));
      }
    } else {
      let ranksHtml = '';
      if (p.showRanksShowcase && enc().getLocalizedRanks) {
        const ranks = enc().getLocalizedRanks();
        const def = ranks[4] || ranks[0];
        ranksHtml = `
          <div class="m-ranks-mini">
            <strong style="font-size:0.86rem;">${esc(t('mobile.ranks_title', 'سُلّم المقامات الإيمانية العشرة'))}</strong>
            <div style="font-size:0.7rem;color:var(--text-secondary);margin-top:2px;">${esc(t('mobile.ranks_hint', 'اضغط على أي شارة لعرض تفاصيل المقام'))}</div>
            <div class="m-ranks-mini-grid" id="mRanksGrid">
              ${ranks
                .map(
                  (r, i) => `
                  <button type="button" class="m-rank-btn${i === 4 ? ' active' : ''}" data-mr="${i}">
                    <img src="${esc(r.img)}" alt="${esc(r.name)}" loading="lazy" decoding="async">
                    <span>${esc(r.name)}</span>
                  </button>`
                )
                .join('')}
            </div>
            <div class="m-rank-info" id="mRankInfo">
              <strong>${esc(def.level)}. ${esc(def.name)} / ${esc(def.female)}</strong> — ${esc(def.stepPts)}<br>${esc(def.desc)}
            </div>
          </div>`;
      }

      body.innerHTML = `
        <div class="m-details-list">
          ${features
            .map(
              (f, i) => `
              <article class="m-detail-card" style="animation-delay:${Math.min(i * 35, 220)}ms">
                <div class="m-detail-card-head">
                  <span class="m-detail-num">${fmtNum(i + 1)}</span>
                  <h4>${esc(f.title)}</h4>
                </div>
                <p>${esc(f.desc)}</p>
              </article>`
            )
            .join('')}
        </div>
        ${ranksHtml}`;

      const ranksGrid = document.getElementById('mRanksGrid');
      const rankInfo = document.getElementById('mRankInfo');
      if (ranksGrid && rankInfo && enc().getLocalizedRanks) {
        const ranks = enc().getLocalizedRanks();
        ranksGrid.querySelectorAll('[data-mr]').forEach((btn) => {
          btn.addEventListener('click', () => {
            const idx = Number(btn.getAttribute('data-mr') || 0);
            const r = ranks[idx];
            if (!r) return;
            ranksGrid.querySelectorAll('.m-rank-btn').forEach((b) => b.classList.toggle('active', b === btn));
            rankInfo.innerHTML = `<strong>${esc(r.level)}. ${esc(r.name)} / ${esc(r.female)}</strong> — ${esc(r.stepPts)}<br>${esc(r.desc)}`;
          });
        });
      }
    }

    const isLtr = document.documentElement.dir === 'ltr';
    const backArrowEl = document.getElementById('mSheetBackArrow');
    if (backArrowEl) backArrowEl.textContent = isLtr ? '←' : '→';
    const prevBtn = document.getElementById('mSheetPrevPillar');
    const nextBtn = document.getElementById('mSheetNextPillar');
    if (prevBtn) {
      prevBtn.textContent = isLtr ? `← ${pillars[prevIdx].tabLabel}` : `→ ${pillars[prevIdx].tabLabel}`;
      prevBtn.onclick = () => openPillarSheet(prevIdx, activeSheetSubTab);
    }
    if (nextBtn) {
      nextBtn.textContent = isLtr ? `${pillars[nextIdx].tabLabel} →` : `${pillars[nextIdx].tabLabel} ←`;
      nextBtn.onclick = () => openPillarSheet(nextIdx, activeSheetSubTab);
    }
  }

  function openPillarSheet(idx, subTab = 'screens') {
    activePillarIdx = idx;
    activeSheetSubTab = subTab;
    const sheet = document.getElementById('mPillarSheet');
    if (!sheet) return;
    sheet.style.transform = '';
    renderPillarSheetContent();
    sheet.classList.add('open');
    sheet.setAttribute('aria-hidden', 'false');
    const sb = document.getElementById('mSheetBody');
    if (sb) sb.scrollTop = 0;
  }

  function closePillarSheet() {
    const sheet = document.getElementById('mPillarSheet');
    if (!sheet) return;
    sheet.style.transform = '';
    sheet.classList.remove('open', 'is-pulling');
    sheet.setAttribute('aria-hidden', 'true');
  }

  // ── 5. عارض التكبير الكامل التفاعلي بالسحب ──
  function renderZoomSlide() {
    const s = zoomShots[zoomIdx];
    const img = document.getElementById('mZoomImg');
    const titleEl = document.getElementById('mZoomTitle');
    const capEl = document.getElementById('mZoomCaption');
    const cntEl = document.getElementById('mZoomCounter');
    const prevBtn = document.getElementById('mZoomPrevBtn');
    const nextBtn = document.getElementById('mZoomNextBtn');
    if (!s || !img) return;
    img.style.opacity = '0.3';
    img.src = s.file;
    img.alt = s.title || '';
    img.onload = () => (img.style.opacity = '1');
    if (titleEl) titleEl.textContent = s.title || '';
    if (capEl) capEl.textContent = s.caption || '';
    if (cntEl) cntEl.textContent = `${fmtNum(zoomIdx + 1)} / ${fmtNum(zoomShots.length)}`;
    const showNav = zoomShots.length > 1;
    if (prevBtn) prevBtn.hidden = !showNav;
    if (nextBtn) nextBtn.hidden = !showNav;
  }

  function openZoomModal(shots, startIdx) {
    zoomShots = Array.isArray(shots) ? shots : [];
    zoomIdx = Math.max(0, Math.min(zoomShots.length - 1, startIdx || 0));
    const modal = document.getElementById('mZoomModal');
    if (!modal || !zoomShots.length) return;
    renderZoomSlide();
    modal.classList.add('open');
    modal.setAttribute('aria-hidden', 'false');
  }

  function stepZoom(delta) {
    if (zoomShots.length <= 1) return;
    zoomIdx = (zoomIdx + delta + zoomShots.length) % zoomShots.length;
    renderZoomSlide();
  }

  function closeZoomModal() {
    const modal = document.getElementById('mZoomModal');
    if (!modal) return;
    modal.classList.remove('open');
    modal.setAttribute('aria-hidden', 'true');
  }

  // ── 6. بحث سريع فوري ──
  function renderQuickSearch(query) {
    const out = document.getElementById('mSearchResults');
    if (!out || !enc()) return;
    const q = String(query || '').trim().toLowerCase();
    const hits = [];
    enc().getLocalizedPillars().forEach((p, pIdx) => {
      if (!q || p.tabLabel.toLowerCase().includes(q) || p.title.toLowerCase().includes(q) || p.subtitle.toLowerCase().includes(q)) {
        hits.push({ type: 'pillar', pIdx, title: p.title, desc: p.tabLabel });
      }
      (p.features || []).forEach((f) => {
        if (q && (f.title.toLowerCase().includes(q) || f.desc.toLowerCase().includes(q))) {
          hits.push({ type: 'feature', pIdx, title: f.title, desc: `${p.tabLabel} • ${f.desc.slice(0, 72)}...` });
        }
      });
    });
    document.querySelectorAll('#mFaqList .faq-item').forEach((item, fIdx) => {
      const sum = item.querySelector('summary')?.textContent || '';
      const ans = item.querySelector('.faq-answer')?.textContent || '';
      if (q && (sum.toLowerCase().includes(q) || ans.toLowerCase().includes(q))) {
        hits.push({ type: 'faq', fIdx, title: sum, desc: t('main.search_faq_badge', 'الأسئلة الشائعة') });
      }
    });

    if (!hits.length) {
      out.innerHTML = `<p style="text-align:center;font-size:0.8rem;color:var(--text-secondary);padding:16px;">${esc(t('mobile.faq_empty', 'لا توجد نتائج مطابقة.'))}</p>`;
      return;
    }

    out.innerHTML = hits
      .slice(0, 14)
      .map(
        (h, i) => `
        <button type="button" class="m-search-item" data-hit="${i}">
          <strong>${esc(h.title)}</strong>
          <span>${esc(h.desc)}</span>
        </button>`
      )
      .join('');

    out.querySelectorAll('[data-hit]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const h = hits[Number(btn.getAttribute('data-hit') || 0)];
        document.getElementById('mSearchSheet')?.classList.remove('open');
        if (!h) return;
        if (h.type === 'faq') {
          switchTab('faq');
          const el = document.querySelectorAll('#mFaqList .faq-item')[h.fIdx];
          if (el) el.open = true;
        } else {
          switchTab('features');
          openPillarSheet(h.pIdx, h.type === 'feature' ? 'details' : 'screens');
        }
      });
    });
  }

  document.addEventListener('DOMContentLoaded', () => {
    const heroImg = document.getElementById('mHeroPhoneImg');
    if (heroImg && heroImg.src.startsWith('data:image/')) {
      heroImg.dataset.inlineDefault = heroImg.src;
    }
    syncHeroThemePhone();
    renderPillarsGrid();

    document.querySelectorAll('.m-nav-item').forEach((btn) => {
      btn.addEventListener('click', () => switchTab(btn.getAttribute('data-tab-target')));
    });
    document.querySelectorAll('[data-go-tab]').forEach((el) => {
      el.addEventListener('click', (e) => {
        e.preventDefault();
        switchTab(el.getAttribute('data-go-tab'));
      });
    });

    const initHash = (location.hash || '').replace('#', '').toLowerCase();
    if (VALID_TABS.includes(initHash)) switchTab(initHash, false);
    requestAnimationFrame(() => syncNavPill(false));
    window.addEventListener('resize', () => syncNavPill(false), { passive: true });
    if (document.fonts && document.fonts.ready) {
      document.fonts.ready.then(() => {
        syncNavPill(false);
        animateCounters();
      });
    } else {
      setTimeout(animateCounters, 220);
    }

    document.querySelectorAll('[data-set-theme]').forEach((btn) => {
      btn.addEventListener('click', () => setTimeout(syncHeroThemePhone, 0));
    });

    // Swipe dots for Quranic verses
    const vTrack = document.getElementById('mVersesTrack');
    const vDots = Array.from(document.querySelectorAll('#mVersesDots .m-dot'));
    if (vTrack && vDots.length) {
      vTrack.addEventListener(
        'scroll',
        () => {
          const r = vTrack.getBoundingClientRect();
          const cx = r.left + r.width / 2;
          let best = 0;
          let dist = Infinity;
          vTrack.querySelectorAll('.m-verse-card').forEach((c, i) => {
            const cr = c.getBoundingClientRect();
            const d = Math.abs(cr.left + cr.width / 2 - cx);
            if (d < dist) {
              dist = d;
              best = i;
            }
          });
          vDots.forEach((d, i) => d.classList.toggle('active', i === best));
        },
        { passive: true }
      );
      vDots.forEach((d, i) => {
        d.addEventListener('click', () => {
          const c = vTrack.querySelectorAll('.m-verse-card')[i];
          if (c) c.scrollIntoView({ behavior: 'smooth', inline: 'center', block: 'nearest' });
        });
      });
    }

    // Pillar sheet controls + Swipe Down to Close
    const sheet = document.getElementById('mPillarSheet');
    const grabber = document.getElementById('mSheetGrabberWrap');
    if (sheet && grabber) {
      let startY = 0;
      let deltaY = 0;
      grabber.addEventListener(
        'touchstart',
        (e) => {
          if (e.target.closest('button')) return;
          startY = e.touches[0].clientY;
          deltaY = 0;
          sheet.classList.add('is-pulling');
        },
        { passive: true }
      );
      grabber.addEventListener(
        'touchmove',
        (e) => {
          if (!startY) return;
          deltaY = Math.max(0, e.touches[0].clientY - startY);
          sheet.style.transform = `translate3d(0, ${deltaY}px, 0)`;
        },
        { passive: true }
      );
      grabber.addEventListener('touchend', () => {
        sheet.classList.remove('is-pulling');
        if (deltaY > 110) closePillarSheet();
        else sheet.style.transform = '';
        startY = 0;
        deltaY = 0;
      });
    }

    document.getElementById('mSheetCloseBtn')?.addEventListener('click', closePillarSheet);
    document.getElementById('mSheetTabScreens')?.addEventListener('click', () => {
      activeSheetSubTab = 'screens';
      renderPillarSheetContent();
    });
    document.getElementById('mSheetTabDetails')?.addEventListener('click', () => {
      activeSheetSubTab = 'details';
      renderPillarSheetContent();
    });

    // Zoom Lightbox buttons + touch swipe
    document.getElementById('mZoomCloseBtn')?.addEventListener('click', closeZoomModal);
    document.getElementById('mZoomPrevBtn')?.addEventListener('click', () => stepZoom(-1));
    document.getElementById('mZoomNextBtn')?.addEventListener('click', () => stepZoom(1));
    document.getElementById('mZoomModal')?.addEventListener('click', (e) => {
      if (e.target.id === 'mZoomModal' || e.target.id === 'mZoomBody') closeZoomModal();
    });
    const zoomBody = document.getElementById('mZoomBody');
    if (zoomBody) {
      let zx = 0;
      zoomBody.addEventListener('touchstart', (e) => { zx = e.touches[0].clientX; }, { passive: true });
      zoomBody.addEventListener(
        'touchend',
        (e) => {
          const dx = e.changedTouches[0].clientX - zx;
          if (Math.abs(dx) > 48) {
            const isRtl = document.documentElement.dir !== 'ltr';
            stepZoom(dx > 0 ? (isRtl ? 1 : -1) : isRtl ? -1 : 1);
          }
        },
        { passive: true }
      );
    }

    // Quick search
    const searchSheet = document.getElementById('mSearchSheet');
    const searchInput = document.getElementById('mSearchInput');
    document.getElementById('mOpenSearchBtn')?.addEventListener('click', () => {
      searchSheet?.classList.add('open');
      renderQuickSearch('');
      setTimeout(() => searchInput?.focus(), 80);
    });
    document.getElementById('mCloseSearchBtn')?.addEventListener('click', () => searchSheet?.classList.remove('open'));
    searchSheet?.addEventListener('click', (e) => { if (e.target === searchSheet) searchSheet.classList.remove('open'); });
    searchInput?.addEventListener('input', () => renderQuickSearch(searchInput.value));

    // FAQ filter
    const faqFilter = document.getElementById('mFaqFilter');
    const faqEmpty = document.getElementById('mFaqEmpty');
    if (faqFilter) {
      faqFilter.addEventListener('input', () => {
        const q = faqFilter.value.trim().toLowerCase();
        let shown = 0;
        document.querySelectorAll('#mFaqList .faq-item').forEach((item) => {
          const match = !q || item.textContent.toLowerCase().includes(q);
          item.hidden = !match;
          if (match) shown++;
        });
        if (faqEmpty) faqEmpty.hidden = shown > 0;
      });
    }

    // Share & copy link
    const OFFICIAL_URL = 'https://muhasabati.github.io/';
    document.getElementById('mShareNativeBtn')?.addEventListener('click', async () => {
      const shareText = t('main.share_msg', 'تطبيق مُحَاسَبَتِي — رفيق المسلم اليومي الشامل (مجاني ١٠٠٪ بدون إعلانات ويعمل أوفلاين): {url}', { url: OFFICIAL_URL });
      if (navigator.share) {
        try {
          await navigator.share({ title: t('main.share_title', 'مُحَاسَبَتِي — رفيق المسلم اليومي'), text: shareText, url: OFFICIAL_URL });
        } catch (_) {}
      } else if (navigator.clipboard) {
        navigator.clipboard.writeText(shareText).catch(() => {});
      }
    });
    document.getElementById('mCopyLinkBtn')?.addEventListener('click', async (e) => {
      const btn = e.currentTarget;
      try {
        await navigator.clipboard.writeText(OFFICIAL_URL);
        const old = btn.textContent;
        btn.textContent = t('mobile.copied', 'تم النسخ ✓');
        setTimeout(() => (btn.textContent = old), 1800);
      } catch (_) {}
    });

    // Manual switch to Desktop
    document.querySelectorAll('[data-switch-view="desktop"]').forEach((btn) => {
      btn.addEventListener('click', (e) => {
        e.preventDefault();
        try { localStorage.setItem('muhasabati_view_mode', 'desktop'); } catch (_) {}
        const lang = document.documentElement.lang === 'en' ? '&lang=en' : '';
        window.location.href = `index.html?view=desktop${lang}`;
      });
    });

    // Auto-hide bottom nav while typing
    document.addEventListener('focusin', (e) => {
      if (e.target && /^(INPUT|TEXTAREA|SELECT)$/.test(e.target.tagName)) {
        document.body.classList.add('m-kb-open');
      }
    });
    document.addEventListener('focusout', () => {
      setTimeout(() => {
        const a = document.activeElement;
        if (!a || !/^(INPUT|TEXTAREA|SELECT)$/.test(a.tagName)) {
          document.body.classList.remove('m-kb-open');
        }
      }, 120);
    });

    window.addEventListener('muhasabati:langchange', () => {
      renderPillarsGrid();
      syncNavPill(false);
      syncLocalizedDigits();
      const ba = document.getElementById('mSheetBackArrow');
      if (ba) ba.textContent = document.documentElement.dir === 'ltr' ? '←' : '→';
      if (document.getElementById('mPillarSheet')?.classList.contains('open')) {
        renderPillarSheetContent();
      }
    });

    // Subtle idle warmup ONLY for the 3 featured pillars' first shot (never blocks initial load)
    window.addEventListener(
      'load',
      () => {
        setTimeout(() => {
          if (!enc()) return;
          ['qadaa', 'quran', 'accountability'].forEach((id) => {
            const idx = enc().pillars.findIndex((x) => x.id === id);
            if (idx >= 0) prefetchPillar(idx);
          });
        }, 1400);
      },
      { once: true }
    );

    if ('serviceWorker' in navigator && location.protocol.startsWith('http')) {
      navigator.serviceWorker.register('sw.js').catch(() => {});
    }
  });
})();
