import { LOCATIONS } from './data.js';
import { observe } from './main.js';
import { network } from './net.js';

const $ = (s, r = document) => r.querySelector(s);
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

/* locations */
network($('#net-svg'), $('#net-list'));
$('#locs').innerHTML = LOCATIONS.map((l, i) => {
  const q = encodeURIComponent(`${l.addr}, ${l.state}, India`);
  return `<article class="loc" data-reveal style="--d:${(i % 3) * 60}ms">
    <span class="state">${esc(l.state)} · ${esc(l.city)}</span>
    <h4>${esc(l.kind)}</h4>
    <p>${esc(l.addr)}</p>
    <div class="actions"><a href="https://www.google.com/maps/search/?api=1&query=${q}" target="_blank" rel="noopener">Directions ↗</a>${l.phone ? `<a href="tel:${l.phone.replace(/\s/g, '')}">${esc(l.phone)}</a>` : ''}</div>
  </article>`;
}).join('');
document.querySelectorAll('#locs [data-reveal]').forEach(observe);

/* enquiry form */
const form = $('#enquiry-form');
const status = $('.form-status', form);
const params = new URLSearchParams(location.search);
if (params.get('part')) {
  $('#f-part').value = params.get('part').slice(0, 40);
  $('#f-msg').value = `I'd like a quotation for part ${params.get('part').slice(0, 40)}.\nApplication:\nAnnual quantity:\n`;
}
$('#f-t').value = Date.now();

const rules = {
  name: (v) => v.trim().length >= 2,
  email: (v) => /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v.trim()),
  phone: (v) => /^[0-9+\-\s()]{7,20}$/.test(v.trim()) && v.replace(/\D/g, '').length >= 7,
  message: (v) => v.trim().length >= 5,
};
function check(name) {
  const el = form.elements[name];
  const ok = rules[name](el.value);
  el.closest('.field').classList.toggle('err', !ok);
  el.setAttribute('aria-invalid', !ok);
  return ok;
}
Object.keys(rules).forEach((n) => form.elements[n].addEventListener('blur', () => form.elements[n].value && check(n)));

function mailtoFallback(data) {
  const body = `Name: ${data.get('name')}\nCompany: ${data.get('company')}\nPhone: ${data.get('phone')}\nTopic: ${data.get('topic')}\nPart: ${data.get('part')}\n\n${data.get('message')}`;
  return `mailto:info@klassicwheels.com?subject=${encodeURIComponent('Website enquiry — ' + data.get('topic'))}&body=${encodeURIComponent(body)}`;
}

form.addEventListener('submit', async (e) => {
  e.preventDefault();
  const bad = Object.keys(rules).filter((n) => !check(n));
  if (bad.length) { form.elements[bad[0]].focus(); return; }
  const btn = $('button[type="submit"]', form);
  btn.disabled = true;
  status.className = 'form-status';
  const data = new FormData(form);
  try {
    const res = await fetch(form.action, { method: 'POST', body: data, headers: { Accept: 'application/json' } });
    const json = await res.json().catch(() => null);
    if (res.ok && json?.ok) {
      status.className = 'form-status ok';
      status.textContent = json.message || 'Thank you — your enquiry has reached our team.';
      form.reset();
      $('#f-t').value = Date.now();
    } else if (json?.errors) {
      Object.keys(json.errors).forEach((n) => form.elements[n]?.closest('.field')?.classList.add('err'));
      status.className = 'form-status bad';
      status.textContent = json.message || 'Please check the highlighted fields.';
    } else {
      throw new Error(json?.message || `HTTP ${res.status}`);
    }
  } catch (err) {
    status.className = 'form-status bad';
    status.innerHTML = `We couldn't send that just now. <a class="link-arrow" href="${esc(mailtoFallback(data))}">Send it by email instead →</a>`;
  } finally {
    btn.disabled = false;
  }
});
