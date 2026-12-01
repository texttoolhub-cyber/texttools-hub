/**
 * TextTools Hub - Remove Extra Spaces Tool
 * Cleans extra spaces, tabs, leading/trailing whitespace, and duplicate blank lines locally in the browser.
 */

(function () {
  "use strict";

  const graphemeSegmenter =
    typeof Intl !== "undefined" && typeof Intl.Segmenter === "function"
      ? new Intl.Segmenter(undefined, { granularity: "grapheme" })
      : null;

  /**
   * Split text into user-perceived Unicode grapheme clusters.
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
   * Apply selected whitespace cleaning operations to text.
   * @param {string} text
   * @param {{
   *   extraSpacesBetweenWords?: boolean,
   *   trimLeadingSpaces?: boolean,
   *   trimTrailingSpaces?: boolean,
   *   removeExtraBlankLines?: boolean,
   *   removeAllSpaces?: boolean,
   *   removeTabs?: boolean,
   *   trimOuterBlankLines?: boolean
   * }} options
   * @returns {string}
   */
  function cleanText(text, options) {
    const raw = typeof text === "string" ? text : "";
    if (raw.length === 0) {
      return "";
    }

    const opts = options || {};
    let lines = raw.replace(/\r\n?/g, "\n").split("\n");

    lines = lines.map(function (line) {
      let current = line;

      if (opts.removeTabs) {
        current = current
          .replace(/^[ \t\u00A0]+/, function (ws) {
            return ws.replace(/\t/g, "");
          })
          .replace(/[ \t\u00A0]+$/, function (ws) {
            return ws.replace(/\t/g, "");
          })
          .replace(/\t+/g, " ");
      }

      if (opts.trimLeadingSpaces) {
        current = current.replace(/^[ \u00A0]+/, "");
      }

      if (opts.trimTrailingSpaces) {
        current = current.replace(/[ \u00A0]+$/, "");
      }

      if (opts.extraSpacesBetweenWords) {
        current = current.replace(/(\S)[ \u00A0]{2,}(?=\S)/g, "$1 ");
      }

      if (opts.removeAllSpaces) {
        current = current.replace(/[ \u00A0]+/g, "");
      }

      return current;
    });

    let result = lines.join("\n");

    if (opts.removeExtraBlankLines) {
      result = result.replace(/\n(?:[ \u00A0]*\n){2,}/g, "\n\n");
    }

    if (opts.trimOuterBlankLines) {
      result = result.replace(/^\n+|\n+$/g, "");
    }

    return result;
  }

  /**
   * Apply all standard unnecessary whitespace cleaning operations together.
   * Preserves single spaces between words and meaningful paragraph breaks.
   * @param {string} text
   * @returns {string}
   */
  function removeAllUnnecessaryWhitespace(text) {
    return cleanText(text, {
      extraSpacesBetweenWords: true,
      trimLeadingSpaces: true,
      trimTrailingSpaces: true,
      removeExtraBlankLines: true,
      removeAllSpaces: false,
      removeTabs: true,
      trimOuterBlankLines: true,
    });
  }

  /**
   * Compute live word, character, non-space character, and line counts.
   * @param {string} text
   * @returns {{
   *   words: number,
   *   characters: number,
   *   charactersWithoutSpaces: number,
   *   lines: number
   * }}
   */
  function analyzeCleanedStats(text) {
    const normalized = typeof text === "string" ? text.replace(/\r\n?/g, "\n") : "";
    if (normalized.length === 0) {
      return {
        words: 0,
        characters: 0,
        charactersWithoutSpaces: 0,
        lines: 0,
      };
    }

    const trimmed = normalized.trim();
    const words = trimmed === "" ? 0 : trimmed.split(/\s+/).length;
    const graphemes = getGraphemes(normalized);
    let charactersWithoutSpaces = 0;

    for (let i = 0; i < graphemes.length; i += 1) {
      if (!/^\s+$/u.test(graphemes[i])) {
        charactersWithoutSpaces += 1;
      }
    }

    return {
      words: words,
      characters: graphemes.length,
      charactersWithoutSpaces: charactersWithoutSpaces,
      lines: normalized.split("\n").length,
    };
  }

  /**
   * Format integer values with thousand separators.
   * @param {number} value
   * @returns {string}
   */
  function formatNumber(value) {
    return value.toLocaleString("en-US");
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
   * Initialize Remove Extra Spaces DOM bindings.
   */
  function initRemoveExtraSpacesTool() {
    const inputEl = document.getElementById("res-input");
    const outputEl = document.getElementById("res-output");

    const optExtraSpaces = document.getElementById("opt-extra-spaces");
    const optTrimLeading = document.getElementById("opt-trim-leading");
    const optTrimTrailing = document.getElementById("opt-trim-trailing");
    const optExtraBlankLines = document.getElementById("opt-extra-blank-lines");
    const optRemoveAllSpaces = document.getElementById("opt-remove-all-spaces");
    const optRemoveTabs = document.getElementById("opt-remove-tabs");

    const applyStandardBtn = document.getElementById("res-apply-standard-btn");
    const resetOptionsBtn = document.getElementById("res-reset-options-btn");

    const cleanBtn = document.getElementById("res-clean-btn");
    const copyBtn = document.getElementById("res-copy-btn");
    const downloadBtn = document.getElementById("res-download-btn");
    const clearBtn = document.getElementById("res-clear-btn");
    const statusEl = document.getElementById("res-status");

    const wordsEl = document.getElementById("res-words");
    const charsEl = document.getElementById("res-chars");
    const charsNoSpacesEl = document.getElementById("res-chars-no-spaces");
    const linesEl = document.getElementById("res-lines");

    if (
      !inputEl ||
      !outputEl ||
      !optExtraSpaces ||
      !optTrimLeading ||
      !optTrimTrailing ||
      !optExtraBlankLines ||
      !optRemoveAllSpaces ||
      !optRemoveTabs ||
      !applyStandardBtn ||
      !resetOptionsBtn ||
      !cleanBtn ||
      !copyBtn ||
      !downloadBtn ||
      !clearBtn ||
      !wordsEl ||
      !charsEl ||
      !charsNoSpacesEl ||
      !linesEl
    ) {
      return;
    }

    let statusTimer = null;
    let trimOuterOnClean = true;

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

    function readOptions() {
      return {
        extraSpacesBetweenWords: optExtraSpaces.checked,
        trimLeadingSpaces: optTrimLeading.checked,
        trimTrailingSpaces: optTrimTrailing.checked,
        removeExtraBlankLines: optExtraBlankLines.checked,
        removeAllSpaces: optRemoveAllSpaces.checked,
        removeTabs: optRemoveTabs.checked,
        trimOuterBlankLines: trimOuterOnClean,
      };
    }

    function updateOutput() {
      const sourceText = inputEl.value;
      const cleaned = cleanText(sourceText, readOptions());
      outputEl.value = cleaned;

      const stats = analyzeCleanedStats(cleaned);
      wordsEl.textContent = formatNumber(stats.words);
      charsEl.textContent = formatNumber(stats.characters);
      charsNoSpacesEl.textContent = formatNumber(stats.charactersWithoutSpaces);
      linesEl.textContent = formatNumber(stats.lines);

      const hasInput = sourceText.length > 0;
      const hasOutput = cleaned.length > 0;
      cleanBtn.disabled = !hasInput;
      copyBtn.disabled = !hasOutput;
      downloadBtn.disabled = !hasOutput;
      clearBtn.disabled = !hasInput;
    }

    function syncPresetButtons() {
      const isStandard =
        optExtraSpaces.checked &&
        optTrimLeading.checked &&
        optTrimTrailing.checked &&
        optExtraBlankLines.checked &&
        optRemoveTabs.checked &&
        !optRemoveAllSpaces.checked;

      const isNone =
        !optExtraSpaces.checked &&
        !optTrimLeading.checked &&
        !optTrimTrailing.checked &&
        !optExtraBlankLines.checked &&
        !optRemoveTabs.checked &&
        !optRemoveAllSpaces.checked;

      trimOuterOnClean = isStandard;

      applyStandardBtn.classList.toggle("is-active", isStandard);
      applyStandardBtn.setAttribute("aria-pressed", String(isStandard));

      resetOptionsBtn.classList.toggle("is-active", isNone);
      resetOptionsBtn.setAttribute("aria-pressed", String(isNone));
    }

    inputEl.addEventListener("input", updateOutput);

    [
      optExtraSpaces,
      optTrimLeading,
      optTrimTrailing,
      optExtraBlankLines,
      optRemoveAllSpaces,
      optRemoveTabs,
    ].forEach(function (checkbox) {
      checkbox.addEventListener("change", function () {
        syncPresetButtons();
        updateOutput();
      });
    });

    applyStandardBtn.addEventListener("click", function () {
      optExtraSpaces.checked = true;
      optTrimLeading.checked = true;
      optTrimTrailing.checked = true;
      optExtraBlankLines.checked = true;
      optRemoveTabs.checked = true;
      optRemoveAllSpaces.checked = false;
      syncPresetButtons();
      updateOutput();
      showStatus("Applied all standard whitespace cleaning options.");
    });

    resetOptionsBtn.addEventListener("click", function () {
      optExtraSpaces.checked = false;
      optTrimLeading.checked = false;
      optTrimTrailing.checked = false;
      optExtraBlankLines.checked = false;
      optRemoveTabs.checked = false;
      optRemoveAllSpaces.checked = false;
      syncPresetButtons();
      updateOutput();
      showStatus("All cleaning options cleared.");
    });

    cleanBtn.addEventListener("click", function () {
      if (inputEl.value.length === 0) {
        return;
      }
      updateOutput();
      showStatus("Text cleaned.");
    });

    copyBtn.addEventListener("click", function () {
      if (outputEl.value.length === 0) {
        return;
      }
      copyTextToClipboard(outputEl.value).then(function (ok) {
        showStatus(ok ? "Cleaned text copied to clipboard." : "Unable to copy text.");
      });
    });

    downloadBtn.addEventListener("click", function () {
      if (outputEl.value.length === 0) {
        return;
      }
      const ok = downloadTextAsFile(outputEl.value, "texttools-hub-cleaned-text.txt");
      showStatus(
        ok
          ? "Downloaded texttools-hub-cleaned-text.txt."
          : "Download not supported in this browser."
      );
    });

    clearBtn.addEventListener("click", function () {
      inputEl.value = "";
      outputEl.value = "";
      updateOutput();
      showStatus("Text cleared.");
      inputEl.focus();
    });

    // Initial sync
    syncPresetButtons();
    updateOutput();
  }

  if (typeof document !== "undefined") {
    document.addEventListener("DOMContentLoaded", initRemoveExtraSpacesTool);
  }

  if (typeof module !== "undefined" && module.exports) {
    module.exports = {
      cleanText: cleanText,
      removeAllUnnecessaryWhitespace: removeAllUnnecessaryWhitespace,
      analyzeCleanedStats: analyzeCleanedStats,
    };
  }
})();
