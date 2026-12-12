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

  // 4. Homepage scroll-based navbar active state (only runs on index.html)
  if (navbarMenu) {
    const heroSection = document.getElementById("hero");
    const toursSection = document.getElementById("popular-tours");
    const destinationsSection = document.getElementById("destinations");
    const experiencesSection = document.getElementById("why-choose-bawing-travels");

    const homeLink = navbarMenu.querySelector('.nav-link[href="index.html"]');
    const toursLink = navbarMenu.querySelector('.nav-link[href="#popular-tours"]');
    const destinationsLink = navbarMenu.querySelector('.nav-link[href="pages/destinations.html"]');
    const experiencesLink = navbarMenu.querySelector('.nav-link[href="#why-choose-bawing-travels"]');

    if (
      heroSection &&
      toursSection &&
      destinationsSection &&
      experiencesSection &&
      homeLink &&
      toursLink &&
      destinationsLink &&
      experiencesLink
    ) {
      const sectionNavMap = [
        { section: heroSection, link: homeLink },
        { section: toursSection, link: toursLink },
        { section: destinationsSection, link: destinationsLink },
        { section: experiencesSection, link: experiencesLink }
      ];

      const setActiveNavLink = function (activeLink) {
        sectionNavMap.forEach(function (item) {
          const isActive = item.link === activeLink;
          item.link.classList.toggle("active", isActive);
          if (isActive) {
            item.link.setAttribute("aria-current", "page");
          } else {
            item.link.removeAttribute("aria-current");
          }
        });
      };

      const updateActiveNavFromScroll = function () {
        const navHeight = mainNavbar ? mainNavbar.offsetHeight : 76;
        const scrollMarker = window.scrollY + navHeight + 28;
        let currentLink = homeLink;

        if (window.scrollY >= 40) {
          sectionNavMap.forEach(function (item) {
            const sectionTop = item.section.getBoundingClientRect().top + window.scrollY;
            if (scrollMarker >= sectionTop) {
              currentLink = item.link;
            }
          });
        }

        setActiveNavLink(currentLink);
      };

      let ticking = false;
      const scheduleNavUpdate = function () {
        if (!ticking) {
          ticking = true;
          window.requestAnimationFrame(function () {
            updateActiveNavFromScroll();
            ticking = false;
          });
        }
      };

      if ("IntersectionObserver" in window) {
        const sectionObserver = new IntersectionObserver(
          function () {
            scheduleNavUpdate();
          },
          {
            rootMargin: "-80px 0px -55% 0px",
            threshold: [0, 0.1]
          }
        );

        sectionNavMap.forEach(function (item) {
          sectionObserver.observe(item.section);
        });
      }

      window.addEventListener("scroll", scheduleNavUpdate, { passive: true });
      window.addEventListener("resize", scheduleNavUpdate, { passive: true });
      window.addEventListener("hashchange", updateActiveNavFromScroll);
      window.addEventListener("load", updateActiveNavFromScroll);
      updateActiveNavFromScroll();
    }
  }
});
