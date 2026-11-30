(() => {
  'use strict';
  const path = window.location.pathname;
  const isSubPage = path.split('/').filter(Boolean).length > 1;
  const root = '/';
  const links = [
    { label: 'Home', href: root + '#home' },
    { label: 'Explore designs', href: root + 'pages/designs.html' },
    { label: 'Features', href: root + 'pages/features.html' },
    { label: 'How it works', href: root + 'pages/how-it-works.html' },
    { label: 'Pricing', href: root + 'pages/pricing.html' },
    { label: 'Contact', href: root + '#contact' }
  ];

  const header = document.createElement('header');
  header.className = 'site-header shared-site-header';
  header.id = 'top';
  header.innerHTML = `
    <div class="container nav-wrap">
      <a class="brand" href="/" aria-label="VEXORA Invitations home">
        <span class="brand-mark">V</span>
        <span class="brand-copy"><strong>VEXORA</strong><small>LABS INVITATIONS</small></span>
      </a>
      <button class="menu-toggle" type="button" aria-label="Open navigation" aria-expanded="false" aria-controls="shared-main-nav">
        <span></span><span></span>
      </button>
      <nav class="main-nav" id="shared-main-nav" aria-label="Main navigation">
        ${links.map(item => `<a href="${item.href}">${item.label}</a>`).join('')}
      </nav>
      <div class="nav-actions">
        <a class="login-link" href="/pages/login.html">Log in</a>
        <a class="btn btn-dark btn-small" href="/pages/register.html">Get started <span>↗</span></a>
      </div>
    </div>`;

  const footer = document.createElement('footer');
  footer.className = 'site-footer shared-site-footer';
  footer.innerHTML = `
    <div class="container">
      <div class="footer-top">
        <a class="brand brand-footer" href="/" aria-label="VEXORA Invitations home">
          <span class="brand-mark">V</span>
          <span class="brand-copy"><strong>VEXORA</strong><small>LABS INVITATIONS</small></span>
        </a>
        <p>Every moment deserves an invitation.</p>
      </div>
      <div class="shared-footer-grid">
        <div><span class="shared-footer-label">EXPLORE</span>
          <a href="/pages/designs.html">Invitation designs</a>
          <a href="/pages/features.html">Platform features</a>
          <a href="/pages/how-it-works.html">How it works</a>
          <a href="/pages/pricing.html">Pricing & requests</a>
        </div>
        <div><span class="shared-footer-label">OUR PRODUCTS</span>
          <a href="/pages/designs.html?category=wedding">Wedding invitations</a>
          <a href="/pages/designs.html?category=events">Event invitations</a>
          <a href="/pages/designs.html?category=birthday">Birthday wishes</a>
          <a href="/pages/designs.html?category=custom">Custom requirements</a>
        </div>
        <div><span class="shared-footer-label">LET'S TALK</span>
          <a href="https://wa.me/94727397294" target="_blank" rel="noopener noreferrer">WhatsApp: +94 72 739 7294</a>
          <a href="mailto:vexora05@gmail.com">vexora05@gmail.com</a>
          <span class="shared-footer-note">Discuss your design, requirements and payment directly with our team.</span>
        </div>
      </div>
      <div class="footer-bottom">
        <span>© <span data-current-year></span> VEXORA LABS INVITATIONS</span>
        <span>A VEXORA LABS PRODUCT</span>
        <a href="#top">BACK TO TOP ↑</a>
      </div>
    </div>`;

  const oldHeader = document.querySelector('header.site-header');
  if (oldHeader) oldHeader.replaceWith(header);
  else document.body.insertBefore(header, document.body.firstChild);

  const oldFooter = document.querySelector('footer.site-footer');
  if (oldFooter) oldFooter.replaceWith(footer);
  else document.body.appendChild(footer);

  const year = footer.querySelector('[data-current-year]');
  if (year) year.textContent = new Date().getFullYear();

  const toggle = header.querySelector('.menu-toggle');
  const nav = header.querySelector('.main-nav');
  const closeMenu = () => {
    nav.classList.remove('open');
    toggle.setAttribute('aria-expanded', 'false');
    toggle.setAttribute('aria-label', 'Open navigation');
  };
  toggle.addEventListener('click', () => {
    const open = nav.classList.toggle('open');
    toggle.setAttribute('aria-expanded', String(open));
    toggle.setAttribute('aria-label', open ? 'Close navigation' : 'Open navigation');
  });
  nav.querySelectorAll('a').forEach(link => link.addEventListener('click', closeMenu));
  document.addEventListener('keydown', event => {
    if (event.key === 'Escape') closeMenu();
  });
  document.addEventListener('click', event => {
    if (!header.contains(event.target)) closeMenu();
  });
})();
