import './style.css';
import confetti from 'canvas-confetti';

// --- Default Configuration ---
const DEFAULT_NAMES = [
  "Neon Pulse",
  "Cyber Drift",
  "Stellar Wave",
  "Quantum Glow",
  "Solar Flare",
  "Cosmic Spin",
  "Astro Helix",
  "Orbit Sync"
];

const DEFAULT_TRUTHS = [
  "What is the most embarrassing thing you've ever done?",
  "What is your biggest fear in life?",
  "Have you ever lied to get out of a date or commitment?",
  "What is a secret you've never told anyone here?",
  "What is your worst habit?",
  "Who was your first crush?",
  "What is the most childish thing you still regularly do?",
  "If you could trade lives with someone in this room, who would it be?",
  "What is the biggest lie you've ever told your parents?",
  "What is the most useless item you've ever purchased?"
];

const DEFAULT_DARES = [
  "Do your best impression of someone in this room until someone guesses who it is.",
  "Sing the chorus of your favorite song right now.",
  "Let the group look through your phone photo gallery for 30 seconds.",
  "Do 15 push-ups right now.",
  "Speak in a foreign accent for the next three rounds.",
  "Try to touch your nose with your tongue.",
  "Perform a funny dance for 30 seconds.",
  "Text a random contact on your phone saying 'I know what you did last summer'.",
  "Eat a spoonful of a condiment of the group's choosing.",
  "Show the group the last text message you received on your phone."
];

// --- State Variables ---
let names = [];            // All names entered
let remainingNames = [];   // Names left to choose (Who's Left mode)
let eliminatedNames = [];  // Names already chosen in current round
let truths = [];           // Truth questions list
let dares = [];            // Dare tasks list
let currentMode = 'all';   // 'all' | 'left'
let currentTab = 'names';   // 'names' | 'truths' | 'dares'
let isSpinning = false;
let arrowAngle = 0;        // Current rotation angle of the arrow in degrees
let lastWinner = null;

// --- DOM Elements ---
// Mode switcher
const modeAllBtn = document.getElementById('mode-all-btn');
const modeLeftBtn = document.getElementById('mode-left-btn');

// Sidebar Tabs
const tabNamesBtn = document.getElementById('tab-names-btn');
const tabTruthsBtn = document.getElementById('tab-truths-btn');
const tabDaresBtn = document.getElementById('tab-dares-btn');

// Sidebar Panels
const namesPanel = document.getElementById('names-panel');
const truthsPanel = document.getElementById('truths-panel');
const daresPanel = document.getElementById('dares-panel');

// Names Form & Lists
const addNameForm = document.getElementById('add-name-form');
const nameInput = document.getElementById('name-input');
const shuffleBtn = document.getElementById('shuffle-btn');
const clearBtn = document.getElementById('clear-btn');
const activeListTitle = document.getElementById('active-list-title');
const activeCountBadge = document.getElementById('active-count');
const namesListContainer = document.getElementById('names-list');
const whosLeftSubpanel = document.getElementById('whos-left-subpanel');
const eliminatedCountBadge = document.getElementById('eliminated-count');
const eliminatedListContainer = document.getElementById('eliminated-list');
const resetRoundBtn = document.getElementById('reset-round-btn');

// Truths Form & Lists
const addTruthForm = document.getElementById('add-truth-form');
const truthInput = document.getElementById('truth-input');
const resetTruthsBtn = document.getElementById('reset-truths-btn');
const clearTruthsBtn = document.getElementById('clear-truths-btn');
const truthsCountBadge = document.getElementById('truths-count');
const truthsListContainer = document.getElementById('truths-list');

// Dares Form & Lists
const addDareForm = document.getElementById('add-dare-form');
const dareInput = document.getElementById('dare-input');
const resetDaresBtn = document.getElementById('reset-dares-btn');
const clearDaresBtn = document.getElementById('clear-dares-btn');
const daresCountBadge = document.getElementById('dares-count');
const daresListContainer = document.getElementById('dares-list');

// Spinner Elements
const wheelContainer = document.getElementById('wheel-container');
const wheelSectorsGroup = document.getElementById('wheel-sectors-group');
const wheelLabelsContainer = document.getElementById('wheel-labels');
const arrowContainer = document.getElementById('arrow-container');
const arrowSvg = document.getElementById('arrow-svg');
const spinBtn = document.getElementById('spin-btn');

// Modal Elements
const winnerModal = document.getElementById('winner-modal');
const winnerNameSpan = document.getElementById('winner-name');
const modalChoicesSection = document.getElementById('modal-choices-section');
const modalRevealSection = document.getElementById('modal-reveal-section');
const modalTruthBtn = document.getElementById('modal-truth-btn');
const modalDareBtn = document.getElementById('modal-dare-btn');
const challengeCard = document.getElementById('challenge-card');
const challengeType = document.getElementById('challenge-type');
const challengeText = document.getElementById('challenge-text');
const modalModeInfo = document.getElementById('modal-mode-info');
const modalSpinAgainBtn = document.getElementById('modal-spin-again-btn');
const modalCloseBtn = document.getElementById('modal-close-btn');

// --- Helper Functions ---

/** Escape HTML entities to prevent XSS from user input */
function escapeHtml(str) {
  const div = document.createElement('div');
  div.textContent = str;
  return div.innerHTML;
}

const GRADIENT_KEYS = ['cyan', 'magenta', 'purple', 'green'];
const BORDER_NEON_COLORS = [
  'var(--neon-blue)',
  'var(--neon-pink)',
  'var(--neon-purple)',
  'var(--neon-green)'
];

function getWedgeColor(index, total) {
  const key = GRADIENT_KEYS[index % GRADIENT_KEYS.length];
  return `url(#grad-${key})`;
}

function getWedgeStrokeColor(index, total) {
  return BORDER_NEON_COLORS[index % BORDER_NEON_COLORS.length];
}

function polarToCartesian(centerX, centerY, radius, angleInDegrees) {
  const angleInRadians = (angleInDegrees) * Math.PI / 180.0;
  return {
    x: centerX + (radius * Math.cos(angleInRadians)),
    y: centerY + (radius * Math.sin(angleInRadians))
  };
}

function describeArc(x, y, radius, startAngle, endAngle) {
  const start = polarToCartesian(x, y, radius, endAngle);
  const end = polarToCartesian(x, y, radius, startAngle);
  const arcSweep = endAngle - startAngle <= 180 ? "0" : "1";
  
  return [
    "M", x, y,
    "L", start.x, start.y,
    "A", radius, radius, 0, arcSweep, 0, end.x, end.y,
    "Z"
  ].join(" ");
}

// Local Storage Syncing
function saveToLocalStorage() {
  localStorage.setItem('neon-spinner-names', JSON.stringify(names));
  localStorage.setItem('neon-spinner-truths', JSON.stringify(truths));
  localStorage.setItem('neon-spinner-dares', JSON.stringify(dares));
}

function loadFromLocalStorage() {
  const storedNames = localStorage.getItem('neon-spinner-names');
  const storedTruths = localStorage.getItem('neon-spinner-truths');
  const storedDares = localStorage.getItem('neon-spinner-dares');

  // Names loading
  if (storedNames) {
    try { names = JSON.parse(storedNames); } catch (e) { names = [...DEFAULT_NAMES]; }
  } else {
    names = [...DEFAULT_NAMES];
  }
  remainingNames = [...names];
  eliminatedNames = [];

  // Truths loading
  if (storedTruths) {
    try { truths = JSON.parse(storedTruths); } catch (e) { truths = [...DEFAULT_TRUTHS]; }
  } else {
    truths = [...DEFAULT_TRUTHS];
  }

  // Dares loading
  if (storedDares) {
    try { dares = JSON.parse(storedDares); } catch (e) { dares = [...DEFAULT_DARES]; }
  } else {
    dares = [...DEFAULT_DARES];
  }
}

function getActiveNames() {
  return currentMode === 'all' ? names : remainingNames;
}

// --- Render Operations ---

// Render active sidebar panel layout
function renderTabs() {
  // Reset tab button highlight states
  tabNamesBtn.classList.remove('active');
  tabTruthsBtn.classList.remove('active');
  tabDaresBtn.classList.remove('active');

  // Hide all panels
  namesPanel.classList.add('hidden-panel');
  truthsPanel.classList.add('hidden-panel');
  daresPanel.classList.add('hidden-panel');

  if (currentTab === 'names') {
    tabNamesBtn.classList.add('active');
    namesPanel.classList.remove('hidden-panel');
  } else if (currentTab === 'truths') {
    tabTruthsBtn.classList.add('active');
    truthsPanel.classList.remove('hidden-panel');
  } else if (currentTab === 'dares') {
    tabDaresBtn.classList.add('active');
    daresPanel.classList.remove('hidden-panel');
  }
}

// Render dynamic lists inside panels
function renderLists() {
  const activeNames = getActiveNames();

  // 1. Render names list
  if (currentMode === 'all') {
    activeListTitle.textContent = "Active Players";
    activeCountBadge.textContent = names.length;
    whosLeftSubpanel.classList.add('hidden-fade');
  } else {
    activeListTitle.textContent = "Remaining";
    activeCountBadge.textContent = remainingNames.length;
    whosLeftSubpanel.classList.remove('hidden-fade');
    eliminatedCountBadge.textContent = eliminatedNames.length;
    
    eliminatedListContainer.innerHTML = '';
    if (eliminatedNames.length === 0) {
      eliminatedListContainer.innerHTML = '<div class="empty-text" style="font-size: 0.75rem; color: var(--text-muted); padding: 0.5rem 0;">None yet</div>';
    } else {
      eliminatedNames.forEach(name => {
        const badge = document.createElement('span');
        badge.className = 'eliminated-badge';
        badge.textContent = name;
        eliminatedListContainer.appendChild(badge);
      });
    }
  }

  namesListContainer.innerHTML = '';
  if (names.length === 0) {
    namesListContainer.innerHTML = '<div class="empty-text" style="text-align: center; color: var(--text-muted); padding: 2rem 0; font-size: 0.85rem;">No players yet. Add someone above!</div>';
  } else if (currentMode === 'left' && remainingNames.length === 0) {
    namesListContainer.innerHTML = '<div class="empty-text" style="text-align: center; color: var(--neon-pink); padding: 2rem 0; font-size: 0.85rem; font-weight: 600;">Everyone picked! Reset the round.</div>';
  } else {
    const listToRender = currentMode === 'all' ? names : remainingNames;
    listToRender.forEach((name, index) => {
      const item = document.createElement('div');
      item.className = 'name-item';
      item.style.animationDelay = `${index * 0.03}s`;
      item.innerHTML = `
        <span class="name-text">${escapeHtml(name)}</span>
        <button class="remove-name-btn" data-index="${index}" aria-label="Remove Name">
          <svg viewBox="0 0 24 24" width="16" height="16" stroke="currentColor" stroke-width="2" fill="none" stroke-linecap="round" stroke-linejoin="round"><line x1="18" y1="6" x2="6" y2="18"></line><line x1="6" y1="6" x2="18" y2="18"></line></svg>
        </button>
      `;
      namesListContainer.appendChild(item);
    });
  }

  // 2. Render truths list
  truthsCountBadge.textContent = truths.length;
  truthsListContainer.innerHTML = '';
  if (truths.length === 0) {
    truthsListContainer.innerHTML = '<div class="empty-text" style="text-align: center; color: var(--text-muted); padding: 2rem 0; font-size: 0.85rem;">No Truth questions yet.</div>';
  } else {
    truths.forEach((truth, index) => {
      const item = document.createElement('div');
      item.className = 'name-item';
      item.style.animationDelay = `${index * 0.03}s`;
      item.innerHTML = `
        <span class="name-text">${escapeHtml(truth)}</span>
        <button class="remove-truth-btn" data-index="${index}" aria-label="Remove Truth">
          <svg viewBox="0 0 24 24" width="16" height="16" stroke="currentColor" stroke-width="2" fill="none" stroke-linecap="round" stroke-linejoin="round"><line x1="18" y1="6" x2="6" y2="18"></line><line x1="6" y1="6" x2="18" y2="18"></line></svg>
        </button>
      `;
      truthsListContainer.appendChild(item);
    });
  }

  // 3. Render dares list
  daresCountBadge.textContent = dares.length;
  daresListContainer.innerHTML = '';
  if (dares.length === 0) {
    daresListContainer.innerHTML = '<div class="empty-text" style="text-align: center; color: var(--text-muted); padding: 2rem 0; font-size: 0.85rem;">No Dare tasks yet.</div>';
  } else {
    dares.forEach((dare, index) => {
      const item = document.createElement('div');
      item.className = 'name-item';
      item.style.animationDelay = `${index * 0.03}s`;
      item.innerHTML = `
        <span class="name-text">${escapeHtml(dare)}</span>
        <button class="remove-dare-btn" data-index="${index}" aria-label="Remove Dare">
          <svg viewBox="0 0 24 24" width="16" height="16" stroke="currentColor" stroke-width="2" fill="none" stroke-linecap="round" stroke-linejoin="round"><line x1="18" y1="6" x2="6" y2="18"></line><line x1="6" y1="6" x2="18" y2="18"></line></svg>
        </button>
      `;
      daresListContainer.appendChild(item);
    });
  }

  // Disable controls if spinning
  shuffleBtn.disabled = activeNames.length <= 1 || isSpinning;
  clearBtn.disabled = names.length === 0 || isSpinning;
  resetRoundBtn.disabled = eliminatedNames.length === 0 || isSpinning;

  resetTruthsBtn.disabled = isSpinning;
  clearTruthsBtn.disabled = truths.length === 0 || isSpinning;

  resetDaresBtn.disabled = isSpinning;
  clearDaresBtn.disabled = dares.length === 0 || isSpinning;
}

// Render dynamic visual wheel
function renderWheel() {
  wheelSectorsGroup.innerHTML = '';
  wheelLabelsContainer.innerHTML = '';
  
  const existingPrompt = wheelContainer.querySelector('.empty-wheel-prompt');
  if (existingPrompt) existingPrompt.remove();

  const activeNames = getActiveNames();
  const N = activeNames.length;

  if (N === 0) {
    const prompt = document.createElement('div');
    prompt.className = 'empty-wheel-prompt';
    prompt.innerHTML = `
      <span>Empty Spinner</span>
      Add player names in the sidebar to configure the wheel!
    `;
    wheelContainer.appendChild(prompt);
    spinBtn.disabled = true;
    arrowContainer.classList.add('hidden-panel');
    return;
  }

  spinBtn.disabled = isSpinning;
  arrowContainer.classList.remove('hidden-panel');

  // Single name edgecase
  if (N === 1) {
    const circle = document.createElementNS('http://www.w3.org/2000/svg', 'circle');
    circle.setAttribute('cx', '250');
    circle.setAttribute('cy', '250');
    circle.setAttribute('r', '246');
    circle.setAttribute('fill', 'rgba(0, 240, 255, 0.15)');
    circle.setAttribute('stroke', 'rgba(0, 240, 255, 0.4)');
    circle.setAttribute('stroke-width', '2');
    wheelSectorsGroup.appendChild(circle);

    const wrapper = document.createElement('div');
    wrapper.className = 'wheel-label-wrapper';
    wrapper.style.transform = 'rotate(-90deg)';

    const label = document.createElement('div');
    label.className = 'wheel-label';
    label.textContent = activeNames[0];
    wrapper.appendChild(label);
    wheelLabelsContainer.appendChild(wrapper);
    return;
  }

  // Draw Wedges & Labels
  const sectorAngle = 360 / N;
  for (let i = 0; i < N; i++) {
    const midAngle = i * sectorAngle - 90;
    const startAngle = midAngle - (sectorAngle / 2);
    const endAngle = midAngle + (sectorAngle / 2);

    const wedgePath = describeArc(250, 250, 246, startAngle, endAngle);
    
    const path = document.createElementNS('http://www.w3.org/2000/svg', 'path');
    path.setAttribute('d', wedgePath);
    path.setAttribute('fill', getWedgeColor(i, N));
    path.setAttribute('stroke', getWedgeStrokeColor(i, N));
    path.setAttribute('stroke-width', '1.5');
    path.className.baseVal = 'wheel-sector';
    path.setAttribute('id', `sector-${i}`);
    wheelSectorsGroup.appendChild(path);

    const wrapper = document.createElement('div');
    wrapper.className = 'wheel-label-wrapper';
    wrapper.style.transform = `rotate(${midAngle}deg)`;

    const label = document.createElement('div');
    label.className = 'wheel-label';
    label.setAttribute('id', `label-${i}`);
    label.textContent = activeNames[i];

    const normalizedAngle = (midAngle % 360 + 360) % 360;
    if (normalizedAngle > 90 && normalizedAngle < 270) {
      label.style.transform = 'translate(-35px, -50%) rotate(180deg)';
      label.style.transformOrigin = 'center center';
    }

    wrapper.appendChild(label);
    wheelLabelsContainer.appendChild(wrapper);
  }
}

function updateActiveTick(index) {
  const labels = document.querySelectorAll('.wheel-label');
  const sectors = document.querySelectorAll('.wheel-sector');
  
  labels.forEach((label, i) => {
    if (i === index) {
      label.classList.add('active-tick');
    } else {
      label.classList.remove('active-tick');
    }
  });

  sectors.forEach((sector, i) => {
    if (i === index) {
      const key = GRADIENT_KEYS[i % GRADIENT_KEYS.length];
      sector.setAttribute('fill', `url(#grad-${key}-active)`);
      sector.setAttribute('stroke-width', '2.8');
    } else {
      sector.setAttribute('fill', getWedgeColor(i, sectors.length));
      sector.setAttribute('stroke-width', '1.5');
    }
  });
}

function clearAllHighlights() {
  document.querySelectorAll('.wheel-label').forEach(lbl => {
    lbl.classList.remove('active-tick');
    lbl.classList.remove('winner-glow-effect');
  });
  const sectors = document.querySelectorAll('.wheel-sector');
  sectors.forEach((sector, i) => {
    sector.setAttribute('fill', getWedgeColor(i, sectors.length));
    sector.setAttribute('stroke-width', '1.5');
  });
}

// --- Spinning Physics ---
function spinWheel() {
  const activeNames = getActiveNames();
  const N = activeNames.length;

  if (N === 0 || isSpinning) return;

  isSpinning = true;
  spinBtn.disabled = true;
  shuffleBtn.disabled = true;
  clearBtn.disabled = true;
  resetRoundBtn.disabled = true;
  resetTruthsBtn.disabled = true;
  clearTruthsBtn.disabled = true;
  resetDaresBtn.disabled = true;
  clearDaresBtn.disabled = true;

  clearAllHighlights();

  // Reset modal sections to initial state
  modalChoicesSection.classList.remove('hidden-panel');
  modalRevealSection.classList.add('hidden-panel');
  
  // Hide actions initially to force choice selection
  document.querySelector('#winner-modal .modal-actions').style.display = 'none';

  const winningIndex = Math.floor(Math.random() * N);
  lastWinner = activeNames[winningIndex];

  const sectorAngle = 360 / N;
  const winnerBaseAngle = winningIndex * sectorAngle;
  
  const maxOffset = (sectorAngle / 2) * 0.75;
  const randomOffset = (Math.random() * 2 - 1) * maxOffset;
  const desiredFinalModulo = (winnerBaseAngle + randomOffset) % 360;

  const minRotations = 5 + Math.floor(Math.random() * 3);
  const currentModulo = arrowAngle % 360;
  let diff = desiredFinalModulo - currentModulo;
  if (diff < 0) diff += 360;

  const targetAngle = arrowAngle + (minRotations * 360) + diff;
  const startAngle = arrowAngle;

  const duration = 4500;
  let startTime = null;
  let lastTickIndex = -1;

  function animate(timestamp) {
    if (!startTime) startTime = timestamp;
    const elapsed = timestamp - startTime;
    const t = Math.min(elapsed / duration, 1);

    const easeOutQuint = 1 - Math.pow(1 - t, 5);
    arrowAngle = startAngle + (targetAngle - startAngle) * easeOutQuint;
    arrowSvg.style.transform = `translate(-50%, 15px) rotate(${arrowAngle}deg)`;

    const normalizedAngle = (arrowAngle % 360 + 360) % 360;
    const currentSectorIndex = Math.round(normalizedAngle / sectorAngle) % N;

    if (currentSectorIndex !== lastTickIndex) {
      updateActiveTick(currentSectorIndex);
      lastTickIndex = currentSectorIndex;
    }

    if (t < 1) {
      requestAnimationFrame(animate);
    } else {
      isSpinning = false;
      arrowAngle = targetAngle;
      arrowSvg.style.transform = `translate(-50%, 15px) rotate(${arrowAngle}deg)`;
      
      declareWinner(winningIndex);
    }
  }

  requestAnimationFrame(animate);
}

function declareWinner(winningIndex) {
  const winnerLabel = document.getElementById(`label-${winningIndex}`);
  const winnerSector = document.getElementById(`sector-${winningIndex}`);
  
  if (winnerLabel) {
    winnerLabel.classList.remove('active-tick');
    winnerLabel.classList.add('winner-glow-effect');
  }
  if (winnerSector) {
    const key = GRADIENT_KEYS[winningIndex % GRADIENT_KEYS.length];
    winnerSector.setAttribute('fill', `url(#grad-${key}-active)`);
    winnerSector.setAttribute('stroke', getWedgeStrokeColor(winningIndex, 0));
    winnerSector.setAttribute('stroke-width', '3');
  }

  winnerNameSpan.textContent = lastWinner;
  
  if (currentMode === 'left') {
    eliminatedNames.unshift(lastWinner);
    remainingNames = remainingNames.filter(name => name !== lastWinner);
    modalModeInfo.textContent = `"${lastWinner}" has been eliminated for the next spin!`;
  } else {
    modalModeInfo.textContent = '';
  }

  triggerConfetti();

  setTimeout(() => {
    winnerModal.classList.remove('hidden-fade');
  }, 400);
}

// Reveal dynamic challenge logic
function revealChallenge(type) {
  const list = type === 'truth' ? truths : dares;
  challengeCard.className = 'challenge-card';

  if (list.length === 0) {
    challengeType.textContent = type === 'truth' ? 'TRUTH' : 'DARE';
    challengeText.textContent = `No items found! Add custom ${type}s in the sidebar database or click Reset Defaults.`;
    challengeCard.classList.add(type === 'truth' ? 'truth-theme' : 'dare-theme');
  } else {
    const randomIndex = Math.floor(Math.random() * list.length);
    const challenge = list[randomIndex];

    challengeType.textContent = type === 'truth' ? 'TRUTH' : 'DARE';
    challengeText.textContent = challenge;
    challengeCard.classList.add(type === 'truth' ? 'truth-theme' : 'dare-theme');
  }

  // Switch modal panels
  modalChoicesSection.classList.add('hidden-panel');
  modalRevealSection.classList.remove('hidden-panel');

  // Display actions now that choice is made
  document.querySelector('#winner-modal .modal-actions').style.display = 'flex';
}

function triggerConfetti() {
  const duration = 2.5 * 1000;
  const animationEnd = Date.now() + duration;
  const defaults = { startVelocity: 30, spread: 360, ticks: 60, zIndex: 1000 };

  function randomInRange(min, max) {
    return Math.random() * (max - min) + min;
  }

  const interval = setInterval(function() {
    const timeLeft = animationEnd - Date.now();
    if (timeLeft <= 0) return clearInterval(interval);

    const particleCount = 50 * (timeLeft / duration);
    confetti({ ...defaults, particleCount, origin: { x: randomInRange(0.1, 0.3), y: Math.random() - 0.2 } });
    confetti({ ...defaults, particleCount, origin: { x: randomInRange(0.7, 0.9), y: Math.random() - 0.2 } });
  }, 250);
}

function closeModal() {
  winnerModal.classList.add('hidden-fade');
  spinBtn.disabled = getActiveNames().length === 0;
  
  setTimeout(() => {
    clearAllHighlights();
    renderLists();
    renderWheel();
  }, 300);
}

// --- Event Handlers ---

// Tab Switching Listener
const tabBtns = [tabNamesBtn, tabTruthsBtn, tabDaresBtn];
tabBtns.forEach(btn => {
  btn.addEventListener('click', (e) => {
    if (isSpinning) return;
    currentTab = e.target.getAttribute('data-tab');
    renderTabs();
  });
});

// Adding name
addNameForm.addEventListener('submit', (e) => {
  e.preventDefault();
  const rawName = nameInput.value.trim();
  if (!rawName || isSpinning) return;

  names.push(rawName);
  if (currentMode === 'left') remainingNames.push(rawName);

  nameInput.value = '';
  nameInput.focus();

  saveToLocalStorage();
  renderLists();
  renderWheel();
});

// Adding Truth
addTruthForm.addEventListener('submit', (e) => {
  e.preventDefault();
  const rawTruth = truthInput.value.trim();
  if (!rawTruth || isSpinning) return;

  truths.push(rawTruth);
  truthInput.value = '';
  truthInput.focus();

  saveToLocalStorage();
  renderLists();
});

// Adding Dare
addDareForm.addEventListener('submit', (e) => {
  e.preventDefault();
  const rawDare = dareInput.value.trim();
  if (!rawDare || isSpinning) return;

  dares.push(rawDare);
  dareInput.value = '';
  dareInput.focus();

  saveToLocalStorage();
  renderLists();
});

// Deleting dynamic items (Names, Truths, Dares)
namesListContainer.addEventListener('click', (e) => {
  const removeBtn = e.target.closest('.remove-name-btn');
  if (!removeBtn || isSpinning) return;

  const idx = parseInt(removeBtn.getAttribute('data-index'), 10);
  if (currentMode === 'all') {
    names.splice(idx, 1);
    remainingNames = [...names];
    eliminatedNames = eliminatedNames.filter(name => names.includes(name));
  } else {
    const nameToRemove = remainingNames[idx];
    remainingNames.splice(idx, 1);
    names = names.filter(name => name !== nameToRemove);
  }

  saveToLocalStorage();
  renderLists();
  renderWheel();
});

truthsListContainer.addEventListener('click', (e) => {
  const removeBtn = e.target.closest('.remove-truth-btn');
  if (!removeBtn || isSpinning) return;

  const idx = parseInt(removeBtn.getAttribute('data-index'), 10);
  truths.splice(idx, 1);

  saveToLocalStorage();
  renderLists();
});

daresListContainer.addEventListener('click', (e) => {
  const removeBtn = e.target.closest('.remove-dare-btn');
  if (!removeBtn || isSpinning) return;

  const idx = parseInt(removeBtn.getAttribute('data-index'), 10);
  dares.splice(idx, 1);

  saveToLocalStorage();
  renderLists();
});

// Reset Defaults
resetTruthsBtn.addEventListener('click', () => {
  if (isSpinning) return;
  if (confirm("Restore default Truth questions? Your custom additions will be cleared.")) {
    truths = [...DEFAULT_TRUTHS];
    saveToLocalStorage();
    renderLists();
  }
});

resetDaresBtn.addEventListener('click', () => {
  if (isSpinning) return;
  if (confirm("Restore default Dare tasks? Your custom additions will be cleared.")) {
    dares = [...DEFAULT_DARES];
    saveToLocalStorage();
    renderLists();
  }
});

// Clear lists completely
clearBtn.addEventListener('click', () => {
  if (isSpinning) return;
  if (confirm("Clear all player names?")) {
    names = []; remainingNames = []; eliminatedNames = [];
    saveToLocalStorage();
    renderLists();
    renderWheel();
  }
});

clearTruthsBtn.addEventListener('click', () => {
  if (isSpinning) return;
  if (confirm("Clear all Truth questions?")) {
    truths = [];
    saveToLocalStorage();
    renderLists();
  }
});

clearDaresBtn.addEventListener('click', () => {
  if (isSpinning) return;
  if (confirm("Clear all Dare tasks?")) {
    dares = [];
    saveToLocalStorage();
    renderLists();
  }
});

// Shuffle Button
shuffleBtn.addEventListener('click', () => {
  if (isSpinning) return;
  namesListContainer.classList.add('shuffle-animation');
  setTimeout(() => namesListContainer.classList.remove('shuffle-animation'), 400);

  const arrayToShuffle = currentMode === 'all' ? names : remainingNames;
  for (let i = arrayToShuffle.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [arrayToShuffle[i], arrayToShuffle[j]] = [arrayToShuffle[j], arrayToShuffle[i]];
  }
  if (currentMode === 'all') remainingNames = [...names];

  saveToLocalStorage();
  renderLists();
  renderWheel();
});

// Mode Toggle Segment buttons
modeAllBtn.addEventListener('click', () => {
  if (currentMode === 'all' || isSpinning) return;
  currentMode = 'all';
  modeAllBtn.classList.add('active');
  modeLeftBtn.classList.remove('active');
  clearAllHighlights();
  renderLists();
  renderWheel();
});

modeLeftBtn.addEventListener('click', () => {
  if (currentMode === 'left' || isSpinning) return;
  currentMode = 'left';
  modeLeftBtn.classList.add('active');
  modeAllBtn.classList.remove('active');
  remainingNames = [...names];
  eliminatedNames = [];
  clearAllHighlights();
  renderLists();
  renderWheel();
});

// Reset Who's Left Round
resetRoundBtn.addEventListener('click', () => {
  if (isSpinning) return;
  remainingNames = [...names];
  eliminatedNames = [];
  renderLists();
  renderWheel();
});

// Winner Modal Choice Click Handlers
modalTruthBtn.addEventListener('click', () => revealChallenge('truth'));
modalDareBtn.addEventListener('click', () => revealChallenge('dare'));

// Modal Closure Handlers
spinBtn.addEventListener('click', spinWheel);
modalCloseBtn.addEventListener('click', closeModal);
modalSpinAgainBtn.addEventListener('click', () => {
  closeModal();
  setTimeout(() => spinWheel(), 400);
});

// Clicking outside content closes modal
winnerModal.addEventListener('click', (e) => {
  if (e.target === winnerModal && !isSpinning) {
    // Only allow closure if choice has already been revealed
    if (!modalRevealSection.classList.contains('hidden-panel')) {
      closeModal();
    }
  }
});

// --- Initialization ---
loadFromLocalStorage();
renderTabs();
renderLists();
renderWheel();
