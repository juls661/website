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
  button.disabled = false;
  form.addEventListener('submit', async event => {
    event.preventDefault();
    if (sending) return;
    let firstInvalid;
    for (const name of Object.keys(fields)) {
      touched.add(name);
      if (!validate(name) && !firstInvalid) firstInvalid = fields[name].input;
    }
    if (firstInvalid) {
      setStatus('Check the highlighted fields, then try again.', 'error');
      firstInvalid.focus();
      return;
    }
    const payload = Object.fromEntries(Object.entries(fields).map(([name, field]) => [name, field.input.value.trim()]));
    sending = true;
    button.disabled = true;
    button.setAttribute('aria-busy', 'true');
    button.textContent = 'Sending…';
    setStatus('Sending your message…', 'loading');
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 15000);
    try {
      const response = await fetch(form.dataset.endpoint, {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload), signal: controller.signal, credentials: 'same-origin'
      });
      if (response.status === 429) {
        setStatus('Please wait a few minutes before sending another message.', 'error');
      } else if (response.status === 503) {
        setStatus('Messages are temporarily unavailable. Please try again in a few minutes.', 'error');
      } else if (response.status === 400) {
        setStatus('Your message could not be accepted. Check the fields and try again.', 'error');
      } else if (response.status === 201) {
        const receipt = await response.json();
        if (receipt.status !== 'received' || !/^[a-f0-9-]{36}$/.test(receipt.id)) throw new Error('Invalid receipt');
        form.reset();
        touched.clear();
        for (const field of Object.values(fields)) {
          field.input.removeAttribute('aria-invalid');
          field.help.textContent = field.hint;
          delete field.help.dataset.error;
        }
        setStatus('Your message has been received. Thanks for reaching out.', 'success');
      } else {
        setStatus('Your message could not be sent. Please try again in a moment.', 'error');
      }
    } catch {
      setStatus('Your message could not be sent. Check your connection and try again.', 'error');
    } finally {
      clearTimeout(timeout);
      sending = false;
      button.disabled = false;
      button.removeAttribute('aria-busy');
      button.textContent = 'Send message';
    }
  });
})();
