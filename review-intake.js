// Both public review forms submit the same InsureBase lead contract.
(() => {
  'use strict';
  const form = document.querySelector('[data-review-intake]');
  if (!form) return;
  const es = document.documentElement.lang === 'es';
  const t = (en, spanish) => es ? spanish : en;
  const submit = form.querySelector('button[type="submit"]');
  const status = document.getElementById('review-status');
  const started = new Date();
  const quoteLink = new URLSearchParams(location.search).get('quote') === 'employee-benefits';
  const benefits = 'Employee Benefits';
  const health = 'Health Insurance';
  const healthReview = !quoteLink && new URLSearchParams(location.search).get('review') === 'health-insurance';
  const supported = ['Life Insurance', 'Health Insurance', 'Medicare', benefits, 'Retirement & Annuities'];
  const general = 'Not sure yet';
  let sending = false;
  let sent = false;
  let submissionId;

  // Keep the health page selection and the language switch in sync without storing contact details.
  if (healthReview) {
    const interest = es ? form.querySelector('input[value="Health Insurance"]') : form.elements.interest;
    const language = document.getElementById(es ? 'review-en' : 'review-es');
    const otherLanguage = language.getAttribute('href');
    if (es) {
      interest.defaultChecked = true;
      interest.checked = true;
    } else {
      const option = Array.from(interest.options).find(item => item.value === health);
      if (option) option.defaultSelected = true;
      interest.value = health;
    }
    const items = [
      [es ? '.review-hero h1' : '.page-hero h1', t('Request a free health insurance review', 'Solicita una revisión gratuita de tu seguro médico')],
      [es ? '.review-hero .lead' : '.page-hero p', t('Our McAllen team can help you compare individual and family plans in English or Spanish.', 'Nuestro equipo de McAllen te ayuda a comparar planes individuales y familiares en español o inglés.')],
      [es ? '.review-card h2' : '.form-card h2', t('How can we reach you?', '¿Cómo podemos comunicarnos contigo?')],
      [es ? '.review-card > p' : '.form-card > p', t('Health insurance is selected. You can change it below. Please leave out medical details and policy numbers.', 'Ya seleccionamos seguro médico. Puedes cambiar la opción abajo. No incluyas información médica ni números de póliza.')],
      ['[data-review-intake] button[type="submit"]', t('Request My Health Insurance Review', 'Solicitar revisión de seguro médico')],
      ...(es ? [
        ['.contact-card h2', '¿Prefieres hablar por teléfono?'],
        ['.contact-card p', 'Llámanos para conversar sobre seguro médico individual y familiar.']
      ] : [])
    ].map(([selector, text]) => {
      const node = document.querySelector(selector);
      return node && {node, text, original: Array.from(node.childNodes)};
    }).filter(Boolean);
    function displayHealthReview() {
      const selected = es ? interest.checked : interest.value === health;
      language.href = otherLanguage + (selected ? '?review=health-insurance' : '');
      items.forEach(({node, text, original}) => {
        if (selected) node.textContent = text;
        else node.replaceChildren(...original);
      });
    }
    form.addEventListener('change', event => {
      if (event.target === interest || event.target.name === 'products_of_interest') displayHealthReview();
    });
    form.addEventListener('reset', () => queueMicrotask(displayHealthReview));
    window.addEventListener('pageshow', displayHealthReview);
    displayHealthReview();
  }

  function newId() {
    if (crypto.randomUUID) return crypto.randomUUID();
    const bytes = crypto.getRandomValues(new Uint8Array(16));
    bytes[6] = (bytes[6] & 15) | 64;
    bytes[8] = (bytes[8] & 63) | 128;
    const hex = Array.from(bytes, byte => byte.toString(16).padStart(2, '0')).join('');
    return [hex.slice(0,8), hex.slice(8,12), hex.slice(12,16), hex.slice(16,20), hex.slice(20)].join('-');
  }

  function show(message, error = false) {
    status.textContent = message;
    status.hidden = false;
    status.classList.toggle('intake-error', error);
    if (error) status.focus();
  }

  function invalid(field, message) {
    show(message, true);
    field.focus();
    field.setCustomValidity(message);
    field.reportValidity();
    field.setCustomValidity('');
  }

  function getLead(data) {
    const read = name => String(data.get(name) || '').trim();
    const name = es ? [read('firstname'), read('lastname')].filter(Boolean).join(' ') : read('name');
    const email = read('email');
    const phone = read('phone');
    const preferred = read('preferred_contact');
    const zip = read('zip');
    const choices = es ? data.getAll('products_of_interest') : [read('interest')].filter(Boolean);
    const quote = quoteLink && choices.includes(benefits);
    // The CRM has one primary product. Preserve every additional selection in notes.
    const interest = quote ? benefits
      : healthReview && choices.includes(health) ? health
      : choices.find(value => supported.includes(value)) || general;
    const notes = [];
    if (es) notes.push('Preferred language: Spanish.');
    if (quote) notes.push('Employee benefits quote request.');
    if (es && choices.some(value => value !== interest)) notes.push('Requested products: ' + choices.join(', '));
    if (read('message')) notes.push(read('message'));
    const message = notes.join('\n');
    const fields = form.elements;
    if (!name || name.length > 120 || (es && !read('firstname'))) {
      return invalid(es ? fields.firstname : fields.name, t('Enter your name.', 'Escribe tu nombre.'));
    }
    if (!email && !phone) return invalid(fields.email, t('Enter an email address or phone number.', 'Escribe tu correo electrónico o teléfono.'));
    if (email && !/^\S+@\S+\.\S+$/.test(email)) return invalid(fields.email, t('Enter a valid email address.', 'Escribe un correo electrónico válido.'));
    if (zip && !/^\d{5}(-\d{4})?$/.test(zip)) return invalid(fields.zip, t('Check your ZIP code.', 'Revisa tu código postal.'));
    if (!es && !choices.length) return invalid(fields.interest, 'Choose what you would like help reviewing.');
    if (!['Phone', 'Email', 'Either'].includes(preferred)) return invalid(fields.preferred_contact, t('Choose how we should contact you.', 'Elige cómo prefieres que te contactemos.'));
    if (preferred === 'Email' && !email) return invalid(fields.email, t('Enter an email address so we can email you.', 'Escribe un correo electrónico para que podamos responderte.'));
    if (preferred === 'Phone' && !phone) return invalid(fields.phone, t('Enter a phone number so we can call you.', 'Escribe un número de teléfono para que podamos llamarte.'));
    if (message.length > 1200) return invalid(fields.message, t('Please shorten your message.', 'Por favor, acorta tu mensaje.'));
    if (!fields.contact_consent.checked) return invalid(fields.contact_consent, t('Please agree to be contacted about this request.', 'Confirma que aceptas que te contactemos sobre esta solicitud.'));
    if (!form.reportValidity()) return;
    return {
      name, email, phone, zip, interest, message, preferred_contact: preferred,
      contact_consent: fields.contact_consent.checked, website: read('website'),
      form_started_at: started.toISOString(), submission_id: submissionId || (submissionId = newId())
    };
  }

  // A retry of an unchanged request uses the original ID.
  form.addEventListener('input', () => {
    submissionId = undefined;
    if (!sending && !sent) status.hidden = true;
  });
  form.addEventListener('submit', async event => {
    event.preventDefault();
    if (sending || sent) return;
    const label = submit.textContent;
    const help = t('We could not confirm your request. Please try again or call 956-630-1900.',
      'No pudimos confirmar tu solicitud. Inténtalo de nuevo o llámanos al 956-630-1900.');
    try {
      const lead = getLead(new FormData(form));
      if (!lead) return;
      if (lead.website) { show(help, true); return; }
      sending = true;
      submit.disabled = true;
      submit.textContent = t('Sending…', 'Enviando…');
      show(submit.textContent);
      const response = await fetch('https://insurebase.plansbydavila.com/api/public/website-lead', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(lead),
        signal: typeof AbortSignal !== 'undefined' && typeof AbortSignal.timeout === 'function'
          ? AbortSignal.timeout(30000) : undefined
      });
      const result = await response.json().catch(() => null);
      if (!response.ok || !result?.ok || result.id !== lead.submission_id) {
        if (response.status === 429) {
          show(t('Please try again later or call 956-630-1900.', 'Vuelve a intentarlo más tarde o llama al 956-630-1900.'), true);
        } else if (response.status === 400 && Date.now() - started.getTime() > 7200000) {
          show(t('This form has expired. Refresh the page before trying again.', 'El formulario venció. Actualiza la página e inténtalo de nuevo.'), true);
        } else show(help, true);
        return;
      }
      sent = true;
      form.reset();
      form.hidden = true;
      show(t('Thank you. Your request was sent to our team. We will be in touch soon.',
        'Gracias. Recibimos tu solicitud. Nuestro equipo se comunicará contigo.'));
      status.focus();
    } catch {
      show(help, true);
    } finally {
      sending = false;
      if (!sent) {
        submit.disabled = false;
        submit.textContent = label;
      }
    }
  });
  submit.disabled = false;
})();
