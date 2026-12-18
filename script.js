(() => {
  'use strict';

  const prefersReducedMotion = () =>
    Boolean(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);

  /* --------------------------------------------------------------------------
   * 1. Copyright year
   * ----------------------------------------------------------------------- */
  const initYear = () => {
    const yearEl = document.querySelector('#year');
    if (yearEl) {
      yearEl.textContent = String(new Date().getFullYear());
    }
  };

  /* --------------------------------------------------------------------------
   * 2. Sticky header scroll state & mobile navigation drawer
   * ----------------------------------------------------------------------- */
  const initHeaderAndNav = () => {
    const header = document.querySelector('#site-header');
    const menuButton = document.querySelector('.menu-toggle');
    const nav = document.querySelector('#site-nav');

    if (header) {
      const updateScrolled = () => {
        header.classList.toggle('is-scrolled', window.scrollY > 12);
      };
      updateScrolled();
      window.addEventListener('scroll', updateScrolled, { passive: true });
    }

    if (!menuButton || !nav) return;

    const setMenuOpen = (isOpen) => {
      nav.classList.toggle('is-open', isOpen);
      menuButton.classList.toggle('is-open', isOpen);
      menuButton.setAttribute('aria-expanded', String(isOpen));
      menuButton.setAttribute(
        'aria-label',
        isOpen ? 'Close navigation menu' : 'Open navigation menu'
      );
    };

    menuButton.addEventListener('click', () => {
      const nextOpen = !nav.classList.contains('is-open');
      setMenuOpen(nextOpen);
    });

    nav.querySelectorAll('a').forEach((link) => {
      link.addEventListener('click', () => {
        if (nav.classList.contains('is-open')) {
          setMenuOpen(false);
        }
      });
    });

    document.addEventListener('keydown', (event) => {
      if (event.key === 'Escape' && nav.classList.contains('is-open')) {
        setMenuOpen(false);
        menuButton.focus();
      }
    });

    document.addEventListener('click', (event) => {
      if (!nav.classList.contains('is-open')) return;
      if (header && !header.contains(event.target)) {
        setMenuOpen(false);
      }
    });

    window.addEventListener(
      'resize',
      () => {
        if (window.innerWidth >= 900 && nav.classList.contains('is-open')) {
          setMenuOpen(false);
        }
      },
      { passive: true }
    );
  };

  /* --------------------------------------------------------------------------
   * 3. Active navigation link highlighting via IntersectionObserver
   * ----------------------------------------------------------------------- */
  const initActiveNav = () => {
    const navLinks = Array.from(document.querySelectorAll('#site-nav .nav-link[href^="#"]'));
    if (!navLinks.length || typeof IntersectionObserver === 'undefined') return;

    const linkById = new Map();
    const sections = [];

    navLinks.forEach((link) => {
      const hash = link.getAttribute('href');
      if (!hash || hash.length < 2) return;
      const target = document.querySelector(hash);
      if (target) {
        linkById.set(target.id, link);
        sections.push(target);
      }
    });

    if (!sections.length) return;

    const setActiveLink = (activeId) => {
      navLinks.forEach((link) => {
        const isMatch = activeId && linkById.get(activeId) === link;
        link.classList.toggle('is-active', Boolean(isMatch));
        if (isMatch) {
          link.setAttribute('aria-current', 'location');
        } else {
          link.removeAttribute('aria-current');
        }
      });
    };

    const visibleSections = new Map();

    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            visibleSections.set(entry.target.id, entry.intersectionRatio);
          } else {
            visibleSections.delete(entry.target.id);
          }
        });

        if (visibleSections.size === 0) {
          if (window.scrollY < 200) {
            setActiveLink(null);
          }
          return;
        }

        let bestId = null;
        let bestRatio = -1;
        visibleSections.forEach((ratio, id) => {
          if (ratio > bestRatio) {
            bestRatio = ratio;
            bestId = id;
          }
        });
        setActiveLink(bestId);
      },
      {
        rootMargin: '-22% 0px -58% 0px',
        threshold: [0, 0.2, 0.5, 0.8],
      }
    );

    sections.forEach((section) => observer.observe(section));
  };

  /* --------------------------------------------------------------------------
   * 4. Reusable accessible tab switcher (Hero Concept + Before/After)
   * ----------------------------------------------------------------------- */
  const initTabSwitcher = ({ rootSelector, tabSelector, panelSelector, tabAttr, panelAttr }) => {
    const roots = document.querySelectorAll(rootSelector);
    roots.forEach((root) => {
      const tabs = Array.from(root.querySelectorAll(tabSelector));
      const panels = Array.from(root.querySelectorAll(panelSelector));
      if (!tabs.length || !panels.length) return;

      const activate = (tab, { moveFocus = false } = {}) => {
        const key = tab.getAttribute(tabAttr);
        if (!key) return;

        tabs.forEach((item) => {
          const isSelected = item === tab;
          item.classList.toggle('is-active', isSelected);
          item.setAttribute('aria-selected', String(isSelected));
          item.setAttribute('tabindex', isSelected ? '0' : '-1');
        });

        panels.forEach((panel) => {
          const isMatch = panel.getAttribute(panelAttr) === key;
          panel.classList.toggle('is-active', isMatch);
          panel.hidden = !isMatch;
        });

        if (moveFocus) {
          tab.focus();
        }
      };

      tabs.forEach((tab, index) => {
        tab.addEventListener('click', () => activate(tab));

        tab.addEventListener('keydown', (event) => {
          let targetIndex = null;
          if (event.key === 'ArrowRight' || event.key === 'ArrowDown') {
            targetIndex = (index + 1) % tabs.length;
          } else if (event.key === 'ArrowLeft' || event.key === 'ArrowUp') {
            targetIndex = (index - 1 + tabs.length) % tabs.length;
          } else if (event.key === 'Home') {
            targetIndex = 0;
          } else if (event.key === 'End') {
            targetIndex = tabs.length - 1;
          }

          if (targetIndex !== null) {
            event.preventDefault();
            activate(tabs[targetIndex], { moveFocus: true });
          }
        });
      });
    });
  };

  /* --------------------------------------------------------------------------
   * 5. Work card expandable detail drawers
   * ----------------------------------------------------------------------- */
  const initWorkExpanders = () => {
    const toggles = document.querySelectorAll('[data-work-toggle]');
    toggles.forEach((button) => {
      const panelId = button.getAttribute('aria-controls');
      const panel = panelId ? document.getElementById(panelId) : null;
      if (!panel) return;

      const card = button.closest('.work-card');

      button.addEventListener('click', () => {
        const nextOpen = button.getAttribute('aria-expanded') !== 'true';
        button.setAttribute('aria-expanded', String(nextOpen));
        panel.hidden = !nextOpen;
        panel.classList.toggle('is-open', nextOpen);
        if (card) {
          card.classList.toggle('is-expanded', nextOpen);
        }
      });
    });
  };

  /* --------------------------------------------------------------------------
   * 6. FAQ Accordion
   * ----------------------------------------------------------------------- */
  const initFaqAccordion = () => {
    const accordions = document.querySelectorAll('[data-accordion]');
    accordions.forEach((accordion) => {
      const triggers = Array.from(accordion.querySelectorAll('.faq-trigger'));
      if (!triggers.length) return;

      const setItemState = (trigger, isOpen) => {
        const panelId = trigger.getAttribute('aria-controls');
        const panel = panelId ? document.getElementById(panelId) : null;
        const item = trigger.closest('.faq-item');

        trigger.setAttribute('aria-expanded', String(isOpen));
        if (item) {
          item.classList.toggle('is-open', isOpen);
        }
        if (panel) {
          panel.hidden = !isOpen;
        }
      };

      triggers.forEach((trigger, index) => {
        trigger.addEventListener('click', () => {
          const nextOpen = trigger.getAttribute('aria-expanded') !== 'true';
          triggers.forEach((other) => {
            if (other !== trigger) {
              setItemState(other, false);
            }
          });
          setItemState(trigger, nextOpen);
        });

        trigger.addEventListener('keydown', (event) => {
          let targetIndex = null;
          if (event.key === 'ArrowDown') {
            targetIndex = (index + 1) % triggers.length;
          } else if (event.key === 'ArrowUp') {
            targetIndex = (index - 1 + triggers.length) % triggers.length;
          } else if (event.key === 'Home') {
            targetIndex = 0;
          } else if (event.key === 'End') {
            targetIndex = triggers.length - 1;
          }

          if (targetIndex !== null) {
            event.preventDefault();
            triggers[targetIndex].focus();
          }
        });
      });
    });
  };

  /* --------------------------------------------------------------------------
   * 7. Contact business-type chips, prefill links & Web3Forms submission
   * ----------------------------------------------------------------------- */
  const initContactForm = () => {
    const form = document.querySelector('#contact-form');
    const chipGroup = document.querySelector('[data-chip-group]');
    const businessTypeInput = document.querySelector('#business-type-input');
    const messageField = document.querySelector('#field-message');
    const chips = chipGroup ? Array.from(chipGroup.querySelectorAll('.chip-btn[data-chip]')) : [];

    const selectChipByValue = (value, { toggleOff = false } = {}) => {
      if (!chips.length) return;
      let activeValue = '';

      chips.forEach((chip) => {
        const chipVal = chip.getAttribute('data-chip') || '';
        const isTarget = chipVal === value;
        const wasActive = chip.classList.contains('is-active');
        const nextActive = isTarget ? !(toggleOff && wasActive) : false;

        chip.classList.toggle('is-active', nextActive);
        chip.setAttribute('aria-pressed', String(nextActive));
        if (nextActive) {
          activeValue = chipVal;
        }
      });

      if (businessTypeInput) {
        businessTypeInput.value = activeValue;
      }
    };

    chips.forEach((chip) => {
      chip.addEventListener('click', () => {
        const val = chip.getAttribute('data-chip') || '';
        selectChipByValue(val, { toggleOff: true });
      });
    });

    // Prefill links from Work cards ([data-prefill-business])
    document.querySelectorAll('[data-prefill-business]').forEach((link) => {
      link.addEventListener('click', () => {
        const business = link.getAttribute('data-prefill-business');
        if (business) {
          selectChipByValue(business, { toggleOff: false });
        }
        if (messageField && !messageField.value.trim()) {
          messageField.value = `Hi! I'd love a free website mockup for my ${business.toLowerCase()} business.`;
        }
      });
    });

    // Prefill links from Pricing cards ([data-prefill-plan])
    document.querySelectorAll('[data-prefill-plan]').forEach((link) => {
      link.addEventListener('click', () => {
        const plan = link.getAttribute('data-prefill-plan');
        if (!plan || !messageField) return;
        const current = messageField.value.trim();
        if (!current) {
          messageField.value = `Hi! I'm interested in ${plan} and would love to start with a free mockup.`;
        } else if (!current.includes(plan)) {
          messageField.value = `Interested in ${plan}.\n${current}`;
        }
      });
    });

    if (!form) return;

    const status = document.querySelector('#form-status') || document.querySelector('.form-success');
    const submitButton = form.querySelector('.submit-button');
    const submitIcon = submitButton ? submitButton.querySelector('span') : null;
    const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

    const requiredFields = Array.from(form.querySelectorAll('[required]'));

    const setStatus = (message, state = '') => {
      if (!status) return;
      status.textContent = message;
      status.classList.remove('form-error', 'is-error', 'is-success');
      if (state === 'error') {
        status.classList.add('form-error', 'is-error');
      } else if (state === 'success') {
        status.classList.add('is-success');
      }
    };

    const clearFieldError = (field) => {
      field.classList.remove('is-invalid');
      field.removeAttribute('aria-invalid');
    };

    requiredFields.forEach((field) => {
      field.addEventListener('input', () => {
        if (field.classList.contains('is-invalid')) {
          clearFieldError(field);
        }
      });
    });

    const validateForm = () => {
      let firstInvalid = null;
      let errorMessage = '';

      requiredFields.forEach((field) => {
        const value = field.value.trim();
        let valid = Boolean(value);

        if (valid && field.type === 'email') {
          valid = emailPattern.test(value);
          if (!valid && !errorMessage) {
            errorMessage = 'Please enter a valid email address so we can reply to you.';
          }
        }

        if (!valid) {
          field.classList.add('is-invalid');
          field.setAttribute('aria-invalid', 'true');
          if (!firstInvalid) {
            firstInvalid = field;
          }
        } else {
          clearFieldError(field);
        }
      });

      if (firstInvalid) {
        firstInvalid.focus();
        setStatus(
          errorMessage || 'Please fill in the highlighted fields before sending your note.',
          'error'
        );
        return false;
      }

      return true;
    };

    form.addEventListener('submit', async (event) => {
      event.preventDefault();

      if (!validateForm()) return;

      const accessKeyInput = form.elements.access_key;
      const accessKey = accessKeyInput ? accessKeyInput.value.trim() : '';

      if (!accessKey || accessKey === 'YOUR_WEB3FORMS_ACCESS_KEY') {
        setStatus(
          'The contact form is almost ready. Add your Web3Forms access key to connect it to your inbox.',
          'error'
        );
        return;
      }

      if (submitButton) submitButton.disabled = true;
      if (submitIcon) submitIcon.textContent = '…';
      setStatus('Sending your note…');

      try {
        const response = await fetch('https://api.web3forms.com/submit', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
          body: JSON.stringify(Object.fromEntries(new FormData(form))),
        });
        const result = await response.json();
        if (!response.ok || !result.success) {
          throw new Error(result.message || 'Please try again in a moment.');
        }

        setStatus('Thank you! We received your note.', 'success');
        form.reset();
        requiredFields.forEach(clearFieldError);
        selectChipByValue('');
      } catch (error) {
        setStatus(
          (error && error.message) ||
            'Sorry, your note could not be sent. Please email us directly.',
          'error'
        );
      } finally {
        if (submitButton) submitButton.disabled = false;
        if (submitIcon) submitIcon.textContent = '↗';
      }
    });
  };

  /* --------------------------------------------------------------------------
   * 8. Scroll-reveal IntersectionObserver
   * ----------------------------------------------------------------------- */
  const initScrollReveal = () => {
    const revealEls = Array.from(document.querySelectorAll('[data-reveal]'));
    if (!revealEls.length) return;

    if (prefersReducedMotion() || typeof IntersectionObserver === 'undefined') {
      revealEls.forEach((el) => el.classList.add('is-visible'));
      return;
    }

    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add('is-visible');
            observer.unobserve(entry.target);
          }
        });
      },
      {
        threshold: 0.08,
        rootMargin: '0px 0px -40px 0px',
      }
    );

    revealEls.forEach((el) => observer.observe(el));
  };

  /* --------------------------------------------------------------------------
   * Initialize all modules
   * ----------------------------------------------------------------------- */
  const init = () => {
    initYear();
    initHeaderAndNav();
    initActiveNav();
    initTabSwitcher({
      rootSelector: '[data-switcher="hero"]',
      tabSelector: '.switcher-tab[data-tab]',
      panelSelector: '.concept-panel[data-panel]',
      tabAttr: 'data-tab',
      panelAttr: 'data-panel',
    });
    initTabSwitcher({
      rootSelector: '[data-compare]',
      tabSelector: '.compare-tab[data-compare-tab]',
      panelSelector: '.compare-panel[data-compare-panel]',
      tabAttr: 'data-compare-tab',
      panelAttr: 'data-compare-panel',
    });
    initWorkExpanders();
    initFaqAccordion();
    initContactForm();
    initScrollReveal();
  };

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init, { once: true });
  } else {
    init();
  }
})();
