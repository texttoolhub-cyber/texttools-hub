/**
 * TextTools Hub - Duplicate Line Remover Tool
 * Removes duplicate lines locally in the browser with configurable matching options.
 */

(function () {
  "use strict";

  /**
   * Remove duplicate and/or empty lines based on the supplied options.
   * Preserves original line order, Unicode characters, punctuation, and numbers.
   * @param {string} text
   * @param {{
   *   removeDuplicates?: boolean,
   *   caseSensitive?: boolean,
   *   trimWhitespace?: boolean,
   *   removeEmptyLines?: boolean,
   *   keepFirstOccurrence?: boolean
   * }} options
   * @returns {{
   *   output: string,
   *   originalLines: number,
   *   duplicatesRemoved: number,
   *   remainingLines: number
   * }}
   */
  function processDuplicateLines(text, options) {
    const raw = typeof text === "string" ? text : "";
    if (raw.length === 0) {
      return {
        output: "",
        originalLines: 0,
        duplicatesRemoved: 0,
        remainingLines: 0,
      };
    }

    const opts = {
      removeDuplicates:
        options && options.removeDuplicates !== undefined
          ? Boolean(options.removeDuplicates)
          : true,
      caseSensitive:
        options && options.caseSensitive !== undefined
          ? Boolean(options.caseSensitive)
          : true,
      trimWhitespace:
        options && options.trimWhitespace !== undefined
          ? Boolean(options.trimWhitespace)
          : false,
      removeEmptyLines:
        options && options.removeEmptyLines !== undefined
          ? Boolean(options.removeEmptyLines)
          : false,
      keepFirstOccurrence:
        options && options.keepFirstOccurrence !== undefined
          ? Boolean(options.keepFirstOccurrence)
          : true,
    };

    const normalized = raw.replace(/\r\n?/g, "\n");
    const allLines = normalized.split("\n");
    const originalLines = allLines.length;

    const workingLines = opts.removeEmptyLines
      ? allLines.filter(function (line) {
          return line.trim().length > 0;
        })
      : allLines;

    if (!opts.removeDuplicates) {
      return {
        output: workingLines.join("\n"),
        originalLines: originalLines,
        duplicatesRemoved: 0,
        remainingLines: workingLines.length,
      };
    }

    function makeComparisonKey(line) {
      const base = opts.trimWhitespace ? line.trim() : line;
      return opts.caseSensitive ? base : base.toLocaleLowerCase();
    }

    let resultLines = [];

    if (opts.keepFirstOccurrence) {
      const seen = new Set();
      for (let i = 0; i < workingLines.length; i += 1) {
        const line = workingLines[i];
        const key = makeComparisonKey(line);
        if (!seen.has(key)) {
          seen.add(key);
          resultLines.push(line);
        }
      }
    } else {
      const seenFromEnd = new Set();
      const reversedKept = [];
      for (let i = workingLines.length - 1; i >= 0; i -= 1) {
        const line = workingLines[i];
        const key = makeComparisonKey(line);
        if (!seenFromEnd.has(key)) {
          seenFromEnd.add(key);
          reversedKept.push(line);
        }
      }
      resultLines = reversedKept.reverse();
    }

    return {
      output: resultLines.join("\n"),
      originalLines: originalLines,
      duplicatesRemoved: workingLines.length - resultLines.length,
      remainingLines: resultLines.length,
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
   * Initialize Duplicate Line Remover DOM listeners.
   */
  function initDuplicateLineRemoverTool() {
    const inputEl = document.getElementById("dlr-input");
    const outputEl = document.getElementById("dlr-output");

    const optRemoveDups = document.getElementById("opt-dlr-remove-dups");
    const optCaseSensitive = document.getElementById("opt-dlr-case-sensitive");
    const optTrimWhitespace = document.getElementById("opt-dlr-trim-whitespace");
    const optRemoveEmpty = document.getElementById("opt-dlr-remove-empty");
    const optKeepFirst = document.getElementById("opt-dlr-keep-first");

    const originalLinesEl = document.getElementById("dlr-original-lines");
    const removedLinesEl = document.getElementById("dlr-removed-lines");
    const remainingLinesEl = document.getElementById("dlr-remaining-lines");

    const removeBtn = document.getElementById("dlr-remove-btn");
    const copyBtn = document.getElementById("dlr-copy-btn");
    const downloadBtn = document.getElementById("dlr-download-btn");
    const clearBtn = document.getElementById("dlr-clear-btn");
    const statusEl = document.getElementById("dlr-status");

    if (
      !inputEl ||
      !outputEl ||
      !optRemoveDups ||
      !optCaseSensitive ||
      !optTrimWhitespace ||
      !optRemoveEmpty ||
      !optKeepFirst ||
      !originalLinesEl ||
      !removedLinesEl ||
      !remainingLinesEl ||
      !removeBtn ||
      !copyBtn ||
      !downloadBtn ||
      !clearBtn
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
        }, 3500);
      }
    }

    function readOptions() {
      return {
        removeDuplicates: optRemoveDups.checked,
        caseSensitive: optCaseSensitive.checked,
        trimWhitespace: optTrimWhitespace.checked,
        removeEmptyLines: optRemoveEmpty.checked,
        keepFirstOccurrence: optKeepFirst.checked,
      };
    }

    function updateResults() {
      const sourceText = inputEl.value;
      const result = processDuplicateLines(sourceText, readOptions());

      outputEl.value = result.output;
      originalLinesEl.textContent = formatNumber(result.originalLines);
      removedLinesEl.textContent = formatNumber(result.duplicatesRemoved);
      remainingLinesEl.textContent = formatNumber(result.remainingLines);

      const hasInput = sourceText.length > 0;
      const hasOutput = result.output.length > 0;
      copyBtn.disabled = !hasOutput;
      downloadBtn.disabled = !hasOutput;
      clearBtn.disabled = !hasInput;

      return result;
    }

    inputEl.addEventListener("input", updateResults);

    [
      optRemoveDups,
      optCaseSensitive,
      optTrimWhitespace,
      optRemoveEmpty,
      optKeepFirst,
    ].forEach(function (checkbox) {
      checkbox.addEventListener("change", updateResults);
    });

    removeBtn.addEventListener("click", function () {
      if (inputEl.value.trim().length === 0 && inputEl.value.length === 0) {
        showStatus("Please enter or paste some text first to remove duplicate lines.");
        inputEl.focus();
        return;
      }

      const result = updateResults();
      if (result.duplicatesRemoved === 0) {
        showStatus("Processed lines: no duplicate lines found.");
      } else {
        const label = result.duplicatesRemoved === 1 ? "line" : "lines";
        showStatus(
          "Removed " + formatNumber(result.duplicatesRemoved) + " duplicate " + label + "."
        );
      }
    });

    copyBtn.addEventListener("click", function () {
      if (outputEl.value.length === 0) {
        return;
      }
      copyTextToClipboard(outputEl.value).then(function (ok) {
        showStatus(ok ? "Result copied to clipboard." : "Unable to copy result.");
      });
    });

    downloadBtn.addEventListener("click", function () {
      if (outputEl.value.length === 0) {
        return;
      }
      const ok = downloadTextAsFile(outputEl.value, "texttools-hub-unique-lines.txt");
      showStatus(
        ok
          ? "Downloaded texttools-hub-unique-lines.txt."
          : "Download not supported in this browser."
      );
    });

    clearBtn.addEventListener("click", function () {
      inputEl.value = "";
      outputEl.value = "";
      updateResults();
      showStatus("Text cleared.");
      inputEl.focus();
    });

    // Initial sync
    updateResults();
  }

  if (typeof document !== "undefined") {
    document.addEventListener("DOMContentLoaded", initDuplicateLineRemoverTool);
  }

  if (typeof module !== "undefined" && module.exports) {
    module.exports = {
      processDuplicateLines: processDuplicateLines,
    };
  }
})();
