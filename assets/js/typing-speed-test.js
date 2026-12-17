/**
 * TextTools Hub - Typing Speed Test & Practice
 * Runs timed (1, 3, 5 min) and untimed practice typing sessions locally in the browser.
 */

(function () {
  "use strict";

  const PASSAGES = [
    {
      id: "clear-writing",
      title: "Clear Everyday Writing (Short)",
      text: "Clear writing starts with plain words and short sentences. When you organize each idea in logical order, readers follow your point effortlessly without rereading crowded paragraphs.",
    },
    {
      id: "consistent-practice",
      title: "Steady Typing Habits (Short)",
      text: "Building faster typing speed begins with accuracy rather than rushing. Keeping a calm rhythm helps your fingers learn familiar letter patterns while reducing costly backspace corrections over time.",
    },
    {
      id: "focused-editing",
      title: "Drafting and Editing Separately (Medium)",
      text: "Many experienced writers separate drafting from revising so ideas can flow freely on the first pass. Once the complete message is on screen, trimming repeated words, fixing inconsistent spacing, and tightening long sentences becomes straightforward. Clean preparation saves time for both writers and busy readers.",
    },
    {
      id: "digital-notes",
      title: "Organizing Digital Notes (Medium)",
      text: "Plain text files remain one of the most reliable formats for everyday work. They open quickly on any device, avoid hidden formatting issues, and make checklists easy to scan. Whether you are planning an article outline, preparing study notes, or tidying exported lists, simple tools keep every workflow moving smoothly.",
    },
    {
      id: "reading-pace",
      title: "Balancing Length and Pacing (Medium)",
      text: "Knowing how long an article takes to read helps visitors decide when to start and stay engaged through the final line. Short introductions set clear expectations, descriptive headings act like signposts, and focused paragraphs give readers breathing room on desktop monitors as well as small mobile screens.",
    },
    {
      id: "remote-team-communication",
      title: "Writing Useful Status Updates (Long)",
      text: "Thoughtful written updates keep distributed teams aligned without scheduling unnecessary meetings. Start each summary with the key decision or milestone, list any open questions in plain bullet points, and close with concrete next steps. When teammates can scan an email or project note in under a minute, everyone spends less time searching through chat threads and more time moving real work forward accurately.",
    },
    {
      id: "proofreading-checklist",
      title: "A Practical Proofreading Routine (Long)",
      text: "Before publishing a guide or submitting an important essay, reading your finished draft out loud catches awkward phrasing that silent skimming often misses. Watch closely for stray double spaces, uneven heading capitalization, and sentences packed with too many clauses. Checking your final word count and estimated reading time provides a quick sanity check that your explanation feels balanced, thorough, and genuinely easy for your audience to follow.",
    },
    {
      id: "keyboard-ergonomics",
      title: "Comfortable Keyboard Rhythm (Extended)",
      text: "Comfortable posture makes longer writing sessions far less tiring across hours of study or office work. Position your screen at eye level, keep your wrists relaxed instead of pressing down hard on the desk edge, and let all fingers return gently to the home row between bursts of typing. Combined with short breaks to stretch your shoulders and rest your eyes, steady ergonomics protects long-term comfort while naturally raising both typing accuracy and sustained words per minute.",
    },
  ];

  const MODE_LABELS = {
    "60": "1-Minute Test",
    "180": "3-Minute Test",
    "300": "5-Minute Test",
    practice: "Practice Mode",
  };

  const DURATION_BADGES = {
    "60": "1 min",
    "180": "3 min",
    "300": "5 min",
    practice: "Untimed",
  };

  const FINGER_DESCRIPTIONS = {
    lp: "Left Pinky: rests on home key A and reaches `, 1, Q, Z, Tab, Caps Lock, and left Shift.",
    lr: "Left Ring Finger: rests on home key S and reaches 2, W, and X.",
    lm: "Left Middle Finger: rests on home key D and reaches 3, E, and C.",
    li: "Left Index Finger: anchors on F (feel the raised bump) and reaches 4, 5, R, T, G, V, and B.",
    ri: "Right Index Finger: anchors on J (feel the raised bump) and reaches 6, 7, Y, U, H, N, and M.",
    rm: "Right Middle Finger: rests on home key K and reaches 8, I, and comma (,).",
    rr: "Right Ring Finger: rests on home key L and reaches 9, O, and period (.).",
    rp: "Right Pinky: rests on home key ; and reaches 0, -, =, P, [, ], \\, ', /, Backspace, Enter, and right Shift.",
    th: "Both Thumbs: hover lightly above the Spacebar and tap it comfortably between words.",
  };

  /**
   * Split text into characters safely, normalizing line breaks.
   * @param {string} text
   * @returns {string[]}
   */
  function splitChars(text) {
    if (typeof text !== "string" || !text) {
      return [];
    }
    return Array.from(text.replace(/\r\n?/g, "\n"));
  }

  /**
   * Compute WPM, accuracy, and character counts using standard 5-character word rules.
   * Incorrect characters never count toward correct characters or WPM.
   * @param {string} targetText
   * @param {string} typedText
   * @param {number} elapsedMs
   * @returns {{
   *   targetLength: number,
   *   totalTyped: number,
   *   correctChars: number,
   *   incorrectChars: number,
   *   accuracy: number,
   *   wpm: number
   * }}
   */
  function calculateTypingStats(targetText, typedText, elapsedMs) {
    const targetChars = splitChars(targetText);
    const typedChars = splitChars(typedText).slice(0, targetChars.length);

    let correctChars = 0;
    let incorrectChars = 0;

    for (let i = 0; i < typedChars.length; i += 1) {
      if (typedChars[i] === targetChars[i]) {
        correctChars += 1;
      } else {
        incorrectChars += 1;
      }
    }

    const totalTyped = correctChars + incorrectChars;
    const accuracy =
      totalTyped === 0 ? 0 : Math.round((correctChars / totalTyped) * 1000) / 10;

    let wpm = 0;
    if (typeof elapsedMs === "number" && Number.isFinite(elapsedMs) && elapsedMs > 0 && correctChars > 0) {
      const elapsedMinutes = elapsedMs / 60000;
      wpm = Math.round(correctChars / 5 / elapsedMinutes);
    }

    return {
      targetLength: targetChars.length,
      totalTyped: totalTyped,
      correctChars: correctChars,
      incorrectChars: incorrectChars,
      accuracy: accuracy,
      wpm: wpm,
    };
  }

  /**
   * Format integer seconds as "M:SS".
   * @param {number} totalSeconds
   * @returns {string}
   */
  function formatDuration(totalSeconds) {
    const safeSec =
      typeof totalSeconds === "number" && Number.isFinite(totalSeconds) && totalSeconds > 0
        ? Math.floor(totalSeconds)
        : 0;
    const minutes = Math.floor(safeSec / 60);
    const seconds = safeSec % 60;
    return minutes + ":" + String(seconds).padStart(2, "0");
  }

  /**
   * Format accuracy value concisely.
   * @param {number} value
   * @returns {string}
   */
  function formatAccuracy(value) {
    if (typeof value !== "number" || !Number.isFinite(value) || value <= 0) {
      return "0%";
    }
    const rounded = Math.round(value * 10) / 10;
    return (Number.isInteger(rounded) ? String(rounded) : rounded.toFixed(1)) + "%";
  }

  /**
   * Human-readable mode title.
   * @param {string} mode
   * @returns {string}
   */
  function getModeLabel(mode) {
    return MODE_LABELS[mode] || "Typing Test";
  }

  /**
   * Short, helpful performance message based on WPM and accuracy.
   * @param {{ totalTyped: number, accuracy: number, wpm: number }} stats
   * @returns {string}
   */
  function getPerformanceFeedback(stats) {
    if (!stats || stats.totalTyped === 0) {
      return "No characters were typed yet. Click Try Again whenever you are ready to begin.";
    }
    if (stats.accuracy < 80) {
      return "Focus on accuracy first. Slow down slightly, keep your fingers anchored on the home row (A S D F and J K L ;), and aim for 90%+ accuracy before pushing speed.";
    }
    if (stats.wpm >= 70 && stats.accuracy >= 96) {
      return "Outstanding pace and precision! Your touch-typing rhythm is fast, steady, and highly accurate.";
    }
    if (stats.wpm >= 50 && stats.accuracy >= 93) {
      return "Great job! You have strong everyday speed and solid accuracy—try a longer passage or 3-minute test to build even smoother endurance.";
    }
    if (stats.wpm >= 30 && stats.accuracy >= 88) {
      return "Nice steady progress! Keep returning each finger to its home-row key (F and J anchors) after reaching for other keys, and your speed will keep climbing.";
    }
    return "Good practice run! Keep your hands relaxed, watch the screen instead of the keyboard, and let clean accuracy guide a comfortable rhythm.";
  }

  function initFingerPlacementGuide() {
    const diagram = document.getElementById("tst-keyboard-diagram");
    const tipEl = document.getElementById("tst-finger-tip");
    const resetBtn = document.getElementById("tst-finger-reset-btn");

    if (!diagram || !tipEl) {
      return;
    }

    const keys = Array.from(diagram.querySelectorAll(".kb-key[data-finger]"));
    const fingerButtons = Array.from(document.querySelectorAll(".finger-item[data-finger]"));
    const defaultTipHtml =
      "Hover, tap, or focus any key or finger below to highlight its zone. Notice the raised bumps on <strong>F</strong> and <strong>J</strong>.";
    let pinnedFinger = null;

    function applyHighlight(finger) {
      if (!finger || !FINGER_DESCRIPTIONS[finger]) {
        diagram.classList.remove("has-focus");
        keys.forEach(function (key) {
          key.classList.remove("is-highlighted");
        });
        fingerButtons.forEach(function (btn) {
          btn.classList.remove("is-active");
        });
        tipEl.innerHTML = defaultTipHtml;
        if (resetBtn) {
          resetBtn.hidden = true;
        }
        return;
      }

      diagram.classList.add("has-focus");
      keys.forEach(function (key) {
        key.classList.toggle("is-highlighted", key.dataset.finger === finger);
      });
      fingerButtons.forEach(function (btn) {
        btn.classList.toggle("is-active", btn.dataset.finger === finger);
      });
      tipEl.textContent = FINGER_DESCRIPTIONS[finger];
      if (resetBtn) {
        resetBtn.hidden = pinnedFinger === null;
      }
    }

    keys.forEach(function (key) {
      key.addEventListener("mouseenter", function () {
        if (!pinnedFinger) {
          applyHighlight(key.dataset.finger);
        }
      });
      key.addEventListener("mouseleave", function () {
        if (!pinnedFinger) {
          applyHighlight(null);
        }
      });
      key.addEventListener("focus", function () {
        if (!pinnedFinger) {
          applyHighlight(key.dataset.finger);
        }
      });
      key.addEventListener("blur", function () {
        if (!pinnedFinger) {
          applyHighlight(null);
        }
      });
      key.addEventListener("click", function () {
        const finger = key.dataset.finger;
        pinnedFinger = pinnedFinger === finger ? null : finger;
        applyHighlight(pinnedFinger);
      });
    });

    fingerButtons.forEach(function (btn) {
      btn.addEventListener("mouseenter", function () {
        if (!pinnedFinger) {
          applyHighlight(btn.dataset.finger);
        }
      });
      btn.addEventListener("mouseleave", function () {
        if (!pinnedFinger) {
          applyHighlight(null);
        }
      });
      btn.addEventListener("click", function () {
        const finger = btn.dataset.finger;
        pinnedFinger = pinnedFinger === finger ? null : finger;
        applyHighlight(pinnedFinger);
      });
    });

    if (resetBtn) {
      resetBtn.addEventListener("click", function () {
        pinnedFinger = null;
        applyHighlight(null);
      });
    }
  }

  function initTypingSpeedTest() {
    const wpmEl = document.getElementById("tst-wpm");
    const accuracyEl = document.getElementById("tst-accuracy");
    const correctEl = document.getElementById("tst-correct");
    const incorrectEl = document.getElementById("tst-incorrect");
    const errorsCardEl = document.getElementById("tst-errors-card");
    const timerEl = document.getElementById("tst-timer");
    const timerLabelEl = document.getElementById("tst-timer-label");
    const durationBadgeEl = document.getElementById("tst-duration-badge");

    const modeButtons = Array.from(document.querySelectorAll(".tst-mode-btn"));
    const modeDisplayEl = document.getElementById("tst-mode-display");
    const passageSelect = document.getElementById("tst-passage-select");
    const changeTextBtn = document.getElementById("tst-change-text-btn");
    const lockNoteEl = document.getElementById("tst-lock-note");

    const editorCardEl = document.getElementById("tst-editor-card");
    const promptBox = document.getElementById("tst-prompt");
    const inputEl = document.getElementById("tst-input");
    const progressBarEl = document.getElementById("tst-progress-bar");
    const progressFillEl = document.getElementById("tst-progress-fill");
    const progressLabelEl = document.getElementById("tst-progress-label");
    const progressPercentEl = document.getElementById("tst-progress-percent");
    const statusLabelEl = document.getElementById("tst-status-label");

    const startBtn = document.getElementById("tst-start-btn");
    const restartBtn = document.getElementById("tst-restart-btn");
    const finishPracticeBtn = document.getElementById("tst-finish-btn");

    const resultsCard = document.getElementById("tst-results");
    const resultModeBadge = document.getElementById("tst-result-mode");
    const resultMessageEl = document.getElementById("tst-result-message");
    const resultWpmEl = document.getElementById("tst-result-wpm");
    const resultAccuracyEl = document.getElementById("tst-result-accuracy");
    const resultCorrectEl = document.getElementById("tst-result-correct");
    const resultIncorrectEl = document.getElementById("tst-result-incorrect");
    const resultTotalEl = document.getElementById("tst-result-total");
    const resultDurationEl = document.getElementById("tst-result-duration");
    const tryAgainBtn = document.getElementById("tst-try-again-btn");
    const newTextBtn = document.getElementById("tst-new-text-btn");

    if (
      !wpmEl ||
      !accuracyEl ||
      !correctEl ||
      !incorrectEl ||
      !timerEl ||
      !timerLabelEl ||
      !promptBox ||
      !inputEl ||
      !passageSelect ||
      !changeTextBtn ||
      !resultsCard ||
      !tryAgainBtn ||
      !newTextBtn
    ) {
      return;
    }

    let currentMode = "60";
    let currentPassageIndex = 0;
    let status = "idle"; // "idle" | "running" | "finished"
    let startTimeMs = 0;
    let intervalId = null;
    let charSpans = [];

    // Populate passage selector
    passageSelect.innerHTML = "";
    PASSAGES.forEach(function (passage, idx) {
      const option = document.createElement("option");
      option.value = String(idx);
      option.textContent = passage.title;
      passageSelect.appendChild(option);
    });

    function getCurrentPassage() {
      return PASSAGES[currentPassageIndex] || PASSAGES[0];
    }

    function stopTimer() {
      if (intervalId !== null) {
        clearInterval(intervalId);
        intervalId = null;
      }
    }

    function setPassageLocked(locked) {
      passageSelect.disabled = locked;
      changeTextBtn.disabled = locked;
      if (lockNoteEl) {
        lockNoteEl.textContent = locked
          ? "Passage locked during active typing — press Restart to switch."
          : "Select a passage or click Change Text before starting.";
      }
    }

    function renderPromptSpans() {
      const targetChars = splitChars(getCurrentPassage().text);
      promptBox.innerHTML = "";
      charSpans = targetChars.map(function (ch, idx) {
        const span = document.createElement("span");
        span.className = idx === 0 ? "typing-char typing-char--current" : "typing-char";
        span.textContent = ch;
        promptBox.appendChild(span);
        return span;
      });
      promptBox.scrollTop = 0;
    }

    function updatePromptHighlights(typedText) {
      const targetChars = splitChars(getCurrentPassage().text);
      const typedChars = splitChars(typedText);
      let currentSpan = null;

      for (let i = 0; i < charSpans.length; i += 1) {
        const span = charSpans[i];
        if (i < typedChars.length) {
          span.className =
            typedChars[i] === targetChars[i]
              ? "typing-char typing-char--correct"
              : "typing-char typing-char--incorrect";
        } else if (i === typedChars.length && status !== "finished") {
          span.className = "typing-char typing-char--current";
          currentSpan = span;
        } else {
          span.className = "typing-char";
        }
      }

      if (currentSpan) {
        const boxTop = promptBox.scrollTop;
        const boxBottom = boxTop + promptBox.clientHeight;
        const spanTop = currentSpan.offsetTop - promptBox.offsetTop;
        const spanBottom = spanTop + currentSpan.offsetHeight;
        if (spanBottom > boxBottom - 16) {
          promptBox.scrollTop = Math.max(0, spanBottom - promptBox.clientHeight + 24);
        } else if (spanTop < boxTop + 8) {
          promptBox.scrollTop = Math.max(0, spanTop - 16);
        }
      }
    }

    function updateModeButtons() {
      modeButtons.forEach(function (btn) {
        const isActive = btn.dataset.mode === currentMode;
        btn.classList.toggle("is-active", isActive);
        btn.setAttribute("aria-pressed", isActive ? "true" : "false");
      });
      if (modeDisplayEl) {
        modeDisplayEl.textContent = getModeLabel(currentMode);
      }
      if (durationBadgeEl) {
        durationBadgeEl.textContent = DURATION_BADGES[currentMode] || "Timed";
      }
      if (currentMode === "practice") {
        timerLabelEl.textContent = "Practice Time";
      } else {
        timerLabelEl.textContent = "Time Remaining";
      }
      if (startBtn) {
        startBtn.textContent = currentMode === "practice" ? "Start Practice" : "Start Test";
      }
    }

    function updateProgressUi(totalTyped, targetLen) {
      const pct = targetLen > 0 ? Math.min(100, Math.round((totalTyped / targetLen) * 100)) : 0;
      if (progressLabelEl) {
        progressLabelEl.textContent = totalTyped + " / " + targetLen + " characters typed";
      }
      if (progressPercentEl) {
        progressPercentEl.textContent = pct + "% complete";
      }
      if (progressFillEl) {
        progressFillEl.style.width = pct + "%";
      }
      if (progressBarEl) {
        progressBarEl.setAttribute("aria-valuenow", String(pct));
      }
    }

    function updateLiveDisplay(elapsedMs) {
      const passage = getCurrentPassage();
      const targetLen = splitChars(passage.text).length;
      const typedValue = inputEl.value.replace(/\r\n?/g, "\n");
      const effectiveElapsedForUi =
        status === "running" && elapsedMs > 0 && elapsedMs < 350 ? 0 : elapsedMs;

      const stats = calculateTypingStats(passage.text, typedValue, effectiveElapsedForUi);

      wpmEl.textContent = String(stats.wpm);
      accuracyEl.textContent = formatAccuracy(stats.accuracy);
      correctEl.textContent = String(stats.correctChars);
      incorrectEl.textContent = String(stats.incorrectChars);
      if (errorsCardEl) {
        errorsCardEl.classList.toggle("has-errors", stats.incorrectChars > 0);
      }

      if (currentMode === "practice") {
        timerEl.textContent = formatDuration(Math.floor(elapsedMs / 1000));
      } else {
        const durationSec = Number(currentMode);
        const remainingMs =
          status === "idle" ? durationSec * 1000 : Math.max(0, durationSec * 1000 - elapsedMs);
        const displaySec =
          status === "idle" ? durationSec : Math.ceil(remainingMs / 1000);
        timerEl.textContent = formatDuration(displaySec);
      }

      updateProgressUi(stats.totalTyped, targetLen);
      updatePromptHighlights(typedValue);
    }

    function finishTest(reason) {
      if (status === "finished") {
        return;
      }
      stopTimer();
      status = "finished";
      inputEl.readOnly = true;
      setPassageLocked(false);

      if (editorCardEl) {
        editorCardEl.classList.remove("is-running", "is-ready");
      }
      if (startBtn) {
        startBtn.hidden = true;
      }
      if (finishPracticeBtn) {
        finishPracticeBtn.hidden = true;
      }

      const rawElapsedMs = startTimeMs > 0 ? Math.max(0, Date.now() - startTimeMs) : 0;
      const isTimed = currentMode !== "practice";
      const timedLimitMs = isTimed ? Number(currentMode) * 1000 : 0;
      const finalElapsedMs =
        reason === "time" && isTimed
          ? timedLimitMs
          : Math.max(250, rawElapsedMs);

      const finalDurationSeconds =
        reason === "time" && isTimed
          ? Number(currentMode)
          : Math.max(1, Math.round(rawElapsedMs / 1000));

      const passage = getCurrentPassage();
      const typedValue = inputEl.value.replace(/\r\n?/g, "\n");
      const finalStats = calculateTypingStats(passage.text, typedValue, finalElapsedMs);

      wpmEl.textContent = String(finalStats.wpm);
      accuracyEl.textContent = formatAccuracy(finalStats.accuracy);
      correctEl.textContent = String(finalStats.correctChars);
      incorrectEl.textContent = String(finalStats.incorrectChars);
      if (errorsCardEl) {
        errorsCardEl.classList.toggle("has-errors", finalStats.incorrectChars > 0);
      }
      timerEl.textContent = isTimed
        ? formatDuration(reason === "time" ? 0 : Math.max(0, Math.ceil((timedLimitMs - rawElapsedMs) / 1000)))
        : formatDuration(finalDurationSeconds);

      updateProgressUi(finalStats.totalTyped, finalStats.targetLength);
      updatePromptHighlights(typedValue);

      if (statusLabelEl) {
        statusLabelEl.textContent =
          reason === "time"
            ? "Time expired — review your results above."
            : "Test completed — review your results above.";
      }

      if (resultModeBadge) {
        resultModeBadge.textContent = getModeLabel(currentMode);
      }
      if (resultMessageEl) {
        resultMessageEl.textContent = getPerformanceFeedback(finalStats);
      }
      resultWpmEl.textContent = String(finalStats.wpm);
      resultAccuracyEl.textContent = formatAccuracy(finalStats.accuracy);
      resultCorrectEl.textContent = String(finalStats.correctChars);
      resultIncorrectEl.textContent = String(finalStats.incorrectChars);
      if (resultTotalEl) {
        resultTotalEl.textContent = String(finalStats.totalTyped);
      }
      resultDurationEl.textContent = formatDuration(finalDurationSeconds);

      resultsCard.hidden = false;
      if (typeof resultsCard.scrollIntoView === "function") {
        resultsCard.scrollIntoView({ behavior: "smooth", block: "nearest" });
      }
    }

    function tickTimer() {
      if (status !== "running") {
        return;
      }
      const elapsedMs = Date.now() - startTimeMs;
      if (currentMode !== "practice") {
        const limitMs = Number(currentMode) * 1000;
        if (elapsedMs >= limitMs) {
          finishTest("time");
          return;
        }
      }
      updateLiveDisplay(elapsedMs);
    }

    function resetAttempt(focusInput) {
      stopTimer();
      status = "idle";
      startTimeMs = 0;
      inputEl.value = "";
      inputEl.readOnly = false;
      inputEl.maxLength = splitChars(getCurrentPassage().text).length;
      resultsCard.hidden = true;
      setPassageLocked(false);

      if (editorCardEl) {
        editorCardEl.classList.remove("is-running", "is-ready");
      }
      if (startBtn) {
        startBtn.hidden = false;
      }
      if (finishPracticeBtn) {
        finishPracticeBtn.hidden = true;
      }

      if (statusLabelEl) {
        statusLabelEl.textContent =
          currentMode === "practice"
            ? "Untimed Practice Mode — start typing whenever you are ready."
            : "Timer starts automatically when you type the first character.";
      }

      updateModeButtons();
      renderPromptSpans();
      updateLiveDisplay(0);

      if (focusInput) {
        inputEl.focus();
      }
    }

    function selectPassage(index, focusInput) {
      if (status === "running") {
        return;
      }
      currentPassageIndex = ((index % PASSAGES.length) + PASSAGES.length) % PASSAGES.length;
      passageSelect.value = String(currentPassageIndex);
      resetAttempt(focusInput);
    }

    modeButtons.forEach(function (btn) {
      btn.addEventListener("click", function () {
        const nextMode = btn.dataset.mode;
        if (!nextMode || (nextMode === currentMode && status === "idle")) {
          return;
        }
        currentMode = nextMode;
        resetAttempt(true);
      });
    });

    passageSelect.addEventListener("change", function () {
      const idx = parseInt(passageSelect.value, 10);
      if (!Number.isNaN(idx)) {
        selectPassage(idx, true);
      }
    });

    changeTextBtn.addEventListener("click", function () {
      selectPassage(currentPassageIndex + 1, true);
    });

    promptBox.addEventListener("click", function () {
      if (!inputEl.readOnly) {
        inputEl.focus();
      }
    });

    if (startBtn) {
      startBtn.addEventListener("click", function () {
        if (status === "finished") {
          resetAttempt(true);
          return;
        }
        if (editorCardEl) {
          editorCardEl.classList.add("is-ready");
        }
        if (statusLabelEl) {
          statusLabelEl.textContent =
            currentMode === "practice"
              ? "Ready — start typing at your own pace."
              : "Ready — begin typing now; timer starts on your first keystroke.";
        }
        inputEl.focus();
      });
    }

    inputEl.addEventListener("input", function () {
      if (status === "finished") {
        return;
      }

      const targetChars = splitChars(getCurrentPassage().text);
      let typedChars = splitChars(inputEl.value.replace(/\r\n?/g, "\n"));
      if (typedChars.length > targetChars.length) {
        typedChars = typedChars.slice(0, targetChars.length);
        inputEl.value = typedChars.join("");
      }

      if (status === "idle" && typedChars.length > 0) {
        status = "running";
        startTimeMs = Date.now();
        setPassageLocked(true);
        if (editorCardEl) {
          editorCardEl.classList.remove("is-ready");
          editorCardEl.classList.add("is-running");
        }
        if (startBtn) {
          startBtn.hidden = true;
        }
        intervalId = setInterval(tickTimer, 100);
        if (finishPracticeBtn && currentMode === "practice") {
          finishPracticeBtn.hidden = false;
        }
        if (statusLabelEl) {
          statusLabelEl.textContent =
            currentMode === "practice"
              ? "Practice session active — type at your own pace."
              : "Test in progress...";
        }
      }

      const elapsedMs = status === "running" ? Math.max(0, Date.now() - startTimeMs) : 0;

      if (status === "running" && typedChars.length >= targetChars.length) {
        finishTest("completed");
        return;
      }

      updateLiveDisplay(elapsedMs);
    });

    if (restartBtn) {
      restartBtn.addEventListener("click", function () {
        resetAttempt(true);
      });
    }

    if (finishPracticeBtn) {
      finishPracticeBtn.addEventListener("click", function () {
        if (status === "running" && currentMode === "practice") {
          finishTest("practice-stopped");
        }
      });
    }

    tryAgainBtn.addEventListener("click", function () {
      resetAttempt(true);
    });

    newTextBtn.addEventListener("click", function () {
      status = "idle";
      selectPassage(currentPassageIndex + 1, true);
    });

    // Initial render
    selectPassage(0, false);
    initFingerPlacementGuide();
  }

  if (typeof document !== "undefined") {
    document.addEventListener("DOMContentLoaded", initTypingSpeedTest);
  }

  if (typeof module !== "undefined" && module.exports) {
    module.exports = {
      PASSAGES: PASSAGES,
      calculateTypingStats: calculateTypingStats,
      formatDuration: formatDuration,
      formatAccuracy: formatAccuracy,
      getModeLabel: getModeLabel,
      getPerformanceFeedback: getPerformanceFeedback,
    };
  }
})();
