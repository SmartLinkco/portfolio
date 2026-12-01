/**
 * Main JavaScript for Stephen Gyan Bimpong's Portfolio
 * Handles: Navigation, Modals, Forms, Carousels and Ambient Effects
 */

const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const canHover = window.matchMedia('(hover: hover) and (pointer: fine)').matches;

document.addEventListener('DOMContentLoaded', () => {
    initNavigation();
    initAnimations();
    initModal();
    initForms();
    initInPersonCarousel();
    initTestimonialCarousel();
    initCursorEffect();
    initTypewriter();
    initTechParticles();
    initFloatingPulse();
    initYear();
    initWorkWithMe();
});

/* =========================================
   Work With Me: path picker
   ========================================= */
function getSelectedPath(form) {
    const checked = form.querySelector('input[name="path"]:checked');
    return checked ? checked.value : 'general';
}

function initWorkWithMe() {
    const form = document.getElementById('workForm');
    if (!form) return;

    const veritrackPanel = document.getElementById('veritrackPanel');
    const formFields = document.getElementById('workFields');
    const subjectInput = form.querySelector('input[name="subject"]');
    const messageLabel = document.getElementById('messageLabel');
    const message = document.getElementById('work-message');

    const copy = {
        project: { subject: 'Project', label: 'What are you building or fixing?', placeholder: 'The problem, who uses the system, and what success looks like.' },
        advisory: { subject: 'Advisory', label: 'What decision or system do you need help with?', placeholder: 'Your current setup, what is not working, and any deadlines.' },
        training: { subject: 'Team Training', label: 'Tell me about your team', placeholder: 'Team size, roles, what you want them to be able to do, and preferred format.' },
        speaking: { subject: 'Speaking/Media', label: 'Tell me about the event', placeholder: 'Event name, date, audience size, and the topic you have in mind.' },
        general: { subject: 'General Inquiry', label: 'Message', placeholder: 'How can I help?' },
        veritrack: { subject: 'VeriTrack', label: 'Message', placeholder: '' }
    };

    const update = () => {
        const path = getSelectedPath(form);
        const isVeritrack = path === 'veritrack';
        if (veritrackPanel) veritrackPanel.hidden = !isVeritrack;
        if (formFields) formFields.hidden = isVeritrack;

        // Show only the fields for this path; hidden fields are disabled so they are not submitted or validated
        form.querySelectorAll('[data-paths]').forEach(el => {
            const show = !isVeritrack && el.dataset.paths.split(' ').includes(path);
            el.hidden = !show;
            const inputs = el.matches('input, select, textarea') ? [el] : el.querySelectorAll('input, select, textarea');
            inputs.forEach(input => { input.disabled = !show; });
        });
        const c = copy[path] || copy.general;
        if (subjectInput) subjectInput.value = c.subject;
        if (messageLabel) messageLabel.textContent = c.label;
        if (message) message.placeholder = c.placeholder;
    };

    // Pre-select from ?type= (links across the site use it)
    const requested = new URLSearchParams(window.location.search).get('type');
    if (requested) {
        const option = form.querySelector(`input[name="path"][value="${CSS.escape(requested)}"]`);
        if (option) option.checked = true;
    }

    form.querySelectorAll('input[name="path"]').forEach(r => r.addEventListener('change', update));
    form.addEventListener('reset', () => setTimeout(update)); // keep fields in sync after a successful send
    update();
}

/* =========================================
   1. Mobile Navigation
   ========================================= */
function initNavigation() {
    const header = document.querySelector('header');
    const toggle = document.querySelector('.menu-toggle');
    if (!header || !toggle) return;

    const setOpen = (open) => {
        header.classList.toggle('nav-open', open);
        toggle.classList.toggle('active', open);
        toggle.setAttribute('aria-expanded', String(open));
    };

    toggle.addEventListener('click', () => setOpen(!header.classList.contains('nav-open')));

    // Close when a link is chosen, on Escape, or when the screen grows past the mobile breakpoint
    header.querySelectorAll('nav a').forEach(a => a.addEventListener('click', () => setOpen(false)));
    document.addEventListener('keydown', (e) => {
        if (e.key === 'Escape' && header.classList.contains('nav-open')) {
            setOpen(false);
            toggle.focus();
        }
    });
    window.matchMedia('(min-width: 769px)').addEventListener('change', (e) => {
        if (e.matches) setOpen(false);
    });
}

/* =========================================
   2. Scroll Animations (IntersectionObserver)
   ========================================= */
function initAnimations() {
    if (prefersReducedMotion || !('IntersectionObserver' in window)) return;

    const style = document.createElement('style');
    style.textContent = `
        .reveal-init { opacity: 0; transform: translateY(20px); transition: opacity 0.6s ease-out, transform 0.6s ease-out; }
        .reveal-init.fade-in-up { opacity: 1; transform: translateY(0); }
    `;
    document.head.appendChild(style);

    const observer = new IntersectionObserver((entries) => {
        entries.forEach(entry => {
            if (entry.isIntersecting) {
                entry.target.classList.add('fade-in-up');
                observer.unobserve(entry.target);
            }
        });
    }, { threshold: 0.1, rootMargin: '0px 0px -50px 0px' });

    document.querySelectorAll('section:not(.hero):not(.page-hero) > .container > *').forEach(el => {
        el.classList.add('reveal-init');
        observer.observe(el);
    });
}

/* =========================================
   3. Modal Logic
   ========================================= */
function initModal() {
    const modal = document.getElementById('registrationModal');
    let lastFocused = null;

    window.openModal = (packageName) => {
        if (!modal) return;
        resetRegistrationModal();
        const hiddenInput = document.getElementById('reg-package');
        if (hiddenInput) hiddenInput.value = packageName;

        lastFocused = document.activeElement;
        modal.classList.add('open');
        modal.setAttribute('aria-hidden', 'false');
        const firstInput = modal.querySelector('input:not([readonly]):not([tabindex="-1"])');
        if (firstInput) setTimeout(() => firstInput.focus(), 50);
    };

    window.closeModal = () => {
        if (!modal) return;
        modal.classList.remove('open');
        modal.setAttribute('aria-hidden', 'true');
        if (lastFocused && lastFocused.focus) lastFocused.focus();
    };

    if (!modal) return;

    modal.addEventListener('click', (e) => {
        if (e.target === modal) window.closeModal();
    });

    document.addEventListener('keydown', (e) => {
        if (e.key === 'Escape' && modal.classList.contains('open')) window.closeModal();
    });
}

// Put the registration modal back to its empty form state (after a success or error)
function resetRegistrationModal() {
    const form = document.getElementById('registrationForm');
    if (!form) return;
    const done = document.getElementById('regSuccess');
    if (done) done.remove();
    form.hidden = false;
    form.reset();
    const btn = form.querySelector('button[type="submit"]');
    if (btn) {
        btn.disabled = false;
        if (btn.dataset.label) btn.innerText = btn.dataset.label;
    }
    const status = document.getElementById('regStatus');
    if (status) {
        status.hidden = false;
        status.innerText = '';
    }
}

/* =========================================
   4. Form Submission & Payments
   ========================================= */
function initForms() {
    const scriptURL = 'https://script.google.com/macros/s/AKfycbxBc5nP71a-212pnxXdw9HKnPu2BJf0dmJ16NFxYwZ-SxKFOylN5x1Hacad2_KOjXFp/exec';
    const paystackPublicKey = 'pk_live_961d8aeef06ccf444219f7a67d9153f740959733';
    const contactEmail = 'mrgyan@veritrack.cloud';

    // Display prices (GHS). The backend re-checks the amount actually paid against its own price list.
    const prices = {
        'Foundations Program': 1500,
        'Career Accelerator Program': 4500,
        'Tech Leadership': 10000
    };

    const settings = {
        contactForm: { statusId: 'formStatus', type: 'contact' },
        registrationForm: { statusId: 'regStatus', type: 'payment' },
        hireForm: { statusId: 'hireStatus', type: 'engagement' },
        // Work With Me: project/advisory go to the Engagements sheet, everything else is a contact message
        workForm: {
            statusId: 'workStatus',
            type: (form) => (['project', 'advisory'].includes(getSelectedPath(form)) ? 'engagement' : 'contact'),
            prepare: (formData, type) => {
                if (type === 'engagement') formData.set('description', formData.get('message') || '');
            }
        }
    };

    const setStatus = (el, text, color) => {
        if (!el) return;
        el.innerText = text;
        el.style.color = color || '';
    };

    // POST to Apps Script and only resolve if the backend reports success
    const postToBackend = async (formData) => {
        const response = await fetch(scriptURL, { method: 'POST', body: formData });
        let result;
        try {
            result = await response.json();
        } catch (_) {
            throw new Error('Unexpected response from server');
        }
        if (!response.ok || !result || result.result !== 'success') {
            throw new Error((result && result.error) || 'Submission failed');
        }
        return result;
    };

    const showRegistrationSuccess = (form) => {
        form.hidden = true;
        const status = document.getElementById('regStatus');
        if (status) status.hidden = true;
        const done = document.createElement('div');
        done.id = 'regSuccess';
        done.style.cssText = 'text-align: center; padding: 2rem 1rem;';
        done.innerHTML = `
            <div style="font-size: 4rem; margin-bottom: 1rem;">✅</div>
            <h3 class="text-accent">Registration Complete!</h3>
            <p style="color: var(--text-secondary); margin-bottom: 2rem;">
                Your payment was verified and your spot has been reserved.<br>
                Check your email for the confirmation details.
            </p>
            <button type="button" class="btn btn-outline" onclick="window.closeModal()">Close</button>
        `;
        form.after(done);
    };

    for (const [formId, config] of Object.entries(settings)) {
        const form = document.getElementById(formId);
        if (!form) continue;

        form.addEventListener('submit', (e) => {
            e.preventDefault();

            const statusDiv = document.getElementById(config.statusId);
            const submitBtn = form.querySelector('button[type="submit"]');
            if (!submitBtn.dataset.label) submitBtn.dataset.label = submitBtn.innerText;
            const restoreButton = () => {
                submitBtn.disabled = false;
                submitBtn.innerText = submitBtn.dataset.label;
            };

            const formData = new FormData(form);
            const formType = typeof config.type === 'function' ? config.type(form) : config.type;
            formData.append('formType', formType);
            if (config.prepare) config.prepare(formData, formType);

            // Bots fill the hidden "website" field; quietly pretend success
            if (formData.get('website')) {
                setStatus(statusDiv, 'Thank you! Your message has been sent.', '#4ade80');
                form.reset();
                return;
            }

            setStatus(statusDiv, 'Processing...');
            submitBtn.disabled = true;

            if (formType !== 'payment') {
                postToBackend(formData)
                    .then(() => {
                        setStatus(statusDiv, 'Thank you! Check your email for a confirmation.', '#4ade80');
                        form.reset();
                        restoreButton();
                    })
                    .catch((err) => {
                        console.error('Submission error:', err.message);
                        setStatus(statusDiv, `Something went wrong. Please try again, or email ${contactEmail}.`, '#f87171');
                        restoreButton();
                    });
                return;
            }

            // ---- Payment flow ----
            const email = formData.get('email');
            const packageName = formData.get('package');
            const amount = prices[packageName];

            if (!amount) {
                setStatus(statusDiv, 'Error: Invalid package selected.', '#f87171');
                restoreButton();
                return;
            }
            if (typeof PaystackPop === 'undefined') {
                setStatus(statusDiv, `Payment service failed to load. Please refresh the page or email ${contactEmail}.`, '#f87171');
                restoreButton();
                return;
            }

            const handler = PaystackPop.setup({
                key: paystackPublicKey,
                email: email,
                amount: amount * 100, // pesewas
                currency: 'GHS',
                metadata: { package: packageName, name: formData.get('name') },
                callback: function (response) {
                    setStatus(statusDiv, 'Payment received. Confirming your registration...');
                    formData.append('reference', response.reference);
                    postToBackend(formData)
                        .then(() => showRegistrationSuccess(form))
                        .catch((err) => {
                            console.error('Registration error:', err.message);
                            // Money has moved, so never tell the user to "try again" (that could charge them twice)
                            setStatus(statusDiv,
                                `Your payment went through (reference: ${response.reference}), but we couldn't confirm your registration automatically. ` +
                                `Please email ${contactEmail} with this reference and we'll sort it out. Do not pay again.`,
                                '#fbbf24');
                            submitBtn.innerText = 'Payment received';
                        });
                },
                onClose: function () {
                    setStatus(statusDiv, 'Payment cancelled.');
                    restoreButton();
                }
            });

            handler.openIframe();
        });
    }
}

/* =========================================
   5. In-Person Carousel Logic
   ========================================= */
function initInPersonCarousel() {
    const track = document.getElementById('inPersonTrack');
    const wrapper = document.getElementById('inPersonWrapper');
    const prevBtn = document.getElementById('prevBtn');
    const nextBtn = document.getElementById('nextBtn');
    const pauseBtn = document.getElementById('pauseBtn');

    if (!track || !wrapper) return;

    // Clone items for a seamless infinite loop. Clones are hidden from screen readers.
    Array.from(track.children).forEach(item => {
        const clone = item.cloneNode(true);
        clone.setAttribute('aria-hidden', 'true');
        track.appendChild(clone);
    });

    let scrollAmount = 0;
    const speed = 1.2; // pixels per frame
    let userPaused = prefersReducedMotion;
    let hoverPaused = false;
    let isDown = false;
    let inView = false;
    let rafId = null;
    let startX;
    let scrollLeft;

    const setPauseButton = () => {
        if (!pauseBtn) return;
        pauseBtn.innerText = userPaused ? '▶' : '⏸';
        pauseBtn.setAttribute('aria-pressed', String(userPaused));
        pauseBtn.setAttribute('aria-label', userPaused ? 'Play carousel' : 'Pause carousel');
    };

    const animate = () => {
        rafId = null;
        if (userPaused || hoverPaused || isDown || !inView || document.hidden) return;
        scrollAmount += speed;
        const loopPoint = track.scrollWidth / 2;
        if (scrollAmount >= loopPoint) scrollAmount -= loopPoint;
        wrapper.scrollLeft = scrollAmount;
        rafId = requestAnimationFrame(animate);
    };
    const start = () => {
        if (rafId === null) rafId = requestAnimationFrame(animate);
    };

    // Only run the loop while the carousel is on screen and the tab is visible
    new IntersectionObserver((entries) => {
        inView = entries[0].isIntersecting;
        if (inView) start();
    }).observe(wrapper);
    document.addEventListener('visibilitychange', () => {
        if (!document.hidden) start();
    });

    const syncFromScroll = () => {
        scrollAmount = wrapper.scrollLeft;
    };

    // Hover to pause (mouse devices only, so a tap on mobile doesn't freeze it)
    if (canHover) {
        wrapper.addEventListener('mouseenter', () => { hoverPaused = true; });
        wrapper.addEventListener('mouseleave', () => {
            hoverPaused = false;
            isDown = false;
            start();
        });
    }

    // Drag to scroll (mouse)
    wrapper.addEventListener('mousedown', (e) => {
        isDown = true;
        startX = e.pageX - wrapper.offsetLeft;
        scrollLeft = wrapper.scrollLeft;
        track.style.cursor = 'grabbing';
    });
    wrapper.addEventListener('mouseup', () => {
        isDown = false;
        track.style.cursor = 'grab';
        syncFromScroll();
        start();
    });
    wrapper.addEventListener('mousemove', (e) => {
        if (!isDown) return;
        e.preventDefault();
        const x = e.pageX - wrapper.offsetLeft;
        wrapper.scrollLeft = scrollLeft - (x - startX) * 2;
        syncFromScroll();
    });

    // Touch
    wrapper.addEventListener('touchstart', (e) => {
        isDown = true;
        startX = e.touches[0].pageX - wrapper.offsetLeft;
        scrollLeft = wrapper.scrollLeft;
    }, { passive: true });
    wrapper.addEventListener('touchend', () => {
        isDown = false;
        syncFromScroll();
        start();
    });
    wrapper.addEventListener('touchmove', (e) => {
        if (!isDown) return;
        const x = e.touches[0].pageX - wrapper.offsetLeft;
        wrapper.scrollLeft = scrollLeft - (x - startX) * 2;
        syncFromScroll();
    }, { passive: true });

    // Buttons
    const step = (dir) => {
        wrapper.scrollBy({ left: dir * 300, behavior: prefersReducedMotion ? 'auto' : 'smooth' });
        setTimeout(syncFromScroll, 500);
    };
    if (prevBtn) prevBtn.addEventListener('click', () => step(-1));
    if (nextBtn) nextBtn.addEventListener('click', () => step(1));
    if (pauseBtn) pauseBtn.addEventListener('click', () => {
        userPaused = !userPaused;
        setPauseButton();
        start();
    });

    setPauseButton();
}

/* =========================================
   6. Testimonial Carousel Logic
   ========================================= */
function initTestimonialCarousel() {
    const track = document.getElementById('testimonialTrack');
    const cards = document.querySelectorAll('.testimonial-card');
    const prevBtn = document.getElementById('t-prev');
    const nextBtn = document.getElementById('t-next');
    const dotsContainer = document.getElementById('t-dots');

    if (!track || cards.length === 0) return;

    let currentIndex = 0;
    const totalSlides = cards.length;
    let interval = null;

    if (dotsContainer) {
        dotsContainer.innerHTML = '';
        cards.forEach((_, index) => {
            const dot = document.createElement('div');
            dot.classList.add('t-dot');
            dot.setAttribute('role', 'button');
            dot.setAttribute('tabindex', '0');
            dot.setAttribute('aria-label', `Show testimonial ${index + 1}`);
            const go = () => { goToSlide(index); resetTimer(); };
            dot.addEventListener('click', go);
            dot.addEventListener('keydown', (e) => {
                if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); go(); }
            });
            dotsContainer.appendChild(dot);
        });
    }

    const dots = document.querySelectorAll('.t-dot');

    const updateClasses = () => {
        cards.forEach((card, index) => {
            card.classList.toggle('active', index === currentIndex);
            card.setAttribute('aria-hidden', String(index !== currentIndex));
        });
        dots.forEach((dot, index) => dot.classList.toggle('active', index === currentIndex));
    };

    const goToSlide = (index) => {
        currentIndex = (index + totalSlides) % totalSlides;
        track.style.transform = `translateX(${-(currentIndex * 100)}%)`;
        updateClasses();
    };

    const stopTimer = () => {
        clearInterval(interval);
        interval = null;
    };
    const resetTimer = () => {
        stopTimer();
        if (!prefersReducedMotion) interval = setInterval(() => goToSlide(currentIndex + 1), 5000);
    };

    if (nextBtn) nextBtn.addEventListener('click', () => { goToSlide(currentIndex + 1); resetTimer(); });
    if (prevBtn) prevBtn.addEventListener('click', () => { goToSlide(currentIndex - 1); resetTimer(); });

    track.addEventListener('mouseenter', stopTimer);
    track.addEventListener('mouseleave', resetTimer);

    updateClasses();
    resetTimer();
}

/* =========================================
   7. Cursor Spotlight Effect (mouse devices only)
   ========================================= */
function initCursorEffect() {
    if (!canHover || prefersReducedMotion) return;

    const glow = document.createElement('div');
    glow.classList.add('cursor-glow');
    glow.setAttribute('aria-hidden', 'true');
    document.body.appendChild(glow);

    let mouseX = 0;
    let mouseY = 0;
    let glowX = 0;
    let glowY = 0;
    let rafId = null;

    const animateGlow = () => {
        glowX += (mouseX - glowX) * 0.15;
        glowY += (mouseY - glowY) * 0.15;
        glow.style.transform = `translate(${glowX}px, ${glowY}px) translate(-50%, -50%)`;

        // Stop the loop once the glow has caught up with the cursor
        if (Math.abs(mouseX - glowX) > 0.5 || Math.abs(mouseY - glowY) > 0.5) {
            rafId = requestAnimationFrame(animateGlow);
        } else {
            rafId = null;
        }
    };

    document.addEventListener('mousemove', (e) => {
        mouseX = e.clientX;
        mouseY = e.clientY;
        if (rafId === null) rafId = requestAnimationFrame(animateGlow);
    }, { passive: true });
}

/* =========================================
   8. Typewriter Effect
   ========================================= */
function initTypewriter() {
    const element = document.getElementById('hero-typewriter');
    if (!element || prefersReducedMotion) return; // static text already in the HTML

    const phrases = [
        'Building Scalable Systems.',
        'Coaching Elite Tech Talent.'
    ];

    // The first phrase is already rendered in the HTML, so start by pausing on it, then deleting
    let phraseIndex = 0;
    let charIndex = phrases[0].length;
    let isDeleting = true;

    function type() {
        const currentPhrase = phrases[phraseIndex];
        let delay;

        if (isDeleting) {
            charIndex--;
            delay = 50;
        } else {
            charIndex++;
            delay = 100;
        }
        element.textContent = currentPhrase.substring(0, charIndex);

        if (!isDeleting && charIndex === currentPhrase.length) {
            isDeleting = true;
            delay = 2000;
        } else if (isDeleting && charIndex === 0) {
            isDeleting = false;
            phraseIndex = (phraseIndex + 1) % phrases.length;
            delay = 500;
        }

        setTimeout(type, delay);
    }

    setTimeout(type, 2000);
}

/* =========================================
   9. Tech Particles Ambience
   ========================================= */
function initTechParticles() {
    if (prefersReducedMotion) return;

    const container = document.createElement('div');
    container.id = 'tech-particles';
    container.setAttribute('aria-hidden', 'true');
    Object.assign(container.style, {
        position: 'fixed',
        top: '0',
        left: '0',
        width: '100%',
        height: '100%',
        pointerEvents: 'none',
        zIndex: '0',
        overflow: 'hidden'
    });
    document.body.prepend(container);

    const symbols = ['0', '1', '+', '{ }', '•', '⬡'];
    const particleCount = window.innerWidth < 768 ? 12 : 25;

    for (let i = 0; i < particleCount; i++) {
        const particle = document.createElement('div');
        particle.classList.add('tech-particle');
        particle.textContent = symbols[Math.floor(Math.random() * symbols.length)];
        particle.style.left = Math.random() * 100 + 'vw';
        particle.style.animationDuration = (Math.random() * 10 + 10) + 's';
        particle.style.animationDelay = (Math.random() * 5) + 's';
        particle.style.fontSize = (Math.random() * 0.8 + 0.5) + 'rem';
        particle.style.opacity = Math.random() * 0.3 + 0.1;
        container.appendChild(particle);
    }
}

/* =========================================
   10. Floating "back to top" pulse
   ========================================= */
function initFloatingPulse() {
    const pulse = document.createElement('button');
    pulse.type = 'button';
    pulse.classList.add('floating-pulse');
    pulse.innerHTML = '<div class="pulse-core"></div>';
    pulse.title = 'Back to top';
    pulse.setAttribute('aria-label', 'Back to top');
    pulse.addEventListener('click', () => {
        window.scrollTo({ top: 0, behavior: prefersReducedMotion ? 'auto' : 'smooth' });
    });
    document.body.appendChild(pulse);
}

/* =========================================
   11. Footer year
   ========================================= */
function initYear() {
    const year = String(new Date().getFullYear());
    document.querySelectorAll('.js-year').forEach(el => { el.textContent = year; });
}
