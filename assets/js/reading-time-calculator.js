/**
 * TextTools Hub - Reading Time Calculator
 * Calculates reading time, speaking time, word count, and character count locally in the browser.
 */

(function () {
  "use strict";

  const DEFAULT_READING_WPM = 200;
  const SPEAKING_WPM = 130;

  const graphemeSegmenter =
    typeof Intl !== "undefined" && typeof Intl.Segmenter === "function"
      ? new Intl.Segmenter(undefined, { granularity: "grapheme" })
      : null;

  /**
   * Count visible Unicode grapheme clusters.
   * @param {string} text
   * @returns {number}
   */
  function countCharacters(text) {
    if (!text) {
      return 0;
    }

    if (graphemeSegmenter) {
      let count = 0;
      for (const _item of graphemeSegmenter.segment(text)) {
        count += 1;
      }
      return count;
    }

    return Array.from(text).length;
  }

  /**
   * Format word count and speed (WPM) as "X min Y sec".
   * @param {number} wordCount
   * @param {number} wordsPerMinute
   * @returns {string}
   */
  function formatMinutesSeconds(wordCount, wordsPerMinute) {
    if (
      typeof wordsPerMinute !== "number" ||
      !Number.isFinite(wordsPerMinute) ||
      wordsPerMinute < 1
    ) {
      return "--";
    }

    if (wordCount <= 0) {
      return "0 min 0 sec";
    }

    const totalSeconds = Math.max(1, Math.round((wordCount / wordsPerMinute) * 60));
    const minutes = Math.floor(totalSeconds / 60);
    const seconds = totalSeconds % 60;

    return minutes + " min " + seconds + " sec";
  }

  /**
   * Compute reading and speaking time metrics for the given text.
   * @param {string} text
   * @param {number} readingWpm
   * @returns {{
   *   words: number,
   *   characters: number,
   *   readingTime: string,
   *   speakingTime: string,
   *   validWpm: boolean,
   *   readingWpm: number
   * }}
   */
  function calculateReadingMetrics(text, readingWpm) {
    const raw = typeof text === "string" ? text : "";
    const normalized = raw.replace(/\r\n?/g, "\n");
    const trimmed = normalized.trim();
    const words = trimmed === "" ? 0 : trimmed.split(/\s+/).length;
    const characters = countCharacters(normalized);

    const parsedWpm =
      typeof readingWpm === "number" && Number.isFinite(readingWpm) && readingWpm >= 1
        ? Math.floor(readingWpm)
        : 0;

    return {
      words: words,
      characters: characters,
      readingTime: formatMinutesSeconds(words, parsedWpm),
      speakingTime: formatMinutesSeconds(words, SPEAKING_WPM),
      validWpm: parsedWpm >= 1,
      readingWpm: parsedWpm,
    };
  }

  /**
   * Format integer counts with thousand separators.
   * @param {number} value
   * @returns {string}
   */
  function formatNumber(value) {
    return value.toLocaleString("en-US");
  }

  /**
   * Build plain-text statistics summary for copying or downloading.
   * @param {ReturnType<typeof calculateReadingMetrics>} metrics
   * @returns {string}
   */
  function buildStatisticsReport(metrics) {
    const speedLabel = metrics.validWpm ? metrics.readingWpm + " WPM" : "Not set";
    return [
      "TextTools Hub — Reading Time Results",
      "------------------------------------",
      "Words: " + formatNumber(metrics.words),
      "Characters: " + formatNumber(metrics.characters),
      "Reading Speed: " + speedLabel,
      "Estimated Reading Time: " + metrics.readingTime,
      "Estimated Speaking Time: " + metrics.speakingTime + " (at " + SPEAKING_WPM + " WPM)",
    ].join("\n");
  }

  /**
   * Copy text to clipboard using Clipboard API with execCommand fallback.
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
   * Trigger a client-side .txt download.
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
   * Bind DOM events on /tools/reading-time-calculator.html.
   */
  function initReadingTimeCalculator() {
    const textarea = document.getElementById("rtc-input");
    const readingTimeEl = document.getElementById("rtc-reading-time");
    const readingPaceLabelEl = document.getElementById("rtc-reading-pace-label");
    const speakingTimeEl = document.getElementById("rtc-speaking-time");
    const wordsEl = document.getElementById("rtc-words");
    const charsEl = document.getElementById("rtc-chars");

    const wpmInput = document.getElementById("rtc-wpm-input");
    const presetButtons = document.querySelectorAll(".limit-preset-btn");
    const speedDisplayEl = document.getElementById("rtc-speed-display");

    const copyStatsBtn = document.getElementById("rtc-copy-stats-btn");
    const downloadBtn = document.getElementById("rtc-download-btn");
    const clearBtn = document.getElementById("rtc-clear-btn");
    const statusEl = document.getElementById("rtc-status");

    if (
      !textarea ||
      !readingTimeEl ||
      !speakingTimeEl ||
      !wordsEl ||
      !charsEl ||
      !wpmInput ||
      !copyStatsBtn ||
      !downloadBtn ||
      !clearBtn
    ) {
      return;
    }

    let currentWpm = parseInt(wpmInput.value, 10) || DEFAULT_READING_WPM;
    let latestMetrics = calculateReadingMetrics("", currentWpm);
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

    function setActivePreset(modeOrWpm) {
      presetButtons.forEach(function (btn) {
        const isMatch = btn.getAttribute("data-wpm") === String(modeOrWpm);
        btn.classList.toggle("is-active", isMatch);
        btn.setAttribute("aria-pressed", String(isMatch));
      });
    }

    function updateMetrics() {
      latestMetrics = calculateReadingMetrics(textarea.value, currentWpm);

      readingTimeEl.textContent = latestMetrics.readingTime;
      speakingTimeEl.textContent = latestMetrics.speakingTime;
      wordsEl.textContent = formatNumber(latestMetrics.words);
      charsEl.textContent = formatNumber(latestMetrics.characters);

      if (readingPaceLabelEl) {
        readingPaceLabelEl.textContent = latestMetrics.validWpm
          ? "at " + formatNumber(latestMetrics.readingWpm) + " WPM"
          : "Enter a WPM of 1 or more";
      }

      if (speedDisplayEl) {
        speedDisplayEl.textContent = latestMetrics.validWpm
          ? formatNumber(latestMetrics.readingWpm) + " WPM"
          : "Enter valid WPM";
      }

      const isEmpty = textarea.value.length === 0;
      copyStatsBtn.disabled = isEmpty;
      downloadBtn.disabled = isEmpty;
      clearBtn.disabled = isEmpty;
    }

    textarea.addEventListener("input", updateMetrics);

    presetButtons.forEach(function (btn) {
      btn.addEventListener("click", function () {
        const value = btn.getAttribute("data-wpm");
        if (value === "custom") {
          setActivePreset("custom");
          wpmInput.focus();
          if (typeof wpmInput.select === "function") {
            wpmInput.select();
          }
          return;
        }

        const parsed = parseInt(value, 10);
        if (Number.isFinite(parsed) && parsed >= 1) {
          currentWpm = parsed;
          wpmInput.value = String(parsed);
          setActivePreset(parsed);
          updateMetrics();
        }
      });
    });

    wpmInput.addEventListener("input", function () {
      const trimmedVal = wpmInput.value.trim();
      const parsed = trimmedVal === "" ? 0 : parseInt(trimmedVal, 10);
      currentWpm = Number.isFinite(parsed) && parsed >= 1 ? parsed : 0;
      setActivePreset("custom");
      updateMetrics();
    });

    copyStatsBtn.addEventListener("click", function () {
      if (textarea.value.length === 0) {
        return;
      }
      const report = buildStatisticsReport(latestMetrics);
      copyTextToClipboard(report).then(function (ok) {
        showStatus(ok ? "Statistics copied to clipboard." : "Unable to copy statistics.");
      });
    });

    downloadBtn.addEventListener("click", function () {
      if (textarea.value.length === 0) {
        return;
      }
      const fullContent =
        buildStatisticsReport(latestMetrics) + "\n\nAnalyzed Text:\n" + textarea.value;
      const ok = downloadTextAsFile(
        fullContent,
        "texttools-hub-reading-time-results.txt"
      );
      showStatus(
        ok
          ? "Downloaded texttools-hub-reading-time-results.txt."
          : "Download not supported in this browser."
      );
    });

    clearBtn.addEventListener("click", function () {
      textarea.value = "";
      updateMetrics();
      showStatus("Text cleared.");
      textarea.focus();
    });

    // Initial sync
    updateMetrics();
  }

  if (typeof document !== "undefined") {
    document.addEventListener("DOMContentLoaded", initReadingTimeCalculator);
  }

  if (typeof module !== "undefined" && module.exports) {
    module.exports = {
      countCharacters: countCharacters,
      formatMinutesSeconds: formatMinutesSeconds,
      calculateReadingMetrics: calculateReadingMetrics,
      buildStatisticsReport: buildStatisticsReport,
    };
  }
})();
