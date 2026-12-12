/**
 * Firestore backup for public enquiry forms (contact + wholesale).
 * Collection: `enquiries` — ensure Firestore rules allow create from unauthenticated clients, e.g.:
 * match /enquiries/{id} { allow create: if true; allow read: if false; }
 */
function getPublicFirestoreDb() {
  if (typeof firebase === 'undefined' || !window.__ZURRUQ_FIREBASE_CONFIG) {
    return null;
  }
  try {
    if (!firebase.apps.length) {
      firebase.initializeApp(window.__ZURRUQ_FIREBASE_CONFIG);
    }
    return firebase.firestore();
  } catch (err) {
    console.error('[Zurruq] Firebase initializeApp failed:', err);
    return null;
  }
}

function buildFirestoreEnquiryPayload(formData) {
  const payload = {};
  formData.forEach((value, key) => {
    if (key.startsWith('_')) return;
    const prev = payload[key];
    if (prev === undefined) payload[key] = value;
    else if (value != null && String(value).trim() !== '') payload[key] = value;
  });
  return payload;
}

async function saveEnquiryToFirestore(formData) {
  const db = getPublicFirestoreDb();
  if (!db) {
    console.warn(
      '[Zurruq] Firestore skipped: add firebase-app-compat, firestore-compat, and firebase-public-config.js before main.js.'
    );
    return;
  }
  const data = buildFirestoreEnquiryPayload(formData);
  try {
    await db.collection('enquiries').add({
      ...data,
      submittedAt: firebase.firestore.FieldValue.serverTimestamp(),
      sourcePage: typeof window !== 'undefined' ? window.location.pathname : '',
    });
    console.log('[Zurruq] Enquiry written to Firestore collection "enquiries".');
  } catch (err) {
    console.error('[Zurruq] Firestore write failed:', err.code || err.name, err.message, err);
    throw err;
  }
}

document.addEventListener('DOMContentLoaded', () => {
  const mobileToggle = document.querySelector('.mobile-toggle');
  const mobileMenu = document.querySelector('.mobile-menu');
  if (mobileToggle && mobileMenu) {
    let scrim = document.getElementById('mobile-menu-scrim');
    if (!scrim) {
      scrim = document.createElement('div');
      scrim.id = 'mobile-menu-scrim';
      scrim.className = 'mobile-menu-scrim';
      scrim.setAttribute('aria-hidden', 'true');
      mobileMenu.parentNode.insertBefore(scrim, mobileMenu);
    }
    const toggleMenu = (force) => {
      const currentlyOpen = mobileMenu.classList.contains('open');
      const isOpen = typeof force === 'boolean' ? force : !currentlyOpen;
      mobileToggle.classList.toggle('open', isOpen);
      mobileMenu.classList.toggle('open', isOpen);
      scrim.classList.toggle('is-open', isOpen);
      mobileToggle.setAttribute('aria-expanded', isOpen);
      mobileMenu.setAttribute('aria-hidden', !isOpen);
      scrim.setAttribute('aria-hidden', !isOpen);
      document.body.style.overflow = isOpen ? 'hidden' : '';
      if (isOpen) {
        const firstLink = mobileMenu.querySelector('a');
        if (firstLink) setTimeout(() => firstLink.focus(), 100);
      }
    };
    mobileToggle.addEventListener('click', () => toggleMenu());
    scrim.addEventListener('click', () => {
      if (mobileMenu.classList.contains('open')) {
        toggleMenu(false);
        mobileToggle.focus();
      }
    });
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && mobileMenu.classList.contains('open')) {
        toggleMenu(false);
        mobileToggle.focus();
      }
    });
  }

  const header = document.querySelector('.site-header');
  if (header) {
    const syncHeaderScrolled = () => {
      header.classList.toggle('scrolled', window.scrollY > 60);
    };
    syncHeaderScrolled();
    window.addEventListener('scroll', syncHeaderScrolled);
  }

  const currentPath = window.location.pathname.split('/').pop() || 'index.html';
  document.querySelectorAll('.nav-link, .dropdown-card').forEach(link => {
    const href = link.getAttribute('href');
    if (!href) return;
    const linkPath = href.split('/').pop() || 'index.html';
    if (linkPath === currentPath) {
      link.classList.add('active');
      link.setAttribute('aria-current', 'page');
      const dropdown = link.closest('.nav-item-dropdown');
      if (dropdown) {
        const trigger = dropdown.querySelector('.dropdown-trigger');
        if (trigger) trigger.classList.add('active');
      }
    }
  });

  document.querySelectorAll('a[href^="#"]').forEach(anchor => {
    anchor.addEventListener('click', function (e) {
      const targetId = this.getAttribute('href');
      if (targetId === '#') return;
      const targetElement = document.querySelector(targetId);
      if (targetElement) {
        e.preventDefault();
        targetElement.scrollIntoView({ behavior: 'smooth' });
        if (mobileMenu && mobileMenu.classList.contains('open')) mobileToggle.click();
      }
    });
  });

  const qaForm = document.getElementById('qa-form');
  if (qaForm) {
    qaForm.addEventListener('submit', (e) => {
      e.preventDefault();
      if (validateForm(qaForm)) {
        const submitBtn = qaForm.querySelector('button[type="submit"]');
        submitBtn.textContent = 'Unlocking...';
        submitBtn.disabled = true;
        setTimeout(() => {
          document.querySelectorAll('.qa-doc-row.locked').forEach(row => {
            row.classList.remove('locked');
            const btn = row.querySelector('.btn');
            btn.innerHTML = 'Download <span class="arrow">↓</span>';
            btn.classList.remove('btn-secondary');
            btn.classList.add('btn-outline-dark');
          });
          qaForm.innerHTML = '<div style="padding: 40px; text-align: center; background: var(--cream); border-radius: var(--radius-md); border: 0.5px solid var(--border);"><h3>Access Granted</h3><p>You can now download all documents below.</p></div>';
        }, 800);
      }
    });
  }

  const contactForm = document.getElementById('contact-form');
  const enquiryType = document.getElementById('enquiry-type');
  if (contactForm && enquiryType) {
    const quoteFields = document.getElementById('quote-fields');
    const sampleFields = document.getElementById('sample-fields');
    const urlParams = new URLSearchParams(window.location.search);
    const typeParam = urlParams.get('type');
    if (typeParam === 'sample') enquiryType.value = 'sample';
    else if (typeParam === 'quote') enquiryType.value = 'quote';
    const quoteProduct = document.getElementById('quote-product');
    const requestedProduct = urlParams.get('product');
    if (typeParam === 'quote' && quoteProduct &&
        Array.from(quoteProduct.options).some(option => option.value === requestedProduct)) {
      quoteProduct.value = requestedProduct;
    }
    const updateFields = () => {
      if (quoteFields) quoteFields.style.display = enquiryType.value === 'quote' ? 'block' : 'none';
      if (sampleFields) sampleFields.style.display = enquiryType.value === 'sample' ? 'block' : 'none';
    };
    enquiryType.addEventListener('change', updateFields);
    updateFields();

    contactForm.addEventListener('submit', async (e) => {
      e.preventDefault();
      if (!validateForm(contactForm)) return;
      const submitBtn = contactForm.querySelector('button[type="submit"]');
      const submitLabelWholesale = submitBtn ? submitBtn.textContent.trim() : '';
      submitBtn.textContent = 'Sending...';
      submitBtn.disabled = true;
      const formData = new FormData(contactForm);
      try {
        const firestoreTask = saveEnquiryToFirestore(formData).catch((err) => {
          console.error('[Zurruq] Enquiry Firestore backup failed (email may still send):', err);
        });
        const response = await fetch('https://formspree.io/f/xbdpzrgo', {
          method: 'POST',
          body: formData,
          headers: { 'Accept': 'application/json' },
        });
        await firestoreTask;
        if (response.ok) {
          window.location.href = '/thankyou.html';
        } else {
          const errBody = await response.text().catch(() => '');
          console.error('[Zurruq] Formspree error:', response.status, errBody);
          submitBtn.textContent = submitLabelWholesale.includes('Sample')
            ? submitLabelWholesale
            : 'Send Enquiry →';
          submitBtn.disabled = false;
          alert('Something went wrong. Please try again.');
        }
      } catch (error) {
        console.error('[Zurruq] Contact form submit error:', error);
        submitBtn.textContent = submitLabelWholesale.includes('Sample')
          ? submitLabelWholesale
          : 'Send Enquiry →';
        submitBtn.disabled = false;
        alert('Something went wrong. Please try again.');
      }
    });
  }

  const fadeElements = document.querySelectorAll('.fade-up');
  const fadeObserver = new IntersectionObserver((entries) => {
    entries.forEach(entry => {
      if (entry.isIntersecting) {
        entry.target.classList.add('visible');
        fadeObserver.unobserve(entry.target);
      }
    });
  }, { rootMargin: '0px 0px -50px 0px', threshold: 0.1 });
  fadeElements.forEach(el => fadeObserver.observe(el));

  const chainLines = document.querySelectorAll('.chain-line-fill');
  if (chainLines.length) {
    const lineObserver = new IntersectionObserver((entries) => {
      entries.forEach((entry, i) => {
        if (entry.isIntersecting) {
          setTimeout(() => {
            entry.target.classList.add('animated');
          }, i * 180);
          lineObserver.unobserve(entry.target);
        }
      });
    }, { threshold: 0.5 });
    chainLines.forEach((line) => lineObserver.observe(line));
  }

  const dropdowns = document.querySelectorAll('.nav-item-dropdown');
  dropdowns.forEach(dropdown => {
    const trigger = dropdown.querySelector('.dropdown-trigger');
    const menu = dropdown.querySelector('.dropdown-menu');
    if (trigger && menu) {
      const toggleDropdown = (force) => {
        const isOpen = dropdown.classList.toggle('focus-within', force);
        trigger.setAttribute('aria-expanded', isOpen);
      };
      trigger.addEventListener('click', (e) => { e.preventDefault(); toggleDropdown(); });
      trigger.addEventListener('keydown', (e) => {
        if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); toggleDropdown(); }
        else if (e.key === 'Escape' && dropdown.classList.contains('focus-within')) { e.preventDefault(); toggleDropdown(false); trigger.focus(); }
        else if (e.key === 'ArrowDown' && dropdown.classList.contains('focus-within')) { e.preventDefault(); const firstLink = menu.querySelector('a'); if (firstLink) firstLink.focus(); }
      });
      menu.addEventListener('keydown', (e) => {
        const links = Array.from(menu.querySelectorAll('a'));
        const index = links.indexOf(document.activeElement);
        if (e.key === 'Escape') { e.preventDefault(); toggleDropdown(false); trigger.focus(); }
        else if (e.key === 'ArrowDown') { e.preventDefault(); if (index < links.length - 1) links[index + 1].focus(); }
        else if (e.key === 'ArrowUp') { e.preventDefault(); if (index > 0) links[index - 1].focus(); else trigger.focus(); }
      });
      document.addEventListener('click', (e) => { if (!dropdown.contains(e.target) && dropdown.classList.contains('focus-within')) toggleDropdown(false); });
      dropdown.addEventListener('focusout', (e) => { if (!dropdown.contains(e.relatedTarget)) toggleDropdown(false); });
    }
  });

  function validateForm(form) {
    let isValid = true;
    form.querySelectorAll('[required]').forEach(field => {
      const group = field.closest('.form-group');
      if (!group) return;
      if (!field.value.trim()) {
        group.classList.add('invalid');
        isValid = false;
      } else if (field.type === 'email' && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(field.value)) {
        group.classList.add('invalid');
        const error = group.querySelector('.form-error');
        if (error) error.textContent = 'Please enter a valid email address.';
        isValid = false;
      } else {
        group.classList.remove('invalid');
      }
      field.addEventListener('input', () => group.classList.remove('invalid'), { once: true });
    });
    return isValid;
  }

  const progressBar = document.querySelector('.scroll-progress');
  if (progressBar) {
    window.addEventListener('scroll', () => {
      const winScroll = document.body.scrollTop || document.documentElement.scrollTop;
      const height = document.documentElement.scrollHeight - document.documentElement.clientHeight;
      progressBar.style.width = (winScroll / height) * 100 + '%';
    });
  }
});
