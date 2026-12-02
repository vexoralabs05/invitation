(() => {
  'use strict';

  const cfg = window.VEXORA_SUPABASE_CONFIG || {};
  const root = document.getElementById('invitation');
  const section = document.getElementById('rsvp-section');
  const form = document.getElementById('rsvp-form');
  const notice = document.getElementById('rsvp-notice');
  const slug = new URLSearchParams(location.search).get('slug');

  if (!window.supabase || !cfg.url || !cfg.anonKey) {
    root.textContent = 'Invitation service is temporarily unavailable.';
    return;
  }

  const db = window.supabase.createClient(cfg.url, cfg.anonKey);
  let invitation = null;
  let submitting = false;

  const el = (tag, text, className) => {
    const node = document.createElement(tag);
    node.textContent = text || '';
    if (className) node.className = className;
    return node;
  };

  const safeImageUrl = (value) => {
    if (typeof value !== 'string' || !value.trim()) return null;
    try {
      const url = new URL(value, window.location.origin);
      return url.protocol === 'https:' ? url.href : null;
    } catch {
      return null;
    }
  };

  const formatDate = (value) => {
    if (!value) return 'Date to be announced';
    const date = new Date(value);
    if (Number.isNaN(date.getTime())) return 'Date to be announced';
    return date.toLocaleString(undefined, { dateStyle: 'full', timeStyle: 'short' });
  };

  function render() {
    const allowedThemes = new Set(['classic', 'floral', 'modern']);
    const theme = allowedThemes.has(invitation.template_key) ? invitation.template_key : 'classic';
    root.className = 'invite theme-' + theme;
    root.replaceChildren();

    const kickerText = {
      classic: 'WITH JOY IN OUR HEARTS',
      floral: 'TOGETHER WITH THEIR FAMILIES',
      modern: 'A DAY TO REMEMBER'
    }[theme];

    root.append(el('p', kickerText, 'eyebrow'));

    if (theme === 'floral') {
      root.append(el('div', '✿', 'ornament floral-ornament'));
    }

    const names = invitation.host_names || invitation.title || 'You are invited';
    const heading = el('h1', names, 'names');
    root.append(heading);

    const message = invitation.message ||
      'We would be delighted to celebrate this special occasion with you.';
    root.append(el('p', message, 'message'));

    const imageUrl = safeImageUrl(invitation.content?.photo_url);
    if (imageUrl) {
      const img = document.createElement('img');
      img.className = 'cover';
      img.src = imageUrl;
      img.alt = 'Event cover';
      img.loading = 'eager';
      img.referrerPolicy = 'no-referrer';
      img.onerror = () => img.remove();
      root.append(img);
    }

    const date = el('p', formatDate(invitation.event_date), 'date');
    root.append(date);

    if (invitation.venue_name || invitation.venue_address) {
      root.append(el(
        'p',
        [invitation.venue_name, invitation.venue_address].filter(Boolean).join(' · '),
        'venue'
      ));
    } else {
      root.append(el('p', 'VENUE DETAILS TO BE ANNOUNCED', 'venue'));
    }

    const closing = {
      classic: 'WE WOULD BE HONOURED BY YOUR PRESENCE',
      floral: 'KINDLY JOIN US FOR THIS SPECIAL CELEBRATION',
      modern: 'GOOD PEOPLE · GOOD TIMES · GREAT MEMORIES'
    }[theme];
    root.append(el('p', closing, 'closing'));

    document.title = (invitation.title || 'You are invited') + ' | VEXORA';
    section.hidden = !invitation.rsvp_enabled;
  }

  async function load() {
    if (!slug || slug.length > 70) {
      root.replaceChildren(el('h1', 'Invitation link is invalid', 'names'));
      section.hidden = true;
      return;
    }

    const { data, error } = await db.rpc('get_public_invitation', { p_slug: slug });
    if (error || !data) {
      root.replaceChildren(
        el('h1', 'Invitation not found', 'names'),
        el('p', 'This invitation may be private, unpublished or no longer available.', 'message')
      );
      section.hidden = true;
      return;
    }

    invitation = data;
    render();
  }

  form.addEventListener('submit', async (event) => {
    event.preventDefault();
    if (submitting || !invitation?.rsvp_enabled) return;
    if (!form.reportValidity()) return;

    submitting = true;
    const button = form.querySelector('button[type="submit"]');
    button.disabled = true;
    notice.className = 'notice';
    notice.textContent = 'Sending your response…';

    try {
      const values = new FormData(form);
      const { data, error } = await db.rpc('submit_public_rsvp', {
        p_slug: slug,
        p_full_name: values.get('full_name'),
        p_email: values.get('email'),
        p_phone: values.get('phone') || null,
        p_response: values.get('response'),
        p_party_size: Number(values.get('party_size') || 1),
        p_meal_preference: values.get('meal_preference') || null,
        p_message: values.get('message') || null
      });

      if (error || !data?.success) {
        notice.classList.add('error');
        notice.textContent = data?.message || 'We could not submit your RSVP. Please try again.';
        return;
      }

      notice.textContent = data.message || 'Your RSVP has been received. Thank you!';
      form.reset();
    } catch {
      notice.classList.add('error');
      notice.textContent = 'A network error occurred. Please try again.';
    } finally {
      submitting = false;
      button.disabled = false;
    }
  });

  load().catch(() => {
    root.replaceChildren(el('h1', 'Unable to load invitation', 'names'));
    section.hidden = true;
  });
})();
