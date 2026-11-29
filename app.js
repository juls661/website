(() => {
  const form = document.querySelector('#contact-form');
  if (!form) return;
  const button = document.querySelector('#contact-submit');
  const status = document.querySelector('#form-status');
  const fields = {
    name: { input: form.elements.name, help: document.querySelector('#name-help'), hint: '' },
    email: { input: form.elements.email, help: document.querySelector('#email-help'), hint: '' },
    message: { input: form.elements.message, help: document.querySelector('#message-help'), hint: '10 to 5,000 characters.' }
  };
  const agreements = {
    termsAccepted: { input: form.elements.termsAccepted, help: document.querySelector('#terms-help'), error: 'Please agree to the Terms before sending.' },
    privacyAcknowledged: { input: form.elements.privacyAcknowledged, help: document.querySelector('#privacy-help'), error: 'Please acknowledge the Privacy policy before sending.' },
    securityConsent: { input: form.elements.securityConsent, help: document.querySelector('#security-help'), error: 'Allow the security check to use this form, or contact Julian by email.' }
  };
  const touched = new Set();
  const count = value => [...value].length;
  const control = /[\u0000-\u001f\u007f]/;
  const messageControl = /[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f]/;
  let sending = false;

  function errorFor(name, value) {
    if (name === 'name' && (!value || count(value) > 100 || control.test(value))) return 'Enter a name between 1 and 100 characters.';
    if (name === 'email' && (count(value) > 254 || control.test(value) || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value) || fields.email.input.validity.typeMismatch)) return 'Enter an email address such as name@example.com.';
    if (name === 'message' && (count(value) < 10 || count(value) > 5000 || messageControl.test(value))) return 'Write a message between 10 and 5,000 characters.';
    return '';
  }
  function validate(name) {
    const field = fields[name];
    const error = errorFor(name, field.input.value.trim());
    field.input.setAttribute('aria-invalid', error ? 'true' : 'false');
    field.help.textContent = error || field.hint;
    field.help.dataset.error = error ? 'true' : 'false';
    return !error;
  }
  function setStatus(text, state) {
    status.textContent = text;
    status.dataset.state = state;
  }
  for (const [name, field] of Object.entries(fields)) {
    field.input.addEventListener('blur', () => { touched.add(name); validate(name); });
    field.input.addEventListener('input', () => {
      if (touched.has(name)) validate(name);
      if (!sending && status.dataset.state !== 'idle') setStatus('', 'idle');
    });
  }
  function validateAgreement(field) {
    const valid = field.input.checked;
    field.input.setAttribute('aria-invalid', valid ? 'false' : 'true');
    field.help.textContent = valid ? '' : field.error;
    field.help.dataset.error = valid ? 'false' : 'true';
    return valid;
  }
  for (const field of Object.values(agreements)) field.input.addEventListener('change', () => validateAgreement(field));
  agreements.securityConsent.input.addEventListener('change', () => { if (!agreements.securityConsent.input.checked) window.ContactChallenge?.reset(); });
  button.disabled = false;
  form.addEventListener('submit', async event => {
    event.preventDefault();
    if (sending) return;
    let firstInvalid;
    for (const name of Object.keys(fields)) {
      touched.add(name);
      if (!validate(name) && !firstInvalid) firstInvalid = fields[name].input;
    }
    for (const field of Object.values(agreements)) {
      if (!validateAgreement(field) && !firstInvalid) firstInvalid = field.input;
    }
    if (firstInvalid) {
      setStatus('Check the highlighted fields, then try again.', 'error');
      firstInvalid.focus();
      return;
    }
    sending = true;
    button.disabled = true;
    button.setAttribute('aria-busy', 'true');
    button.textContent = 'Checking…';
    setStatus('Completing the security check…', 'loading');
    const controller = new AbortController();
    let timeout;
    try {
      if (!window.ContactChallenge) throw Object.assign(new Error('Security check unavailable.'), {code:'challenge_unavailable'});
      const turnstileToken = await window.ContactChallenge.getToken(form.dataset.turnstileSitekey, document.querySelector('#contact-challenge'));
      let changedInvalid;
      for (const name of Object.keys(fields)) if (!validate(name) && !changedInvalid) changedInvalid = fields[name].input;
      for (const field of Object.values(agreements)) if (!validateAgreement(field) && !changedInvalid) changedInvalid = field.input;
      if (changedInvalid) { setStatus('Check the highlighted fields, then try again.', 'error'); changedInvalid.focus(); return; }
      const payload = Object.fromEntries(Object.entries(fields).map(([name, field]) => [name, field.input.value.trim()]));
      Object.assign(payload, {termsAccepted:agreements.termsAccepted.input.checked, privacyAcknowledged:agreements.privacyAcknowledged.input.checked, securityConsent:agreements.securityConsent.input.checked, policyVersion:form.dataset.policyVersion, website:form.elements.website?.value ?? '', turnstileToken});
      button.textContent = 'Sending…';
      setStatus('Sending your message…', 'loading');
      timeout = setTimeout(() => controller.abort(), 15000);
      const response = await fetch(form.dataset.endpoint, {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload), signal: controller.signal, credentials: 'same-origin'
      });
      if (response.status === 403) {
        setStatus('The security check could not be accepted. Try again for a fresh check.', 'error');
      } else if (response.status === 429) {
        setStatus('Please wait before trying again, or email Julian using the address above.', 'error');
      } else if (response.status === 503) {
        setStatus('Messages are temporarily unavailable. Please try again in a few minutes.', 'error');
      } else if (response.status === 409) {
        setStatus('The policies have changed. Reload this page, review them, and try again.', 'error');
      } else if (response.status === 400) {
        setStatus('Your message could not be accepted. Check the fields and try again.', 'error');
      } else if (response.status === 201) {
        const receipt = await response.json();
        if (receipt.status !== 'received' || !/^[a-f0-9-]{36}$/.test(receipt.id)) throw new Error('Invalid receipt');
        form.reset();
        touched.clear();
        for (const field of Object.values(agreements)) {
          field.input.removeAttribute('aria-invalid'); field.help.textContent = ''; delete field.help.dataset.error;
        }
        for (const field of Object.values(fields)) {
          field.input.removeAttribute('aria-invalid');
          field.help.textContent = field.hint;
          delete field.help.dataset.error;
        }
        setStatus('Your message has been received. Thanks for reaching out.', 'success');
      } else {
        setStatus('Your message could not be sent. Please try again in a moment.', 'error');
      }
    } catch (error) {
      setStatus(error?.code === 'challenge_unavailable' ? 'The security check could not finish. Try again or email Julian using the address above.' : 'Your message could not be sent. Check your connection and try again.', 'error');
    } finally {
      clearTimeout(timeout);
      window.ContactChallenge?.reset();
      sending = false;
      button.disabled = false;
      button.removeAttribute('aria-busy');
      button.textContent = 'Send message';
    }
  });
})();
