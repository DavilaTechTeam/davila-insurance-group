// Compare monthly premiums only. No submissions, storage or contact fields.
(() => {
  'use strict';
  const card = document.querySelector('[data-premium-comparison]');
  if (!card) return;
  const es = document.documentElement.lang === 'es';
  const inputs = Array.from(card.querySelectorAll('input'));
  const totals = Array.from(card.querySelectorAll('[data-year]'));
  const result = card.querySelector('[data-difference]');
  const hint = result.textContent;
  const usd = new Intl.NumberFormat(es ? 'es-US' : 'en-US', {
    style: 'currency', currency: 'USD', minimumFractionDigits: 2
  });
  const money = cents => usd.format(cents / 100);

  function centsOf(text) {
    let value = text.trim().replace(/^\$\s*/, '');
    if (!value) return text.trim() ? NaN : null;
    if (/^\d{1,3}(,\d{3})+\.\d{1,2}$/.test(value)) value = value.replace(/,/g, '');
    else if (/^\d{1,3}(\.\d{3})+,\d{1,2}$/.test(value)) value = value.replace(/\./g, '').replace(',', '.');
    else value = value.replace(',', '.');
    if (!/^(?:\d{1,7}(?:\.\d{0,2})?|\.\d{1,2})$/.test(value)) return NaN;
    const [whole, fraction = ''] = value.split('.');
    return Number(whole) * 100 + Number(fraction.padEnd(2, '0'));
  }

  function update() {
    const monthly = inputs.map(input => centsOf(input.value));
    monthly.forEach((value, i) => {
      inputs[i].setAttribute('aria-invalid', String(Number.isNaN(value)));
      totals[i].textContent = Number.isFinite(value) ? money(value * 12) : '—';
    });
    const invalid = monthly.findIndex(Number.isNaN);
    if (invalid >= 0) {
      const plan = invalid ? 'B' : 'A';
      result.textContent = es ? 'Usa una cantidad válida para el plan ' + plan + ', por ejemplo 325.50.'
        : 'Enter a valid amount for Plan ' + plan + ', such as 325.50.';
    } else if (monthly.includes(null)) {
      result.textContent = hint;
    } else if (monthly[0] === monthly[1]) {
      result.textContent = es ? 'Los dos planes tienen la misma prima anual.' : 'Both plans have the same annual premium.';
    } else {
      const lower = monthly[0] < monthly[1] ? 'A' : 'B';
      const gap = money(Math.abs(monthly[0] - monthly[1]) * 12);
      result.textContent = es ? 'Con el plan ' + lower + ' pagarías ' + gap + ' menos en primas al año.'
        : 'You would pay ' + gap + ' less in premiums each year with Plan ' + lower + '.';
    }
  }

  inputs.forEach(input => input.addEventListener('input', update));
  card.querySelector('[data-example]').addEventListener('click', () => {
    inputs[0].value = '300';
    inputs[1].value = '340';
    update();
  });
  card.querySelector('[data-clear]').addEventListener('click', () => {
    inputs.forEach(input => { input.value = ''; });
    update();
    inputs[0].focus();
  });
  window.addEventListener('pageshow', update);
  update();
  card.hidden = false;
})();
