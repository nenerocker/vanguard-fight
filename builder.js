(() => {
  'use strict';
  const KEY = 'capri.ss22.v1';
  const {decks, cards, thai, labels} = window.FIGHT_DATA;
  const title = id => thai[id]?.name || cards[id].name;
  const all = Object.keys(cards).sort();
  const crest = 'DZ-SS19/005';
  const token = id => id.startsWith('DZ-SS22/T');
  const grade = id => id === crest ? 'เครสต์' : token(id) ? 'โทเคน' : 'G' + cards[id].grade;
  const count = (ids, id) => ids.reduce((n, v) => n + (v === id), 0);
  const idList = (a, max) => Array.isArray(a) && a.length <= max &&
    a.every(id => typeof id === 'string' && Object.hasOwn(cards,id));

  function parse(d) {
    if (!d || typeof d.name !== 'string' || !d.name.trim() || d.name.length > 90 ||
        !idList(d.main,100) || !idList(d.ride,10) || !idList(d.other ?? [],50)) throw Error('ตรวจชื่อเด็คและรหัสการ์ดในไฟล์อีกครั้ง');
    return {name:d.name.trim(), main:d.main.slice(), ride:d.ride.slice(), other:(d.other ?? []).slice()};
  }
  function template(index) {
    const zone = name => decks[index].cards.filter(c=>c.zone === name).flatMap(c=>Array(c.count || 1).fill(c.id));
    return {name:labels[index][1], main:zone('main'), ride:zone('ride'), other:zone('other')};
  }
  function read() {
    try {
      const saved = JSON.parse(localStorage.getItem(KEY) || '[]');
      if (Array.isArray(saved)) return saved.map(parse);
    } catch {}
    throw Error('เปิดคลังเด็คในเบราว์เซอร์นี้ไม่ได้ ลองเก็บเป็นไฟล์ JSON');
  }
  function list() {
    try { return read(); } catch { return []; }
  }
  function write(saved) {
    try { localStorage.setItem(KEY, JSON.stringify(saved)); }
    catch { throw Error('บันทึกในเครื่องไม่ได้ ใช้ปุ่มส่งออกไฟล์ JSON แทนได้'); }
    window.dispatchEvent(new Event('deckschange'));
  }

  let dialog, deck, dirty = false;
  const $ = id => dialog.querySelector('#bd-' + id);
  function notice(text, error = false) {
    $('status').textContent = text;
    $('status').classList.toggle('bd-error',error);
  }
  const report = fn => () => { try { fn(); } catch(e) { notice(e.message,true); } };
  function button(label, action, hint) {
    const b = document.createElement('button');
    b.type = 'button';
    b.textContent = label;
    b.onclick = report(action);
    if (hint) { b.setAttribute('aria-label', hint); b.title = hint; }
    return b;
  }
  function mark() {
    dirty = true;
    notice('ยังไม่ได้บันทึก');
  }
  function change(d, imported = false) {
    if (dirty && !confirm('เปลี่ยนเด็คและทิ้งส่วนที่ยังไม่ได้บันทึก?')) return;
    deck = d;
    $('name').value = d.name;
    dirty = imported;
    notice(imported ? 'นำเข้าแล้ว กดบันทึกเพื่อเก็บในเบราว์เซอร์นี้' : 'บันทึกในเบราว์เซอร์นี้เท่านั้น');
    draw();
    $('mine').scrollTop = 0;
  }
  function updateSaved(name) {
    const sel = $('saved');
    sel.replaceChildren(new Option('เด็คที่บันทึกไว้',''));
    for (const d of read()) sel.add(new Option(d.name,d.name));
    sel.value = name && [...sel.options].some(o=>o.value===name) ? name : '';
    $('delete').disabled = !sel.value;
  }
  function save() {
    const d = parse(deck);
    const saved = read();
    const index = saved.findIndex(x=>x.name === d.name);
    if (index >= 0 && !confirm('บันทึกทับ “' + d.name + '” ในเครื่องนี้?')) return;
    saved[index < 0 ? saved.length : index] = d;
    write(saved);
    dirty = false;
    $('name').value = deck.name = d.name;
    updateSaved(d.name);
    notice('บันทึก “' + d.name + '” แล้ว');
  }
  function remove() {
    const name = $('saved').value;
    if (!name || !confirm('ลบ “' + name + '” ออกจากเครื่องนี้?')) return;
    write(read().filter(x=>x.name!==name));
    updateSaved();
    notice('ลบออกจากคลังแล้ว');
  }
  function backup() {
    const d = parse(deck);
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([JSON.stringify(d,null,2)], {type:'application/json'}));
    a.download = d.name + '.json';
    a.click();
    setTimeout(()=>URL.revokeObjectURL(a.href), 5000);
  }
  async function restore() {
    const file = $('file').files[0];
    $('file').value = '';
    if (!file) return;
    try {
      if (file.size > 30000) throw Error('ไฟล์เด็คมีขนาดเกิน 30 KB');
      const parsed = parse(JSON.parse(await file.text()));
      change(parsed, true);
    } catch(e) {
      notice(e instanceof SyntaxError ? 'เปิดไฟล์ไม่ได้ กรุณาเลือกไฟล์ JSON ของเด็ค' : e.message,true);
    }
  }

  function add(id, zone) {
    if (zone === 'ride') {
      const index = deck.ride.findIndex(x=>cards[x].grade === cards[id].grade);
      if (index >= 0) {
        if (deck.ride[index] === id) return;
        deck.ride[index] = id;
      } else if (deck.ride.length < 10) deck.ride.push(id);
      else throw Error('นำการ์ดออกจากไรด์เด็คก่อน');
    } else {
      if (deck[zone].length >= (zone==='main'?100:50)) throw Error('นำการ์ดออกก่อนเพิ่มใบใหม่');
      deck[zone].push(id);
    }
    mark();
    draw();
  }
  function subtract(id, zone) {
    const a = deck[zone], i = a.indexOf(id);
    if (i < 0) return;
    a.splice(i,1);
    mark();
    draw();
  }
  function preview(id) {
    const cover = button('', ()=>window.inspectCard(id), 'ดู ' + title(id));
    cover.className = 'bd-cover';
    const image = window.cardImage(id);
    image.loading = 'lazy';
    const text = document.createElement('span');
    text.textContent = title(id);
    const sub = document.createElement('small');
    sub.textContent = grade(id)+' · '+id;
    text.append(sub);
    cover.append(image,text);
    return cover;
  }
  function draw() {
    const n = deck.main.filter(id=>cards[id].trigger !== '-').length;
    const validRide = deck.ride.includes(crest) && deck.ride.map(id=>cards[id].grade).sort().join() === '-,0,1,2,3';
    for (const [id, label, value, goal, ok] of [
      ['total','เมน',deck.main.length,50,deck.main.length===50],
      ['triggers','ทริกเกอร์',n,16,n===16],
      ['rides','ไรด์',deck.ride.length,5,validRide]
    ]) {
      $(id).textContent = label+' '+value+'/'+goal;
      $(id).classList.toggle('bd-ok',ok);
    }
    $('guide').textContent = !validRide ? 'ใส่ G0–G3 อย่างละ 1 ใบ และ Energy Generator' :
      deck.main.length !== 50 ? 'เก็บร่างได้ทุกเวลา เติมหรือปรับให้ครบ 50 ใบก่อนเล่น' :
      'นับจำนวนตามเด็คต้นแบบ • ไม่ตรวจข้อจำกัดการแข่งขัน';
    $('mine').replaceChildren();
    for (const zone of ['ride','main','other']) {
      if (zone==='other' && !deck.other.length) continue;
      const heading = document.createElement('h3');
      heading.textContent = {ride:'ไรด์เด็คและเครสต์',main:'เมนเด็ค',other:'การ์ดเสริม'}[zone];
      $('mine').append(heading);
      const ids = [...new Set(deck[zone])];
      if (zone==='ride') ids.sort((a,b)=>(+cards[a].grade||0)-(+cards[b].grade||0)||(a===crest?1:-1));
      if (!ids.length) {
        const p = document.createElement('p');
        p.textContent = 'เลือกการ์ดจากคลังเพื่อเพิ่ม';
        $('mine').append(p);
      }
      for (const id of ids) {
        const row = document.createElement('div');
        row.className = 'bd-row';
        row.append(preview(id), button('−',()=>subtract(id,zone),'นำออก '+title(id)));
        const qty = document.createElement('b');
        qty.textContent = count(deck[zone],id);
        row.append(qty);
        if (zone!=='ride') row.append(button('+',()=>add(id,zone),'เพิ่ม '+title(id)));
        $('mine').append(row);
      }
    }
    updateCounts();
  }
  function updateCounts() {
    for (const b of $('grid').querySelectorAll('[data-main]')) b.textContent = '+ เมน · '+count(deck.main,b.dataset.main);
    for (const b of $('grid').querySelectorAll('[data-other]')) b.textContent = '+ การ์ดเสริม · '+count(deck.other,b.dataset.other);
    for (const b of $('grid').querySelectorAll('[data-ride]')) {
      const id = b.dataset.ride;
      b.disabled = deck.ride.includes(id);
      b.textContent = b.disabled ? 'อยู่ในไรด์' : deck.ride.some(x=>cards[x].grade===cards[id].grade) ? 'แทนไรด์' : '+ ไรด์';
    }
  }
  function search() {
    const source = $('source').value;
    const ids = source === '' ? all : [...new Set(decks[+source].cards.map(c=>c.id))];
    const g = $('grade').value, q = $('query').value.toLowerCase().trim();
    const matches = ids.filter(id=>(!g || g===grade(id) || g==='trigger' && cards[id].trigger !== '-') &&
      (id+' '+title(id)+' '+cards[id].name).toLowerCase().includes(q));
    $('result').textContent = matches.length+' รายการ';
    $('grid').replaceChildren();
    $('grid').scrollTop = 0;
    if (!matches.length) $('grid').textContent = 'ไม่พบการ์ด ลองเปลี่ยนชื่อหรือเกรด';
    let offset = 0;
    function more() {
      $('grid').querySelector('.bd-more')?.remove();
      for (const id of matches.slice(offset,offset+24)) {
        const cell = document.createElement('div');
        cell.className = 'bd-cell';
        cell.append(preview(id));
        if (token(id)) {
          const extra = button('+ การ์ดเสริม',()=>add(id,'other'),'เพิ่มการ์ดเสริม '+title(id));
          extra.dataset.other = id;
          cell.append(extra);
        }
        else {
          if (id !== crest) {
            const main = button('+ เมน',()=>add(id,'main'),'เพิ่มในเมน '+title(id));
            main.dataset.main = id;
            cell.append(main);
          }
          if (id === crest || +cards[id].grade<=3 && cards[id].trigger === '-' && Number(cards[id].power)>0) {
            const ride = button('+ ไรด์',()=>add(id,'ride'),'ใส่แทนไรด์เกรดเดียวกัน '+title(id));
            ride.dataset.ride = id;
            cell.append(ride);
          }
        }
        $('grid').append(cell);
      }
      offset += 24;
      if (offset < matches.length) {
        const show = button('โหลดเพิ่ม',more);
        show.className = 'bd-more';
        $('grid').append(show);
      }
      updateCounts();
    }
    more();
  }
  function setup() {
    dialog = document.getElementById('builder');
    dialog.setAttribute('aria-labelledby','bd-heading');
    dialog.innerHTML = `
      <div class="bd-shell">
        <div class="bd-header"><h2 id="bd-heading">จัดเด็ค</h2>
          <input id="bd-name" aria-label="ชื่อเด็ค" maxlength="90" placeholder="ตั้งชื่อเด็ค">
          <button id="bd-save" class="bd-primary">บันทึก</button>
          <button id="bd-close" aria-label="ปิด">×</button>
        </div>
        <div class="bd-tools">
          <select id="bd-start" aria-label="คัดลอกเด็คต้นแบบ"><option value="">คัดลอกต้นแบบ</option><option value="empty">เด็คว่าง</option></select>
          <select id="bd-saved" aria-label="เปิดเด็คที่บันทึกไว้"></select>
          <button id="bd-delete" disabled>ลบ</button>
          <button id="bd-import">นำเข้า JSON</button><input type="file" id="bd-file" accept=".json,application/json" hidden>
          <button id="bd-export">ส่งออก JSON</button>
        </div>
        <div class="bd-meta"><div id="bd-status" role="status"></div><div class="bd-stats"><b id="bd-total"></b><b id="bd-triggers"></b><b id="bd-rides"></b></div></div>
        <div class="bd-tabs"><button id="bd-browse" aria-pressed="true">คลังการ์ด</button><button id="bd-edit" aria-pressed="false">เด็คของฉัน</button></div>
        <div class="bd-panes">
          <div class="bd-lib">
            <div class="bd-heading"><h3>คลังการ์ด</h3><span id="bd-result"></span></div>
            <div class="bd-filters"><input type="search" id="bd-query" aria-label="ค้นหาการ์ด" placeholder="ค้นหาชื่อหรือรหัสการ์ด">
              <select id="bd-source" aria-label="เด็คต้นทาง"><option value="">ทุกเด็ค</option></select>
              <select id="bd-grade" aria-label="เกรด"><option value="">ทุกเกรด</option><option value="trigger">ทริกเกอร์</option></select>
            </div>
            <div id="bd-grid"></div>
          </div>
          <div class="bd-list"><p id="bd-guide"></p><div id="bd-mine"></div></div>
        </div>
      </div>`;
    labels.forEach(([person,leader],i)=>{
      $('start').add(new Option(leader,i));
      $('source').add(new Option(leader,i));
    });
    for (const g of ['G0','G1','G2','G3','G4','G10','เครสต์','โทเคน']) $('grade').add(new Option(g,g));
    $('name').oninput = () => { deck.name = $('name').value; mark(); };
    $('start').onchange = report(()=>{
      const v = $('start').value;
      $('start').value = '';
      if (!v) return;
      change(v==='empty'?{name:'เด็คใหม่',main:[],ride:[],other:[]}:template(+v));
      updateSaved();
    });
    $('saved').onchange = report(()=>{
      const d = read().find(v=>v.name === $('saved').value);
      if (d) change(d);
      $('delete').disabled = !d;
    });
    $('save').onclick = report(save);
    $('delete').onclick = report(remove);
    $('import').onclick = ()=>$('file').click();
    $('file').onchange = restore;
    $('export').onclick = report(backup);
    $('query').oninput = $('source').onchange = $('grade').onchange = search;
    $('close').onclick = ()=>dialog.close();
    for (const page of ['browse','edit']) $(page).onclick = ()=>{
      dialog.dataset.page = page;
      for (const tab of ['browse','edit']) $(tab).setAttribute('aria-pressed',String(page===tab));
    };
    window.addEventListener('beforeunload',e=>{
      if (dirty) { e.preventDefault(); e.returnValue = true; }
    });
    change(template(0));
    search();
  }
  function open(index) {
    if (!dialog) setup();
    if (Number.isInteger(index) && decks[index]) change(template(index));
    report(()=>updateSaved($('saved').value))();
    dialog.showModal();
  }
  window.Builder = {open, list, template};
})();
