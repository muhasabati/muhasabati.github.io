/**
 * التفاعلات العامة للموقع: الشريط العلوي، شريط التقدّم، عدّاد الأرقام، توهّج البطاقات،
 * التكيّف الذكي حسب الجهاز، البحث الفوري (Ctrl+K)، مشاركة الصدقة الجارية، وPWA
 */
document.addEventListener('DOMContentLoaded', () => {
  const header = document.getElementById('siteHeader');
  const menuBtn = document.getElementById('mobileMenuBtn');
  const navLinks = document.getElementById('navLinks');
  const progressBar = document.getElementById('scrollProgressBar');
  const backToTopBtn = document.getElementById('backToTopBtn');
  const mobileStickyCta = document.getElementById('mobileStickyCta');
  const reducedMotion = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  // ── 1. شريط تقدّم القراءة + ظل الهيدر + زر العودة للأعلى (دون Forced Layout Reflow أثناء التمرير) ──
  let cachedDocHeight = Math.max(0, document.documentElement.scrollHeight - window.innerHeight);
  const refreshScrollBounds = () => {
    cachedDocHeight = Math.max(0, document.documentElement.scrollHeight - window.innerHeight);
  };
  window.addEventListener('resize', refreshScrollBounds, { passive: true });
  window.addEventListener('load', refreshScrollBounds, { once: true });
  if ('ResizeObserver' in window) {
    new ResizeObserver(refreshScrollBounds).observe(document.body);
  }

  const onScroll = () => {
    const scrollY = window.scrollY || window.pageYOffset || 0;
    if (header) header.classList.toggle('scrolled', scrollY > 12);

    if (progressBar) {
      const pct = cachedDocHeight > 0 ? Math.min(1, Math.max(0, scrollY / cachedDocHeight)) : 0;
      progressBar.style.transform = `scaleX(${pct})`;
    }

    if (backToTopBtn) {
      backToTopBtn.classList.toggle('visible', scrollY > 420);
    }

    if (mobileStickyCta) {
      const showMobileCta = window.innerWidth <= 768 && scrollY > 560;
      mobileStickyCta.classList.toggle('visible', showMobileCta);
      mobileStickyCta.setAttribute('aria-hidden', String(!showMobileCta));
    }
  };
  window.addEventListener('scroll', onScroll, { passive: true });
  onScroll();

  if (backToTopBtn) {
    backToTopBtn.addEventListener('click', () => {
      window.scrollTo({ top: 0, behavior: reducedMotion ? 'auto' : 'smooth' });
    });
  }

  // ── 2. قائمة الموبايل ──
  if (menuBtn && navLinks) {
    menuBtn.addEventListener('click', () => {
      const isOpen = navLinks.classList.toggle('open');
      menuBtn.setAttribute('aria-expanded', String(isOpen));
    });

    navLinks.querySelectorAll('a').forEach((link) => {
      link.addEventListener('click', () => {
        navLinks.classList.remove('open');
        menuBtn.setAttribute('aria-expanded', 'false');
      });
    });

    document.addEventListener('click', (event) => {
      if (!navLinks.contains(event.target) && !menuBtn.contains(event.target)) {
        navLinks.classList.remove('open');
        menuBtn.setAttribute('aria-expanded', 'false');
      }
    });
  }

  // ── 3. تتبع القسم النشط في شريط التنقل + مؤشر انزلاق ناعم ──
  const navAnchors = Array.from(document.querySelectorAll('.nav-links a[href^="#"]'));
  const navTargetIds = new Set(navAnchors.map((a) => a.getAttribute('href').slice(1)));
  const sections = Array.from(document.querySelectorAll('section[id]')).filter((sec) => navTargetIds.has(sec.id));
  let navSlidingPill = null;
  let navScrollLockUntil = 0;
  if (navLinks && !reducedMotion) {
    navSlidingPill = document.createElement('span');
    navSlidingPill.className = 'nav-sliding-pill';
    navSlidingPill.setAttribute('aria-hidden', 'true');
    navLinks.prepend(navSlidingPill);
  }

  const syncNavPill = (animate) => {
    if (!navLinks || !navSlidingPill || window.innerWidth <= 1080) {
      if (navLinks) navLinks.classList.remove('has-pill', 'is-pill-ready');
      return;
    }
    const activeLink = navLinks.querySelector('a.active') || navAnchors[0];
    if (!activeLink) return;
    const navRect = navLinks.getBoundingClientRect();
    const linkRect = activeLink.getBoundingClientRect();
    if (!linkRect.width) return;
    if (!animate) {
      navLinks.classList.remove('is-pill-ready');
    }
    navLinks.style.setProperty('--pill-x', `${(linkRect.left - navRect.left).toFixed(1)}px`);
    navLinks.style.setProperty('--pill-w', `${linkRect.width.toFixed(1)}px`);
    navLinks.classList.add('has-pill');
    if (!animate) {
      requestAnimationFrame(() => navLinks.classList.add('is-pill-ready'));
    }
  };

  if ('IntersectionObserver' in window && sections.length && navAnchors.length) {
    const navObserver = new IntersectionObserver(
      (entries) => {
        if (Date.now() < navScrollLockUntil) return;
        const visibleEntry = entries
          .filter((e) => e.isIntersecting)
          .sort((a, b) => b.intersectionRatio - a.intersectionRatio)[0];
        if (!visibleEntry) return;
        const id = visibleEntry.target.getAttribute('id');
        navAnchors.forEach((a) => {
          a.classList.toggle('active', a.getAttribute('href') === `#${id}`);
        });
        syncNavPill(true);
      },
      { rootMargin: '-28% 0px -48% 0px', threshold: [0.01, 0.15] }
    );
    sections.forEach((sec) => navObserver.observe(sec));
  }

  navAnchors.forEach((a) => {
    a.addEventListener('click', () => {
      navScrollLockUntil = Date.now() + 950;
      navAnchors.forEach((item) => item.classList.toggle('active', item === a));
      syncNavPill(true);
    });
  });

  if ('onscrollend' in window) {
    window.addEventListener('scrollend', () => {
      navScrollLockUntil = 0;
    }, { passive: true });
  }

  window.addEventListener('resize', () => syncNavPill(false), { passive: true });
  if (document.fonts && document.fonts.ready) {
    document.fonts.ready.then(() => syncNavPill(false)).catch(() => {});
  }
  syncNavPill(false);

  // ── 4. حركة رفع لطيفة بالـ transform فقط عند التمرير (دون إخفاء أي عنصر) ──
  const revealEls = document.querySelectorAll('.reveal');
  revealEls.forEach((el) => el.classList.add('visible'));

  const liftTargets = document.querySelectorAll(
    '.stat-card, .verse-motivation-card, .pillar-card, .latest-release-card, .install-step, .faq-item, .share-jariyah-card'
  );
  if ('IntersectionObserver' in window && liftTargets.length && !reducedMotion) {
    liftTargets.forEach((el) => {
      const rect = el.getBoundingClientRect();
      if (rect.top > window.innerHeight * 0.96) {
        el.classList.add('micro-lift');
      }
    });
    const liftObserver = new IntersectionObserver(
      (entries, obs) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add('lifted');
            obs.unobserve(entry.target);
          }
        });
      },
      { rootMargin: '80px 0px', threshold: 0.01 }
    );
    document.querySelectorAll('.micro-lift').forEach((el) => liftObserver.observe(el));
  }

  // ── 4ب. إمالة ثلاثية الأبعاد هادئة لهاتف الواجهة الرئيسية بالماوس ──
  const heroStage = document.querySelector('.phone-stage');
  if (heroStage && !reducedMotion && window.matchMedia && window.matchMedia('(hover: hover)').matches) {
    let tiltRaf = 0;
    heroStage.addEventListener('pointermove', (e) => {
      if (tiltRaf) return;
      tiltRaf = requestAnimationFrame(() => {
        tiltRaf = 0;
        const rect = heroStage.getBoundingClientRect();
        const px = (e.clientX - rect.left) / rect.width;
        const py = (e.clientY - rect.top) / rect.height;
        const rx = ((0.5 - py) * 7.5).toFixed(2);
        const ry = ((px - 0.5) * 7.5).toFixed(2);
        heroStage.style.setProperty('--tilt-rx', `${rx}deg`);
        heroStage.style.setProperty('--tilt-ry', `${ry}deg`);
        heroStage.style.setProperty('--sheen-x', `${(px * 100).toFixed(1)}%`);
        heroStage.style.setProperty('--sheen-y', `${(py * 100).toFixed(1)}%`);
      });
    }, { passive: true });
    heroStage.addEventListener('pointerleave', () => {
      heroStage.style.setProperty('--tilt-rx', '0deg');
      heroStage.style.setProperty('--tilt-ry', '0deg');
    });
  }

  // ── 5. عدّاد الأرقام المتحرك في شريط الإحصائيات ──
  const arDigitsToInt = (str) => {
    const western = String(str || '').replace(/[٠-٩]/g, (d) => String('٠١٢٣٤٥٦٧٨٩'.indexOf(d)));
    return parseInt(western.replace(/[^\d]/g, ''), 10);
  };

  const statNumEls = Array.from(document.querySelectorAll('.stat-num'));
  if (statNumEls.length) {
    statNumEls.forEach((el) => {
      const parsed = arDigitsToInt(el.textContent);
      if (!isNaN(parsed)) el.dataset.targetVal = String(parsed);
    });
    const animateCounter = (el) => {
      if (el.dataset.counted === '1') return;
      el.dataset.counted = '1';
      const target = Number(el.dataset.targetVal || arDigitsToInt(el.textContent));
      if (isNaN(target) || target === 0 || reducedMotion) return;

      const duration = Math.min(1300, Math.max(650, target > 100 ? 1250 : 750));
      const startTime = performance.now();
      const step = (now) => {
        const progress = Math.min(1, (now - startTime) / duration);
        const eased = 1 - Math.pow(1 - progress, 4);
        const current = Math.round(target * eased);
        el.textContent = fmtNum(current);
        if (progress < 1) {
          requestAnimationFrame(step);
        } else {
          el.textContent = fmtNum(target);
        }
      };
      requestAnimationFrame(step);
    };

    if ('IntersectionObserver' in window && !reducedMotion) {
      const statsObserver = new IntersectionObserver(
        (entries, obs) => {
          entries.forEach((entry) => {
            if (entry.isIntersecting) {
              statNumEls.forEach(animateCounter);
              obs.disconnect();
            }
          });
        },
        { threshold: 0.25 }
      );
      const statsWrap = document.querySelector('.stats-grid');
      if (statsWrap) statsObserver.observe(statsWrap);
    }
  }

  // ── 6. إضاءة الحدود التفاعلية بالماوس على البطاقات (Spotlight Glow) ──
  if (!reducedMotion && window.matchMedia('(hover: hover)').matches) {
    const spotlightSelectors = '.verse-motivation-card, .stat-card, .pillar-card, .detail-feature-card, .latest-release-card, .install-step';
    let rafId = 0;
    document.addEventListener('pointermove', (e) => {
      if (rafId) return;
      rafId = requestAnimationFrame(() => {
        rafId = 0;
        const card = e.target && e.target.closest ? e.target.closest(spotlightSelectors) : null;
        if (!card) return;
        const rect = card.getBoundingClientRect();
        card.style.setProperty('--spot-x', `${e.clientX - rect.left}px`);
        card.style.setProperty('--spot-y', `${e.clientY - rect.top}px`);
      });
    }, { passive: true });
  }

  // ── 7. مساعدات التوطين والأرقام وزر التبديل لنسخة الهاتف ──
  const i18n = () => window.MuhasabatiI18n;
  const t = (key, arFallback, vars) => (i18n() ? i18n().t(key, arFallback, vars) : arFallback);
  const fmtNum = (val, opts) => (i18n() ? i18n().formatNumber(val, opts) : Number(val).toLocaleString('ar-EG', opts));

  document.querySelectorAll('[data-switch-view="mobile"]').forEach((btn) => {
    btn.addEventListener('click', (e) => {
      e.preventDefault();
      try {
        localStorage.setItem('muhasabati_view_mode', 'mobile');
      } catch (_) {}
      const lang = document.documentElement.lang === 'en' ? '&lang=en' : '';
      window.location.href = `mobile.html?view=mobile${lang}`;
    });
  });

  // ── 8. البحث الذكي الفوري في المميزات والأسئلة (Ctrl + K) ──
  const searchModal = document.getElementById('quickSearchModal');
  const openSearchBtn = document.getElementById('openSearchBtn');
  const closeSearchBtn = document.getElementById('quickSearchCloseBtn');
  const searchInput = document.getElementById('quickSearchInput');
  const searchResultsEl = document.getElementById('quickSearchResults');

  const normalizeAr = (text) =>
    String(text || '')
      .replace(/[\u064B-\u065F\u0670\u06D6-\u06ED]/g, '')
      .replace(/[أإآٱ]/g, 'ا')
      .replace(/ى/g, 'ي')
      .replace(/ة/g, 'ه')
      .toLowerCase();

  function buildSearchIndex() {
    const items = [];
    const enc = window.MuhasabatiEncyclopedia;
    const pillarsList = enc && typeof enc.getLocalizedPillars === 'function'
      ? enc.getLocalizedPillars()
      : (enc && Array.isArray(enc.pillars) ? enc.pillars : []);
    pillarsList.forEach((p, pIdx) => {
      items.push({
        type: 'pillar',
        badge: p.badge,
        title: p.title,
        snippet: p.subtitle,
        pillarIdx: pIdx,
        norm: normalizeAr(`${p.tabLabel} ${p.title} ${p.subtitle}`)
      });
      (p.features || []).forEach((f, fIdx) => {
        items.push({
          type: 'feature',
          badge: p.tabLabel,
          title: f.title,
          snippet: f.desc,
          pillarIdx: pIdx,
          featureIdx: fIdx,
          norm: normalizeAr(`${f.title} ${f.desc} ${p.tabLabel}`)
        });
      });
    });
    const faqBadge = t('main.search_faq_badge', 'الأسئلة الشائعة');
    document.querySelectorAll('#faq .faq-item').forEach((faqEl, idx) => {
      const q = faqEl.querySelector('summary')?.textContent || '';
      const a = faqEl.querySelector('.faq-answer')?.textContent || '';
      items.push({
        type: 'faq',
        badge: faqBadge,
        title: q.trim(),
        snippet: a.trim(),
        faqEl,
        faqIdx: idx,
        norm: normalizeAr(`${q} ${a}`)
      });
    });
    return items;
  }

  let searchIndexCache = null;

  function renderSearchResults(queryRaw) {
    if (!searchResultsEl) return;
    if (!searchIndexCache) searchIndexCache = buildSearchIndex();
    const qNorm = normalizeAr(queryRaw.trim());
    const matches = qNorm
      ? searchIndexCache.filter((it) => it.norm.includes(qNorm)).slice(0, 12)
      : searchIndexCache.filter((it) => it.type === 'pillar').slice(0, 6);

    if (!matches.length) {
      const emptyDiv = document.createElement('div');
      emptyDiv.className = 'quick-search-empty';
      emptyDiv.textContent = t(
        'main.search_empty',
        `لم نجد نتائج مطابقة لـ «${queryRaw}» — جرّب كلمة أخرى مثل: ورش، التفاسير، البخاري، أو الزكاة.`,
        { q: queryRaw }
      );
      searchResultsEl.replaceChildren(emptyDiv);
      return;
    }

    searchResultsEl.innerHTML = matches
      .map((m, idx) => {
        const div = document.createElement('div');
        div.textContent = m.snippet.slice(0, 120) + (m.snippet.length > 120 ? '...' : '');
        const titleDiv = document.createElement('div');
        titleDiv.textContent = m.title;
        const badgeDiv = document.createElement('div');
        badgeDiv.textContent = m.badge;
        return `
          <button type="button" class="quick-search-hit" data-hit-idx="${idx}">
            <span class="hit-badge">${badgeDiv.innerHTML}</span>
            <strong>${titleDiv.innerHTML}</strong>
            <span>${div.innerHTML}</span>
          </button>
        `;
      })
      .join('');

    searchResultsEl.querySelectorAll('.quick-search-hit').forEach((btn) => {
      btn.addEventListener('click', () => {
        const item = matches[Number(btn.getAttribute('data-hit-idx') || 0)];
        closeSearch();
        if (!item) return;
        const enc = window.MuhasabatiEncyclopedia;
        if (item.type === 'feature' && enc) {
          enc.highlightFeature(item.pillarIdx, item.featureIdx);
        } else if (item.type === 'pillar' && enc) {
          enc.selectPillar(item.pillarIdx, true);
          document.getElementById('features')?.scrollIntoView({ behavior: 'smooth' });
        } else if (item.type === 'faq' && item.faqEl) {
          item.faqEl.open = true;
          item.faqEl.scrollIntoView({ behavior: 'smooth', block: 'center' });
          item.faqEl.classList.remove('search-flash');
          void item.faqEl.offsetWidth;
          item.faqEl.classList.add('search-flash');
        }
      });
    });
  }

  function openSearch() {
    if (!searchModal) return;
    searchModal.classList.add('open');
    searchModal.setAttribute('aria-hidden', 'false');
    document.body.style.overflow = 'hidden';
    renderSearchResults(searchInput ? searchInput.value : '');
    setTimeout(() => searchInput && searchInput.focus(), 40);
  }

  function closeSearch() {
    if (!searchModal) return;
    searchModal.classList.remove('open');
    searchModal.setAttribute('aria-hidden', 'true');
    document.body.style.overflow = '';
  }

  if (openSearchBtn) openSearchBtn.addEventListener('click', openSearch);
  if (closeSearchBtn) closeSearchBtn.addEventListener('click', closeSearch);
  if (searchModal) {
    searchModal.addEventListener('click', (e) => {
      if (e.target === searchModal) closeSearch();
    });
  }
  if (searchInput) {
    searchInput.addEventListener('input', () => renderSearchResults(searchInput.value));
  }
  document.querySelectorAll('.search-chip').forEach((chip) => {
    chip.addEventListener('click', () => {
      if (!searchInput) return;
      searchInput.value = chip.getAttribute('data-search-term') || '';
      renderSearchResults(searchInput.value);
      searchInput.focus();
    });
  });
  document.addEventListener('keydown', (e) => {
    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
      e.preventDefault();
      if (searchModal && searchModal.classList.contains('open')) closeSearch();
      else openSearch();
    } else if (e.key === 'Escape' && searchModal && searchModal.classList.contains('open')) {
      closeSearch();
    }
  });

  // ── 9. بطاقة انشر تُؤجَر (مشاركة منسّقة للواتساب، تيليجرام، X، والنسخ) ──
  const getShareUrl = () => {
    const base = 'https://muhasabati.github.io/';
    return i18n() && i18n().isEn() ? `${base}?lang=en` : base;
  };
  const getShareMsg = () => {
    const url = getShareUrl();
    return t(
      'main.share_msg',
      'تطبيق مُحَاسَبَتِي — رفيق المسلم اليومي الشامل (محاسبة يومية عبر ٦ فترات، مصحف متكامل بروايات وتفاسير، الصحيحان أوفلاين، أوراد وأذكار وسبحة ومواقيت وصدقة سر) • مجاني ١٠٠٪ وبلا إعلانات: {url}',
      { url }
    );
  };
  const syncShareUrlChip = () => {
    const chip = document.querySelector('#shareInviteText .share-url-chip');
    if (chip) chip.textContent = getShareUrl();
  };
  const shareToast = document.getElementById('shareCopyToast');
  const waBtn = document.getElementById('shareWhatsAppBtn');
  const tgBtn = document.getElementById('shareTelegramBtn');
  const xBtn = document.getElementById('shareXBtn');
  const nativeShareBtn = document.getElementById('shareNativeBtn');
  const copyShareBtn = document.getElementById('copyShareTextBtn');

  if (waBtn) {
    waBtn.addEventListener('click', () => {
      window.open(`https://wa.me/?text=${encodeURIComponent(getShareMsg())}`, '_blank', 'noopener');
    });
  }
  if (tgBtn) {
    tgBtn.addEventListener('click', () => {
      window.open(`https://t.me/share/url?url=${encodeURIComponent(getShareUrl())}&text=${encodeURIComponent(getShareMsg())}`, '_blank', 'noopener');
    });
  }
  if (xBtn) {
    xBtn.addEventListener('click', () => {
      window.open(`https://twitter.com/intent/tweet?text=${encodeURIComponent(getShareMsg())}`, '_blank', 'noopener');
    });
  }
  if (nativeShareBtn && navigator.share) {
    nativeShareBtn.hidden = false;
    nativeShareBtn.addEventListener('click', () => {
      navigator.share({
        title: t('main.share_title', 'تطبيق مُحَاسَبَتِي — رفيق المسلم اليومي'),
        text: getShareMsg(),
        url: getShareUrl()
      }).catch(() => {});
    });
  }
  if (copyShareBtn) {
    copyShareBtn.addEventListener('click', async () => {
      const msg = getShareMsg();
      try {
        await navigator.clipboard.writeText(msg);
        if (shareToast) shareToast.textContent = t('main.share_copied', '✓ تم نسخ رسالة الدعوة والرابط — جزاك الله خيراً');
      } catch (_) {
        const ta = document.createElement('textarea');
        ta.value = msg;
        document.body.appendChild(ta);
        ta.select();
        document.execCommand('copy');
        document.body.removeChild(ta);
        if (shareToast) shareToast.textContent = t('main.share_copied_short', '✓ تم نسخ رسالة الدعوة والرابط');
      }
      setTimeout(() => { if (shareToast) shareToast.textContent = ''; }, 4000);
    });
  }

  // ── 10. تحديث سنة حقوق النشر تلقائياً ──
  const updateFooterYear = () => {
    const yearEl = document.getElementById('footerYear');
    if (yearEl) {
      yearEl.textContent = fmtNum(new Date().getFullYear(), { useGrouping: false });
    }
  };
  updateFooterYear();

  window.addEventListener('muhasabati:langchange', () => {
    searchIndexCache = null;
    syncShareUrlChip();
    updateFooterYear();
    statNumEls.forEach((el) => {
      if (el.dataset.targetVal) {
        el.textContent = fmtNum(Number(el.dataset.targetVal));
      }
    });
    if (searchModal && searchModal.classList.contains('open')) {
      renderSearchResults(searchInput ? searchInput.value : '');
    }
    requestAnimationFrame(() => {
      refreshScrollBounds();
      syncNavPill(false);
    });
  });

  // ── 11. تحميل لقطة الشاشة الحقيقية في هاتف Hero مع تأثير انتقال سلس عند تبديل السمة ──
  const heroPhone = document.getElementById('heroPhonePreview');
  const heroImg = document.getElementById('heroRealShotImg');
  const heroAwaiting = document.getElementById('heroShotAwaiting');
  if (heroPhone && heroImg) {
    const exts = ['webp', 'png', 'jpg', 'jpeg'];
    let loadToken = 0;
    let firstPaint = true;

    const loadRealHeroShot = () => {
      const token = ++loadToken;
      const activeTheme = document.documentElement.getAttribute('data-theme') || 'light';
      const candidates = [`assets/screenshots/thumbs/01-dashboard-top-${activeTheme}.webp`];
      exts.forEach((ext) => candidates.push(`assets/screenshots/01-dashboard-top-${activeTheme}.${ext}`));
      exts.forEach((ext) => candidates.push(`assets/screenshots/01-dashboard-top.${ext}`));

      const applyHeroUrl = (url) => {
        heroImg.src = url;
        heroImg.style.display = 'block';
        if (heroAwaiting) heroAwaiting.style.display = 'none';
        heroPhone.classList.add('has-hero-shot');
      };

      let idx = 0;
      const tryNext = () => {
        if (token !== loadToken) return;
        if (idx >= candidates.length) {
          heroImg.style.display = 'none';
          heroPhone.classList.remove('has-hero-shot');
          heroPhone.classList.add('is-error');
          if (heroAwaiting) heroAwaiting.style.display = 'flex';
          return;
        }
        const url = candidates[idx++];

        if (firstPaint) {
          heroImg.decoding = 'sync';
          heroImg.fetchPriority = 'high';
          if (heroImg.getAttribute('src') === url && heroImg.complete && heroImg.naturalWidth > 0) {
            firstPaint = false;
            heroImg.style.display = 'block';
            heroPhone.classList.add('has-hero-shot');
            heroPhone.classList.remove('is-error');
            return;
          }
          heroImg.onload = () => {
            if (token !== loadToken) return;
            firstPaint = false;
            heroImg.style.display = 'block';
            if (heroAwaiting) heroAwaiting.style.display = 'none';
            heroPhone.classList.add('has-hero-shot');
            heroPhone.classList.remove('is-error');
          };
          heroImg.onerror = tryNext;
          if (heroImg.getAttribute('src') !== url) heroImg.src = url;
          return;
        }

        const probe = new Image();
        probe.decoding = 'async';
        probe.onload = () => {
          if (token !== loadToken) return;
          if (!reducedMotion) {
            heroPhone.classList.add('is-switching');
            setTimeout(() => {
              if (token !== loadToken) return;
              applyHeroUrl(url);
              requestAnimationFrame(() => heroPhone.classList.remove('is-switching'));
            }, 170);
          } else {
            applyHeroUrl(url);
          }
        };
        probe.onerror = tryNext;
        probe.src = url;
      };
      tryNext();
    };

    loadRealHeroShot();

    const themeObserver = new MutationObserver(() => loadRealHeroShot());
    themeObserver.observe(document.documentElement, {
      attributes: true,
      attributeFilter: ['data-theme']
    });
  }

  // ── 12. تسجيل Service Worker بعد اكتمال تحميل الصفحة حتى لا يزاحم الخطوط والصور الأساسية ──
  if ('serviceWorker' in navigator && (location.protocol === 'https:' || location.hostname === 'localhost' || location.hostname === '127.0.0.1')) {
    const registerSw = () => navigator.serviceWorker.register('./sw.js').catch(() => {});
    if (document.readyState === 'complete') {
      registerSw();
    } else {
      window.addEventListener('load', registerSw, { once: true });
    }
  }
});
