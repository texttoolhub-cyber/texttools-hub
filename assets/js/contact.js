/**
 * TextTools Hub - Contact Form Validation & Web3Forms Submission Handler
 * Validates inquiries locally in the browser and submits to Web3Forms via fetch().
 */

(function () {
  "use strict";

  const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
  const WEB3FORMS_ENDPOINT = "https://api.web3forms.com/submit";
  const WEB3FORMS_ACCESS_KEY = "f9dd1788-35bf-4e83-a8b1-5fa200b5782b";

  /**
   * Validate contact form fields.
   * @param {{ name: string, email: string, subject: string, message: string }} values
   * @returns {{ valid: boolean, errors: Record<string, string> }}
   */
  function validateContactForm(values) {
    const errors = {};
    const name = typeof values.name === "string" ? values.name.trim() : "";
    const email = typeof values.email === "string" ? values.email.trim() : "";
    const subject = typeof values.subject === "string" ? values.subject.trim() : "";
    const message = typeof values.message === "string" ? values.message.trim() : "";

    if (name.length === 0) {
      errors.name = "Please enter your name.";
    } else if (name.length < 2) {
      errors.name = "Name must be at least 2 characters.";
    }

    if (email.length === 0) {
      errors.email = "Please enter your email address.";
    } else if (!EMAIL_REGEX.test(email)) {
      errors.email = "Please enter a valid email address (for example, name@example.com).";
    }

    if (subject.length === 0) {
      errors.subject = "Please enter a subject for your inquiry.";
    } else if (subject.length < 3) {
      errors.subject = "Subject must be at least 3 characters.";
    }

    if (message.length === 0) {
      errors.message = "Please enter your message.";
    } else if (message.length < 10) {
      errors.message = "Please provide a message of at least 10 characters.";
    }

    return {
      valid: Object.keys(errors).length === 0,
      errors: errors,
    };
  }

  /**
   * Build the JSON payload expected by Web3Forms.
   * @param {{ name: string, email: string, subject: string, message: string, botcheck?: boolean }} values
   */
  function buildWeb3FormsPayload(values) {
    const trimmedName = values.name.trim();
    const trimmedEmail = values.email.trim();
    const trimmedSubject = values.subject.trim();
    const trimmedMessage = values.message.trim();

    return {
      access_key: WEB3FORMS_ACCESS_KEY,
      name: trimmedName,
      email: trimmedEmail,
      subject: "Message from TextTools Hub: " + trimmedSubject,
      message: trimmedMessage,
      botcheck: Boolean(values.botcheck),
    };
  }

  /**
   * Initialize contact form listeners, accessible validation, and Web3Forms submission.
   */
  function initContactForm() {
    const form = document.getElementById("contact-form");
    const feedbackEl = document.getElementById("contact-feedback");
    const submitBtn = document.getElementById("contact-submit-btn");
    const botcheckInput = document.getElementById("contact-botcheck");

    if (!form || !feedbackEl || !submitBtn) {
      return;
    }

    const defaultSubmitText = submitBtn.textContent.trim() || "Submit Inquiry";
    let isSubmitting = false;

    const fields = {
      name: {
        input: document.getElementById("contact-name"),
        error: document.getElementById("error-name"),
      },
      email: {
        input: document.getElementById("contact-email"),
        error: document.getElementById("error-email"),
      },
      subject: {
        input: document.getElementById("contact-subject"),
        error: document.getElementById("error-subject"),
      },
      message: {
        input: document.getElementById("contact-message"),
        error: document.getElementById("error-message"),
      },
    };

    if (
      !fields.name.input ||
      !fields.email.input ||
      !fields.subject.input ||
      !fields.message.input
    ) {
      return;
    }

    function readValues() {
      return {
        name: fields.name.input.value,
        email: fields.email.input.value,
        subject: fields.subject.input.value,
        message: fields.message.input.value,
        botcheck: Boolean(botcheckInput && botcheckInput.checked),
      };
    }

    function setFieldError(key, message) {
      const field = fields[key];
      if (!field || !field.input || !field.error) {
        return;
      }

      if (message) {
        field.input.setAttribute("aria-invalid", "true");
        field.error.textContent = message;
        field.error.hidden = false;
      } else {
        field.input.setAttribute("aria-invalid", "false");
        field.error.textContent = "";
        field.error.hidden = true;
      }
    }

    function showFeedback(type, message) {
      feedbackEl.classList.remove(
        "form-feedback--success",
        "form-feedback--error",
        "form-feedback--info"
      );
      if (!message) {
        feedbackEl.hidden = true;
        feedbackEl.textContent = "";
        return;
      }
      if (type === "success") {
        feedbackEl.classList.add("form-feedback--success");
      } else if (type === "info") {
        feedbackEl.classList.add("form-feedback--info");
      } else {
        feedbackEl.classList.add("form-feedback--error");
      }
      feedbackEl.textContent = message;
      feedbackEl.hidden = false;
    }

    function setSubmittingState(submitting) {
      isSubmitting = submitting;
      submitBtn.disabled = submitting;
      submitBtn.setAttribute("aria-busy", submitting ? "true" : "false");
      submitBtn.textContent = submitting ? "Sending..." : defaultSubmitText;
    }

    Object.keys(fields).forEach(function (key) {
      fields[key].input.addEventListener("input", function () {
        if (fields[key].input.getAttribute("aria-invalid") === "true") {
          const singleCheck = validateContactForm(readValues());
          setFieldError(key, singleCheck.errors[key] || "");
        }
      });
    });

    form.addEventListener("submit", async function (event) {
      event.preventDefault();

      if (isSubmitting) {
        return;
      }

      const values = readValues();
      const result = validateContactForm(values);

      let firstInvalidInput = null;
      Object.keys(fields).forEach(function (key) {
        const msg = result.errors[key] || "";
        setFieldError(key, msg);
        if (msg && !firstInvalidInput) {
          firstInvalidInput = fields[key].input;
        }
      });

      if (!result.valid) {
        showFeedback(
          "error",
          "Please review and fix the highlighted fields before submitting."
        );
        if (firstInvalidInput) {
          firstInvalidInput.focus();
        }
        return;
      }

      const payload = buildWeb3FormsPayload(values);
      setSubmittingState(true);
      showFeedback("info", "Sending your inquiry, please wait...");

      try {
        const response = await fetch(WEB3FORMS_ENDPOINT, {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Accept: "application/json",
          },
          body: JSON.stringify(payload),
        });

        let data = null;
        try {
          data = await response.json();
        } catch (_parseError) {
          data = null;
        }

        if (response.ok && data && data.success === true) {
          form.reset();
          Object.keys(fields).forEach(function (key) {
            setFieldError(key, "");
          });
          showFeedback(
            "success",
            "Thank you, " +
              payload.name +
              ". Your message has been sent successfully. We appreciate you contacting TextTools Hub."
          );
        } else {
          const errorDetail =
            data && typeof data.message === "string" && data.message.trim()
              ? data.message.trim()
              : "The submission service could not accept your request right now.";
          showFeedback(
            "error",
            "Unable to send your message (" +
              errorDetail +
              "). Your text has been preserved—please try again in a moment."
          );
        }
      } catch (_networkError) {
        showFeedback(
          "error",
          "Network error while trying to send your message. Your text has been preserved—please check your connection and try again."
        );
      } finally {
        setSubmittingState(false);
      }
    });
  }

  if (typeof document !== "undefined") {
    document.addEventListener("DOMContentLoaded", initContactForm);
  }

  if (typeof module !== "undefined" && module.exports) {
    module.exports = {
      validateContactForm: validateContactForm,
      buildWeb3FormsPayload: buildWeb3FormsPayload,
    };
  }
})();
