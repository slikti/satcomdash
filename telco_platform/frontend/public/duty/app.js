(() => {
  const $id = (x) => document.getElementById(x);

  const elTech = $id('techList');
  const elAbon = $id('abonList');
  const elUpd  = $id('updated');
  const elUpdF = $id('updatedFooter');
  const qTech  = $id('searchTech');
  const qAbon  = $id('searchAbon');
  const onlyAv = $id('onlyAvailable');

  // подписи
  const LABEL = {
    sick:'Болеет',
    vacation:'В отпуске',
    dutySaturday:'Дежурный в субботу',
    connections:'Подключения',
    areaSatcom:'Район: TD Satcom',
    areaDDcom:'Район: TD DDcom',
    tv:'Телевидение',
    internet:'Интернет',
  };

  // наборы полей
  const FIELDS = {
    tech:['sick','vacation','dutySaturday','connections','areaSatcom','areaDDcom','tv','internet'],
    abon:['sick','vacation','dutySaturday'],
  };

  // цвета плашек (используем существующие классы .badge.ok/.warn/.danger)
  const PCLASS = {
    sick:'danger',
    vacation:'warn',
    // остальные оставляем нейтральными (пусто)
  };

  // API с подстраховкой и индексом
  const API = ['/api/flag','/api/set','/api/update','/api/toggle'];
  async function setFlag(section,id,idx,field,value){
    const body = JSON.stringify({ section,id,idx,field,value });
    for (const u of API) {
      try {
        const r = await fetch(u,{method:'POST',headers:{'Content-Type':'application/json'},body});
        if (r.ok) return true;
      } catch(_){}
    }
    return false;
  }

  let state = { tech:[], abon:[], lastUpdated:0 };

  async function load(){
    const r = await fetch('/api/state',{cache:'no-store'});
    const txt = await r.text();
    state = JSON.parse(txt.replace(/^[^\[{]*/, '')); // защита от префиксов/BOM
    render();
  }

  const fmt  = ts => ts ? new Date(ts).toLocaleString('ru-RU',{hour12:false}) : '—';
  const pill = (t,c) => `<span class="badge ${c||''}">${t}</span>`;

  // ВСЕ активные плашки сверху
  function pillsFor(section, p){
    const arr = [];
    // «Доступен» показываем, только если не болеет и не в отпуске
    if (!p.sick && !p.vacation) arr.push(pill('Доступен','ok'));
    // затем — все включённые тумблеры из набора FIELDS[section]
    for (const f of FIELDS[section]) {
      if (p[f]) arr.push(pill(LABEL[f], PCLASS[f] || ''));
    }
    return arr.join('');
  }

  // один тумблер
  function sw(section,p,idx,field){
    const checked = !!p[field];
    return `
      <label class="switch switch--tight" title="${LABEL[field]}">
        <input type="checkbox"
               data-section="${section}"
               data-id="${p.id}"
               data-idx="${idx}"
               data-field="${field}"
               ${checked?'checked':''}>
        <span class="slider"></span><span class="label">${LABEL[field]}</span>
      </label>`;
  }

  // карточка человека
  function card(section,p,idx){
    const grid = FIELDS[section].map(f => sw(section,p,idx,f)).join('');
    return `
      <div class="card">
        <div class="card__head">
          <div class="card__title">${p.name}</div>
          <div class="card__badges">${pillsFor(section,p)}</div>
        </div>
        <div class="toggles-grid">${grid}</div>
      </div>`;
  }

  function render(){
    const techQ = (qTech?.value||'').toLowerCase();
    const abonQ = (qAbon?.value||'').toLowerCase();

    const tech = state.tech.filter(p => (!onlyAv?.checked || (!p.sick && !p.vacation)) && (!techQ || p.name.toLowerCase().includes(techQ)));
    const abon = state.abon.filter(p => (!onlyAv?.checked || (!p.sick && !p.vacation)) && (!abonQ || p.name.toLowerCase().includes(abonQ)));

    // индекс берём по ссылочной идентичности из исходного массива
    elTech.innerHTML = tech.map(p => card('tech', p, state.tech.indexOf(p))).join('');
    elAbon.innerHTML = abon.map(p => card('abon', p, state.abon.indexOf(p))).join('');

    if (elUpd)  elUpd.textContent  = fmt(state.lastUpdated);
    if (elUpdF) elUpdF.textContent = fmt(state.lastUpdated);
  }

  async function onToggle(e){
    const t = e.target;
    if (!t.matches('input[type="checkbox"][data-field]')) return;

    const section = t.dataset.section;
    const id      = t.dataset.id;
    const idx     = parseInt(t.dataset.idx,10);
    const field   = t.dataset.field;
    const val     = t.checked;

    // локально меняем по индексу и перерисовываем (чтобы плашки сверху сразу обновились)
    if (Array.isArray(state[section]) && idx >= 0 && idx < state[section].length) {
      state[section][idx][field] = val;
      render();
    }

    const ok = await setFlag(section,id,idx,field,val);
    if (!ok) {
      // откат при ошибке
      if (Array.isArray(state[section]) && idx >= 0 && idx < state[section].length) {
        state[section][idx][field] = !val;
        render();
      }
      alert('Не удалось сохранить');
      return;
    }
    state.lastUpdated = Date.now();
    if (elUpd)  elUpd.textContent  = fmt(state.lastUpdated);
    if (elUpdF) elUpdF.textContent = fmt(state.lastUpdated);
  }

  elTech.addEventListener('change', onToggle);
  elAbon.addEventListener('change', onToggle);
  qTech && qTech.addEventListener('input', render);
  qAbon && qAbon.addEventListener('input', render);
  onlyAv && onlyAv.addEventListener('change', render);

  load();
  setInterval(load, 15000);
})();
