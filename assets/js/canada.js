/* Ontario enquiry form. No advertising pixels or automatic marketing opt-in. */
(() => {
  "use strict";
  const form = document.querySelector('#application-form[data-form="ontario"]');
  if (!form) return;
  const submit = form.querySelector('button[type="submit"]');
  const feedback = form.querySelector('#form-feedback');
  const message = form.querySelector('#form-message');
  const phone = form.elements.phone;
  let busy = false;
  let sent = false;
  const label = submit.textContent;
  const normalizePhone = value => {
    const digits = value.trim().replace(/[\s().-]/g, '').replace(/^\+?1(?=\d{10}$)/, '');
    return /^[2-9]\d{2}[2-9]\d{6}$/.test(digits) ? '+1' + digits : null;
  };
  const show = text => {
    message.textContent = text;
    feedback.hidden = false;
    feedback.focus();
  };
  phone.addEventListener('input', () => phone.setCustomValidity(''));
  form.addEventListener('submit', async event => {
    event.preventDefault();
    if (busy || sent) return;
    if (form.elements._gotcha.value) { show('Please try again or contact me on WhatsApp.'); return; }
    for (const name of ['name', 'email']) form.elements[name].value = form.elements[name].value.trim();
    const normalized = normalizePhone(phone.value);
    phone.setCustomValidity(normalized ? '' : 'Enter a valid Canadian phone number including area code, optionally with +1.');
    if (!form.reportValidity()) return;
    const data = new FormData(form);
    data.set('phone', normalized);
    data.set('_subject', 'Pinlyft Ontario — 30-day pilot enquiry — ' + form.elements.trade.value + ' — ' + form.elements.city.value);
    data.set('marketing_consent', form.elements.marketing_consent.checked ? 'yes' : 'no');
    data.set('marketing_consent_text', 'Yes, Pinlyft may email or text me about ads services. I can unsubscribe anytime.');
    data.set('consent_recorded_at', new Date().toISOString());
    if (typeof window.pinlyftAttribution === 'function') {
      const attribution = window.pinlyftAttribution();
      Object.keys(attribution).forEach(key => data.set(key, attribution[key]));
    }
    busy = true;
    submit.disabled = true;
    submit.textContent = 'Sending…';
    form.setAttribute('aria-busy', 'true');
    const controller = new AbortController();
    const timeout = window.setTimeout(() => controller.abort(), 20000);
    try {
      const response = await fetch(CONFIG.formspreeEndpoint, {method: 'POST', body: data, headers: {Accept: 'application/json'}, signal: controller.signal});
      if (!response.ok) throw new Error('Submission failed');
      sent = true;
      form.dataset.state = 'sent';
      submit.textContent = 'Enquiry sent';
      show('Thanks! Siddharth will respond to your enquiry within one business day.');
      form.querySelectorAll('input, select').forEach(field => { field.disabled = true; });
      if (typeof window.pinlyftTrack === 'function') window.pinlyftTrack('generate_lead', {niche: 'trades', market: 'CA'});
    } catch (error) {
      show(error.name === 'AbortError' ? "I couldn't confirm delivery in time. Please WhatsApp me before submitting again." : "Your enquiry couldn't be sent. Please try again or WhatsApp me.");
      submit.textContent = label;
    } finally {
      window.clearTimeout(timeout);
      busy = false;
      submit.disabled = sent;
      form.removeAttribute('aria-busy');
    }
  });
})();
