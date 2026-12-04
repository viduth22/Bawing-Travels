/* ==========================================================================
   Bawing Travels - Main JavaScript
   ========================================================================== */

document.addEventListener("DOMContentLoaded", function () {
  // 1. Automatically set the current year in the footer
  const yearElement = document.getElementById("current-year");
  if (yearElement) {
    yearElement.textContent = new Date().getFullYear();
  }

  // 2. Navbar scroll transition (transparent over hero -> solid on scroll)
  const mainNavbar = document.getElementById("mainNavbar");
  if (mainNavbar && mainNavbar.classList.contains("navbar-overlay")) {
    const updateNavbarOnScroll = function () {
      if (window.scrollY > 50) {
        mainNavbar.classList.add("navbar-scrolled");
      } else {
        mainNavbar.classList.remove("navbar-scrolled");
      }
    };

    // Run once on load (in case the page opens scrolled down) and on scroll
    updateNavbarOnScroll();
    window.addEventListener("scroll", updateNavbarOnScroll, { passive: true });
  }

  // 3. Close mobile navbar automatically when clicking an in-page link
  const navbarMenu = document.getElementById("navbarMenu");
  if (navbarMenu && typeof bootstrap !== "undefined") {
    const navLinks = navbarMenu.querySelectorAll(".nav-link, .btn-nav-cta");
    navLinks.forEach(function (link) {
      link.addEventListener("click", function () {
        if (navbarMenu.classList.contains("show")) {
          const bsCollapse = bootstrap.Collapse.getOrCreateInstance(navbarMenu);
          bsCollapse.hide();
        }
      });
    });
  }
});
