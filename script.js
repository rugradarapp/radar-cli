/* ============================================
   RUGRADAR — script.js
   Fetches from /api/tokens (Vercel serverless function).
   Falls back to embedded mock data when offline / local.
   Demo mode: auto-refreshes scores every 2.2s.
   ============================================ */

(() => {
  'use strict';

  /* ============================================
     FALLBACK MOCK TOKENS (used if API unreachable)
     ============================================ */
  const FALLBACK_TOKENS = [
    { ticker:'SOLAI', name:'solana-meets-ai', score:92, mcap:'$480K', age:'4m', signals:[['Mint renounced','good'],['LP burned','good'],['Clean holders','good']] },
    { ticker:'PEPGN', name:'pepe-gmgn', score:78, mcap:'$1.2M', age:'12m', signals:[['LP locked 30d','good'],['Low concentration','good']] },
    { ticker:'MOONX', name:'moonshot-x', score:41, mcap:'$82K', age:'2m', signals:[['Mint active','bad'],['Top 10 hold 38%','bad']] },
    { ticker:'BRKOUT', name:'breakout-coin', score:88, mcap:'$2.4M', age:'1h', signals:[['All authorities renounced','good'],['LP burned','good']] },
    { ticker:'SNIPED', name:'sniped-launch', score:12, mcap:'$18K', age:'30s', signals:[['Bundle detected','bad'],['Freeze active','bad'],['Dev wallet flagged','bad']] },
    { ticker:'GOLDY', name:'goldy-radar', score:67, mcap:'$340K', age:'22m', signals:[['Mint renounced','good'],['Freeze active','bad']] },
    { ticker:'DEGEN2', name:'degen-szn', score:83, mcap:'$910K', age:'8m', signals:[['LP burned','good'],['Healthy distribution','good']] },
    { ticker:'RUGME', name:'trust-me-bro', score:8, mcap:'$5K', age:'45s', signals:[['Dev rugged 3x before','bad'],['Mint active','bad']] },
    { ticker:'CATSOL', name:'cat-on-solana', score:71, mcap:'$220K', age:'18m', signals:[['LP locked 14d','good'],['Low bundle risk','good']] },
  ];

  let tokens = [...FALLBACK_TOKENS];
  const scoreLevel = s => s >= 75 ? 'safe' : s >= 50 ? 'caution' : 'danger';

  /* ============================================
     TOKEN FEED RENDERING
     ============================================ */
  const tokenGrid = document.getElementById('tokenGrid');
  const scannerNote = document.getElementById('scannerNote');
  let currentFilter = 'all';

  function renderTokens() {
    const filtered = currentFilter === 'all'
      ? tokens
      : tokens.filter(t => scoreLevel(t.score) === currentFilter);

    tokenGrid.innerHTML = filtered.map(t => {
      const level = scoreLevel(t.score);
      const initial = t.ticker.slice(0, 2);
      const signalsHTML = (t.signals || []).map(sig => {
        const [label, kind] = Array.isArray(sig) ? sig : [sig, ''];
        const cls = kind === 'good' ? 'signal-tag--good'
                  : kind === 'bad'  ? 'signal-tag--bad' : '';
        return `<span class="signal-tag ${cls}">${escapeHtml(label)}</span>`;
      }).join('');

      return `
        <article class="token-card" data-level="${level}">
          <div class="token-card__head">
            <div class="token-card__id">
              <div class="token-card__avatar">${escapeHtml(initial)}</div>
              <div>
                <div class="token-card__ticker">$${escapeHtml(t.ticker)}</div>
                <div class="token-card__name">${escapeHtml(t.name)}</div>
              </div>
            </div>
            <div class="token-card__score">
              <div class="token-card__score-val">${t.score}</div>
              <div class="token-card__score-label">${level}</div>
            </div>
          </div>
          <div class="token-card__bar">
            <div class="token-card__bar-fill" style="width: ${t.score}%"></div>
          </div>
          <div class="token-card__signals">${signalsHTML}</div>
          <div class="token-card__foot">
            <span class="token-card__mcap">MCAP ${escapeHtml(t.mcap || '—')}</span>
            <span>${escapeHtml(t.age || '')} ago</span>
          </div>
        </article>
      `;
    }).join('');

    if (!filtered.length) {
      tokenGrid.innerHTML = `<div style="padding:40px;text-align:center;color:var(--text-mute);grid-column:1/-1;">No tokens match this filter.</div>`;
    }
  }

  function escapeHtml(s) {
    return String(s ?? '').replace(/[&<>"']/g, c => (
      { '&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;' }[c]
    ));
  }

  /* ============================================
     BACKEND FETCH
     ============================================ */
  async function fetchTokens() {
    try {
      const res = await fetch('/api/tokens', { cache: 'no-store' });
      if (!res.ok) throw new Error('HTTP ' + res.status);
      const data = await res.json();
      if (Array.isArray(data.tokens) && data.tokens.length) {
        tokens = data.tokens;
        if (scannerNote) {
          scannerNote.textContent = data.source === 'dexscreener'
            ? '◉ Live · DexScreener · Solana mainnet'
            : '◉ Live · API connected · Using scored fallback';
          scannerNote.classList.add('active');
        }
        renderTokens();
        return true;
      }
    } catch (err) {
      // Backend unreachable (e.g. opening index.html directly via file://)
      if (scannerNote) {
        scannerNote.textContent = 'Offline preview · Deploy to Vercel for live DexScreener feed';
        scannerNote.classList.remove('active');
      }
    }
    return false;
  }

  /* ============================================
     DEMO MODE (auto-refresh scores)
     ============================================ */
  const demoBtn = document.getElementById('demoBtn');
  const demoIcon = document.getElementById('demoIcon');
  const demoLabel = document.getElementById('demoLabel');
  let demoTimer = null;

  function startDemo() {
    demoBtn.classList.add('active');
    demoIcon.textContent = '◉';
    demoLabel.textContent = 'Demo Running';
    showToast('Demo mode · scores update every 2s', 'success');

    // Kick once then schedule
    jitterTokens();
    demoTimer = setInterval(() => {
      // Half the time re-fetch from API, other half just jitter for snappiness
      if (Math.random() < 0.3) fetchTokens();
      else jitterTokens();
    }, 2200);
  }
  function stopDemo() {
    demoBtn.classList.remove('active');
    demoIcon.textContent = '▶';
    demoLabel.textContent = 'Start Demo';
    if (demoTimer) { clearInterval(demoTimer); demoTimer = null; }
    showToast('Demo paused');
  }
  function jitterTokens() {
    tokens = tokens.map(t => ({
      ...t,
      score: Math.max(4, Math.min(98, t.score + (Math.floor(Math.random() * 11) - 5))),
    }));
    renderTokens();
  }
  demoBtn?.addEventListener('click', () => {
    if (demoTimer) stopDemo();
    else startDemo();
  });

  /* ============================================
     FILTER CHIPS
     ============================================ */
  document.querySelectorAll('.chip').forEach(chip => {
    chip.addEventListener('click', () => {
      document.querySelectorAll('.chip').forEach(c => c.classList.remove('chip--active'));
      chip.classList.add('chip--active');
      currentFilter = chip.dataset.filter;
      renderTokens();
    });
  });

  document.getElementById('refreshBtn')?.addEventListener('click', async () => {
    const ok = await fetchTokens();
    if (!ok) {
      jitterTokens();
      showToast('Feed refreshed (offline)', 'success');
    } else {
      showToast('Feed refreshed', 'success');
    }
  });

  /* ============================================
     STAT COUNTERS
     ============================================ */
  function animateCounter(el) {
    const target = parseInt(el.dataset.count, 10) || 0;
    const duration = 1400;
    const start = performance.now();
    function step(now) {
      const p = Math.min(1, (now - start) / duration);
      const eased = 1 - Math.pow(1 - p, 3);
      el.textContent = Math.floor(target * eased).toLocaleString();
      if (p < 1) requestAnimationFrame(step);
      else el.textContent = target.toLocaleString();
    }
    requestAnimationFrame(step);
  }

  const statObserver = new IntersectionObserver(entries => {
    entries.forEach(e => {
      if (e.isIntersecting) {
        animateCounter(e.target);
        statObserver.unobserve(e.target);
      }
    });
  }, { threshold: 0.4 });
  document.querySelectorAll('.stat__value').forEach(el => statObserver.observe(el));

  /* ============================================
     MOBILE NAV
     ============================================ */
  const navToggle = document.getElementById('navToggle');
  const navDrawer = document.getElementById('navDrawer');
  navToggle?.addEventListener('click', () => {
    const open = navDrawer.classList.toggle('open');
    navToggle.setAttribute('aria-expanded', open);
    navDrawer.setAttribute('aria-hidden', !open);
  });
  navDrawer?.querySelectorAll('a').forEach(a => {
    a.addEventListener('click', () => {
      navDrawer.classList.remove('open');
      navToggle.setAttribute('aria-expanded', 'false');
    });
  });

  /* ============================================
     TOAST
     ============================================ */
  const toastEl = document.getElementById('toast');
  let toastTimer;
  function showToast(msg, type = '') {
    toastEl.textContent = msg;
    toastEl.className = 'toast show' + (type ? ' toast--' + type : '');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => toastEl.classList.remove('show'), 3200);
  }

  /* ============================================
     SOLANA WALLET CONNECT
     Supports: Phantom, Solflare, Backpack
     ============================================ */
  const walletBtn = document.getElementById('connectWalletBtn');
  const walletLabel = document.getElementById('walletLabel');
  let connectedWallet = null;

  function detectWallets() {
    const list = [];
    if (window.phantom?.solana?.isPhantom) list.push({ name: 'Phantom', provider: window.phantom.solana });
    else if (window.solana?.isPhantom) list.push({ name: 'Phantom', provider: window.solana });
    if (window.solflare?.isSolflare) list.push({ name: 'Solflare', provider: window.solflare });
    if (window.backpack?.isBackpack) list.push({ name: 'Backpack', provider: window.backpack });
    return list;
  }

  function shortAddr(addr) {
    const s = addr.toString();
    return s.slice(0, 4) + '...' + s.slice(-4);
  }

  async function connectWallet() {
    if (connectedWallet) {
      try { await connectedWallet.provider.disconnect?.(); } catch {}
      connectedWallet = null;
      walletLabel.textContent = 'Connect Wallet';
      walletBtn.querySelector('.btn__dot').classList.remove('btn__dot--connected');
      showToast('Wallet disconnected');
      return;
    }

    const wallets = detectWallets();
    if (!wallets.length) {
      showToast('No Solana wallet detected. Install Phantom, Solflare, or Backpack.', 'error');
      window.open('https://phantom.com/download', '_blank', 'noopener');
      return;
    }

    const wallet = wallets[0];
    try {
      const resp = await wallet.provider.connect();
      const publicKey = resp?.publicKey || wallet.provider.publicKey;
      if (!publicKey) throw new Error('No public key');

      connectedWallet = { ...wallet, publicKey };
      walletLabel.textContent = shortAddr(publicKey);
      walletBtn.querySelector('.btn__dot').classList.add('btn__dot--connected');
      showToast(`Connected to ${wallet.name}`, 'success');

      wallet.provider.on?.('disconnect', () => {
        connectedWallet = null;
        walletLabel.textContent = 'Connect Wallet';
        walletBtn.querySelector('.btn__dot').classList.remove('btn__dot--connected');
      });
    } catch (err) {
      console.error(err);
      showToast('Connection cancelled or failed', 'error');
    }
  }

  walletBtn?.addEventListener('click', connectWallet);

  // Auto-reconnect if previously trusted
  window.addEventListener('load', async () => {
    const wallets = detectWallets();
    if (!wallets.length) return;
    try {
      const wallet = wallets[0];
      await wallet.provider.connect?.({ onlyIfTrusted: true });
      const publicKey = wallet.provider.publicKey;
      if (publicKey) {
        connectedWallet = { ...wallet, publicKey };
        walletLabel.textContent = shortAddr(publicKey);
        walletBtn.querySelector('.btn__dot').classList.add('btn__dot--connected');
      }
    } catch { /* silent */ }
  });

  /* ============================================
     INTERACTIVE CANVAS BACKGROUND
     Gradient-tinted particles reacting to cursor
     ============================================ */
  const canvas = document.getElementById('radar-bg');
  const ctx = canvas.getContext('2d');
  let dpr = Math.min(window.devicePixelRatio || 1, 2);
  let W = 0, H = 0;
  const mouse = { x: -999, y: -999 };
  const particles = [];
  const PARTICLE_COUNT = window.innerWidth < 640 ? 30 : 55;

  function colorFor(hue) {
    if (hue < 0.33) return '153, 69, 255';    // purple
    if (hue < 0.66) return '0, 212, 255';      // blue
    return '20, 241, 149';                     // green
  }

  function resize() {
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    W = window.innerWidth;
    H = window.innerHeight;
    canvas.style.width = W + 'px';
    canvas.style.height = H + 'px';
    canvas.width = W * dpr;
    canvas.height = H * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  function initParticles() {
    particles.length = 0;
    for (let i = 0; i < PARTICLE_COUNT; i++) {
      particles.push({
        x: Math.random() * W,
        y: Math.random() * H,
        vx: (Math.random() - 0.5) * 0.25,
        vy: (Math.random() - 0.5) * 0.25,
        r: Math.random() * 1.4 + 0.4,
        a: Math.random() * 0.5 + 0.2,
        hue: Math.random(),
      });
    }
  }

  function tick() {
    ctx.clearRect(0, 0, W, H);

    // Subtle grid
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.02)';
    ctx.lineWidth = 1;
    const gridSize = 60;
    ctx.beginPath();
    for (let x = 0; x < W; x += gridSize) { ctx.moveTo(x, 0); ctx.lineTo(x, H); }
    for (let y = 0; y < H; y += gridSize) { ctx.moveTo(0, y); ctx.lineTo(W, y); }
    ctx.stroke();

    for (const p of particles) {
      p.x += p.vx; p.y += p.vy;
      const dx = p.x - mouse.x;
      const dy = p.y - mouse.y;
      const d2 = dx * dx + dy * dy;
      if (d2 < 14000) {
        const d = Math.sqrt(d2) || 1;
        const force = (14000 - d2) / 14000 * 0.6;
        p.x += (dx / d) * force;
        p.y += (dy / d) * force;
      }
      if (p.x < -10) p.x = W + 10;
      if (p.x > W + 10) p.x = -10;
      if (p.y < -10) p.y = H + 10;
      if (p.y > H + 10) p.y = -10;

      ctx.beginPath();
      ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
      ctx.fillStyle = `rgba(${colorFor(p.hue)}, ${p.a})`;
      ctx.fill();
    }

    // Connections
    ctx.lineWidth = 0.6;
    for (let i = 0; i < particles.length; i++) {
      for (let j = i + 1; j < particles.length; j++) {
        const a = particles[i], b = particles[j];
        const dx = a.x - b.x, dy = a.y - b.y;
        const d2 = dx * dx + dy * dy;
        if (d2 < 9000) {
          ctx.globalAlpha = (1 - d2 / 9000) * 0.4;
          ctx.strokeStyle = `rgba(${colorFor((a.hue + b.hue) / 2)}, 0.3)`;
          ctx.beginPath();
          ctx.moveTo(a.x, a.y);
          ctx.lineTo(b.x, b.y);
          ctx.stroke();
        }
      }
    }
    ctx.globalAlpha = 1;

    requestAnimationFrame(tick);
  }

  window.addEventListener('resize', () => { resize(); initParticles(); });
  window.addEventListener('pointermove', e => { mouse.x = e.clientX; mouse.y = e.clientY; });
  window.addEventListener('pointerleave', () => { mouse.x = mouse.y = -999; });

  resize();
  initParticles();
  tick();

  /* ============================================
     INITIAL BOOT
     ============================================ */
  renderTokens();          // show fallback data immediately
  fetchTokens();           // then try upgrading to live data

})();
