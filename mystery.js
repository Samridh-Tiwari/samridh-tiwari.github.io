/* Prototype: a shared story, visitor-specific puzzle variants. No network calls. */
(() => {
  'use strict';
  const KEY = 'personal-archive-mystery-v1';
  const WORDS = ['river', 'ridge', 'cloud', 'stone', 'orbit', 'light', 'trail', 'north'];
  const ACROSTICS = [
    ['STARS', ['Some nights are unusually clear.', 'Take the longer road home.', 'A little silence is welcome.', 'Remember the things you nearly missed.', 'Stay a little longer.']],
    ['QUIET', ['Questions can wait.', 'Under the trees, the air was cool.', 'It was an ordinary afternoon.', 'Even the street seemed still.', 'Time passed unnoticed.']],
    ['WATER', ['Walk past the last house.', 'Across the bridge, turn left.', 'The path ends beside the reeds.', 'Evening arrives early here.', 'Return before dark.']],
    ['MAPLE', ['Meet me by the old gate.', 'A leaf fell on the bench.', 'Perhaps autumn has arrived.', 'Leave the book where it was.', 'Every page has its season.']],
    ['BIRDS', ['Before sunrise, the sky was pale.', 'I heard something in the trees.', 'Remember to bring a notebook.', 'Do not hurry the morning.', 'Some things happen only once.']],
    ['FRAME', ['Find a window with a view.', 'Rain made the pavement shine.', 'An empty seat faced the street.', 'Maybe the bus was late.', 'Everything looked different by evening.']]
  ];
  const FRAGMENTS = { field: 'THE WORLD', margin: 'IS WIDER', track: 'THAN THE MAP' };
  const IDS = Object.keys(FRAGMENTS);
  function rand(n) {
    if (globalThis.crypto?.getRandomValues) {
      const x = new Uint32Array(1); crypto.getRandomValues(x); return x[0] % n;
    }
    return Math.floor(Math.random() * n);
  }
  function newState() {
    const track = WORDS[rand(WORDS.length)];
    const order = [...track].map((_, i) => i);
    for (let i = order.length - 1; i > 0; i--) {
      const j = rand(i + 1); [order[i], order[j]] = [order[j], order[i]];
    }
    if (order.every((x, i) => x === i)) order.reverse();
    return { field: WORDS[rand(WORDS.length)], shift: 2 + rand(11), margin: rand(ACROSTICS.length), track, order, solved: [], complete: false };
  }
  let storageWorks = true;
  let state;
  try { state = JSON.parse(localStorage.getItem(KEY) || 'null'); } catch { storageWorks = false; }
  if (!state || !WORDS.includes(state.field) || !Number.isInteger(state.shift) || state.shift < 2 || state.shift > 12 || !ACROSTICS[state.margin] || !WORDS.includes(state.track) || !Array.isArray(state.order) || state.order.length !== state.track.length || new Set(state.order).size !== state.track.length || !state.order.every(i => Number.isInteger(i) && i >= 0 && i < state.track.length) || !Array.isArray(state.solved)) state = newState();
  function save() {
    try { localStorage.setItem(KEY, JSON.stringify(state)); } catch { storageWorks = false; }
  }
  function normalize(s) { return s.toUpperCase().replace(/[^A-Z]/g, ''); }
  function encode(word, shift) { return [...word.toUpperCase()].map(c => String.fromCharCode(65 + (c.charCodeAt(0) - 65 + shift) % 26)).join(''); }
  function clue(id) {
    if (id === 'field') return {
      title: 'I. The field note',
      prompt: `The word below has walked ${state.shift} letters too far through the alphabet. Bring each letter back ${state.shift} places. The alphabet wraps around.`,
      lines: [encode(state.field, state.shift)], answer: state.field, hint: 'For example, with a shift of two, C becomes A.'
    };
    if (id === 'margin') return {
      title: 'II. The margin',
      prompt: 'Someone left six (or fewer) lines in the margin. Beginnings matter.',
      lines: ACROSTICS[state.margin][1], answer: ACROSTICS[state.margin][0], hint: 'Read the first letter of each line from top to bottom.'
    };
    return {
      title: 'III. The unlisted track',
      prompt: 'The track listing was printed out of order. Read the letters in ascending track-number order.',
      lines: state.order.map(i => `${String(i + 1).padStart(2, '0')}  ${state.track[i].toUpperCase()}`), answer: state.track, hint: 'Start with the letter beside 01, then 02, and so on.'
    };
  }
  function element(tag, text, cls) {
    const el = document.createElement(tag); if (text) el.textContent = text; if (cls) el.className = cls; return el;
  }
  function buildClue(panel, id) {
    const c = clue(id);
    panel.replaceChildren(element('p', c.title, 'eyebrow'), element('p', c.prompt, 'puzzle-prompt'));
    const lines = element('div', '', id === 'margin' ? 'puzzle-verse' : 'puzzle-code');
    c.lines.forEach(line => lines.append(element('p', line)));
    panel.append(lines);
    const status = element('p', '', 'puzzle-status'); status.setAttribute('role', 'status');
    const form = element('form', '', 'puzzle-form');
    const input = element('input'); input.type = 'text'; input.autocomplete = 'off'; input.spellcheck = false; input.maxLength = 60; input.required = true; input.setAttribute('aria-label', 'Your solution'); input.placeholder = 'Your solution';
    const submit = element('button', 'Check'); submit.type = 'submit'; form.append(input, submit);
    const details = element('details'); details.append(element('summary', 'A small hint'), element('p', c.hint));
    function solved() {
      form.hidden = true; details.hidden = true;
      status.textContent = `Fragment recovered: ${FRAGMENTS[id]}.`;
    }
    form.addEventListener('submit', event => {
      event.preventDefault();
      if (normalize(input.value) === normalize(c.answer)) {
        if (!state.solved.includes(id)) state.solved.push(id);
        save(); solved();
      } else status.textContent = 'Not quite. Try another reading.';
    });
    panel.append(form, status, details);
    const link = element('a', 'Back to the missing page', 'puzzle-link'); link.href = 'archive.html'; panel.append(link);
    if (state.solved.includes(id)) solved();
  }
  document.querySelectorAll('[data-clue]').forEach(button => {
    const id = button.dataset.clue;
    if (!IDS.includes(id)) return;
    const panel = document.getElementById(button.getAttribute('aria-controls'));
    if (!panel) return;
    button.addEventListener('click', () => {
      if (panel.hidden) { buildClue(panel, id); panel.hidden = false; button.setAttribute('aria-expanded', 'true'); save(); }
      else { panel.hidden = true; button.setAttribute('aria-expanded', 'false'); }
    });
  });
  document.querySelectorAll('[data-note]').forEach(button => {
    const target = document.getElementById(button.getAttribute('aria-controls'));
    if (!target) return;
    button.addEventListener('click', () => { target.hidden = !target.hidden; button.setAttribute('aria-expanded', String(!target.hidden)); });
  });
  const archive = document.getElementById('archive-progress');
  if (archive) {
    save();
    const completed = IDS.filter(id => state.solved.includes(id));
    const rows = [['field', 'Outside', 'outside.html'], ['margin', 'Writing', 'writing.html'], ['track', 'The shelf', 'shelf.html']];
    rows.forEach(([id, label, href], index) => {
      const row = element('div', '', 'fragment-row');
      const link = element('a', `${['I', 'II', 'III'][index]}. ${label}`); link.href = href;
      row.append(link, element('span', completed.includes(id) ? FRAGMENTS[id] : 'Not recovered', completed.includes(id) ? 'fragment-found' : 'fragment-empty'));
      archive.append(row);
    });
    document.getElementById('progress-label').textContent = `${completed.length} of 3 fragments recovered`;
    const form = document.getElementById('final-form');
    const ending = document.getElementById('ending');
    const status = document.getElementById('final-status');
    if (state.complete && completed.length === 3) ending.hidden = false;
    else if (completed.length === 3) form.hidden = false;
    form.addEventListener('submit', e => {
      e.preventDefault();
      if (completed.length !== 3) return;
      if (normalize(document.getElementById('final-answer').value) === normalize(IDS.map(id => FRAGMENTS[id]).join(' '))) {
        state.complete = true; save(); ending.hidden = false; form.hidden = true; status.textContent = '';
        ending.focus();
      } else status.textContent = 'The line is still incomplete. Read the fragments in order.';
    });
    if (!storageWorks || location.protocol === 'file:') document.getElementById('storage-notice').hidden = false;
    document.getElementById('reset-mystery').addEventListener('click', () => {
      if (confirm('Start a new set of clues? Your current puzzle progress will be replaced.')) { state = newState(); save(); location.reload(); }
    });
  }
})();
