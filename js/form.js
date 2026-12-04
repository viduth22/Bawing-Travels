/* ==========================================================================
   Bawing Travels - Trip Inquiry Form JavaScript
   Handles client-side validation and demo submission for #tripInquiryForm.
   ========================================================================== */

document.addEventListener("DOMContentLoaded", function () {
  const tripInquiryForm = document.getElementById("tripInquiryForm");
  const tripInquirySuccess = document.getElementById("tripInquirySuccess");

  if (!tripInquiryForm) {
    return;
  }

  const fullNameInput = document.getElementById("fullName");
  const emailInput = document.getElementById("emailAddress");
  const countrySelect = document.getElementById("country");
  const travelersSelect = document.getElementById("travelers");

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

  const validateForm = function () {
    let firstInvalidField = null;

    // Full Name
    if (!fullNameInput.value.trim()) {
      showFieldError(fullNameInput, "fullNameError", "Please enter your full name.");
      firstInvalidField = firstInvalidField || fullNameInput;
    } else {
      clearFieldError(fullNameInput, "fullNameError");
    }

    // Email Address
    const emailValue = emailInput.value.trim();
    if (!emailValue) {
      showFieldError(emailInput, "emailAddressError", "Please enter your email address.");
      firstInvalidField = firstInvalidField || emailInput;
    } else if (!isValidEmail(emailValue)) {
      showFieldError(emailInput, "emailAddressError", "Please enter a valid email address (e.g., name@example.com).");
      firstInvalidField = firstInvalidField || emailInput;
    } else {
      clearFieldError(emailInput, "emailAddressError");
    }

    // Country
    if (!countrySelect.value) {
      showFieldError(countrySelect, "countryError", "Please select your country.");
      firstInvalidField = firstInvalidField || countrySelect;
    } else {
      clearFieldError(countrySelect, "countryError");
    }

    // Number of Travelers
    if (!travelersSelect.value) {
      showFieldError(travelersSelect, "travelersError", "Please select the number of travelers.");
      firstInvalidField = firstInvalidField || travelersSelect;
    } else {
      clearFieldError(travelersSelect, "travelersError");
    }

    return firstInvalidField;
  };

  // Clear errors as user updates fields
  [
    { el: fullNameInput, errorId: "fullNameError", evt: "input" },
    { el: emailInput, errorId: "emailAddressError", evt: "input" },
    { el: countrySelect, errorId: "countryError", evt: "change" },
    { el: travelersSelect, errorId: "travelersError", evt: "change" }
  ].forEach(function (item) {
    if (item.el) {
      item.el.addEventListener(item.evt, function () {
        clearFieldError(item.el, item.errorId);
      });
    }
  });

  tripInquiryForm.addEventListener("submit", function (event) {
    // Always prevent real form submission (no backend/API yet)
    event.preventDefault();

    if (tripInquirySuccess) {
      tripInquirySuccess.classList.add("d-none");
    }

    const firstInvalidField = validateForm();
    if (firstInvalidField) {
      firstInvalidField.focus();
      return;
    }

    // Show front-end demo success alert and reset inputs
    if (tripInquirySuccess) {
      tripInquirySuccess.classList.remove("d-none");
      tripInquirySuccess.scrollIntoView({ behavior: "smooth", block: "nearest" });
    }
    tripInquiryForm.reset();
  });
});
