/**
 * TextTools Hub - Case Converter Tool
 * Converts text across six case modes locally in the browser with full Unicode support.
 */

(function () {
  "use strict";

  const DEFAULT_MODE = "uppercase";
  const MINOR_TITLE_WORDS = new Set([
    "a",
    "an",
    "and",
    "as",
    "at",
    "but",
    "by",
    "for",
    "if",
    "in",
    "nor",
    "of",
    "on",
    "or",
    "per",
    "so",
    "the",
    "to",
    "up",
    "via",
    "yet",
  ]);

  const MODE_LABELS = {
    uppercase: "UPPERCASE",
    lowercase: "lowercase",
    title: "Title Case",
    sentence: "Sentence case",
    capitalized: "Capitalized Case",
    alternating: "aLtErNaTiNg CaSe",
  };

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
   * Lowercase a word and capitalize its first visible grapheme.
   * @param {string} word
   * @returns {string}
   */
  function capitalizeWord(word) {
    if (!word) {
      return "";
    }
    const lowerChars = getGraphemes(word.toLocaleLowerCase());
    if (lowerChars.length === 0) {
      return "";
    }
    return lowerChars[0].toLocaleUpperCase() + lowerChars.slice(1).join("");
  }

  /**
   * Convert entire string to uppercase.
   * @param {string} text
   * @returns {string}
   */
  function toUpperCase(text) {
    return text.toLocaleUpperCase();
  }

  /**
   * Convert entire string to lowercase.
   * @param {string} text
   * @returns {string}
   */
  function toLowerCase(text) {
    return text.toLocaleLowerCase();
  }

  /**
   * Capitalize the first letter of every word and lowercase remaining letters.
   * @param {string} text
   * @returns {string}
   */
  function toCapitalizedCase(text) {
    if (!text) {
      return "";
    }
    return text.toLocaleLowerCase().replace(
      /[\p{L}\p{N}]+(?:['’][\p{L}\p{N}]+)*/gu,
      function (word) {
        return capitalizeWord(word);
      }
    );
  }

  /**
   * Convert text to Title Case (capitalizes major words plus first/last word of each line).
   * @param {string} text
   * @returns {string}
   */
  function toTitleCase(text) {
    if (!text) {
      return "";
    }

    const wordRegex = /[\p{L}\p{N}]+(?:['’][\p{L}\p{N}]+)*/gu;
    const lines = text.split("\n");

    return lines
      .map(function (line) {
        const lowerLine = line.toLocaleLowerCase();
        const matches = Array.from(lowerLine.matchAll(wordRegex));
        if (matches.length === 0) {
          return lowerLine;
        }

        let result = "";
        let lastIndex = 0;

        matches.forEach(function (match, idx) {
          const word = match[0];
          const start = match.index;
          const between = lowerLine.slice(lastIndex, start);
          const isFirst = idx === 0;
          const isLast = idx === matches.length - 1;
          const afterColon = /:\s*$/.test(lowerLine.slice(0, start));

          result += between;
          if (!isFirst && !isLast && !afterColon && MINOR_TITLE_WORDS.has(word)) {
            result += word;
          } else {
            result += capitalizeWord(word);
          }

          lastIndex = start + word.length;
        });

        result += lowerLine.slice(lastIndex);
        return result;
      })
      .join("\n");
  }

  /**
   * Convert text to Sentence case (capitalizes the first letter of each sentence or line).
   * @param {string} text
   * @returns {string}
   */
  function toSentenceCase(text) {
    if (!text) {
      return "";
    }

    const lower = text.toLocaleLowerCase();
    return lower.replace(
      /(^["'“‘(\[\s]*|[.!?]+["'”’)\]]*\s+|\n+["'“‘(\[\s]*)([\p{L}])/gu,
      function (_match, prefix, firstLetter) {
        return prefix + firstLetter.toLocaleUpperCase();
      }
    );
  }

  /**
   * Convert text to aLtErNaTiNg CaSe, alternating letter casing while preserving non-letters.
   * @param {string} text
   * @returns {string}
   */
  function toAlternatingCase(text) {
    if (!text) {
      return "";
    }

    const graphemes = getGraphemes(text);
    let letterIndex = 0;

    return graphemes
      .map(function (g) {
        if (!/\p{L}/u.test(g)) {
          return g;
        }
        const converted =
          letterIndex % 2 === 0 ? g.toLocaleLowerCase() : g.toLocaleUpperCase();
        letterIndex += 1;
        return converted;
      })
      .join("");
  }

  const CONVERTERS = {
    uppercase: toUpperCase,
    lowercase: toLowerCase,
    title: toTitleCase,
    sentence: toSentenceCase,
    capitalized: toCapitalizedCase,
    alternating: toAlternatingCase,
  };

  /**
   * Convert text according to the specified mode.
   * @param {string} text
   * @param {string} mode
   * @returns {string}
   */
  function convertText(text, mode) {
    const normalized = typeof text === "string" ? text.replace(/\r\n?/g, "\n") : "";
    if (normalized === "") {
      return "";
    }
    const fn = CONVERTERS[mode] || CONVERTERS[DEFAULT_MODE];
    return fn(normalized);
  }

  /**
   * Compute live word and character counts.
   * @param {string} text
   * @returns {{
   *   words: number,
   *   characters: number,
   *   charactersWithoutSpaces: number,
   *   lines: number
   * }}
   */
  function analyzeCaseStats(text) {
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
   * Initialize Case Converter DOM interactions.
   */
  function initCaseConverterTool() {
    const inputEl = document.getElementById("case-input");
    const outputEl = document.getElementById("case-output");
    const modeButtons = document.querySelectorAll(".case-mode-btn");
    const activeModeEl = document.getElementById("case-active-mode");

    const wordsEl = document.getElementById("case-words");
    const charsEl = document.getElementById("case-chars");
    const charsNoSpacesEl = document.getElementById("case-chars-no-spaces");
    const linesEl = document.getElementById("case-lines");

    const copyBtn = document.getElementById("case-copy-btn");
    const downloadBtn = document.getElementById("case-download-btn");
    const clearBtn = document.getElementById("case-clear-btn");
    const statusEl = document.getElementById("case-status");

    if (
      !inputEl ||
      !outputEl ||
      modeButtons.length === 0 ||
      !wordsEl ||
      !charsEl ||
      !charsNoSpacesEl ||
      !linesEl ||
      !copyBtn ||
      !downloadBtn ||
      !clearBtn
    ) {
      return;
    }

    let currentMode = DEFAULT_MODE;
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

    function setActiveMode(mode) {
      currentMode = CONVERTERS[mode] ? mode : DEFAULT_MODE;
      modeButtons.forEach(function (btn) {
        const isMatch = btn.getAttribute("data-mode") === currentMode;
        btn.classList.toggle("is-active", isMatch);
        btn.setAttribute("aria-pressed", String(isMatch));
      });
      if (activeModeEl) {
        activeModeEl.textContent = MODE_LABELS[currentMode] || currentMode;
      }
    }

    function updateConverter() {
      const sourceText = inputEl.value;
      const converted = convertText(sourceText, currentMode);
      outputEl.value = converted;

      const stats = analyzeCaseStats(sourceText);
      wordsEl.textContent = formatNumber(stats.words);
      charsEl.textContent = formatNumber(stats.characters);
      charsNoSpacesEl.textContent = formatNumber(stats.charactersWithoutSpaces);
      linesEl.textContent = formatNumber(stats.lines);

      const isEmpty = sourceText.length === 0;
      copyBtn.disabled = isEmpty;
      downloadBtn.disabled = isEmpty;
      clearBtn.disabled = isEmpty;
    }

    inputEl.addEventListener("input", updateConverter);

    modeButtons.forEach(function (btn) {
      btn.addEventListener("click", function () {
        const mode = btn.getAttribute("data-mode");
        setActiveMode(mode);
        updateConverter();
        if (inputEl.value.length > 0) {
          showStatus("Converted to " + (MODE_LABELS[currentMode] || currentMode) + ".");
        }
      });
    });

    copyBtn.addEventListener("click", function () {
      if (outputEl.value.length === 0) {
        return;
      }
      copyTextToClipboard(outputEl.value).then(function (ok) {
        showStatus(ok ? "Converted text copied to clipboard." : "Unable to copy text.");
      });
    });

    downloadBtn.addEventListener("click", function () {
      if (outputEl.value.length === 0) {
        return;
      }
      const ok = downloadTextAsFile(outputEl.value, "texttools-hub-converted-text.txt");
      showStatus(
        ok ? "Downloaded texttools-hub-converted-text.txt." : "Download not supported in this browser."
      );
    });

    clearBtn.addEventListener("click", function () {
      inputEl.value = "";
      outputEl.value = "";
      updateConverter();
      showStatus("Text cleared.");
      inputEl.focus();
    });

    // Initialize state on load
    setActiveMode(currentMode);
    updateConverter();
  }

  if (typeof document !== "undefined") {
    document.addEventListener("DOMContentLoaded", initCaseConverterTool);
  }

  if (typeof module !== "undefined" && module.exports) {
    module.exports = {
      toUpperCase: toUpperCase,
      toLowerCase: toLowerCase,
      toTitleCase: toTitleCase,
      toSentenceCase: toSentenceCase,
      toCapitalizedCase: toCapitalizedCase,
      toAlternatingCase: toAlternatingCase,
      convertText: convertText,
      analyzeCaseStats: analyzeCaseStats,
    };
  }
})();
