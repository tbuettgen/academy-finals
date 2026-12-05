// Trevor's Academy site behaviour: math, widgets, progress, player, practice, quiz.
(function () {
  const store = {
    get(k, d) { try { const v = localStorage.getItem('ta:' + k); return v == null ? d : JSON.parse(v); } catch (e) { return d; } },
    set(k, v) { try { localStorage.setItem('ta:' + k, JSON.stringify(v)); } catch (e) {} },
  };
  function typeset(root) {
    if (window.renderMathInElement) renderMathInElement(root || document.body, {
      delimiters: [{ left: '\\[', right: '\\]', display: true }, { left: '\\(', right: '\\)', display: false }], throwOnError: false,
    });
    if (window.renderWidgets) renderWidgets(root || document);
  }
  typeset();

  // Progress: tick finished lessons, fill progress bars, point "continue" buttons at the next unfinished lesson
  const done = store.get('done', {});
  document.querySelectorAll('[data-lesson]').forEach(c => { if (done[c.dataset.lesson]) c.classList.add('is-done'); });
  document.querySelectorAll('[data-ids]').forEach(el => {
    const ids = el.dataset.ids.split(',').filter(Boolean);
    const n = ids.filter(i => done[i]).length;
    const bar = el.querySelector('.progress i'); if (bar) bar.style.width = (ids.length ? 100 * n / ids.length : 0) + '%';
    const lab = el.querySelector('[data-progress-label]'); if (lab) lab.textContent = n + ' of ' + ids.length + (ids.length === 1 ? ' lesson done' : ' lessons done');
    const go = el.querySelector('[data-continue]');
    if (go && ids.length) {
      go.href = (go.dataset.prefix || '') + (ids.find(i => !done[i]) || ids[0]) + '.html';
      go.textContent = !n ? (go.dataset.start || 'Start the first lesson') : n === ids.length ? 'All done: review from the start' : 'Continue with the next lesson';
    }
  });
  const side = document.querySelector('.side'), cur = side && side.querySelector('.sl.cur');
  if (cur) side.scrollTop = cur.offsetTop - side.clientHeight / 2;

  window.initLesson = function (L) {
    const v = document.getElementById('v');
    // tabs
    document.querySelectorAll('.tabs button').forEach(b => b.onclick = () => {
      document.querySelectorAll('.tabs button').forEach(x => x.classList.toggle('on', x === b));
      document.querySelectorAll('.pane').forEach(p => p.classList.toggle('on', p.id === b.dataset.p));
    });
    // narration transcript toggle
    const say = document.getElementById('say');
    if (say) say.onclick = () => { const on = document.body.classList.toggle('show-say'); say.classList.toggle('on', on); };
    // practice
    document.querySelectorAll('.prob .tog').forEach(b => b.onclick = () => {
      const open = b.parentElement.classList.toggle('open'); b.textContent = open ? 'Hide solution' : 'Show solution';
    });
    // quiz
    const qs = [...document.querySelectorAll('.quizq')];
    const score = document.getElementById('score');
    function upd() {
      const ans = qs.filter(q => q.classList.contains('answered')).length;
      const right = qs.filter(q => q.dataset.right === '1').length;
      if (score) score.textContent = qs.length ? (ans ? `Score: ${right} / ${ans} answered (${qs.length} questions)` : 'Pick an answer to check yourself.') : 'No quiz for this lesson.';
    }
    qs.forEach(q => q.querySelectorAll('.ch').forEach(b => b.onclick = () => {
      if (q.classList.contains('answered')) return;
      const a = +q.dataset.a, i = +b.dataset.i;
      q.classList.add('answered'); q.dataset.right = i === a ? '1' : '0';
      b.classList.add(i === a ? 'right' : 'wrong');
      q.querySelectorAll('.ch')[a].classList.add('right'); upd();
    }));
    upd();
    // done toggle
    const db = document.getElementById('done');
    function paintDone() {
      const d = store.get('done', {});
      if (db) { db.classList.toggle('on', !!d[L.id]); db.textContent = d[L.id] ? '✓ Lesson done' : 'Mark lesson done'; }
      document.querySelectorAll('.sl[data-lesson="' + L.id + '"]').forEach(a => a.classList.toggle('is-done', !!d[L.id]));
    }
    if (db) db.onclick = () => { const d = store.get('done', {}); if (d[L.id]) delete d[L.id]; else d[L.id] = 1; store.set('done', d); paintDone(); };
    paintDone();
    if (!v) return;
    // captions (added from JS so they also work when the site is opened from disk)
    let track = null;
    try {
      track = v.addTextTrack('captions', 'English', 'en');
      (L.cues || []).forEach(c => track.addCue(new (window.VTTCue || window.TextTrackCue)(c[0], c[1], c[2])));
      track.mode = store.get('cc', false) ? 'showing' : 'hidden';
    } catch (e) {}
    const cc = document.getElementById('cc');
    if (cc && track) { cc.classList.toggle('on', track.mode === 'showing'); cc.onclick = () => { const on = track.mode !== 'showing'; track.mode = on ? 'showing' : 'hidden'; cc.classList.toggle('on', on); store.set('cc', on); }; }
    // speed
    const sp = store.get('speed', 1);
    function setSpeed(s) { v.playbackRate = s; document.querySelectorAll('.spd').forEach(b => b.classList.toggle('on', +b.dataset.s === s)); store.set('speed', s); }
    document.querySelectorAll('.spd').forEach(b => b.onclick = () => setSpeed(+b.dataset.s));
    v.addEventListener('loadedmetadata', () => { setSpeed(sp); const t = store.get('pos:' + L.id, 0); if (t > 5 && t < v.duration - 10) v.currentTime = t; });
    // chapters + jump buttons
    const chs = [...document.querySelectorAll('.chapters button')];
    document.querySelectorAll('[data-t]').forEach(b => b.addEventListener('click', () => { v.currentTime = +b.dataset.t + 0.05; v.play(); if (!b.closest('.chapters')) v.scrollIntoView({ behavior: 'smooth', block: 'center' }); }));
    let last = 0;
    v.addEventListener('timeupdate', () => {
      const t = v.currentTime; let cur = null;
      chs.forEach(b => { if (+b.dataset.t <= t + 0.1) cur = b; });
      chs.forEach(b => b.classList.toggle('on', b === cur));
      if (Math.abs(t - last) > 4) { last = t; store.set('pos:' + L.id, t); }
    });
    v.addEventListener('ended', () => { const d = store.get('done', {}); d[L.id] = 1; store.set('done', d); paintDone(); store.set('pos:' + L.id, 0); });
    document.addEventListener('keydown', e => {
      if (/INPUT|TEXTAREA|BUTTON/.test(document.activeElement.tagName)) return;
      if (e.key === 'ArrowRight') v.currentTime += 5; else if (e.key === 'ArrowLeft') v.currentTime -= 5;
      else if (e.key === ' ') { e.preventDefault(); v.paused ? v.play() : v.pause(); }
    });
  };
})();
