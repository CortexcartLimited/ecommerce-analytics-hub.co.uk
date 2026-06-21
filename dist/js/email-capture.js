/**
 * Email Capture Module
 * Handles inline email capture form and exit-intent modal form submissions.
 * Validates email client-side, POSTs to API endpoint, and fires analytics events.
 *
 * Requirements: 10.2, 10.3
 */
var EmailCapture = (function () {
  'use strict';

  var API_ENDPOINT = 'https://YOUR-API-ID.execute-api.eu-west-2.amazonaws.com/prod/email-capture';

  /**
   * Validate email format.
   * Must contain exactly one @, non-empty local part, and domain with at least one dot.
   * @param {string} email
   * @returns {boolean}
   */
  function validate(email) {
    if (!email || typeof email !== 'string') {
      return false;
    }
    var trimmed = email.trim();
    var atIndex = trimmed.indexOf('@');
    // Must have exactly one @
    if (atIndex <= 0 || atIndex !== trimmed.lastIndexOf('@')) {
      return false;
    }
    var local = trimmed.substring(0, atIndex);
    var domain = trimmed.substring(atIndex + 1);
    // Local part must be non-empty
    if (local.length === 0) {
      return false;
    }
    // Domain must contain at least one dot and not start/end with dot
    if (domain.indexOf('.') === -1) {
      return false;
    }
    if (domain.indexOf('.') === 0 || domain.lastIndexOf('.') === domain.length - 1) {
      return false;
    }
    // Domain must have content on both sides of the dot
    if (domain.length < 3) {
      return false;
    }
    return true;
  }

  /**
   * Submit email capture to API.
   * @param {string} email
   * @param {string} type - "email-capture" or "exit-intent"
   * @returns {Promise<{success: boolean}>}
   */
  function submitEmail(email, type) {
    var body = {
      email: email.trim(),
      gdprConsent: true,
      type: 'email-capture',
      guide: 'comparison-guide',
      source: window.location.pathname
    };

    return fetch(API_ENDPOINT, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body)
    }).then(function (response) {
      if (!response.ok) {
        throw new Error('API responded with status ' + response.status);
      }
      return response.json();
    }).then(function (data) {
      return { success: true };
    }).catch(function () {
      return { success: false };
    });
  }

  /**
   * Toggle loading state on the email capture form button.
   * @param {HTMLElement} form
   * @param {boolean} loading
   */
  function setLoading(form, loading) {
    var btnText = form.querySelector('.email-capture-btn-text');
    var spinner = form.querySelector('.email-capture-spinner');
    var submitBtn = form.querySelector('[type="submit"]');

    if (btnText) {
      if (loading) {
        btnText.classList.add('d-none');
      } else {
        btnText.classList.remove('d-none');
      }
    }
    if (spinner) {
      if (loading) {
        spinner.classList.remove('d-none');
      } else {
        spinner.classList.add('d-none');
      }
    }
    if (submitBtn) {
      submitBtn.disabled = loading;
    }
  }

  /**
   * Handle the inline email capture form submission.
   * @param {Event} e
   */
  function handleEmailCaptureSubmit(e) {
    e.preventDefault();
    var form = document.getElementById('emailCaptureForm');
    var input = document.getElementById('emailCaptureInput');
    var successEl = document.getElementById('emailCaptureSuccess');
    var errorEl = document.getElementById('emailCaptureError');

    if (!form || !input) return;

    var email = input.value;

    // Hide previous messages
    if (successEl) successEl.classList.add('d-none');
    if (errorEl) errorEl.classList.add('d-none');

    // Validate
    if (!validate(email)) {
      input.classList.add('is-invalid');
      return;
    }
    input.classList.remove('is-invalid');

    // Show loading state
    setLoading(form, true);

    submitEmail(email, 'email-capture').then(function (result) {
      setLoading(form, false);
      if (result.success) {
        form.classList.add('d-none');
        if (successEl) successEl.classList.remove('d-none');
        // Fire analytics event
        if (typeof Analytics !== 'undefined' && Analytics.trackEvent) {
          Analytics.trackEvent('email_capture', { guide: 'comparison-guide' });
        }
      } else {
        if (errorEl) errorEl.classList.remove('d-none');
      }
    });
  }

  /**
   * Handle exit-intent modal form submission.
   * @param {Event} e
   */
  function handleExitIntentSubmit(e) {
    e.preventDefault();
    var form = document.getElementById('exitIntentForm');
    var input = document.getElementById('exitIntentEmail');

    if (!form || !input) return;

    var email = input.value;

    // Validate
    if (!validate(email)) {
      input.classList.add('is-invalid');
      return;
    }
    input.classList.remove('is-invalid');

    // Disable submit button during request
    var submitBtn = form.querySelector('[type="submit"]');
    if (submitBtn) submitBtn.disabled = true;

    submitEmail(email, 'exit-intent').then(function (result) {
      if (submitBtn) submitBtn.disabled = false;
      if (result.success) {
        // Replace form with success message
        form.innerHTML = '<div class="alert alert-success" role="alert">' +
          '<strong>Thank you!</strong> Check your inbox for the comparison guide.' +
          '</div>';
        // Fire analytics event
        if (typeof Analytics !== 'undefined' && Analytics.trackEvent) {
          Analytics.trackEvent('exit_intent_converted', {});
        }
      } else {
        // Show inline error
        var existingError = form.querySelector('.email-capture-error-msg');
        if (!existingError) {
          var errorDiv = document.createElement('div');
          errorDiv.className = 'alert alert-danger mt-2 email-capture-error-msg';
          errorDiv.setAttribute('role', 'alert');
          errorDiv.textContent = 'Something went wrong. Please try again.';
          form.appendChild(errorDiv);
        }
      }
    });
  }

  /**
   * Initialise the email capture module.
   * Attaches submit listeners to both forms if they exist in the DOM.
   */
  function init() {
    var emailCaptureForm = document.getElementById('emailCaptureForm');
    var exitIntentForm = document.getElementById('exitIntentForm');

    if (emailCaptureForm) {
      emailCaptureForm.addEventListener('submit', handleEmailCaptureSubmit);
    }
    if (exitIntentForm) {
      exitIntentForm.addEventListener('submit', handleExitIntentSubmit);
    }
  }

  // Public API
  return {
    init: init,
    validate: validate,
    submit: submitEmail
  };
})();

// Auto-initialise when DOM is ready
if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', EmailCapture.init);
} else {
  EmailCapture.init();
}
