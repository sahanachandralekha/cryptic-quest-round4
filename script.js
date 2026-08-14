/**
 * ============================================================================
 * ROUND 4 — CRYPTIC QUEST // THE SIGNAL INCIDENT
 * Master Investigation Engine (Pure Vanilla JavaScript)
 * 100% Visual, Text-Based, and Interactive. Zero Audio, Zero QR.
 * Strict One Attempt Per Team Enforcement.
 * Encapsulated in isolated namespace `Round4CrypticQuest`.
 * ============================================================================
 */

const Round4CrypticQuest = (() => {
  'use strict';

  // --------------------------------------------------------------------------
  // 01. CONFIGURATION & EVIDENCE DEFINITIONS
  // --------------------------------------------------------------------------
  const CONFIG = {
    TOTAL_TIME_SECONDS: 30 * 60, // 30 minutes universal timer
    POINTS_NORMAL_CHALLENGE: 100,
    POINTS_FINAL_CHALLENGE: 200,
    PENALTY_WRONG_ANSWER: 10,
    PENALTY_HINT: 20,
    STORAGE_PREFIX: 'r4_signal_',
    STAGE_NAMES: [
      'CORRUPTED TRANSMISSION',
      'TESTIMONY ANALYSIS',
      'GLITCHED TERMINAL',
      'THE ROOM THAT LIES',
      'CRYPTIC LOCK',
      'FINAL RECONSTRUCTION'
    ],
    EVIDENCE_DEFS: [
      { 
        id: 1, 
        tag: 'EVIDENCE #01', 
        title: 'RECOVERED TRANSMISSION', 
        value: 'THE KEY IS UNDER THE STATUE', 
        desc: 'Restored from the shifted system transmission.' 
      },
      { 
        id: 2, 
        tag: 'EVIDENCE #02', 
        title: 'ACCESS TIMELINE', 
        value: '21:38 ENTRY / 21:39 EXIT / 21:40 SIGNAL', 
        desc: 'Access log proved Noah exited before the transmission.' 
      },
      { 
        id: 3, 
        tag: 'EVIDENCE #03', 
        title: 'RESTORED KEYWORD', 
        value: 'SIGNAL', 
        desc: 'Reconstructed core keyword from terminal file sequence.' 
      },
      { 
        id: 4, 
        tag: 'EVIDENCE #04', 
        title: 'SURVEILLANCE ANOMALY', 
        value: 'CAMERA FRAME 21:39:12 [OFFLINE]', 
        desc: 'Camera archive recorded a frame while marked offline.' 
      },
      { 
        id: 5, 
        tag: 'EVIDENCE #05', 
        title: 'CHRONOLOGICAL LOG', 
        value: 'INCIDENT SEQUENCE VERIFIED', 
        desc: 'Master sequence reconstructed across all stages.' 
      },
      { 
        id: 6, 
        tag: 'EVIDENCE #06', 
        title: 'FINAL DEDUCTION', 
        value: 'AUTHORIZATION KEY PAYLOAD', 
        desc: 'Confirmed transmission was an external authorization key.' 
      }
    ]
  };

  // --------------------------------------------------------------------------
  // 02. APPLICATION STATE
  // --------------------------------------------------------------------------
  let state = {
    screen: 'BRIEFING', // BRIEFING | PLAYING | TIME_UP | COMPLETED
    currentChallengeId: 1,
    completedChallenges: [],
    score: 0,
    wrongAttempts: 0,
    hintsUsed: 0,
    hintLevel: {}, // { [chalId]: number of hints unlocked (1, 2, 3) }
    evidenceUnlocked: [], // array of evidence IDs (1..6)
    startTime: null,
    completionTime: null,
    status: 'not_started', // "not_started" | "active" | "completed" | "time_up"
    evidenceDrawerOpen: false,
    briefingStep: 1,
    stageJustSolved: false,

    // Dynamic UI states for puzzles
    c1ActiveFrag: null,
    c1WsChar: '',
    selectedSuspect: null,
    activeTerminalFile: 1,
    c3AnalysisOpen: false,
    inspectedRoomObjects: {}, // { [objId]: true }
    selectedRoomObj: 'camera',
    lockSequence: [1, 2, 4, 3], // dynamic arrangement for Stage 05
    selectedTheory: null
  };

  let timerInterval = null;

  // --------------------------------------------------------------------------
  // 03. BACKGROUND AMBIENT PARTICLES
  // --------------------------------------------------------------------------
  const BackgroundAnimation = {
    canvas: null,
    ctx: null,
    particles: [],
    animationFrameId: null,

    init() {
      this.canvas = document.getElementById('r4-bg-canvas');
      if (!this.canvas) return;
      this.ctx = this.canvas.getContext('2d');
      this.resize();
      window.addEventListener('resize', () => this.resize());
      this.createParticles();
      this.animate();
    },

    resize() {
      if (!this.canvas) return;
      this.canvas.width = window.innerWidth;
      this.canvas.height = window.innerHeight;
    },

    createParticles() {
      this.particles = [];
      const count = window.innerWidth < 768 ? 20 : 40;
      for (let i = 0; i < count; i++) {
        this.particles.push({
          x: Math.random() * this.canvas.width,
          y: Math.random() * this.canvas.height,
          vx: (Math.random() - 0.5) * 0.35,
          vy: (Math.random() - 0.5) * 0.35,
          radius: Math.random() * 1.5 + 0.8,
          color: Math.random() > 0.4 ? 'rgba(0, 229, 255, ' : 'rgba(139, 92, 246, '
        });
      }
    },

    animate() {
      if (!this.ctx) return;
      this.ctx.clearRect(0, 0, this.canvas.width, this.canvas.height);

      for (let i = 0; i < this.particles.length; i++) {
        const p1 = this.particles[i];
        p1.x += p1.vx;
        p1.y += p1.vy;

        if (p1.x < 0 || p1.x > this.canvas.width) p1.vx *= -1;
        if (p1.y < 0 || p1.y > this.canvas.height) p1.vy *= -1;

        this.ctx.beginPath();
        this.ctx.arc(p1.x, p1.y, p1.radius, 0, Math.PI * 2);
        this.ctx.fillStyle = p1.color + '0.6)';
        this.ctx.fill();

        for (let j = i + 1; j < this.particles.length; j++) {
          const p2 = this.particles[j];
          const dx = p1.x - p2.x;
          const dy = p1.y - p2.y;
          const dist = Math.sqrt(dx * dx + dy * dy);

          if (dist < 110) {
            this.ctx.beginPath();
            this.ctx.moveTo(p1.x, p1.y);
            this.ctx.lineTo(p2.x, p2.y);
            this.ctx.strokeStyle = `rgba(56, 189, 248, ${0.12 * (1 - dist / 110)})`;
            this.ctx.lineWidth = 0.6;
            this.ctx.stroke();
          }
        }
      }

      this.animationFrameId = requestAnimationFrame(() => this.animate());
    }
  };

  // --------------------------------------------------------------------------
  // 04. STATE PERSISTENCE (ONE TEAM = ONE ATTEMPT)
  // --------------------------------------------------------------------------
  function saveState() {
    try {
      localStorage.setItem(`${CONFIG.STORAGE_PREFIX}status`, state.status);
      localStorage.setItem(`${CONFIG.STORAGE_PREFIX}start_time`, state.startTime ? state.startTime.toString() : '');
      localStorage.setItem(`${CONFIG.STORAGE_PREFIX}score`, state.score.toString());
      localStorage.setItem(`${CONFIG.STORAGE_PREFIX}current_challenge`, state.currentChallengeId.toString());
      localStorage.setItem(`${CONFIG.STORAGE_PREFIX}completed_challenges`, JSON.stringify(state.completedChallenges));
      localStorage.setItem(`${CONFIG.STORAGE_PREFIX}hints_used`, state.hintsUsed.toString());
      localStorage.setItem(`${CONFIG.STORAGE_PREFIX}hint_level`, JSON.stringify(state.hintLevel));
      localStorage.setItem(`${CONFIG.STORAGE_PREFIX}wrong_attempts`, state.wrongAttempts.toString());
      localStorage.setItem(`${CONFIG.STORAGE_PREFIX}evidence`, JSON.stringify(state.evidenceUnlocked));
      localStorage.setItem(`${CONFIG.STORAGE_PREFIX}inspected_objects`, JSON.stringify(state.inspectedRoomObjects));
      localStorage.setItem(`${CONFIG.STORAGE_PREFIX}completion_time`, state.completionTime ? state.completionTime.toString() : '');
    } catch (err) {
      console.warn('LocalStorage save failed:', err);
    }
  }

  function loadState() {
    try {
      const storedStatus = localStorage.getItem(`${CONFIG.STORAGE_PREFIX}status`);
      if (storedStatus) {
        state.status = storedStatus;

        const chal = parseInt(localStorage.getItem(`${CONFIG.STORAGE_PREFIX}current_challenge`), 10);
        state.currentChallengeId = isNaN(chal) ? 1 : chal;

        const comp = localStorage.getItem(`${CONFIG.STORAGE_PREFIX}completed_challenges`);
        state.completedChallenges = comp ? JSON.parse(comp) : [];

        const sc = parseInt(localStorage.getItem(`${CONFIG.STORAGE_PREFIX}score`), 10);
        state.score = isNaN(sc) ? 0 : sc;

        const wr = parseInt(localStorage.getItem(`${CONFIG.STORAGE_PREFIX}wrong_attempts`), 10);
        state.wrongAttempts = isNaN(wr) ? 0 : wr;

        const hu = parseInt(localStorage.getItem(`${CONFIG.STORAGE_PREFIX}hints_used`), 10);
        state.hintsUsed = isNaN(hu) ? 0 : hu;

        const hl = localStorage.getItem(`${CONFIG.STORAGE_PREFIX}hint_level`);
        state.hintLevel = hl ? JSON.parse(hl) : {};

        const ev = localStorage.getItem(`${CONFIG.STORAGE_PREFIX}evidence`);
        state.evidenceUnlocked = ev ? JSON.parse(ev) : [];

        const io = localStorage.getItem(`${CONFIG.STORAGE_PREFIX}inspected_objects`);
        state.inspectedRoomObjects = io ? JSON.parse(io) : {};

        const st = localStorage.getItem(`${CONFIG.STORAGE_PREFIX}start_time`);
        state.startTime = st ? parseInt(st, 10) : null;

        const ct = localStorage.getItem(`${CONFIG.STORAGE_PREFIX}completion_time`);
        state.completionTime = ct ? parseInt(ct, 10) : null;

        return true;
      }
    } catch (err) {
      console.warn('LocalStorage load failed:', err);
    }
    return false;
  }

  function adminReset() {
    try {
      const keysToRemove = [];
      for (let i = 0; i < localStorage.length; i++) {
        const key = localStorage.key(i);
        if (key && key.startsWith(CONFIG.STORAGE_PREFIX)) {
          keysToRemove.push(key);
        }
      }
      keysToRemove.forEach(k => localStorage.removeItem(k));
    } catch (e) {
      console.warn(e);
    }
    window.location.reload();
  }

  // --------------------------------------------------------------------------
  // 05. SCREEN SWITCHER
  // --------------------------------------------------------------------------
  function setScreen(screenName) {
    state.screen = screenName;
    const screens = [
      { name: 'BRIEFING', el: document.getElementById('r4-briefing') },
      { name: 'PLAYING', el: document.getElementById('r4-game') },
      { name: 'TIME_UP', el: document.getElementById('r4-time-up') },
      { name: 'COMPLETED', el: document.getElementById('r4-complete') }
    ];

    screens.forEach(s => {
      if (s.el) {
        if (s.name === screenName) {
          s.el.classList.add('r4-screen-active');
        } else {
          s.el.classList.remove('r4-screen-active');
        }
      }
    });

    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  // --------------------------------------------------------------------------
  // 06. UNIVERSAL 30-MINUTE TIMER
  // --------------------------------------------------------------------------
  function startTimer() {
    if (timerInterval) clearInterval(timerInterval);

    if (!state.startTime) {
      state.startTime = Date.now();
      saveState();
    }

    updateTimerDisplay();
    timerInterval = setInterval(() => {
      updateTimerDisplay();
    }, 500);
  }

  function getRemainingSeconds() {
    if (!state.startTime) return CONFIG.TOTAL_TIME_SECONDS;
    const elapsedMs = Date.now() - state.startTime;
    const remainingMs = Math.max(0, (CONFIG.TOTAL_TIME_SECONDS * 1000) - elapsedMs);
    return Math.floor(remainingMs / 1000);
  }

  function updateTimerDisplay() {
    const remaining = getRemainingSeconds();
    const timerDisplayEl = document.getElementById('r4-timer-display');
    const timerContainerEl = document.getElementById('r4-timer-container');

    if (!timerDisplayEl) return;

    const minutes = Math.floor(remaining / 60);
    const seconds = remaining % 60;
    const formatted = `${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}`;

    timerDisplayEl.textContent = formatted;

    if (timerContainerEl) {
      if (remaining <= 5 * 60) {
        timerContainerEl.className = 'r4-hud-badge r4-hud-timer r4-timer-urgent';
      } else if (remaining <= 10 * 60) {
        timerContainerEl.className = 'r4-hud-badge r4-hud-timer r4-timer-warning';
      } else {
        timerContainerEl.className = 'r4-hud-badge r4-hud-timer';
      }
    }

    if (remaining <= 0 && state.status === 'active') {
      handleTimeUp();
    }
  }

  function handleTimeUp() {
    if (timerInterval) clearInterval(timerInterval);
    state.status = 'time_up';
    saveState();

    const scoreEl = document.getElementById('r4-timeup-score');
    const solvedEl = document.getElementById('r4-timeup-solved');

    if (scoreEl) scoreEl.textContent = `${state.score} PTS`;
    if (solvedEl) solvedEl.textContent = `${state.completedChallenges.length} / 6`;

    setScreen('TIME_UP');
  }

  // --------------------------------------------------------------------------
  // 07. EVIDENCE LOCKER DRAWER (6 Persistent Slots)
  // --------------------------------------------------------------------------
  function updateEvidenceDrawer() {
    const gridEl = document.getElementById('r4-evidence-drawer-grid');
    const countEl = document.getElementById('r4-evidence-badge-count');
    const drawerEl = document.getElementById('r4-evidence-drawer');

    if (countEl) {
      countEl.textContent = `${state.evidenceUnlocked.length}/6`;
    }

    if (drawerEl) {
      if (state.evidenceDrawerOpen) {
        drawerEl.classList.add('r4-drawer-open');
      } else {
        drawerEl.classList.remove('r4-drawer-open');
      }
    }

    if (!gridEl) return;
    gridEl.innerHTML = '';

    CONFIG.EVIDENCE_DEFS.forEach(def => {
      const isUnlocked = state.evidenceUnlocked.includes(def.id);
      const slotEl = document.createElement('div');
      slotEl.className = `r4-evidence-slot ${isUnlocked ? 'r4-slot-filled' : ''}`;

      slotEl.innerHTML = `
        <div class="r4-slot-header">
          <span>${def.tag}</span>
          <span>${isUnlocked ? 'RECOVERED ✓' : 'LOCKED 🔒'}</span>
        </div>
        <div class="r4-slot-content">
          ${isUnlocked ? `<strong>${def.title}</strong>: ${def.value}<br><small style="color:var(--r4-text-muted);">${def.desc}</small>` : '████████████ [ENCRYPTED]'}
        </div>
      `;
      gridEl.appendChild(slotEl);
    });
  }

  function toggleEvidenceDrawer() {
    state.evidenceDrawerOpen = !state.evidenceDrawerOpen;
    updateEvidenceDrawer();
  }

  // --------------------------------------------------------------------------
  // 08. HUD & TIMELINE PROGRESS RENDERING
  // --------------------------------------------------------------------------
  function updateHUD() {
    const chalCountEl = document.getElementById('r4-hud-chal-count');
    const scoreDisplayEl = document.getElementById('r4-score-display');

    if (chalCountEl) {
      const activeNum = Math.min(state.currentChallengeId, 6);
      chalCountEl.textContent = `${String(activeNum).padStart(2, '0')} / 06`;
    }
    if (scoreDisplayEl) scoreDisplayEl.textContent = state.score.toString();

    renderProgressList();
    updateEvidenceDrawer();
  }

  function renderProgressList() {
    const listEl = document.getElementById('r4-progress-list');
    if (!listEl) return;

    listEl.innerHTML = '';

    CONFIG.STAGE_NAMES.forEach((name, index) => {
      const chalId = index + 1;
      const stepItem = document.createElement('li');
      stepItem.className = 'r4-progress-step';
      stepItem.setAttribute('role', 'listitem');

      const isCompleted = state.completedChallenges.includes(chalId);
      const isCurrent = chalId === state.currentChallengeId && state.status === 'active';
      const isLocked = chalId > state.currentChallengeId;

      if (isCompleted) {
        stepItem.classList.add('r4-step-completed');
      } else if (isCurrent) {
        stepItem.classList.add('r4-step-active');
      } else if (isLocked) {
        stepItem.classList.add('r4-step-locked');
      }

      const numSpan = document.createElement('span');
      numSpan.className = 'r4-step-num';
      numSpan.textContent = isCompleted ? '✓' : `0${chalId}`;

      const labelSpan = document.createElement('span');
      labelSpan.className = 'r4-step-label';
      labelSpan.textContent = name;

      stepItem.appendChild(numSpan);
      stepItem.appendChild(labelSpan);
      listEl.appendChild(stepItem);
    });
  }

  // --------------------------------------------------------------------------
  // 09. CASE BRIEFING STEPPER
  // --------------------------------------------------------------------------
  function setBriefingStep(stepNum) {
    state.briefingStep = stepNum;
    
    // Update tabs
    document.querySelectorAll('.r4-briefing-tab').forEach(tab => {
      const step = parseInt(tab.getAttribute('data-briefing-step'), 10);
      if (step === stepNum) {
        tab.classList.add('r4-tab-active');
        tab.setAttribute('aria-selected', 'true');
      } else {
        tab.classList.remove('r4-tab-active');
        tab.setAttribute('aria-selected', 'false');
      }
    });

    // Update panes
    document.querySelectorAll('.r4-briefing-pane').forEach(pane => {
      const paneNum = parseInt(pane.getAttribute('data-pane'), 10);
      if (paneNum === stepNum) {
        pane.classList.add('r4-pane-active');
      } else {
        pane.classList.remove('r4-pane-active');
      }
    });

    // Update bottom nav buttons
    const prevBtn = document.getElementById('r4-btn-prev-briefing');
    const nextBtn = document.getElementById('r4-btn-next-briefing');

    if (prevBtn) {
      prevBtn.style.display = stepNum > 1 ? 'inline-flex' : 'none';
    }
    if (nextBtn) {
      nextBtn.style.display = stepNum < 5 ? 'inline-flex' : 'none';
    }
  }

  // --------------------------------------------------------------------------
  // 10. ACTIVE CHALLENGE RENDERING (Stages 01 - 06)
  // --------------------------------------------------------------------------
  function renderActiveChallenge() {
    const cardEl = document.getElementById('r4-active-challenge-card');
    const feedbackArea = document.getElementById('r4-game-feedback');
    const continueBanner = document.getElementById('r4-continue-banner');
    if (!cardEl) return;

    if (feedbackArea) feedbackArea.innerHTML = '';
    if (continueBanner) continueBanner.style.display = 'none';

    const currentId = state.currentChallengeId;
    const currentHintLvl = state.hintLevel[currentId] || 0;

    let metaType = 'CASE INVESTIGATION';
    let chalTitle = '';
    let chalSubtitle = '';
    let sandboxHTML = '';
    let customSubmitLabel = 'SUBMIT DISCOVERY';
    let inputPlaceholder = 'Enter your finding...';
    let hintsArray = [];

    // ========================================================================
    // CHALLENGE 01: THE CORRUPTED TRANSMISSION
    // ========================================================================
    if (currentId === 1) {
      metaType = 'TRANSMISSION RESTORATION';
      chalTitle = 'THE CORRUPTED TRANSMISSION';
      chalSubtitle = 'ROUND 04 // CHALLENGE 01 / 06';
      customSubmitLabel = 'RESTORE MESSAGE →';
      inputPlaceholder = 'Enter the restored transmission...';

      hintsArray = [
        'Look closely at the recovery fragment. How many positions separate A and D?',
        'The message was moved forward. To recover it, move each letter in the opposite direction.'
      ];

      const cipherString = 'WKH NHB LV XQGHU WKH VWDWXH';
      const cipherLettersHTML = cipherString.split('').map(char => {
        if (char === ' ') return '<span style="display:inline-block; width:0.6em;"> </span>';
        return `<span class="r4-cipher-char" data-char="${char}">${char}</span>`;
      }).join('');

      sandboxHTML = `
        <div class="r4-puzzle-box">
          <div class="r4-c1-status-grid">
            <div class="r4-c1-status-item">
              <span class="r4-c1-status-label">TRANSMISSION</span>
              <span class="r4-c1-status-val">INCOMING</span>
            </div>
            <div class="r4-c1-status-item">
              <span class="r4-c1-status-label">SOURCE</span>
              <span class="r4-c1-status-val">UNKNOWN</span>
            </div>
            <div class="r4-c1-status-item">
              <span class="r4-c1-status-label">TIME</span>
              <span class="r4-c1-status-val">21:40</span>
            </div>
            <div class="r4-c1-status-item">
              <span class="r4-c1-status-label">STATUS</span>
              <span class="r4-c1-status-val r4-c1-status-corrupt">CORRUPTED</span>
            </div>
          </div>

          <div class="r4-c1-cipher-card">
            <div class="r4-c1-cipher-tag">ENCRYPTED MESSAGE BUFFER</div>
            <div class="r4-c1-cipher-text" id="r4-c1-cipher-display">
              ${cipherLettersHTML}
            </div>
          </div>

          <div class="r4-c1-fragments-section">
            <div class="r4-c1-fragments-header">
              <span class="r4-c1-frag-title">RECOVERY FRAGMENTS</span>
              <span class="r4-c1-frag-sub">Click a fragment to inspect relationship</span>
            </div>
            <div class="r4-c1-fragments-grid">
              <div class="r4-c1-fragment-pill ${state.c1ActiveFrag === 'AD' ? 'r4-frag-active' : ''}" data-frag="AD">
                <div class="r4-c1-frag-main">A &rarr; D</div>
                <div class="r4-c1-frag-ladder">A &darr;<br>B &darr;<br>C &darr;<br><strong>D</strong></div>
              </div>
              <div class="r4-c1-fragment-pill ${state.c1ActiveFrag === 'BE' ? 'r4-frag-active' : ''}" data-frag="BE">
                <div class="r4-c1-frag-main">B &rarr; E</div>
                <div class="r4-c1-frag-ladder">B &darr;<br>C &darr;<br>D &darr;<br><strong>E</strong></div>
              </div>
              <div class="r4-c1-fragment-pill ${state.c1ActiveFrag === 'CF' ? 'r4-frag-active' : ''}" data-frag="CF">
                <div class="r4-c1-frag-main">C &rarr; F</div>
                <div class="r4-c1-frag-ladder">C &darr;<br>D &darr;<br>E &darr;<br><strong>F</strong></div>
              </div>
            </div>
          </div>

          <div class="r4-c1-system-msg">
            SYSTEM MESSAGE: "Someone moved every letter."
          </div>

          <!-- Interactive Learning Workspace -->
          <div class="r4-c1-workspace">
            <div class="r4-c1-ws-title">DECODING WORKSPACE (Click any encrypted letter above to inspect shift)</div>
            <div class="r4-c1-ws-output" id="r4-c1-ws-output">
              ${state.c1WsChar ? `INSPECTING [${state.c1WsChar}]: ${getCharShiftChain(state.c1WsChar)}` : 'Click a character in the transmission above to view its shift trail.'}
            </div>
          </div>

          <p style="font-size:0.85rem; color:var(--r4-text-secondary); text-align:center; margin-top:0.75rem;">
            RESTORE THE ORIGINAL MESSAGE.
          </p>
        </div>
      `;
    }

    // ========================================================================
    // CHALLENGE 02: TESTIMONY ANALYSIS
    // ========================================================================
    else if (currentId === 2) {
      metaType = 'TESTIMONY ANALYSIS';
      chalTitle = 'TESTIMONY ANALYSIS';
      chalSubtitle = 'Four statements. One contradiction. The evidence knows who is lying.';
      customSubmitLabel = 'VERIFY SUSPECT →';
      inputPlaceholder = 'OR SELECT SUSPECT (e.g. NOAH)';

      hintsArray = [
        'Cross-reference each person\'s claimed duration against verified physical log stamps.',
        'Check the exact departure timestamp for anyone claiming to have stayed through the 21:40 signal.'
      ];

      const suspects = [
        { id: 'aria', name: 'ARIA', time: '21:35', loc: 'LAB', statement: '"I was in the Lab at 21:35. I never entered the Control Room."' },
        { id: 'kai', name: 'KAI', time: '21:30', loc: 'LIBRARY', statement: '"I left the Library at 21:30. I was nowhere near the Control Room when the signal appeared."' },
        { id: 'mira', name: 'MIRA', time: '21:42', loc: 'CONTROL ROOM', statement: '"I entered the Control Room at 21:42. The terminal was already active when I arrived."' },
        { id: 'noah', name: 'NOAH', time: '21:38', loc: 'HALL', statement: '"I entered the Control Room at 21:38 and stayed there until after the signal."' }
      ];

      const suspectCardsHTML = suspects.map(s => `
        <div class="r4-suspect-card ${state.selectedSuspect === s.id ? 'r4-suspect-selected' : ''}" data-suspect="${s.id}">
          <div class="r4-suspect-header">
            <span class="r4-suspect-name">${s.name}</span>
            <span class="r4-suspect-time">${s.time}</span>
          </div>
          <div class="r4-suspect-loc">📍 ${s.loc}</div>
          <div class="r4-suspect-statement">${s.statement}</div>
        </div>
      `).join('');

      sandboxHTML = `
        <div class="r4-puzzle-box">
          <p style="font-size:0.875rem; color:var(--r4-text-secondary); margin-bottom:1rem;">
            "THE FIRST MESSAGE WAS NOT THE ONLY ANOMALY."<br>
            Four people were near the system when the transmission appeared. Only ONE statement conflicts with the recovered system records. Find the contradiction.
          </p>

          <div class="r4-suspects-grid">
            ${suspectCardsHTML}
          </div>

          <div style="font-family:var(--r4-font-mono); font-size:0.75rem; font-weight:700; color:var(--r4-purple); margin-bottom:0.6rem;">
            RECOVERED SYSTEM EVIDENCE (Click cards to examine details):
          </div>

          <div class="r4-c2-evidence-grid">
            <div class="r4-c2-evidence-card" data-ev-node="sig">
              <div class="r4-c2-ev-header">EVIDENCE A // TIMESTAMP</div>
              <div class="r4-c2-ev-body">The transmission was detected at: <strong>21:40</strong></div>
            </div>
            <div class="r4-c2-evidence-card" data-ev-node="noah-in">
              <div class="r4-c2-ev-header">EVIDENCE B // ACCESS LOG</div>
              <div class="r4-c2-ev-body">Control Room access:<br><strong>21:38 — NOAH ENTERED</strong><br><strong>21:42 — MIRA ENTERED</strong></div>
            </div>
            <div class="r4-c2-evidence-card" data-ev-node="term">
              <div class="r4-c2-ev-header">EVIDENCE C // TERMINAL LOG</div>
              <div class="r4-c2-ev-body">Control-room terminal was already active at <strong>21:37</strong>.</div>
            </div>
            <div class="r4-c2-evidence-card" data-ev-node="noah-out">
              <div class="r4-c2-ev-header">EVIDENCE D // EXIT LOG</div>
              <div class="r4-c2-ev-body"><strong>NOAH'S EXIT: 21:39</strong></div>
            </div>
            <div class="r4-c2-evidence-card" data-ev-node="sec">
              <div class="r4-c2-ev-header">EVIDENCE E // SECURITY NOTE</div>
              <div class="r4-c2-ev-body">Only physical access to Control Room between 21:30 and 21:40 was: <strong>NOAH (21:38)</strong>.</div>
            </div>
          </div>

          <!-- Interactive Evidence Timeline -->
          <div class="r4-c2-timeline-strip">
            <div class="r4-c2-tl-title">🔍 VERIFIED INCIDENT TIMELINE:</div>
            <div class="r4-c2-tl-events">
              <div class="r4-c2-tl-node" data-target-suspect="kai"><strong>21:30</strong> KAI — LEFT LIBRARY</div>
              <div class="r4-c2-tl-node" data-target-suspect="aria"><strong>21:35</strong> ARIA — IN LAB</div>
              <div class="r4-c2-tl-node"><strong>21:37</strong> TERMINAL — ACTIVE</div>
              <div class="r4-c2-tl-node" data-target-suspect="noah"><strong>21:38</strong> NOAH — ENTERED CONTROL ROOM</div>
              <div class="r4-c2-tl-node" data-target-suspect="noah"><strong>21:39</strong> NOAH — EXITED CONTROL ROOM</div>
              <div class="r4-c2-tl-node"><strong>21:40</strong> SIGNAL DETECTED</div>
              <div class="r4-c2-tl-node" data-target-suspect="mira"><strong>21:42</strong> MIRA — ENTERED CONTROL ROOM</div>
            </div>
          </div>

          <div style="text-align:center; font-weight:700; color:var(--r4-cyan); font-size:0.9rem;">
            🔍 FIND THE CONTRADICTION: "Which person's statement directly contradicts the system evidence?"
          </div>
          <div class="r4-c2-suspect-buttons-grid">
            <button type="button" class="r4-btn r4-btn-ghost r4-c2-suspect-btn ${state.selectedSuspect === 'aria' ? 'r4-suspect-selected' : ''}" data-c2-suspect="aria">ARIA</button>
            <button type="button" class="r4-btn r4-btn-ghost r4-c2-suspect-btn ${state.selectedSuspect === 'kai' ? 'r4-suspect-selected' : ''}" data-c2-suspect="kai">KAI</button>
            <button type="button" class="r4-btn r4-btn-ghost r4-c2-suspect-btn ${state.selectedSuspect === 'mira' ? 'r4-suspect-selected' : ''}" data-c2-suspect="mira">MIRA</button>
            <button type="button" class="r4-btn r4-btn-ghost r4-c2-suspect-btn ${state.selectedSuspect === 'noah' ? 'r4-suspect-selected' : ''}" data-c2-suspect="noah">NOAH</button>
          </div>
        </div>
      `;
    }

    // ========================================================================
    // CHALLENGE 03: THE GLITCHED TERMINAL
    // ========================================================================
    else if (currentId === 3) {
      metaType = 'TERMINAL EXPLORATION';
      chalTitle = 'THE GLITCHED TERMINAL';
      chalSubtitle = 'The recovery system has partially restored three corrupted files. Find what the terminal was trying to recover.';
      customSubmitLabel = 'RESTORE SYSTEM →';
      inputPlaceholder = 'Enter recovered keyword...';

      hintsArray = [
        'One file gives you a sequence. Another gives you a range. Why would those two pieces belong together?',
        'Sometimes a number is not a value. Sometimes it is a location.',
        'Look at the boundaries of the recovered index.'
      ];

      let fileBodyHTML = '';
      if (state.activeTerminalFile === 1) {
        fileBodyHTML = `
          <div style="color:var(--r4-cyan); margin-bottom:0.5rem;">[ FILE_01.LOG ] &bull; DATA STREAM</div>
          <div style="font-size:0.85rem; color:var(--r4-text-muted); margin-bottom:0.75rem;">STATUS: STREAM INTACT // SOURCE: UNKNOWN</div>
          <div style="font-size:1.4rem; font-weight:800; color:var(--r4-warning); letter-spacing:0.18em; padding:0.75rem 0;">
            19 - 9 - 7 - 14 - 1 - 12
          </div>
          <div style="color:var(--r4-text-secondary); font-style:italic; margin-top:0.75rem;">
            "ORDER MATTERS."
          </div>
        `;
      } else if (state.activeTerminalFile === 2) {
        let indexCells = '';
        for (let i = 1; i <= 26; i++) {
          const numStr = String(i).padStart(2, '0');
          indexCells += `<div class="r4-c3-index-cell" data-idx-num="${numStr}">${numStr}</div>`;
        }
        fileBodyHTML = `
          <div style="color:var(--r4-purple); margin-bottom:0.5rem;">[ FILE_02.DAT ] &bull; SYSTEM MAP</div>
          <div style="font-size:0.85rem; color:var(--r4-text-muted); margin-bottom:0.5rem;">INDEX TABLE &bull; MEMORY STATUS: PARTIALLY RECOVERED</div>
          <div class="r4-c3-index-grid">
            ${indexCells}
          </div>
          <div style="font-size:0.8rem; color:var(--r4-text-muted);" id="r4-c3-index-status">
            Click any index position to inspect status block.
          </div>
        `;
      } else if (state.activeTerminalFile === 3) {
        fileBodyHTML = `
          <div style="color:var(--r4-danger); margin-bottom:0.5rem;">[ FILE_03.SYS ] &bull; SECURITY FRAGMENT</div>
          <div style="font-size:0.85rem; color:var(--r4-text-muted); margin-bottom:0.75rem;">RECOVERY STATUS: ██████░░░░</div>
          <div style="font-style:italic; color:#FDE68A; line-height:1.7; margin-bottom:0.75rem;">
            "THE SYSTEM REMEMBERS WHAT THE USER FORGOT."
          </div>
          <div style="color:var(--r4-text-secondary); font-size:0.9rem;">
            "THE SEQUENCE IS COMPLETE, BUT ITS MEANING IS LOST."
          </div>
        `;
      }

      sandboxHTML = `
        <div class="r4-puzzle-box">
          <div class="r4-fake-terminal">
            <div class="r4-terminal-titlebar">
              <div class="r4-terminal-dots">
                <span class="r4-term-dot" style="background:#EF4444;"></span>
                <span class="r4-term-dot" style="background:#F59E0B;"></span>
                <span class="r4-term-dot" style="background:#22C55E;"></span>
              </div>
              <span>root@signal-incident:~# /var/log/recovery</span>
              <span>STATUS: DEGRADED</span>
            </div>

            <div class="r4-terminal-files-row">
              <button type="button" class="r4-term-file-btn ${state.activeTerminalFile === 1 ? 'r4-term-file-active' : ''}" data-file="1">📄 FILE_01.LOG</button>
              <button type="button" class="r4-term-file-btn ${state.activeTerminalFile === 2 ? 'r4-term-file-active' : ''}" data-file="2">📄 FILE_02.DAT</button>
              <button type="button" class="r4-term-file-btn ${state.activeTerminalFile === 3 ? 'r4-term-file-active' : ''}" data-file="3">📄 FILE_03.SYS</button>
            </div>

            <div class="r4-terminal-screen-body">
              ${fileBodyHTML}
            </div>
          </div>

          <!-- Cross Reference Analysis Panel -->
          <div class="r4-c3-analysis-pane ${state.c3AnalysisOpen ? 'r4-c3-analysis-open' : ''}">
            <div class="r4-c3-analysis-header">
              <div style="font-size:0.85rem; color:var(--r4-text-secondary);">
                <strong>ANALYSIS:</strong> ${state.c3AnalysisOpen ? '<span style="color:var(--r4-cyan); font-weight:700;">CROSS-REFERENCE DETECTED</span>' : '<span style="color:var(--r4-text-muted);">NO PATTERN IDENTIFIED</span>'}
              </div>
              ${!state.c3AnalysisOpen ? `
                <button type="button" id="r4-btn-c3-analyze" class="r4-btn r4-btn-secondary" style="padding:0.4rem 0.9rem; font-size:0.8rem;">
                  🔍 ANALYZE FILES
                </button>
              ` : ''}
            </div>
            ${state.c3AnalysisOpen ? `
              <div class="r4-c3-side-by-side" style="display:flex; align-items:center; justify-content:space-around; background:rgba(15,23,42,0.8); border:1px solid var(--r4-border-subtle); border-radius:var(--r4-radius-md); padding:0.85rem; margin-top:0.75rem; flex-wrap:wrap; gap:0.5rem;">
                <div style="font-family:var(--r4-font-mono); font-size:0.9rem; color:var(--r4-warning); text-align:center;">
                  <span style="display:block; font-size:0.7rem; color:var(--r4-text-muted);">FILE 01:</span>
                  19 - 9 - 7 - 14 - 1 - 12
                </div>
                <div style="color:var(--r4-cyan); font-weight:800; font-size:1.1rem;">&harr;</div>
                <div style="font-family:var(--r4-font-mono); font-size:0.9rem; color:var(--r4-purple); text-align:center;">
                  <span style="display:block; font-size:0.7rem; color:var(--r4-text-muted);">FILE 02:</span>
                  01 &mdash; 26
                </div>
              </div>
              <div style="color:var(--r4-cyan); font-style:italic; font-size:0.85rem; margin-top:0.6rem; text-align:center;">
                "Cross-reference detected."
              </div>
            ` : ''}
          </div>
        </div>
      `;
    }

    // ========================================================================
    // CHALLENGE 04: THE ROOM THAT LIES
    // ========================================================================
    else if (currentId === 4) {
      metaType = 'OBSERVATION & CONTRADICTION';
      chalTitle = 'THE ROOM THAT LIES';
      chalSubtitle = 'Everything you need is visible. Inspect the room carefully to find what contradicts the incident record.';
      customSubmitLabel = 'VERIFY CONTRADICTION →';
      inputPlaceholder = 'OR SELECT OBJECT (e.g. CAMERA)';

      hintsArray = [
        'Not every contradiction is visible on the main panel.',
        'Compare an object\'s current status with its recorded history.',
        'Can a system record something while it is offline?'
      ];

      const roomObjects = [
        { id: 'clock', icon: '⏱️', name: 'CLOCK', state: '21:42', header: 'SYSTEM CLOCK', detail: 'Current recorded time: 21:42:18<br>Last synchronized: 21:30:00<br>STATUS: NORMAL' },
        { id: 'terminal', icon: '💻', name: 'TERMINAL', state: 'ACTIVE', header: 'TERMINAL STATUS', detail: 'Last activity: 21:37<br>Last command: SYSTEM_RECOVERY<br>STATUS: NORMAL' },
        { id: 'security', icon: '🛡️', name: 'SECURITY', state: 'GREEN', header: 'SECURITY SYSTEM', detail: 'Status: ARMED<br>LAST SECURITY CHECK: 21:41<br>BREACH STATUS: NONE<br>STATUS: NORMAL' },
        { id: 'files', icon: '📁', name: 'FILE COUNT', state: '07 FILES', header: 'RECOVERED FILES', detail: 'RECOVERED FILES: 07<br>LAST FILE MODIFIED: 21:38<br>STATUS: NORMAL' },
        { id: 'camera', icon: '📹', name: 'CAMERA', state: 'OFFLINE', header: 'CAMERA STATUS', detail: 'CAMERA STATUS: OFFLINE<br>LAST CONNECTION: 21:20<br>LAST RECORDED FRAME: 21:39:12<br>FRAME ARCHIVE: AVAILABLE' },
        { id: 'access_log', icon: '📜', name: 'ACCESS LOG', state: '21:39 USER', header: 'ACCESS LOG', detail: '21:39:04 UNKNOWN USER AUTHENTICATED<br>METHOD: EXTERNAL NETWORK GATEWAY<br>PHYSICAL DOOR: NO ENTRY RECORDED<br>STATUS: REMOTE ACCESS' },
        { id: 'note', icon: '📝', name: 'NOTE', state: '"LEFT 21:30"', header: 'HANDWRITTEN NOTE', detail: '"LEFT 21:30"<br>SOURCE: UNKNOWN<br>AUTHENTICITY: UNVERIFIED' },
        { id: 'door', icon: '🚪', name: 'DOOR LOCK', state: 'LOCKED', header: 'DOOR STATUS', detail: 'DOOR STATUS: LOCKED<br>LAST PHYSICAL OPEN: 21:24<br>NO OPEN EVENT BETWEEN: 21:24 — 21:42<br>STATUS: NORMAL' }
      ];

      const inspectedCount = Object.keys(state.inspectedRoomObjects || {}).length;
      const selectedItem = roomObjects.find(o => o.id === state.selectedRoomObj) || roomObjects[4];

      const objectCardsHTML = roomObjects.map(obj => {
        const isInspected = !!(state.inspectedRoomObjects && state.inspectedRoomObjects[obj.id]);
        const isSelected = state.selectedRoomObj === obj.id;
        return `
          <div class="r4-room-object ${isSelected ? 'r4-room-obj-selected' : ''} ${isInspected ? 'r4-obj-inspected' : ''}" data-room-obj="${obj.id}">
            <div class="r4-room-obj-icon">${obj.icon}</div>
            <div class="r4-room-obj-name">${obj.name}</div>
            <div class="r4-room-obj-state">${obj.state}</div>
          </div>
        `;
      }).join('');

      const optionButtonsHTML = roomObjects.map(obj => `
        <button type="button" class="r4-btn r4-btn-ghost r4-c4-select-btn" data-c4-target="${obj.id}" style="font-size:0.75rem; padding:0.45rem 0.6rem;">
          ${obj.name}
        </button>
      `).join('');

      sandboxHTML = `
        <div class="r4-puzzle-box">
          <div class="r4-c4-counter-bar">
            <span>SURVEILLANCE &amp; ROOM RECONSTRUCTION</span>
            <span style="color:var(--r4-cyan); font-weight:800;">OBJECTS INSPECTED: ${inspectedCount} / 8</span>
          </div>

          <div class="r4-room-grid">
            ${objectCardsHTML}
          </div>

          <div class="r4-room-inspector-pane">
            <div style="font-family:var(--r4-font-mono); font-weight:700; color:var(--r4-cyan); margin-bottom:0.4rem;">
              [INSPECTION READOUT — ${selectedItem.header}]:
            </div>
            <div style="line-height:1.6;">
              ${selectedItem.detail}
            </div>
          </div>

          <div style="text-align:center; margin-top:1rem;">
            <div style="font-family:var(--r4-font-mono); font-size:0.8rem; font-weight:700; color:var(--r4-warning); margin-bottom:0.5rem;">
              OBSERVATION REQUIRED: "One detail in the room cannot be true. Which element contradicts the incident record?"
            </div>
            <div class="r4-c4-options-grid">
              ${optionButtonsHTML}
            </div>
          </div>
        </div>
      `;
    }

    // ========================================================================
    // CHALLENGE 05: THE CRYPTIC LOCK (Evidence Sequencing)
    // ========================================================================
    else if (currentId === 5) {
      metaType = 'EVIDENCE SEQUENCING';
      chalTitle = 'THE CRYPTIC LOCK';
      chalSubtitle = 'Four pieces of evidence have been recovered. Arrange them into the true chronological sequence of the breach.';
      customSubmitLabel = 'UNLOCK SYSTEM →';
      inputPlaceholder = 'OR ENTER SEQUENCE (e.g. 1 2 4 3)';

      hintsArray = [
        'Review the timestamps: [1] Shifted Transmission → [2] Terminal Activation (21:37) → [3] Remote Access & Camera Log (21:39) → [4] Decoded Signal Broadcast.',
        'Use the shift arrows (◀ ▶) to reposition evidence slots into chronological order.'
      ];

      const evidenceItems = [
        { id: 1, tag: 'FRAGMENT 01', text: 'THE KEY IS UNDER THE STATUE [Transmission]' },
        { id: 2, tag: 'FRAGMENT 02', text: '21:37 [Terminal Initialized]' },
        { id: 4, tag: 'FRAGMENT 03', text: '21:39 [Remote Access & Camera Log]' },
        { id: 3, tag: 'FRAGMENT 04', text: 'SIGNAL [Broadcast Decoded]' }
      ];

      const renderedSlots = state.lockSequence.map((id, index) => {
        const item = evidenceItems.find(e => e.id === id) || evidenceItems[index];
        return `
          <div class="r4-lock-item-card" data-seq-id="${item.id}" data-seq-idx="${index}">
            <span class="r4-lock-slot-tag">POSITION 0${index + 1}</span>
            <div class="r4-lock-item-val">${item.text}</div>
            <div class="r4-lock-shift-btns">
              <button type="button" class="r4-lock-btn-shift" data-shift-dir="-1" data-shift-idx="${index}" ${index === 0 ? 'disabled' : ''}>◀</button>
              <button type="button" class="r4-lock-btn-shift" data-shift-dir="1" data-shift-idx="${index}" ${index === 3 ? 'disabled' : ''}>▶</button>
            </div>
          </div>
        `;
      }).join('');

      sandboxHTML = `
        <div class="r4-puzzle-box">
          <p style="font-size:0.875rem; color:var(--r4-text-secondary); margin-bottom:1.25rem;">
            "The evidence is verified. The sequence reveals how the intruder executed the breach."
          </p>

          <div class="r4-lock-slots-grid" id="r4-lock-grid">
            ${renderedSlots}
          </div>
        </div>
      `;
    }

    // ========================================================================
    // CHALLENGE 06: FINAL RECONSTRUCTION
    // ========================================================================
    else if (currentId === 6) {
      metaType = 'MASTER DEDUCTIVE VERDICT';
      chalTitle = 'FINAL RECONSTRUCTION';
      chalSubtitle = 'Everything you discovered leads here. Analyze the assembled evidence wall and select the conclusion that accounts for all facts.';
      customSubmitLabel = 'SUBMIT CONCLUSION →';
      inputPlaceholder = 'OR SELECT OPTION (e.g. OPTION C)';

      hintsArray = [
        'Review the breach vector at 21:39 and the terminal timeline at 21:37: The transmission was an external authorization access key payload.',
        'Hypothesis C is the only theory that accounts for both the physical timeline and the remote gateway access.'
      ];

      const theories = [
        {
          id: 'option_a',
          badge: 'HYPOTHESIS A',
          title: 'THE SIGNAL WAS A WARNING',
          pro: '✓ Explains why the transmission was sent before investigators arrived',
          con: '✕ Does not explain the remote authentication breach at 21:39'
        },
        {
          id: 'option_b',
          badge: 'HYPOTHESIS B',
          title: 'THE SIGNAL WAS A DECOY',
          pro: '✓ Accounts for corrupted file logs and offline camera timestamp',
          con: '✕ Fails to explain the structured encryption sequence and terminal initialization'
        },
        {
          id: 'option_c',
          badge: 'HYPOTHESIS C',
          title: 'THE SIGNAL WAS AN ACCESS KEY',
          pro: '✓ Explains 21:37 terminal initialization, 21:39 remote entry, and 21:40 transmission',
          con: '✓ Perfectly accounts for all recovered fragments and timeline logs'
        }
      ];

      const theoryCardsHTML = theories.map(t => `
        <div class="r4-theory-card ${state.selectedTheory === t.id ? 'r4-theory-selected' : ''}" data-theory="${t.id}">
          <div class="r4-theory-header">
            <span class="r4-theory-title">${t.title}</span>
            <span class="r4-theory-badge">${t.badge}</span>
          </div>
          <div class="r4-theory-breakdown">
            <div class="r4-theory-pro">${t.pro}</div>
            <div class="${t.id === 'option_c' ? 'r4-theory-pro' : 'r4-theory-con'}">${t.con}</div>
          </div>
        </div>
      `).join('');

      sandboxHTML = `
        <div class="r4-puzzle-box">
          <div class="r4-evidence-wall">
            <div class="r4-evidence-wall-title">📁 ASSEMBLED CASE EVIDENCE WALL</div>
            <div class="r4-wall-items-grid">
              <div class="r4-wall-item"><strong>#01 TRANSMISSION:</strong> THE KEY IS UNDER THE STATUE</div>
              <div class="r4-wall-item"><strong>#02 TIMELINE:</strong> 21:38 Entry / 21:39 Exit / 21:40 Signal</div>
              <div class="r4-wall-item"><strong>#03 KEYWORD:</strong> SIGNAL (19-9-7-14-1-12)</div>
              <div class="r4-wall-item"><strong>#04 ANOMALY:</strong> Camera Offline Frame 21:39:12</div>
            </div>
          </div>

          <div style="font-size:0.875rem; color:var(--r4-text-secondary); margin-bottom:1rem;">
            Select the deductive conclusion that completely explains the evidence:
          </div>

          <div class="r4-theories-grid">
            ${theoryCardsHTML}
          </div>
        </div>
      `;
    }

    // Build Hint Display HTML
    let activeHintHTML = '';
    if (currentHintLvl > 0 && hintsArray.length > 0) {
      const shownHints = hintsArray.slice(0, currentHintLvl).map((h, i) => `
        <div style="margin-bottom:${i < currentHintLvl - 1 ? '0.5rem' : '0'};">
          <strong>HINT ${i + 1}:</strong> ${h}
        </div>
      `).join('');

      activeHintHTML = `
        <div class="r4-hint-revealed-box" role="note">
          <span class="r4-hint-icon">💡</span>
          <div>${shownHints}</div>
        </div>
      `;
    }

    const maxHints = hintsArray.length;
    const canUseMoreHints = currentHintLvl < maxHints;

    // Assemble Main Card
    cardEl.innerHTML = `
      <div class="r4-chal-meta-row">
        <span class="r4-chal-type-badge">${metaType}</span>
        <span class="r4-chal-points-badge">+${currentId === 6 ? CONFIG.POINTS_FINAL_CHALLENGE : CONFIG.POINTS_NORMAL_CHALLENGE} PTS</span>
      </div>

      <h2 class="r4-chal-title">${chalTitle}</h2>
      <p class="r4-chal-subtitle">${chalSubtitle}</p>

      ${sandboxHTML}

      <div class="r4-chal-actions">
        <form id="r4-answer-form" class="r4-answer-row" novalidate>
          <div class="r4-answer-input-box">
            <input 
              type="text" 
              id="r4-answer-input" 
              class="r4-input r4-answer-input" 
              placeholder="${inputPlaceholder}" 
              autocomplete="off" 
              spellcheck="false" 
              required
              aria-label="Your Finding"
            >
          </div>
          <button type="submit" id="r4-btn-submit-answer" class="r4-btn r4-btn-primary">
            ${customSubmitLabel}
          </button>
        </form>

        <div class="r4-action-buttons-row">
          <button 
            type="button" 
            id="r4-btn-use-hint" 
            class="r4-btn r4-btn-secondary" 
            ${!canUseMoreHints ? 'disabled' : ''}
          >
            💡 ${currentHintLvl > 0 ? (canUseMoreHints ? `NEXT HINT (${currentHintLvl}/${maxHints}) -20 PTS` : 'ALL HINTS UNLOCKED') : 'REQUEST HINT ( -20 PTS )'}
          </button>
        </div>

        ${activeHintHTML}
      </div>
    `;

    attachChallengeEvents(currentId);
  }

  function getCharShiftChain(char) {
    const c = char.toUpperCase();
    const alphabet = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';
    const idx = alphabet.indexOf(c);
    if (idx === -1) return char;
    // Step backwards by 1, 2, 3
    const step1 = alphabet[(idx - 1 + 26) % 26];
    const step2 = alphabet[(idx - 2 + 26) % 26];
    const step3 = alphabet[(idx - 3 + 26) % 26];
    return `${c} &rarr; ${step1} &rarr; ${step2} &rarr; <strong>${step3}</strong>`;
  }

  // --------------------------------------------------------------------------
  // 11. DYNAMIC EVENT LISTENERS PER STAGE
  // --------------------------------------------------------------------------
  function attachChallengeEvents(currentId) {
    const formEl = document.getElementById('r4-answer-form');
    const inputEl = document.getElementById('r4-answer-input');
    const hintBtn = document.getElementById('r4-btn-use-hint');

    if (formEl) {
      formEl.addEventListener('submit', (e) => {
        e.preventDefault();
        submitCurrentChallenge(inputEl ? inputEl.value : '');
      });
    }

    if (hintBtn) {
      hintBtn.addEventListener('click', () => {
        openHintModal(currentId);
      });
    }

    // Challenge 01 Events
    if (currentId === 1) {
      // Recovery Fragment clicks
      document.querySelectorAll('.r4-c1-fragment-pill').forEach(pill => {
        pill.addEventListener('click', () => {
          const frag = pill.getAttribute('data-frag');
          state.c1ActiveFrag = state.c1ActiveFrag === frag ? null : frag;
          renderActiveChallenge();
        });
      });

      // Cipher char clicks
      document.querySelectorAll('.r4-cipher-char').forEach(charEl => {
        charEl.addEventListener('click', () => {
          const char = charEl.getAttribute('data-char');
          state.c1WsChar = char;
          const wsEl = document.getElementById('r4-c1-ws-output');
          if (wsEl) {
            wsEl.innerHTML = `INSPECTING [${char}]: ${getCharShiftChain(char)}`;
          }
        });
      });
    }

    // Challenge 02 Events
    if (currentId === 2) {
      document.querySelectorAll('.r4-suspect-card').forEach(card => {
        card.addEventListener('click', () => {
          const suspect = card.getAttribute('data-suspect');
          state.selectedSuspect = suspect;
          document.querySelectorAll('.r4-suspect-card').forEach(c => c.classList.remove('r4-suspect-selected'));
          document.querySelectorAll('.r4-c2-suspect-btn').forEach(b => b.classList.remove('r4-suspect-selected'));
          card.classList.add('r4-suspect-selected');
          document.querySelectorAll(`.r4-c2-suspect-btn[data-c2-suspect="${suspect}"]`).forEach(b => b.classList.add('r4-suspect-selected'));
          if (inputEl) {
            inputEl.value = suspect.toUpperCase();
          }
        });
      });

      document.querySelectorAll('.r4-c2-suspect-btn').forEach(btn => {
        btn.addEventListener('click', () => {
          const suspect = btn.getAttribute('data-c2-suspect');
          state.selectedSuspect = suspect;
          document.querySelectorAll('.r4-suspect-card').forEach(c => {
            if (c.getAttribute('data-suspect') === suspect) {
              c.classList.add('r4-suspect-selected');
            } else {
              c.classList.remove('r4-suspect-selected');
            }
          });
          document.querySelectorAll('.r4-c2-suspect-btn').forEach(b => {
            if (b.getAttribute('data-c2-suspect') === suspect) {
              b.classList.add('r4-suspect-selected');
            } else {
              b.classList.remove('r4-suspect-selected');
            }
          });
          if (inputEl) inputEl.value = suspect.toUpperCase();
          submitCurrentChallenge(suspect);
        });
      });

      // Evidence card clicks & timestamp highlighting
      document.querySelectorAll('.r4-c2-evidence-card').forEach(card => {
        card.addEventListener('click', () => {
          const node = card.getAttribute('data-ev-node');
          document.querySelectorAll('.r4-c2-evidence-card').forEach(c => c.classList.remove('r4-ev-active'));
          card.classList.add('r4-ev-active');

          document.querySelectorAll('.r4-c2-tl-node').forEach(n => n.classList.remove('r4-node-active'));
          if (node === 'sig') {
            document.querySelectorAll('.r4-c2-tl-node').forEach(n => {
              if (n.textContent.includes('21:40')) n.classList.add('r4-node-active');
            });
          } else if (node === 'noah-in') {
            document.querySelectorAll('.r4-c2-tl-node').forEach(n => {
              if (n.textContent.includes('21:38') || n.textContent.includes('21:42')) n.classList.add('r4-node-active');
            });
          } else if (node === 'term') {
            document.querySelectorAll('.r4-c2-tl-node').forEach(n => {
              if (n.textContent.includes('21:37')) n.classList.add('r4-node-active');
            });
          } else if (node === 'noah-out') {
            document.querySelectorAll('.r4-c2-tl-node').forEach(n => {
              if (n.textContent.includes('21:39')) n.classList.add('r4-node-active');
            });
          } else if (node === 'sec') {
            document.querySelectorAll('.r4-c2-tl-node').forEach(n => {
              if (n.textContent.includes('21:38')) n.classList.add('r4-node-active');
            });
          }
        });
      });

      // Timeline node clicks
      document.querySelectorAll('.r4-c2-tl-node').forEach(node => {
        node.addEventListener('click', () => {
          const suspect = node.getAttribute('data-target-suspect');
          if (suspect) {
            state.selectedSuspect = suspect;
            document.querySelectorAll('.r4-suspect-card').forEach(c => {
              if (c.getAttribute('data-suspect') === suspect) {
                c.classList.add('r4-suspect-selected');
              } else {
                c.classList.remove('r4-suspect-selected');
              }
            });
            document.querySelectorAll('.r4-c2-suspect-btn').forEach(b => {
              if (b.getAttribute('data-c2-suspect') === suspect) {
                b.classList.add('r4-suspect-selected');
              } else {
                b.classList.remove('r4-suspect-selected');
              }
            });
            if (inputEl) inputEl.value = suspect.toUpperCase();
          }
        });
      });
    }

    // Challenge 03 Events
    if (currentId === 3) {
      document.querySelectorAll('.r4-term-file-btn').forEach(btn => {
        btn.addEventListener('click', () => {
          const fileNum = parseInt(btn.getAttribute('data-file'), 10);
          state.activeTerminalFile = fileNum;
          renderActiveChallenge();
        });
      });

      document.querySelectorAll('.r4-c3-index-cell').forEach(cell => {
        cell.addEventListener('click', () => {
          const num = cell.getAttribute('data-idx-num');
          const statusEl = document.getElementById('r4-c3-index-status');
          if (statusEl) {
            statusEl.innerHTML = `<span style="color:var(--r4-cyan);">INDEX ${num} // STATUS: VALID MEMORY BLOCK</span>`;
          }
        });
      });

      const analyzeBtn = document.getElementById('r4-btn-c3-analyze');
      if (analyzeBtn) {
        analyzeBtn.addEventListener('click', () => {
          state.c3AnalysisOpen = true;
          renderActiveChallenge();
        });
      }
    }

    // Challenge 04 Events
    if (currentId === 4) {
      document.querySelectorAll('.r4-room-object').forEach(obj => {
        obj.addEventListener('click', () => {
          const objId = obj.getAttribute('data-room-obj');
          state.selectedRoomObj = objId;
          if (!state.inspectedRoomObjects) state.inspectedRoomObjects = {};
          state.inspectedRoomObjects[objId] = true;
          saveState();
          renderActiveChallenge();
        });
      });

      document.querySelectorAll('.r4-c4-select-btn').forEach(btn => {
        btn.addEventListener('click', () => {
          const target = btn.getAttribute('data-c4-target');
          if (inputEl) {
            inputEl.value = target.toUpperCase();
          }
          submitCurrentChallenge(target);
        });
      });
    }

    // Challenge 05 Events
    if (currentId === 5) {
      document.querySelectorAll('.r4-lock-btn-shift').forEach(btn => {
        btn.addEventListener('click', () => {
          const idx = parseInt(btn.getAttribute('data-shift-idx'), 10);
          const dir = parseInt(btn.getAttribute('data-shift-dir'), 10);
          const targetIdx = idx + dir;

          if (targetIdx >= 0 && targetIdx < state.lockSequence.length) {
            const temp = state.lockSequence[idx];
            state.lockSequence[idx] = state.lockSequence[targetIdx];
            state.lockSequence[targetIdx] = temp;
            renderActiveChallenge();
          }
        });
      });
    }

    // Challenge 06 Events
    if (currentId === 6) {
      document.querySelectorAll('.r4-theory-card').forEach(card => {
        card.addEventListener('click', () => {
          const theory = card.getAttribute('data-theory');
          state.selectedTheory = theory;
          document.querySelectorAll('.r4-theory-card').forEach(c => c.classList.remove('r4-theory-selected'));
          card.classList.add('r4-theory-selected');
          if (inputEl) {
            inputEl.value = theory.replace('_', ' ').toUpperCase();
          }
        });
      });
    }

    if (inputEl) {
      inputEl.focus();
    }
  }

  // --------------------------------------------------------------------------
  // 12. SUBMISSION & VERIFICATION ENGINE
  // --------------------------------------------------------------------------
  function submitCurrentChallenge(rawInput) {
    if (state.status !== 'active') return;

    const trimmed = (rawInput || '').trim();
    // Normalize spaces and lowercase for string matching
    const normalized = trimmed.toLowerCase().replace(/\s+/g, ' ');
    const compact = normalized.replace(/\s+/g, '');
    const currentId = state.currentChallengeId;
    const cardEl = document.getElementById('r4-active-challenge-card');
    const inputEl = document.getElementById('r4-answer-input');

    let isCorrect = false;
    let earnedPoints = CONFIG.POINTS_NORMAL_CHALLENGE;
    let successTitle = 'TRANSMISSION RESTORED ✓';
    let evidenceTitle = 'RECOVERED EVIDENCE #01';
    let evidenceVal = 'THE KEY IS UNDER THE STATUE';
    let successSubtitle = 'One message has been recovered.';
    let errorMessage = 'The recovered message does not match the evidence.';

    // ========================================================================
    // VALIDATE CHALLENGE 01
    // Correct: "THE KEY IS UNDER THE STATUE"
    // ========================================================================
    if (currentId === 1) {
      if (normalized === 'the key is under the statue' || compact === 'thekeyisunderthestatue') {
        isCorrect = true;
        successTitle = 'TRANSMISSION RESTORED ✓';
        evidenceTitle = 'RECOVERED EVIDENCE #01';
        evidenceVal = 'THE KEY IS UNDER THE STATUE';
        successSubtitle = 'One message has been recovered.';
        unlockEvidence(1);
      } else {
        errorMessage = 'TRANSMISSION REJECTED: The recovered message does not match the evidence.';
      }
    }

    // ========================================================================
    // VALIDATE CHALLENGE 02
    // Correct: "NOAH"
    // ========================================================================
    else if (currentId === 2) {
      if (state.selectedSuspect === 'noah' || compact.includes('noah')) {
        isCorrect = true;
        successTitle = 'CONTRADICTION FOUND ✓';
        evidenceTitle = 'RECOVERED EVIDENCE #02';
        evidenceVal = 'ACCESS TIMELINE (21:38 ENTRY / 21:39 EXIT / 21:40 SIGNAL)';
        successSubtitle = 'NOAH\'S STATEMENT DOES NOT MATCH THE SYSTEM RECORDS. He claimed he remained inside the Control Room until after the signal, but the access log proves an exit at 21:39.';
        unlockEvidence(2);
      } else {
        errorMessage = 'STATEMENT CONSISTENT: That statement does not contradict the recovered system records.';
      }
    }

    // ========================================================================
    // VALIDATE CHALLENGE 03
    // Correct: "SIGNAL"
    // ========================================================================
    else if (currentId === 3) {
      if (compact === 'signal') {
        isCorrect = true;
        successTitle = 'SYSTEM RESTORED ✓';
        evidenceTitle = 'RECOVERED EVIDENCE #03';
        evidenceVal = 'SIGNAL';
        successSubtitle = 'Core keyword reconstructed from the system file sequence.';
        unlockEvidence(3);
      } else {
        errorMessage = 'RECOVERY FAILED: The sequence does not match the recovered system pattern.';
      }
    }

    // ========================================================================
    // VALIDATE CHALLENGE 04
    // Correct: "CAMERA"
    // ========================================================================
    else if (currentId === 4) {
      if (state.selectedRoomObj === 'camera' || compact.includes('camera') || compact.includes('cctv')) {
        isCorrect = true;
        successTitle = 'CONTRADICTION FOUND ✓';
        evidenceTitle = 'RECOVERED EVIDENCE #04';
        evidenceVal = 'CAMERA RECORDING: 21:39:12 [STATUS: OFFLINE]';
        successSubtitle = 'The camera is marked OFFLINE since 21:20, yet recorded a surveillance frame at 21:39:12.';
        unlockEvidence(4);
      } else {
        errorMessage = 'NO CONTRADICTION FOUND: That evidence can still be consistent with the incident record.';
      }
    }

    // ========================================================================
    // VALIDATE CHALLENGE 05
    // Correct Chronology: 1 (Shifted Transmission), 2 (21:37 Terminal Active),
    //                     4 (21:39 Remote Breach), 3 (SIGNAL Decoded) -> 1243
    // ========================================================================
    else if (currentId === 5) {
      const seqStr = state.lockSequence.join('');
      if (seqStr === '1243' || compact === '1243' || compact.includes('1243')) {
        isCorrect = true;
        successTitle = 'CHRONOLOGY ACCEPTED ✓';
        evidenceTitle = 'RECOVERED EVIDENCE #05';
        evidenceVal = 'MASTER BREACH SEQUENCE: 1 &rarr; 2 &rarr; 4 &rarr; 3';
        successSubtitle = 'Incident timeline reconstructed across all evidence points.';
        unlockEvidence(5);
      } else {
        errorMessage = 'SEQUENCE REJECTED: The sequence does not match the true chronological order of events.';
      }
    }

    // ========================================================================
    // VALIDATE CHALLENGE 06
    // Correct: Option C (Access Key Payload)
    // ========================================================================
    else if (currentId === 6) {
      earnedPoints = CONFIG.POINTS_FINAL_CHALLENGE;
      if (state.selectedTheory === 'option_c' || compact.includes('optionc') || compact.includes('accesskey') || compact.includes('key')) {
        isCorrect = true;
        successTitle = 'CASE RESOLVED ✓';
        evidenceTitle = 'RECOVERED EVIDENCE #06';
        evidenceVal = 'THE SIGNAL WAS AN AUTHORIZATION ACCESS KEY';
        successSubtitle = 'All anomalies and logs reconciled. The mystery is solved!';
        unlockEvidence(6);
      } else {
        errorMessage = 'THEORY DOES NOT FIT THE EVIDENCE: Re-examine the facts on the evidence wall.';
      }
    }

    // ------------------------------------------------------------------------
    // Process Outcome
    // ------------------------------------------------------------------------
    if (isCorrect) {
      state.score += earnedPoints;
      if (!state.completedChallenges.includes(currentId)) {
        state.completedChallenges.push(currentId);
      }

      showInlineFeedback('success', '✓ DISCOVERY VERIFIED!');
      showContinueBanner(successTitle, evidenceTitle, evidenceVal, successSubtitle, currentId);
      updateHUD();
      saveState();

      if (currentId === 6) {
        state.status = 'completed';
        state.completionTime = Date.now();
        saveState();
        setTimeout(() => {
          triggerVictoryFlow();
        }, 2200);
      }
    } else {
      state.wrongAttempts += 1;
      state.score = Math.max(0, state.score - CONFIG.PENALTY_WRONG_ANSWER);
      saveState();
      updateHUD();

      if (cardEl) {
        cardEl.classList.remove('r4-card-shake');
        void cardEl.offsetWidth;
        cardEl.classList.add('r4-card-shake');
      }

      showInlineFeedback('error', errorMessage);
      if (inputEl) {
        inputEl.classList.add('r4-input-error');
        inputEl.focus();
      }
    }
  }

  function showContinueBanner(title, evTag, evVal, subtitle, stageId) {
    const continueBanner = document.getElementById('r4-continue-banner');
    if (!continueBanner) return;

    continueBanner.innerHTML = `
      <div class="r4-continue-header">${title}</div>
      <div class="r4-continue-evidence-box">
        <span class="r4-continue-ev-tag">${evTag}</span>
        <div class="r4-continue-ev-val">${evVal}</div>
      </div>
      <p style="font-size:0.9rem; color:var(--r4-text-secondary); margin-bottom:1.25rem;">
        ${subtitle}
      </p>
      ${stageId < 6 ? `
        <button type="button" id="r4-btn-continue-stage" class="r4-btn r4-btn-primary r4-btn-lg r4-btn-glow">
          CONTINUE INVESTIGATION &rarr;
        </button>
      ` : `
        <div style="font-family:var(--r4-font-mono); font-size:0.85rem; color:var(--r4-success); font-weight:700;">
          FINALIZING CASE REPORT...
        </div>
      `}
    `;

    continueBanner.style.display = 'block';

    const nextBtn = document.getElementById('r4-btn-continue-stage');
    if (nextBtn) {
      nextBtn.addEventListener('click', () => {
        state.currentChallengeId = stageId + 1;
        saveState();
        renderActiveChallenge();
        updateHUD();
        window.scrollTo({ top: 0, behavior: 'smooth' });
      });
    }
  }

  function unlockEvidence(evidenceId) {
    if (!state.evidenceUnlocked.includes(evidenceId)) {
      state.evidenceUnlocked.push(evidenceId);
      updateEvidenceDrawer();
    }
  }

  function showInlineFeedback(type, message) {
    const feedbackArea = document.getElementById('r4-game-feedback');
    if (!feedbackArea) return;

    feedbackArea.innerHTML = `
      <div class="r4-feedback-banner ${type === 'success' ? 'r4-feedback-success' : 'r4-feedback-error'}">
        <span>${message}</span>
      </div>
    `;
  }

  // --------------------------------------------------------------------------
  // 13. HINT SYSTEM (Progressive Subtle Hints)
  // --------------------------------------------------------------------------
  let pendingHintChallengeId = null;

  function openHintModal(chalId) {
    if (state.status !== 'active') return;
    pendingHintChallengeId = chalId;
    const modalEl = document.getElementById('r4-hint-modal');
    if (modalEl) modalEl.removeAttribute('hidden');
  }

  function closeHintModal() {
    pendingHintChallengeId = null;
    const modalEl = document.getElementById('r4-hint-modal');
    if (modalEl) modalEl.setAttribute('hidden', '');
  }

  function confirmUseHint() {
    if (!pendingHintChallengeId || state.status !== 'active') return;

    state.hintsUsed += 1;
    const currentLvl = state.hintLevel[pendingHintChallengeId] || 0;
    state.hintLevel[pendingHintChallengeId] = currentLvl + 1;
    state.score = Math.max(0, state.score - CONFIG.PENALTY_HINT);
    saveState();

    closeHintModal();
    updateHUD();
    renderActiveChallenge();
  }

  // --------------------------------------------------------------------------
  // 14. CASE DOSSIER MODAL (Review Briefing during Investigation)
  // --------------------------------------------------------------------------
  function openDossierModal() {
    const modalEl = document.getElementById('r4-dossier-modal');
    if (modalEl) modalEl.removeAttribute('hidden');
  }

  function closeDossierModal() {
    const modalEl = document.getElementById('r4-dossier-modal');
    if (modalEl) modalEl.setAttribute('hidden', '');
  }

  // --------------------------------------------------------------------------
  // 15. VICTORY FLOW
  // --------------------------------------------------------------------------
  function triggerVictoryFlow() {
    if (timerInterval) clearInterval(timerInterval);

    const elapsedSeconds = state.startTime && state.completionTime ? 
      Math.floor((state.completionTime - state.startTime) / 1000) : 
      (CONFIG.TOTAL_TIME_SECONDS - getRemainingSeconds());

    const mins = Math.floor(elapsedSeconds / 60);
    const secs = elapsedSeconds % 60;
    const timeTakenFormatted = `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;

    const scoreEl = document.getElementById('r4-complete-score');
    const timeEl = document.getElementById('r4-complete-time');
    const chalEl = document.getElementById('r4-complete-challenges');
    const hintsEl = document.getElementById('r4-complete-hints');

    if (scoreEl) scoreEl.textContent = `${state.score} PTS`;
    if (timeEl) timeEl.textContent = timeTakenFormatted;
    if (chalEl) chalEl.textContent = `6 / 6`;
    if (hintsEl) hintsEl.textContent = state.hintsUsed.toString();

    setScreen('COMPLETED');
  }

  // --------------------------------------------------------------------------
  // 16. EVENT LISTENERS INITIALIZATION
  // --------------------------------------------------------------------------
  function setupEventListeners() {
    // Briefing Tabs & Navigation
    document.querySelectorAll('.r4-briefing-tab').forEach(tab => {
      tab.addEventListener('click', () => {
        const step = parseInt(tab.getAttribute('data-briefing-step'), 10);
        setBriefingStep(step);
      });
    });

    const nextBriefingBtn = document.getElementById('r4-btn-next-briefing');
    if (nextBriefingBtn) {
      nextBriefingBtn.addEventListener('click', () => {
        if (state.briefingStep < 5) {
          setBriefingStep(state.briefingStep + 1);
        }
      });
    }

    const prevBriefingBtn = document.getElementById('r4-btn-prev-briefing');
    if (prevBriefingBtn) {
      prevBriefingBtn.addEventListener('click', () => {
        if (state.briefingStep > 1) {
          setBriefingStep(state.briefingStep - 1);
        }
      });
    }

    // Begin Stage 01 Button
    const beginStageBtn = document.getElementById('r4-btn-begin-stage01');
    if (beginStageBtn) {
      beginStageBtn.addEventListener('click', () => {
        if (state.status === 'completed') {
          triggerVictoryFlow();
          return;
        }
        if (state.status === 'time_up') {
          handleTimeUp();
          return;
        }

        state.status = 'active';
        startTimer();
        saveState();
        setScreen('PLAYING');
        updateHUD();
        renderActiveChallenge();
      });
    }

    // Case Dossier Modal
    const openDossierBtn = document.getElementById('r4-btn-open-dossier');
    const closeDossierBtn = document.getElementById('r4-btn-close-dossier');
    const resumeDossierBtn = document.getElementById('r4-btn-dossier-resume');
    const dossierBackdrop = document.getElementById('r4-dossier-backdrop');

    if (openDossierBtn) openDossierBtn.addEventListener('click', openDossierModal);
    if (closeDossierBtn) closeDossierBtn.addEventListener('click', closeDossierModal);
    if (resumeDossierBtn) resumeDossierBtn.addEventListener('click', closeDossierModal);
    if (dossierBackdrop) dossierBackdrop.addEventListener('click', closeDossierModal);

    // Evidence Locker Drawer Toggle
    const evidenceToggleBtn = document.getElementById('r4-btn-toggle-evidence');
    const closeEvidenceBtn = document.getElementById('r4-btn-close-evidence');
    if (evidenceToggleBtn) evidenceToggleBtn.addEventListener('click', toggleEvidenceDrawer);
    if (closeEvidenceBtn) closeEvidenceBtn.addEventListener('click', toggleEvidenceDrawer);

    // Hint Modal Confirm / Cancel
    const confirmHintBtn = document.getElementById('r4-btn-confirm-hint');
    const cancelHintBtn = document.getElementById('r4-btn-cancel-hint');
    const hintBackdrop = document.getElementById('r4-hint-backdrop');

    if (confirmHintBtn) confirmHintBtn.addEventListener('click', confirmUseHint);
    if (cancelHintBtn) cancelHintBtn.addEventListener('click', closeHintModal);
    if (hintBackdrop) hintBackdrop.addEventListener('click', closeHintModal);

    // Escape Key Handling
    window.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') {
        closeHintModal();
        closeDossierModal();
        if (state.evidenceDrawerOpen) toggleEvidenceDrawer();
      }
    });
  }

  // --------------------------------------------------------------------------
  // 17. INITIALIZATION WITH ATTEMPT RESTORATION
  // --------------------------------------------------------------------------
  function init() {
    BackgroundAnimation.init();
    setupEventListeners();

    loadState();

    // 1. If team has already completed permanently
    if (state.status === 'completed') {
      triggerVictoryFlow();
      return;
    }

    // 2. If team ran out of time
    if (state.status === 'time_up') {
      handleTimeUp();
      return;
    }

    // 3. If attempt is active
    if (state.status === 'active') {
      const remainingSeconds = getRemainingSeconds();
      if (remainingSeconds <= 0) {
        handleTimeUp();
      } else {
        setScreen('PLAYING');
        startTimer();
        updateHUD();
        renderActiveChallenge();
      }
      return;
    }

    // 4. Default: Briefing screen
    state.status = 'not_started';
    setScreen('BRIEFING');
    setBriefingStep(1);
  }

  return {
    init,
    adminReset,
    submitCurrentChallenge,
    getState: () => ({ ...state })
  };
})();

// Auto-run on DOM ready
document.addEventListener('DOMContentLoaded', () => {
  Round4CrypticQuest.init();
});
