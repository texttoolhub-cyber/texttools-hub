/**
 * TextTools Hub - Character Counter Tool
 * Computes Unicode-safe character metrics and tracks custom character limits locally in the browser.
 */

(function () {
  "use strict";

  const DEFAULT_LIMIT = 280;
  const graphemeSegmenter =
    typeof Intl !== "undefined" && typeof Intl.Segmenter === "function"
      ? new Intl.Segmenter(undefined, { granularity: "grapheme" })
      : null;

  /**
   * Split text into user-perceived Unicode grapheme clusters.
   * Avoids counting UTF-16 surrogate pairs or ZWJ sequences as multiple characters.
   * @param {string} text
   * @returns {string[]}
   */
  function getGraphemes(text) {
    if (!text) {
      return [];
    }

    if (graphemeSegmenter) {
      const graphemes = [];
      for (const item of graphemeSegmenter.segment(text)) {
        graphemes.push(item.segment);
      }
      return graphemes;
    }

    return Array.from(text);
  }

  /**
   * Analyze text for detailed character and structural metrics.
   * @param {string} text
   * @returns {{
   *   charactersWithSpaces: number,
   *   charactersWithoutSpaces: number,
   *   letters: number,
   *   numbers: number,
   *   spaces: number,
   *   lines: number
   * }}
   */
  function analyzeCharacterStats(text) {
    const raw = typeof text === "string" ? text : "";
    const normalized = raw.replace(/\r\n?/g, "\n");

    if (normalized.length === 0) {
      return {
        charactersWithSpaces: 0,
        charactersWithoutSpaces: 0,
        letters: 0,
        numbers: 0,
        spaces: 0,
        lines: 0,
      };
    }

    const graphemes = getGraphemes(normalized);
    let charactersWithoutSpaces = 0;
    let letters = 0;
    let numbers = 0;
    let spaces = 0;

    for (let i = 0; i < graphemes.length; i += 1) {
      const g = graphemes[i];
      if (!/^\s+$/u.test(g)) {
        charactersWithoutSpaces += 1;
      }
      if (/\p{L}/u.test(g)) {
        letters += 1;
      }
      if (/\p{N}/u.test(g)) {
        numbers += 1;
      }
      if (/^[\p{Zs}\t]+$/u.test(g)) {
        spaces += 1;
      }
    }

    const lines = normalized.split("\n").length;

    return {
      charactersWithSpaces: graphemes.length,
      charactersWithoutSpaces: charactersWithoutSpaces,
      letters: letters,
      numbers: numbers,
      spaces: spaces,
      lines: lines,
    };
  }

  /**
   * Evaluate current character count against a target limit.
   * @param {number} charCount
   * @param {number} limit
   * @returns {{
   *   valid: boolean,
   *   limit: number,
   *   used: number,
   *   remaining: number,
   *   percent: number,
   *   isWarning: boolean,
   *   isExceeded: boolean,
   *   overBy: number
   * }}
   */
  function evaluateLimit(charCount, limit) {
    const parsedLimit =
      typeof limit === "number" && Number.isFinite(limit) && limit >= 1
        ? Math.floor(limit)
        : 0;

    if (parsedLimit === 0) {
      return {
        valid: false,
        limit: 0,
        used: charCount,
        remaining: 0,
        percent: 0,
        isWarning: false,
        isExceeded: false,
        overBy: 0,
      };
    }

    const remaining = parsedLimit - charCount;
    const isExceeded = charCount > parsedLimit;
    const overBy = isExceeded ? charCount - parsedLimit : 0;
    const rawPercent = (charCount / parsedLimit) * 100;
    const percent = Math.min(100, Math.round(rawPercent * 10) / 10);
    const isWarning = !isExceeded && rawPercent >= 85;

    return {
      valid: true,
      limit: parsedLimit,
      used: charCount,
      remaining: remaining,
      percent: percent,
      isWarning: isWarning,
      isExceeded: isExceeded,
      overBy: overBy,
    };
  }

  /**
   * Format integer counts with en-US grouping.
   * @param {number} value
   * @returns {string}
   */
  function formatNumber(value) {
    return value.toLocaleString("en-US");
  }

  /**
   * Pluralize "character".
   * @param {number} count
   * @returns {string}
   */
  function pluralizeCharacters(count) {
    return count === 1 ? "character" : "characters";
  }

  /**
   * Copy text to clipboard using modern Clipboard API with execCommand fallback.
   * @param {string} text
   * @returns {Promise<boolean>}
   */
  function copyTextToClipboard(text) {
    if (
      typeof navigator !== "undefined" &&
      navigator.clipboard &&
      typeof navigator.clipboard.writeText === "function"
    ) {
      return navigator.clipboard
        .writeText(text)
        .then(function () {
          return true;
        })
        .catch(function () {
          return fallbackCopyText(text);
        });
    }

    return Promise.resolve(fallbackCopyText(text));
  }

  /**
   * Fallback copy helper when navigator.clipboard is unavailable.
   * @param {string} text
   * @returns {boolean}
   */
  function fallbackCopyText(text) {
    if (typeof document === "undefined") {
      return false;
    }

    const helper = document.createElement("textarea");
    helper.value = text;
    helper.setAttribute("readonly", "");
    helper.style.position = "fixed";
    helper.style.top = "-9999px";
    helper.style.left = "-9999px";
    document.body.appendChild(helper);
    helper.select();

    let copied = false;
    try {
      copied = document.execCommand("copy");
    } catch (_err) {
      copied = false;
    }

    document.body.removeChild(helper);
    return copied;
  }

  /**
   * Trigger a client-side UTF-8 .txt download.
   * @param {string} text
   * @param {string} filename
   * @returns {boolean}
   */
  function downloadTextAsFile(text, filename) {
    if (
      typeof Blob === "undefined" ||
      typeof URL === "undefined" ||
      typeof URL.createObjectURL !== "function"
    ) {
      return false;
    }

    const blob = new Blob([text], { type: "text/plain;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = filename;
    link.style.display = "none";

    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);

    setTimeout(function () {
      URL.revokeObjectURL(url);
    }, 100);

    return true;
  }

  /**
   * Initialize DOM listeners and live character counter state.
   */
  function initCharacterCounterTool() {
    const textarea = document.getElementById("cc-input");
    const charsWithSpacesEl = document.getElementById("cc-chars-with-spaces");
    const charsNoSpacesEl = document.getElementById("cc-chars-no-spaces");
    const lettersEl = document.getElementById("cc-letters");
    const numbersEl = document.getElementById("cc-numbers");
    const spacesEl = document.getElementById("cc-spaces");
    const linesEl = document.getElementById("cc-lines");

    const limitInput = document.getElementById("cc-limit-input");
    const presetButtons = document.querySelectorAll(".limit-preset-btn");
    const limitSummaryEl = document.getElementById("cc-limit-summary");
    const limitProgressTrackEl = document.getElementById("cc-limit-track");
    const limitProgressFillEl = document.getElementById("cc-limit-fill");
    const limitRemainingEl = document.getElementById("cc-limit-remaining");
    const limitPercentEl = document.getElementById("cc-limit-percent");
    const limitWarningEl = document.getElementById("cc-limit-warning");

    const copyBtn = document.getElementById("cc-copy-btn");
    const downloadBtn = document.getElementById("cc-download-btn");
    const clearBtn = document.getElementById("cc-clear-btn");
    const statusEl = document.getElementById("cc-status");

    if (
      !textarea ||
      !charsWithSpacesEl ||
      !charsNoSpacesEl ||
      !lettersEl ||
      !numbersEl ||
      !spacesEl ||
      !linesEl ||
      !limitInput ||
      !limitSummaryEl ||
      !limitProgressTrackEl ||
      !limitProgressFillEl ||
      !limitRemainingEl ||
      !limitPercentEl ||
      !limitWarningEl ||
      !copyBtn ||
      !downloadBtn ||
      !clearBtn
    ) {
      return;
    }

    let currentLimit = parseInt(limitInput.value, 10) || DEFAULT_LIMIT;
    let statusTimer = null;

    function showStatus(message) {
      if (!statusEl) {
        return;
      }
      statusEl.textContent = message;
      if (statusTimer) {
        clearTimeout(statusTimer);
      }
      if (message) {
        statusTimer = setTimeout(function () {
          statusEl.textContent = "";
        }, 3000);
      }
    }

    function setActivePresetButton(modeOrValue) {
      presetButtons.forEach(function (btn) {
        const isMatch = btn.getAttribute("data-limit") === String(modeOrValue);
        btn.classList.toggle("is-active", isMatch);
        btn.setAttribute("aria-pressed", String(isMatch));
      });
    }

    function updateLimitUI(charCount) {
      const state = evaluateLimit(charCount, currentLimit);

      if (!state.valid) {
        limitSummaryEl.textContent = formatNumber(charCount) + " / -- characters";
        limitProgressTrackEl.setAttribute("aria-valuemax", "1");
        limitProgressTrackEl.setAttribute("aria-valuenow", "0");
        limitProgressFillEl.style.width = "0%";
        limitProgressFillEl.classList.remove("is-warning", "is-exceeded");
        limitRemainingEl.textContent = "Enter a limit of 1 or more characters.";
        limitRemainingEl.classList.remove("is-warning", "is-exceeded");
        limitPercentEl.textContent = "";
        limitWarningEl.hidden = true;
        limitWarningEl.textContent = "";
        return;
      }

      limitSummaryEl.textContent =
        formatNumber(state.used) + " / " + formatNumber(state.limit) + " characters";
      limitProgressTrackEl.setAttribute("aria-valuemax", String(state.limit));
      limitProgressTrackEl.setAttribute("aria-valuenow", String(Math.min(state.used, state.limit)));
      limitProgressFillEl.style.width = state.percent + "%";

      limitProgressFillEl.classList.toggle("is-warning", state.isWarning);
      limitProgressFillEl.classList.toggle("is-exceeded", state.isExceeded);
      limitRemainingEl.classList.toggle("is-warning", state.isWarning);
      limitRemainingEl.classList.toggle("is-exceeded", state.isExceeded);

      const rawPercent = Math.round((state.used / state.limit) * 100);
      limitPercentEl.textContent = rawPercent + "% used";

      if (state.isExceeded) {
        limitRemainingEl.textContent =
          formatNumber(state.overBy) + " " + pluralizeCharacters(state.overBy) + " over limit";
        limitWarningEl.hidden = false;
        limitWarningEl.textContent =
          "Limit exceeded: your text is " +
          formatNumber(state.overBy) +
          " " +
          pluralizeCharacters(state.overBy) +
          " over the " +
          formatNumber(state.limit) +
          "-character limit.";
      } else {
        limitRemainingEl.textContent =
          formatNumber(state.remaining) + " " + pluralizeCharacters(state.remaining) + " remaining";
        limitWarningEl.hidden = true;
        limitWarningEl.textContent = "";
      }
    }

    function updateAll() {
      const stats = analyzeCharacterStats(textarea.value);
      charsWithSpacesEl.textContent = formatNumber(stats.charactersWithSpaces);
      charsNoSpacesEl.textContent = formatNumber(stats.charactersWithoutSpaces);
      lettersEl.textContent = formatNumber(stats.letters);
      numbersEl.textContent = formatNumber(stats.numbers);
      spacesEl.textContent = formatNumber(stats.spaces);
      linesEl.textContent = formatNumber(stats.lines);

      const isEmpty = stats.charactersWithSpaces === 0;
      copyBtn.disabled = isEmpty;
      downloadBtn.disabled = isEmpty;
      clearBtn.disabled = isEmpty;

      updateLimitUI(stats.charactersWithSpaces);
    }

    textarea.addEventListener("input", updateAll);

    presetButtons.forEach(function (btn) {
      btn.addEventListener("click", function () {
        const value = btn.getAttribute("data-limit");
        if (value === "custom") {
          setActivePresetButton("custom");
          limitInput.focus();
          if (typeof limitInput.select === "function") {
            limitInput.select();
          }
          return;
        }

        const parsed = parseInt(value, 10);
        if (Number.isFinite(parsed) && parsed >= 1) {
          currentLimit = parsed;
          limitInput.value = String(parsed);
          setActivePresetButton(parsed);
          updateAll();
        }
      });
    });

    limitInput.addEventListener("input", function () {
      const trimmedVal = limitInput.value.trim();
      const parsed = trimmedVal === "" ? 0 : parseInt(trimmedVal, 10);
      currentLimit = Number.isFinite(parsed) && parsed >= 1 ? parsed : 0;
      setActivePresetButton("custom");
      updateAll();
    });

    clearBtn.addEventListener("click", function () {
      textarea.value = "";
      updateAll();
      showStatus("Text cleared.");
      textarea.focus();
    });

    copyBtn.addEventListener("click", function () {
      if (textarea.value.length === 0) {
        return;
      }
      copyTextToClipboard(textarea.value).then(function (ok) {
        showStatus(ok ? "Text copied to clipboard." : "Unable to copy text.");
      });
    });

    downloadBtn.addEventListener("click", function () {
      if (textarea.value.length === 0) {
        return;
      }
      const ok = downloadTextAsFile(textarea.value, "texttools-hub-character-counter.txt");
      showStatus(
        ok ? "Downloaded texttools-hub-character-counter.txt." : "Download not supported in this browser."
      );
    });

    // Initial sync
    updateAll();
  }

  if (typeof document !== "undefined") {
    document.addEventListener("DOMContentLoaded", initCharacterCounterTool);
  }

  if (typeof module !== "undefined" && module.exports) {
    module.exports = {
      getGraphemes: getGraphemes,
      analyzeCharacterStats: analyzeCharacterStats,
      evaluateLimit: evaluateLimit,
    };
  }
})();
