/* ==========================================================================
   Bawing Travels - Form Validation JavaScript
   Handles client-side validation and demo submission for:
   1. #tripInquiryForm (index.html and pages/plan-your-trip.html)
   2. #contactForm (pages/contact.html)
   ========================================================================== */

document.addEventListener("DOMContentLoaded", function () {
  const showFieldError = function (field, errorId, message) {
    const errorEl = document.getElementById(errorId);
    field.classList.add("is-invalid");
    field.setAttribute("aria-invalid", "true");
    if (errorEl) {
      errorEl.innerHTML = '<i class="bi bi-exclamation-circle-fill" aria-hidden="true"></i><span>' + message + "</span>";
      errorEl.classList.add("visible");
    }
  };

  const clearFieldError = function (field, errorId) {
    const errorEl = document.getElementById(errorId);
    field.classList.remove("is-invalid");
    field.removeAttribute("aria-invalid");
    if (errorEl) {
      errorEl.textContent = "";
      errorEl.classList.remove("visible");
    }
  };

  const isValidEmail = function (emailValue) {
    return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(emailValue);
  };

  const getTodayLocalISO = function () {
    const now = new Date();
    const year = now.getFullYear();
    const month = String(now.getMonth() + 1).padStart(2, "0");
    const day = String(now.getDate()).padStart(2, "0");
    return year + "-" + month + "-" + day;
  };

  // Helper to attach live error clearing + submit validation to any form
  const setupDemoForm = function (formEl, successEl, fieldsConfig) {
    if (!formEl) {
      return;
    }

    fieldsConfig.forEach(function (item) {
      if (item.el) {
        const events = Array.isArray(item.evt) ? item.evt : [item.evt];
        events.forEach(function (eventName) {
          item.el.addEventListener(eventName, function () {
            clearFieldError(item.el, item.errorId);
          });
        });
      }
    });

    formEl.addEventListener("submit", function (event) {
      // Always prevent real form submission (no backend/API connected)
      event.preventDefault();

      if (successEl) {
        successEl.classList.add("d-none");
      }

      let firstInvalidField = null;
      fieldsConfig.forEach(function (item) {
        if (!item.el) {
          return;
        }
        const errorMessage = item.validate(item.el.value, item.el);
        if (errorMessage) {
          showFieldError(item.el, item.errorId, errorMessage);
          firstInvalidField = firstInvalidField || item.el;
        } else {
          clearFieldError(item.el, item.errorId);
        }
      });

      if (firstInvalidField) {
        firstInvalidField.focus();
        return;
      }

      // Show front-end demo success alert and reset inputs
      if (successEl) {
        successEl.classList.remove("d-none");
        successEl.scrollIntoView({ behavior: "smooth", block: "nearest" });
      }
      formEl.reset();
    });
  };

  // 1. Custom Trip Inquiry Form (#tripInquiryForm on index.html and pages/plan-your-trip.html)
  const tripInquiryForm = document.getElementById("tripInquiryForm");
  if (tripInquiryForm) {
    const travelDateEl = document.getElementById("travelDate");
    if (travelDateEl) {
      travelDateEl.setAttribute("min", getTodayLocalISO());
    }

    setupDemoForm(
      tripInquiryForm,
      document.getElementById("tripInquirySuccess"),
      [
        {
          el: document.getElementById("fullName"),
          errorId: "fullNameError",
          evt: "input",
          validate: function (val) {
            return val.trim() ? "" : "Please enter your full name.";
          }
        },
        {
          el: document.getElementById("emailAddress"),
          errorId: "emailAddressError",
          evt: "input",
          validate: function (val) {
            const trimmed = val.trim();
            if (!trimmed) {
              return "Please enter your email address.";
            }
            return isValidEmail(trimmed)
              ? ""
              : "Please enter a valid email address (e.g., name@example.com).";
          }
        },
        {
          el: document.getElementById("country"),
          errorId: "countryError",
          evt: "change",
          validate: function (val) {
            return val ? "" : "Please select your country.";
          }
        },
        {
          el: document.getElementById("travelers"),
          errorId: "travelersError",
          evt: "change",
          validate: function (val) {
            return val ? "" : "Please select the number of travelers.";
          }
        },
        {
          el: travelDateEl,
          errorId: "travelDateError",
          evt: ["input", "change"],
          validate: function (val, el) {
            if (el && el.validity && el.validity.badInput) {
              return "Please enter a valid travel start date.";
            }
            const trimmed = val.trim();
            if (!trimmed) {
              return "";
            }
            return trimmed < getTodayLocalISO()
              ? "Please select today or a future travel start date."
              : "";
          }
        },
        {
          el: document.getElementById("tripDays"),
          errorId: "tripDaysError",
          evt: ["input", "change"],
          validate: function (val, el) {
            if (el && el.validity && el.validity.badInput) {
              return "Please enter a number of days between 1 and 60.";
            }
            const trimmed = val.trim();
            if (!trimmed) {
              return "";
            }
            if (!/^\d+$/.test(trimmed)) {
              return "Please enter a whole number of days between 1 and 60.";
            }
            const days = Number(trimmed);
            if (days < 1 || days > 60) {
              return "Please enter a number of days between 1 and 60.";
            }
            return "";
          }
        }
      ]
    );
  }

  // 2. Contact Us Page Form (#contactForm)
  const contactForm = document.getElementById("contactForm");
  if (contactForm) {
    setupDemoForm(
      contactForm,
      document.getElementById("contactFormSuccess"),
      [
        {
          el: document.getElementById("contactFullName"),
          errorId: "contactFullNameError",
          evt: "input",
          validate: function (val) {
            return val.trim() ? "" : "Please enter your full name.";
          }
        },
        {
          el: document.getElementById("contactEmail"),
          errorId: "contactEmailError",
          evt: "input",
          validate: function (val) {
            const trimmed = val.trim();
            if (!trimmed) {
              return "Please enter your email address.";
            }
            return isValidEmail(trimmed)
              ? ""
              : "Please enter a valid email address (e.g., name@example.com).";
          }
        },
        {
          el: document.getElementById("contactSubject"),
          errorId: "contactSubjectError",
          evt: "input",
          validate: function (val) {
            return val.trim() ? "" : "Please enter a subject for your message.";
          }
        },
        {
          el: document.getElementById("contactDestination"),
          errorId: "contactDestinationError",
          evt: "change",
          validate: function (val) {
            return val ? "" : "Please select a travel destination.";
          }
        },
        {
          el: document.getElementById("contactMessage"),
          errorId: "contactMessageError",
          evt: "input",
          validate: function (val) {
            return val.trim() ? "" : "Please enter your message.";
          }
        }
      ]
    );
  }
});
