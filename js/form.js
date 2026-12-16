/* ==========================================================================
   Bawing Travels - Form Validation & Gmail Compose Inquiry JavaScript
   Handles client-side validation, Gmail Compose URL generation, popup-block
   fallback handling, and optional user-triggered WhatsApp follow-up for:
   1. #tripInquiryForm (index.html and pages/plan-your-trip.html)
   2. #contactForm (pages/contact.html)
   ========================================================================== */

document.addEventListener("DOMContentLoaded", function () {
  const GMAIL_BASE_URL = "https://mail.google.com/mail/?view=cm&fs=1&to=bawingtravels@gmail.com";
  const GMAIL_SUBJECT = "New Sri Lanka Tour Inquiry - Bawing Travels";
  const WHATSAPP_NUMBER = "94775957830";

  const showFieldError = function (field, errorId, message) {
    const errorEl = document.getElementById(errorId);
    field.classList.add("is-invalid");
    field.setAttribute("aria-invalid", "true");
    if (errorEl) {
      errorEl.innerHTML =
        '<i class="bi bi-exclamation-circle-fill" aria-hidden="true"></i><span>' +
        message +
        "</span>";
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

  const getCheckedValues = function (formEl, fieldName) {
    const checked = formEl.querySelectorAll('input[name="' + fieldName + '"]:checked');
    return Array.prototype.map.call(checked, function (el) {
      return el.value;
    });
  };

  const buildGmailComposeUrl = function (bodyText) {
    const params = new URLSearchParams({
      su: GMAIL_SUBJECT,
      body: bodyText
    });
    return GMAIL_BASE_URL + "&" + params.toString();
  };

  const getTripDaysText = function (payload) {
    if (payload.tripDays) {
      return payload.tripDays + (payload.tripDays === "1" ? " day" : " days");
    }
    return payload.tripDuration || "Not specified";
  };

  const buildTripEmailBody = function (payload) {
    const lines = [
      "Hello Bawing Travels,",
      "",
      "New Sri Lanka Tour Inquiry:",
      "",
      "Full Name: " + payload.fullName,
      "Email Address: " + payload.emailAddress,
      "Country: " + payload.country,
      "Number of Travelers: " + payload.travelers,
      "Preferred Travel Date: " + (payload.travelDate || "Not specified"),
      "Number of Days: " + getTripDaysText(payload),
      "Selected Destinations: " +
        (payload.destinations.length > 0 ? payload.destinations.join(", ") : "None selected"),
      "Selected Travel Interests: " +
        (payload.interests.length > 0 ? payload.interests.join(", ") : "None selected"),
      "Special Requests: " + (payload.specialRequests || "None provided")
    ];

    return lines.join("\n");
  };

  const buildTripWhatsAppUrl = function (payload) {
    const lines = [
      "Hello Bawing Travels, here is my Sri Lanka trip inquiry:",
      "",
      "Full Name: " + payload.fullName,
      "Email Address: " + payload.emailAddress,
      "Country: " + payload.country,
      "Number of Travelers: " + payload.travelers,
      "Preferred Travel Date: " + (payload.travelDate || "Not specified"),
      "Number of Days: " + getTripDaysText(payload),
      "Selected Destinations: " +
        (payload.destinations.length > 0 ? payload.destinations.join(", ") : "None selected"),
      "Selected Travel Interests: " +
        (payload.interests.length > 0 ? payload.interests.join(", ") : "None selected"),
      "Special Requests: " + (payload.specialRequests || "None provided")
    ];

    return "https://wa.me/" + WHATSAPP_NUMBER + "?text=" + encodeURIComponent(lines.join("\n"));
  };

  const buildContactEmailBody = function (payload) {
    const lines = [
      "Hello Bawing Travels,",
      "",
      "New Contact Inquiry:",
      "",
      "Full Name: " + payload.fullName,
      "Email Address: " + payload.email,
      "Phone Number: " + (payload.phone || "Not provided"),
      "Travel Destination: " + payload.destination,
      "Subject: " + payload.subject,
      "Message: " + payload.message
    ];

    return lines.join("\n");
  };

  const buildContactWhatsAppUrl = function (payload) {
    const lines = [
      "Hello Bawing Travels, here is my contact inquiry:",
      "",
      "Full Name: " + payload.fullName,
      "Email Address: " + payload.email,
      "Phone Number: " + (payload.phone || "Not provided"),
      "Travel Destination: " + payload.destination,
      "Subject: " + payload.subject,
      "Message: " + payload.message
    ];

    return "https://wa.me/" + WHATSAPP_NUMBER + "?text=" + encodeURIComponent(lines.join("\n"));
  };

  const setupInquiryForm = function (options) {
    const formEl = options.formEl;
    if (!formEl) {
      return;
    }

    const successEl = options.successEl;
    const errorAlertEl = options.errorAlertEl;
    const errorAlertMsgEl = options.errorAlertMsgEl;
    const gmailFallbackBtn = options.gmailFallbackBtn;
    const whatsappBtn = options.whatsappBtn;
    const fieldsConfig = options.fieldsConfig;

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

    const showOpenError = function (message, gmailUrl) {
      if (errorAlertMsgEl) {
        errorAlertMsgEl.textContent = message;
      }
      if (gmailFallbackBtn) {
        gmailFallbackBtn.setAttribute("href", gmailUrl || GMAIL_BASE_URL);
        gmailFallbackBtn.classList.remove("d-none");
      }
      if (errorAlertEl) {
        errorAlertEl.classList.remove("d-none");
        errorAlertEl.scrollIntoView({ behavior: "smooth", block: "nearest" });
      }
    };

    formEl.addEventListener("submit", function (event) {
      event.preventDefault();

      if (successEl) {
        successEl.classList.add("d-none");
      }
      if (errorAlertEl) {
        errorAlertEl.classList.add("d-none");
      }
      if (gmailFallbackBtn) {
        gmailFallbackBtn.classList.add("d-none");
        gmailFallbackBtn.setAttribute("href", GMAIL_BASE_URL);
      }
      if (whatsappBtn) {
        whatsappBtn.classList.add("d-none");
        whatsappBtn.setAttribute("href", "https://wa.me/" + WHATSAPP_NUMBER);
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

      const payload = options.collectPayload();
      const gmailUrl = buildGmailComposeUrl(options.buildEmailBody(payload));
      const whatsappUrl = options.buildWhatsAppUrl(payload);

      let gmailWindow = null;
      try {
        gmailWindow = window.open(gmailUrl, "_blank");
      } catch (err) {
        gmailWindow = null;
      }

      const openedSuccessfully = Boolean(gmailWindow && gmailWindow.closed !== true);
      if (!openedSuccessfully) {
        showOpenError(
          "We could not open a new Gmail tab automatically (your browser may have blocked the pop-up). Your entered details are preserved—please allow pop-ups and try again, or click Open Gmail Draft below.",
          gmailUrl
        );
        return;
      }

      try {
        gmailWindow.opener = null;
        if (typeof gmailWindow.focus === "function") {
          gmailWindow.focus();
        }
      } catch (err) {
        // Ignore cross-origin window property restrictions
      }

      // Only clear the form after the Gmail compose tab has opened successfully
      formEl.reset();

      if (whatsappBtn) {
        whatsappBtn.setAttribute("href", whatsappUrl);
        whatsappBtn.classList.remove("d-none");
      }

      if (successEl) {
        successEl.classList.remove("d-none");
        successEl.scrollIntoView({ behavior: "smooth", block: "nearest" });
      }
    });
  };

  // 1. Custom Trip Inquiry Form (#tripInquiryForm on index.html and pages/plan-your-trip.html)
  const tripInquiryForm = document.getElementById("tripInquiryForm");
  if (tripInquiryForm) {
    const travelDateEl = document.getElementById("travelDate");
    if (travelDateEl) {
      travelDateEl.setAttribute("min", getTodayLocalISO());
    }

    const fullNameEl = document.getElementById("fullName");
    const emailAddressEl = document.getElementById("emailAddress");
    const countryEl = document.getElementById("country");
    const travelersEl = document.getElementById("travelers");
    const tripDaysEl = document.getElementById("tripDays");
    const tripDurationEl = document.getElementById("tripDuration");
    const specialRequestsEl = document.getElementById("specialRequests");

    setupInquiryForm({
      formEl: tripInquiryForm,
      successEl: document.getElementById("tripInquirySuccess"),
      errorAlertEl: document.getElementById("tripInquiryError"),
      errorAlertMsgEl: document.getElementById("tripInquiryErrorMessage"),
      gmailFallbackBtn: document.getElementById("tripInquiryGmailFallbackBtn"),
      whatsappBtn: document.getElementById("tripInquiryWhatsAppBtn"),
      fieldsConfig: [
        {
          el: fullNameEl,
          errorId: "fullNameError",
          evt: "input",
          validate: function (val) {
            return val.trim() ? "" : "Please enter your full name.";
          }
        },
        {
          el: emailAddressEl,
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
          el: countryEl,
          errorId: "countryError",
          evt: "change",
          validate: function (val) {
            return val ? "" : "Please select your country.";
          }
        },
        {
          el: travelersEl,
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
          el: tripDaysEl,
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
      ],
      collectPayload: function () {
        return {
          fullName: fullNameEl ? fullNameEl.value.trim() : "",
          emailAddress: emailAddressEl ? emailAddressEl.value.trim() : "",
          country: countryEl ? countryEl.value : "",
          travelers: travelersEl ? travelersEl.value : "",
          travelDate: travelDateEl ? travelDateEl.value.trim() : "",
          tripDays: tripDaysEl ? tripDaysEl.value.trim() : "",
          tripDuration: tripDurationEl ? tripDurationEl.value : "",
          destinations: getCheckedValues(tripInquiryForm, "destinations"),
          interests: getCheckedValues(tripInquiryForm, "interests"),
          specialRequests: specialRequestsEl ? specialRequestsEl.value.trim() : ""
        };
      },
      buildEmailBody: buildTripEmailBody,
      buildWhatsAppUrl: buildTripWhatsAppUrl
    });
  }

  // 2. Contact Us Page Form (#contactForm on pages/contact.html)
  const contactForm = document.getElementById("contactForm");
  if (contactForm) {
    const contactFullNameEl = document.getElementById("contactFullName");
    const contactEmailEl = document.getElementById("contactEmail");
    const contactPhoneEl = document.getElementById("contactPhone");
    const contactDestinationEl = document.getElementById("contactDestination");
    const contactSubjectEl = document.getElementById("contactSubject");
    const contactMessageEl = document.getElementById("contactMessage");

    setupInquiryForm({
      formEl: contactForm,
      successEl: document.getElementById("contactFormSuccess"),
      errorAlertEl: document.getElementById("contactFormError"),
      errorAlertMsgEl: document.getElementById("contactFormErrorMessage"),
      gmailFallbackBtn: document.getElementById("contactGmailFallbackBtn"),
      whatsappBtn: document.getElementById("contactWhatsAppBtn"),
      fieldsConfig: [
        {
          el: contactFullNameEl,
          errorId: "contactFullNameError",
          evt: "input",
          validate: function (val) {
            return val.trim() ? "" : "Please enter your full name.";
          }
        },
        {
          el: contactEmailEl,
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
          el: contactSubjectEl,
          errorId: "contactSubjectError",
          evt: "input",
          validate: function (val) {
            return val.trim() ? "" : "Please enter a subject for your message.";
          }
        },
        {
          el: contactDestinationEl,
          errorId: "contactDestinationError",
          evt: "change",
          validate: function (val) {
            return val ? "" : "Please select a travel destination.";
          }
        },
        {
          el: contactMessageEl,
          errorId: "contactMessageError",
          evt: "input",
          validate: function (val) {
            return val.trim() ? "" : "Please enter your message.";
          }
        }
      ],
      collectPayload: function () {
        return {
          fullName: contactFullNameEl ? contactFullNameEl.value.trim() : "",
          email: contactEmailEl ? contactEmailEl.value.trim() : "",
          phone: contactPhoneEl ? contactPhoneEl.value.trim() : "",
          destination: contactDestinationEl ? contactDestinationEl.value : "",
          subject: contactSubjectEl ? contactSubjectEl.value.trim() : "",
          message: contactMessageEl ? contactMessageEl.value.trim() : ""
        };
      },
      buildEmailBody: buildContactEmailBody,
      buildWhatsAppUrl: buildContactWhatsAppUrl
    });
  }
});
