/**
 * TextTools Hub - Full Word Counter Tool
 * Processes all text locally in the browser.
 */

(function () {
  "use strict";

  const READING_WPM = 200;
  const SPEAKING_WPM = 130;

  /**
   * Count sentences in text while avoiding splits inside decimal numbers.
   * @param {string} text
   * @param {number} wordCount
   * @returns {number}
   */
  function countSentences(text, wordCount) {
    if (wordCount === 0) {
      return 0;
    }

    const segments = text
      .split(/[.!?]+["')\]]*(?=\s|$)/)
      .map(function (segment) {
        return segment.trim();
      })
      .filter(function (segment) {
        return segment.replace(/[.!?'"()[\]\s]/g, "").length > 0;
      });

    return segments.length > 0 ? segments.length : 1;
  }

  /**
   * Format an estimated duration from word count and words-per-minute rate.
   * @param {number} wordCount
   * @param {number} wordsPerMinute
   * @returns {string}
   */
  function formatDuration(wordCount, wordsPerMinute) {
    if (wordCount <= 0) {
      return "0 sec";
    }

    const totalSeconds = Math.max(1, Math.round((wordCount / wordsPerMinute) * 60));
    if (totalSeconds < 60) {
      return totalSeconds + " sec";
    }

    const minutes = Math.floor(totalSeconds / 60);
    const seconds = totalSeconds % 60;

    if (seconds === 0) {
      return minutes + " min";
    }

    return minutes + " min " + seconds + " sec";
  }

  /**
   * Compute detailed statistics for the provided text.
   * @param {string} text
   * @returns {{
   *   words: number,
   *   charactersWithSpaces: number,
   *   charactersWithoutSpaces: number,
   *   sentences: number,
   *   paragraphs: number,
   *   readingTime: string,
   *   speakingTime: string
   * }}
   */
  function analyzeDetailedText(text) {
    const normalized = typeof text === "string" ? text : "";
    const trimmed = normalized.trim();
    const words = trimmed === "" ? 0 : trimmed.split(/\s+/).length;
    const charactersWithSpaces = normalized.length;
    const charactersWithoutSpaces = normalized.replace(/\s/g, "").length;
    const sentences = countSentences(normalized, words);
    const paragraphs =
      trimmed === ""
        ? 0
        : normalized
            .split(/\r?\n+/)
            .map(function (line) {
              return line.trim();
            })
            .filter(function (line) {
              return line.length > 0;
            }).length;

    return {
      words: words,
      charactersWithSpaces: charactersWithSpaces,
      charactersWithoutSpaces: charactersWithoutSpaces,
      sentences: sentences,
      paragraphs: paragraphs,
      readingTime: formatDuration(words, READING_WPM),
      speakingTime: formatDuration(words, SPEAKING_WPM),
    };
  }

  /**
   * Format numbers using en-US thousand separators.
   * @param {number} value
   * @returns {string}
   */
  function formatNumber(value) {
    return value.toLocaleString("en-US");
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
   * Fallback copy helper for environments without navigator.clipboard.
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
   * Trigger a client-side .txt file download for the entered text.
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
   * Bind DOM events and live counters on /tools/word-counter.html.
   */
  function initWordCounterTool() {
    const textarea = document.getElementById("wc-input");
    const wordsEl = document.getElementById("wc-words");
    const charsWithSpacesEl = document.getElementById("wc-chars-with-spaces");
    const charsNoSpacesEl = document.getElementById("wc-chars-no-spaces");
    const sentencesEl = document.getElementById("wc-sentences");
    const paragraphsEl = document.getElementById("wc-paragraphs");
    const readingTimeEl = document.getElementById("wc-reading-time");
    const speakingTimeEl = document.getElementById("wc-speaking-time");
    const clearBtn = document.getElementById("wc-clear-btn");
    const copyBtn = document.getElementById("wc-copy-btn");
    const downloadBtn = document.getElementById("wc-download-btn");
    const statusEl = document.getElementById("wc-status");

    if (
      !textarea ||
      !wordsEl ||
      !charsWithSpacesEl ||
      !charsNoSpacesEl ||
      !sentencesEl ||
      !paragraphsEl ||
      !readingTimeEl ||
      !speakingTimeEl ||
      !clearBtn ||
      !copyBtn ||
      !downloadBtn
    ) {
      return;
    }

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

    function updateStats() {
      const stats = analyzeDetailedText(textarea.value);
      wordsEl.textContent = formatNumber(stats.words);
      charsWithSpacesEl.textContent = formatNumber(stats.charactersWithSpaces);
      charsNoSpacesEl.textContent = formatNumber(stats.charactersWithoutSpaces);
      sentencesEl.textContent = formatNumber(stats.sentences);
      paragraphsEl.textContent = formatNumber(stats.paragraphs);
      readingTimeEl.textContent = stats.readingTime;
      speakingTimeEl.textContent = stats.speakingTime;

      const isEmpty = stats.charactersWithSpaces === 0;
      clearBtn.disabled = isEmpty;
      copyBtn.disabled = isEmpty;
      downloadBtn.disabled = isEmpty;
    }

    textarea.addEventListener("input", updateStats);

    clearBtn.addEventListener("click", function () {
      textarea.value = "";
      updateStats();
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
      const downloaded = downloadTextAsFile(textarea.value, "texttools-hub-text.txt");
      showStatus(downloaded ? "Downloaded texttools-hub-text.txt." : "Download not supported in this browser.");
    });

    // Initialize counts on page load (supports browser-restored input)
    updateStats();
  }

  if (typeof document !== "undefined") {
    document.addEventListener("DOMContentLoaded", initWordCounterTool);
  }

  if (typeof module !== "undefined" && module.exports) {
    module.exports = {
      analyzeDetailedText: analyzeDetailedText,
      formatDuration: formatDuration,
      countSentences: countSentences,
    };
  }
})();
