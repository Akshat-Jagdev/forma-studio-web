const projects = {
  noma: {
    title: 'Noma Coffee',
    category: 'STRATEGY / BRAND IDENTITY',
    description: 'Small rituals. Big feelings. An approachable identity for a fictional neighbourhood coffee brand.',
    challenge: 'Create a visual world that feels familiar without disappearing into the crowd.',
    solution: 'Warm paper tones, expressive serif lettering and a slower, more human tone of voice.'
  },
  arc: {
    title: 'Arc Objects',
    category: 'DIGITAL / WEB EXPERIENCE',
    description: 'A quieter digital home for a fictional collection of everyday objects.',
    challenge: 'Help considered products tell their story without an overwhelming shopping interface.',
    solution: 'Generous space, architectural forms and a simple path from collection to enquiry.'
  },
  orbit: {
    title: 'Orbit Culture',
    category: 'STRATEGY / BRAND IDENTITY',
    description: 'Move different. Feel connected. An expressive fictional identity for a creative community.',
    challenge: 'Make an identity that can flex across events and conversations while remaining recognisable.',
    solution: 'Orbital geometry, confident typography and a bold violet foundation.'
  }
};
const panel = document.querySelector('#detail-panel');
const sections = [...document.querySelectorAll('main>section:not(#detail-panel)')];
function route() {
  const key = location.hash.replace('#project-', '');
  const data = projects[key];
  sections.forEach(s => s.hidden = !!data);
  panel.hidden = !data;
  if (data) {
    for (const [id, value] of Object.entries({
      title: data.title,
      category: data.category,
      description: data.description,
      challenge: data.challenge,
      solution: data.solution
    })) document.querySelector('#detail-' + id).textContent = value;
    panel.scrollIntoView();
    document.querySelector('#detail-title').focus({
      preventScroll: true
    });
  } else if (location.hash) {
    document.getElementById(location.hash.slice(1))?.scrollIntoView();
  }
}
window.addEventListener('hashchange', route);
route();
for (const button of document.querySelectorAll('[data-filter]')) button.addEventListener('click', () => {
  for (const b of document.querySelectorAll('[data-filter]')) {
    b.classList.toggle('active', b === button);
    b.setAttribute('aria-pressed', b === button ? 'true' : 'false');
  }
  let count = 0;
  for (const card of document.querySelectorAll('[data-category]')) {
    card.hidden = button.dataset.filter !== 'All' && card.dataset.category !== button.dataset.filter;
    if (!card.hidden) count++;
  }
  document.querySelector('#filter-status').textContent = count + ' projects shown.';
});
const form = document.querySelector('#brief-form'),
  status = document.querySelector('#brief-status');
form.addEventListener('submit', event => {
  event.preventDefault();
  const data = Object.fromEntries(new FormData(form));
  if (data.name.trim().length < 2 || !/^\S+@\S+\.\S+$/.test(data.email) || data.brief.trim().length < 10) {
    status.textContent = 'Add a name, a valid demo email and at least 10 characters about the idea.';
    for (const el of form.querySelectorAll('input,textarea')) if (!el.checkValidity()) {
      el.focus();
      break;
    }
    return;
  }
  try {
    localStorage.setItem('forma.brief.v1', JSON.stringify({
      version: 1,
      ...data
    }));
    status.textContent = 'Brief saved in this browser. Nothing was emailed. You can clear it below.';
  } catch {
    status.textContent = 'Browser storage is unavailable. Your entries are preserved; nothing was saved or emailed.';
  }
});
document.querySelector('#clear-brief').addEventListener('click', () => {
  try {
    localStorage.removeItem('forma.brief.v1');
    form.reset();
    status.textContent = 'Saved demo brief cleared.';
  } catch {
    status.textContent = 'Could not clear browser storage. Your entries are preserved.';
  }
});
