(() => {
  'use strict';

  const RING_CIRCUMFERENCE = 603.19;
  const STORAGE_KEY = 'tomato-timer-state-v1';

  const MODES = {
    focus: { label: '집중 시간', defaultMinutes: 25 },
    short: { label: '짧은 휴식', defaultMinutes: 5 },
    long: { label: '긴 휴식', defaultMinutes: 15 },
  };

  const $ = (id) => document.getElementById(id);
  const app = document.querySelector('.app');
  const timeDisplay = $('timeDisplay');
  const modeLabel = $('modeLabel');
  const taskDisplay = $('taskDisplay');
  const ringFg = $('ringFg');
  const startPauseBtn = $('startPauseBtn');
  const resetBtn = $('resetBtn');
  const skipBtn = $('skipBtn');
  const cycleDots = [...document.querySelectorAll('#cycleDots .dot')];
  const cycleText = $('cycleText');
  const todayCount = $('todayCount');
  const todayMinutes = $('todayMinutes');
  const todayCycles = $('todayCycles');
  const taskInput = $('taskInput');
  const focusRange = $('focusRange');
  const shortRange = $('shortRange');
  const longRange = $('longRange');
  const focusValue = $('focusValue');
  const shortValue = $('shortValue');
  const longValue = $('longValue');
  const autoStartToggle = $('autoStartToggle');
  const soundToggle = $('soundToggle');

  const todayKey = () => new Date().toISOString().slice(0, 10);

  const defaultState = () => ({
    durations: { focus: 25, short: 5, long: 15 },
    autoStart: false,
    sound: true,
    task: '',
    today: { date: todayKey(), completed: 0, focusMinutes: 0, cycles: 0 },
  });

  function loadState() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return defaultState();
      const parsed = JSON.parse(raw);
      const state = defaultState();
      if (parsed.durations) {
        state.durations.focus = clampInt(parsed.durations.focus, 5, 60, 25);
        state.durations.short = clampInt(parsed.durations.short, 1, 30, 5);
        state.durations.long = clampInt(parsed.durations.long, 5, 60, 15);
      }
      state.autoStart = Boolean(parsed.autoStart);
      state.sound = parsed.sound !== false;
      state.task = typeof parsed.task === 'string' ? parsed.task.slice(0, 120) : '';
      if (parsed.today && parsed.today.date === todayKey()) {
        state.today = {
          date: todayKey(),
          completed: clampInt(parsed.today.completed, 0, 1000, 0),
          focusMinutes: clampInt(parsed.today.focusMinutes, 0, 100000, 0),
          cycles: clampInt(parsed.today.cycles, 0, 1000, 0),
        };
      }
      return state;
    } catch {
      return defaultState();
    }
  }

  function clampInt(value, min, max, fallback) {
    const n = Number.parseInt(value, 10);
    if (Number.isNaN(n)) return fallback;
    return Math.min(max, Math.max(min, n));
  }

  const state = loadState();
  let mode = 'focus';
  let remainingSeconds = state.durations.focus * 60;
  let totalSeconds = remainingSeconds;
  let running = false;
  let intervalId = null;
  let completedInCycle = 0;

  function saveState() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
      // Storage may be unavailable; the timer still works in memory.
    }
  }

  function formatTime(seconds) {
    const m = Math.floor(seconds / 60);
    const s = seconds % 60;
    return String(m).padStart(2, '0') + ':' + String(s).padStart(2, '0');
  }

  function render() {
    timeDisplay.textContent = formatTime(remainingSeconds);
    modeLabel.textContent = MODES[mode].label;
    app.dataset.mode = mode;
    document.querySelectorAll('.mode-btn').forEach((btn) => {
      btn.classList.toggle('is-active', btn.dataset.mode === mode);
    });
    const progress = totalSeconds === 0 ? 0 : remainingSeconds / totalSeconds;
    ringFg.style.strokeDashoffset = String(RING_CIRCUMFERENCE * (1 - progress));
    startPauseBtn.textContent = running ? '일시정지' : '시작';
    taskDisplay.textContent = state.task.trim() || '지금 할 일을 입력해 보세요';
    todayCount.textContent = String(state.today.completed);
    todayMinutes.textContent = state.today.focusMinutes + '분';
    todayCycles.textContent = String(state.today.cycles);
    cycleDots.forEach((dot, index) => {
      dot.classList.toggle('is-done', index < completedInCycle);
      dot.classList.toggle('is-current', index === completedInCycle && mode === 'focus');
    });
    cycleText.textContent =
      mode === 'focus'
        ? completedInCycle + 1 + '번째 토마토를 시작해요'
        : MODES[mode].label + ' 중이에요. 푹 쉬세요.';
    focusValue.textContent = state.durations.focus + '분';
    shortValue.textContent = state.durations.short + '분';
    longValue.textContent = state.durations.long + '분';
    if (window.tomatoTimer) {
      window.tomatoTimer.setWindowTitle(formatTime(remainingSeconds) + ' · ' + MODES[mode].label + ' · Tomato Timer');
    }
  }

  function setMode(nextMode, { resetTimer = true } = {}) {
    mode = nextMode;
    if (resetTimer) {
      totalSeconds = state.durations[nextMode] * 60;
      remainingSeconds = totalSeconds;
    }
    render();
  }

  function playCompletionSound() {
    if (!state.sound) return;
    try {
      const AudioContextClass = window.AudioContext || window.webkitAudioContext;
      if (!AudioContextClass) return;
      const ctx = new AudioContextClass();
      [0, 0.35, 0.7].forEach((delay, i) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = 'sine';
        osc.frequency.value = i === 2 ? 1046 : 880;
        gain.gain.setValueAtTime(0.0001, ctx.currentTime + delay);
        gain.gain.exponentialRampToValueAtTime(0.25, ctx.currentTime + delay + 0.03);
        gain.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + delay + 0.3);
        osc.connect(gain).connect(ctx.destination);
        osc.start(ctx.currentTime + delay);
        osc.stop(ctx.currentTime + delay + 0.32);
      });
    } catch {
      // Sound is optional; ignore audio failures.
    }
  }

  function nextModeAfterCompletion() {
    if (mode !== 'focus') {
      return 'focus';
    }
    completedInCycle += 1;
    state.today.completed += 1;
    state.today.focusMinutes += state.durations.focus;
    if (completedInCycle >= 4) {
      completedInCycle = 0;
      state.today.cycles += 1;
      saveState();
      return 'long';
    }
    saveState();
    return 'short';
  }

  function completeSession() {
    stopTimer();
    playCompletionSound();
    const next = nextModeAfterCompletion();
    setMode(next);
    if (state.autoStart) {
      startTimer();
    }
  }

  function tick() {
    if (remainingSeconds <= 0) {
      completeSession();
      return;
    }
    remainingSeconds -= 1;
    if (remainingSeconds <= 0) {
      render();
      completeSession();
      return;
    }
    render();
  }

  function startTimer() {
    if (running) return;
    running = true;
    intervalId = window.setInterval(tick, 1000);
    render();
  }

  function stopTimer() {
    running = false;
    if (intervalId !== null) {
      window.clearInterval(intervalId);
      intervalId = null;
    }
    render();
  }

  function toggleTimer() {
    if (running) stopTimer();
    else startTimer();
  }

  function resetTimer() {
    stopTimer();
    totalSeconds = state.durations[mode] * 60;
    remainingSeconds = totalSeconds;
    render();
  }

  function skipSession() {
    stopTimer();
    if (mode === 'focus') {
      setMode(completedInCycle >= 3 ? 'long' : 'short');
      if (mode === 'long') completedInCycle = 0;
    } else {
      setMode('focus');
    }
    if (state.autoStart) startTimer();
  }

  // Controls
  startPauseBtn.addEventListener('click', toggleTimer);
  resetBtn.addEventListener('click', resetTimer);
  skipBtn.addEventListener('click', skipSession);
  document.querySelectorAll('.mode-btn').forEach((btn) => {
    btn.addEventListener('click', () => {
      stopTimer();
      setMode(btn.dataset.mode);
    });
  });

  // Settings
  function bindDuration(range, key) {
    range.addEventListener('input', () => {
      state.durations[key] = Number.parseInt(range.value, 10);
      saveState();
      if (mode === key && !running) {
        totalSeconds = state.durations[key] * 60;
        remainingSeconds = totalSeconds;
      }
      render();
    });
  }
  bindDuration(focusRange, 'focus');
  bindDuration(shortRange, 'short');
  bindDuration(longRange, 'long');

  autoStartToggle.addEventListener('change', () => {
    state.autoStart = autoStartToggle.checked;
    saveState();
  });
  soundToggle.addEventListener('change', () => {
    state.sound = soundToggle.checked;
    saveState();
  });
  taskInput.addEventListener('input', () => {
    state.task = taskInput.value;
    saveState();
    render();
  });

  // Initialise UI from stored state.
  focusRange.value = String(state.durations.focus);
  shortRange.value = String(state.durations.short);
  longRange.value = String(state.durations.long);
  autoStartToggle.checked = state.autoStart;
  soundToggle.checked = state.sound;
  taskInput.value = state.task;
  render();
})();
