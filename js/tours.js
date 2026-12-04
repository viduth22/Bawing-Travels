/* ==========================================================================
   Bawing Travels - Tour Page JavaScript (pages/tours/*.html)
   Requires js/main.js for shared navbar and footer behavior.
   ========================================================================== */

document.addEventListener("DOMContentLoaded", function () {
  // Smooth scroll for in-page tour section links (e.g., #tour-itinerary, #tour-cta)
  const inPageLinks = document.querySelectorAll('a[href^="#tour-"]');
  inPageLinks.forEach(function (link) {
    link.addEventListener("click", function (event) {
      const targetId = link.getAttribute("href");
      const targetEl = targetId ? document.querySelector(targetId) : null;
      if (targetEl) {
        event.preventDefault();
        targetEl.scrollIntoView({ behavior: "smooth", block: "start" });
      }
    });
  });
});
