/* scripts.js
   - Handles nav toggle, smooth offsets, reveal-on-scroll,
   - skill animations, project modal, project-card tilt effect,
   - contact form validation & simulated submission,
   - accessibility focus handling
*/

/* ---------- Utilities ---------- */
const $ = (sel, ctx = document) => ctx.querySelector(sel);
const $$ = (sel, ctx = document) => Array.from(ctx.querySelectorAll(sel));

/* ---------- DOM Ready ---------- */
document.addEventListener('DOMContentLoaded', () => {
  // Populate year
  $('#year').textContent = new Date().getFullYear();

  // Header nav toggle for mobile
  const html = document.documentElement;
  const navToggle = $('#nav-toggle');
  const header = $('#site-header');

  navToggle.addEventListener('click', () => {
    const expanded = navToggle.getAttribute('aria-expanded') === 'true';
    navToggle.setAttribute('aria-expanded', String(!expanded));
    html.classList.toggle('nav-open');
  });

  // Close mobile nav when link clicked
  $$('#primary-nav a').forEach(a => {
    a.addEventListener('click', () => {
      navToggle.setAttribute('aria-expanded', 'false');
      html.classList.remove('nav-open');
    });
  });

  // Smooth offset for sticky header (handles different header heights)
  const navLinks = $$('#primary-nav a');
  navLinks.forEach(link => {
    link.addEventListener('click', (e) => {
      // native anchor behavior will handle scroll-behavior: smooth, but offset required
      // prevent default and perform manual scroll to offset header
      const targetId = link.getAttribute('href');
      if (!targetId || !targetId.startsWith('#')) return;
      e.preventDefault();
      const target = document.querySelector(targetId);
      if (!target) return;
      const headerHeight = header.getBoundingClientRect().height;
      const top = Math.max(0, target.getBoundingClientRect().top + window.scrollY - headerHeight - 12);
      window.scrollTo({ top, behavior: 'smooth' });
      // move focus for accessibility
      setTimeout(() => target.setAttribute('tabindex','-1'), 300);
      setTimeout(() => target.focus(), 400);
    });
  });

  /* ---------- Reveal on scroll (IntersectionObserver) ---------- */
  const reveals = $$('.reveal');
  const revealObserver = new IntersectionObserver((entries) => {
    entries.forEach(entry => {
      if (entry.isIntersecting) {
        entry.target.classList.add('is-visible');
        // Trigger skill animations only when skills section appears
        if (entry.target.id === 'skills') {
          animateSkills();
        }
        // Unobserve for performance
        revealObserver.unobserve(entry.target);
      }
    });
  }, { threshold: 0.15 });

  reveals.forEach(r => revealObserver.observe(r));

  /* ---------- Skill animations ---------- */
  function animateSkills() {
    // Fill bars
    $$('.skill-bar').forEach(bar => {
      const value = parseInt(bar.getAttribute('data-value') || '0', 10);
      const fill = bar.querySelector('.skill-fill');
      if (fill) {
        // small timeout for smoothness
        setTimeout(() => fill.style.width = `${value}%`, 80);
      }
    });

    // Animate chips slightly based on data-prop
    $$('.chip').forEach((chip, i) => {
      const prop = parseInt(chip.getAttribute('data-prop') || '60', 10);
      chip.animate([
        { transform: 'translateY(8px) scale(.98)', opacity: 0.0 },
        { transform: 'translateY(0) scale(1)', opacity: 1.0 }
      ], {
        duration: 420,
        easing: 'cubic-bezier(.2,.9,.2,1)',
        delay: 60 * i
      });
      chip.style.transform = 'none';
    });
  }

  /* ---------- Project card interactivity ---------- */
  // Tilt effect & keyboard enter -> open details
  $$('.project-card').forEach(card => {
    // Mouse move tilt
    card.addEventListener('mousemove', (e) => {
      const rect = card.getBoundingClientRect();
      const px = (e.clientX - rect.left) / rect.width;
      const py = (e.clientY - rect.top) / rect.height;
      const rx = (py - 0.5) * 6; // rotateX
      const ry = (px - 0.5) * -8; // rotateY
      card.style.transform = `perspective(800px) rotateX(${rx}deg) rotateY(${ry}deg) translateZ(6px)`;
    });
    card.addEventListener('mouseleave', () => {
      card.style.transform = '';
    });

    // Click or keyboard opens modal
    const detailsBtn = card.querySelector('.view-details');
    const openFromCard = (e) => {
      e.stopPropagation();
      openProjectModal(card);
    };
    detailsBtn.addEventListener('click', openFromCard);

    // Allow Enter key on card to open details
    card.addEventListener('keydown', (ev) => {
      if (ev.key === 'Enter' || ev.key === ' ') {
        ev.preventDefault();
        openProjectModal(card);
      }
    });
  });

  /* ---------- Modal behavior ---------- */
  const modal = $('#project-modal');
  const modalTitle = $('#modal-title');
  const modalBody = $('#modal-body');
  const modalLive = $('#modal-live');
  const modalCode = $('#modal-code');
  const modalClose = $('.modal-close');

  let lastFocusedElement = null;

  function openProjectModal(card) {
    const data = card.getAttribute('data-project');
    let project = {};
    try { project = JSON.parse(data); } catch (err) { project = { title: 'Project', desc: 'Details unavailable.' }; }
    lastFocusedElement = document.activeElement;

    modalTitle.textContent = project.title || 'Project';
    modalBody.innerHTML = `
      <p>${project.desc || ''}</p>
      <p><strong>Tech:</strong> ${(project.tech || []).join(', ')}</p>
    `;
    modalLive.href = project.live || '#';
    modalCode.href = project.code || '#';

    modal.setAttribute('aria-hidden', 'false');
    document.body.style.overflow = 'hidden'; // prevent background scroll

    // focus management
    modalClose.focus();

    // trap focus within modal
    trapFocus(modal);
  }

  function closeModal() {
    modal.setAttribute('aria-hidden', 'true');
    document.body.style.overflow = '';
    // restore focus
    if (lastFocusedElement) lastFocusedElement.focus();
  }

  // close triggers
  modalClose.addEventListener('click', closeModal);
  modal.querySelector('[data-dismiss]')?.addEventListener('click', closeModal);

  // escape
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && modal.getAttribute('aria-hidden') === 'false') {
      closeModal();
    }
  });

  // click outside modal-panel closes
  modal.addEventListener('click', (e) => {
    if (e.target === modal) closeModal();
  });

  // Prevent click inside panel from closing
  modal.querySelector('.modal-panel').addEventListener('click', (e) => {
    e.stopPropagation();
  });

  // Helper: simple focus trap
  function trapFocus(container) {
    const focusable = container.querySelectorAll('a[href], button:not([disabled]), textarea, input, [tabindex]:not([tabindex="-1"])');
    const first = focusable[0];
    const last = focusable[focusable.length - 1];
    function handle(e) {
      if (e.key !== 'Tab') return;
      if (e.shiftKey && document.activeElement === first) {
        e.preventDefault();
        last.focus();
      } else if (!e.shiftKey && document.activeElement === last) {
        e.preventDefault();
        first.focus();
      }
    }
    container.addEventListener('keydown', handle);
    // cleanup when modal closes
    const observer = new MutationObserver(() => {
      if (container.getAttribute('aria-hidden') === 'true') {
        container.removeEventListener('keydown', handle);
        observer.disconnect();
      }
    });
    observer.observe(container, { attributes: true, attributeFilter: ['aria-hidden'] });
  }

  /* ---------- Contact form validation & simulated submission ---------- */
  const form = $('#contact-form');
  const status = $('#form-status');

  form.addEventListener('submit', (e) => {
    e.preventDefault();
    clearErrors();
    const formData = new FormData(form);
    const name = (formData.get('name') || '').trim();
    const email = (formData.get('email') || '').trim();
    const message = (formData.get('message') || '').trim();

    let ok = true;
    if (name.length < 2) {
      showError('name', 'Please enter your name (2+ characters).');
      ok = false;
    }
    if (!validateEmail(email)) {
      showError('email', 'Please enter a valid email address.');
      ok = false;
    }
    if (message.length < 10) {
      showError('message', 'Message should be 10 characters or more.');
      ok = false;
    }

    if (!ok) {
      status.textContent = 'Please fix the errors above.';
      status.style.color = '#cc1f1f';
      return;
    }

    // Simulate async submit
    const submitBtn = $('#submit-btn');
    submitBtn.disabled = true;
    submitBtn.textContent = 'Sending…';
    status.textContent = '';
    setTimeout(() => {
      // simulate success
      submitBtn.disabled = false;
      submitBtn.textContent = 'Send Message';
      status.textContent = 'Thanks — your message was sent (simulated). I’ll reply soon.';
      status.style.color = 'green';
      form.reset();
    }, 900);
  });

  function validateEmail(email) {
    // simple email regexp
    return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
  }
  function showError(field, msg) {
    const el = $(`#err-${field}`);
    if (el) {
      el.textContent = msg;
    }
  }
  function clearErrors() {
    $$('.field-error').forEach(el => el.textContent = '');
    status.textContent = '';
  }

  /* ---------- Small UX polish: reveal nav on scroll up (optional) ---------- */
  let lastScroll = window.scrollY;
  let ticking = false;
  window.addEventListener('scroll', () => {
    if (ticking) return;
    window.requestAnimationFrame(() => {
      const y = window.scrollY;
      if (y > lastScroll && y > 100) {
        header.style.transform = 'translateY(-100%)';
      } else {
        header.style.transform = '';
      }
      lastScroll = y;
      ticking = false;
    });
    ticking = true;
  });

});
