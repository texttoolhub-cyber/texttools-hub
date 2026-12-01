/**
 * TextTools Hub - Main Client-Side Script
 * Handles responsive navigation and the homepage live word counter preview.
 */

(function () {
  "use strict";

  /**
   * Count words and characters in a given string.
   * Words are sequences of non-whitespace characters separated by whitespace.
   * @param {string} text
   * @returns {{ words: number, characters: number }}
   */
  function analyzeText(text) {
    const normalized = typeof text === "string" ? text : "";
    const trimmed = normalized.trim();
    const words = trimmed === "" ? 0 : trimmed.split(/\s+/).length;
    const characters = normalized.length;

    return { words, characters };
  }

  /**
   * Format integer counts with locale-aware grouping.
   * @param {number} value
   * @returns {string}
   */
  function formatCount(value) {
    return value.toLocaleString("en-US");
  }

  /**
   * Initialize responsive mobile navigation toggle.
   */
  function initNavigation() {
    const toggleBtn = document.querySelector(".nav-toggle");
    const nav = document.getElementById("primary-navigation");

    if (!toggleBtn || !nav) {
      return;
    }

    function setMenuOpen(isOpen) {
      nav.classList.toggle("is-open", isOpen);
      toggleBtn.setAttribute("aria-expanded", String(isOpen));
    }

    toggleBtn.addEventListener("click", function () {
      const isCurrentlyOpen = toggleBtn.getAttribute("aria-expanded") === "true";
      setMenuOpen(!isCurrentlyOpen);
    });

    nav.addEventListener("click", function (event) {
      if (event.target.closest("a")) {
        setMenuOpen(false);
      }
    });

    document.addEventListener("keydown", function (event) {
      if (event.key === "Escape" && nav.classList.contains("is-open")) {
        setMenuOpen(false);
        toggleBtn.focus();
      }
    });

    document.addEventListener("click", function (event) {
      if (
        nav.classList.contains("is-open") &&
        !nav.contains(event.target) &&
        !toggleBtn.contains(event.target)
      ) {
        setMenuOpen(false);
      }
    });
  }

  /**
   * Initialize the homepage word counter preview widget.
   */
  function initWordCounterPreview() {
    const textarea = document.getElementById("word-counter-input");
    const wordCountEl = document.getElementById("word-count");
    const charCountEl = document.getElementById("char-count");
    const clearBtn = document.getElementById("clear-text-btn");

    if (!textarea || !wordCountEl || !charCountEl || !clearBtn) {
      return;
    }

    function updateCounts() {
      const { words, characters } = analyzeText(textarea.value);
      wordCountEl.textContent = formatCount(words);
      charCountEl.textContent = formatCount(characters);
      clearBtn.disabled = characters === 0;
    }

    textarea.addEventListener("input", updateCounts);

    clearBtn.addEventListener("click", function () {
      textarea.value = "";
      updateCounts();
      textarea.focus();
    });

    // Sync initial state (handles browser form restoration on reload)
    updateCounts();
  }

  /**
   * Keep footer copyright year current.
   */
  function initFooterYear() {
    const yearEl = document.getElementById("current-year");
    if (yearEl) {
      yearEl.textContent = String(new Date().getFullYear());
    }
  }

  if (typeof document !== "undefined") {
    document.addEventListener("DOMContentLoaded", function () {
      initNavigation();
      initWordCounterPreview();
      initFooterYear();
    });
  }

  if (typeof module !== "undefined" && module.exports) {
    module.exports = { analyzeText };
  }
})();
