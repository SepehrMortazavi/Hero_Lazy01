// v3: adds Voice Agent (Speech-to-Text), intent parsing, scheduling & auto-categorization

// ===== core (reused from v2 simplified) =====
const CATS = { body:'بدن 🏋️', mind:'ذهن 🧘', future:'آینده 💼', supp:'مکمل 💊' };
const KEY = {
  settings: 'hl:settings',
  pools: 'hl:pools',
  day: (ymd)=>`hl:day:${ymd}`,
  last: 'hl:last',
  archive: 'hl:archive',
  reminders: 'hl:reminders' // scheduled reminders
};
const DEFAULT_POOLS = {
  body:[{title:'HIIT ۱۵ دقیقه', desc:'۲۰ثانیه تند + ۴۰ثانیه آروم × ۱۲ دور.'},{title:'پیاده‌روی ۳۰ دقیقه', desc:''}],
  mind:[{title:'تنفس 4-7-8 × 6', desc:''},{title:'خاموشی موبایل قبل خواب', desc:''}],
  future:[{title:'رزومه ۲۰ دقیقه', desc:''},{title:'LinkedIn ۱۵ دقیقه', desc:''}],
  supp:[{title:'امگا۳', desc:'با وعده چرب'},{title:'برابرین ۵۰۰mg', desc:'۳۰ دقیقه قبل غذا'}]
};
const $ = s => document.querySelector(s);
// Local calendar day. toISOString would give the previous day shortly after midnight.
function ymd(d){ return `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`; }
function escapeHtml(s){ return String(s).replace(/[&<>"']/g, c=>`&#${c.charCodeAt(0)};`); }
function fmtDateFa(d){ return new Intl.DateTimeFormat('fa-IR',{dateStyle:'full'}).format(d); }
function pickRandom(arr,n){ const c=[...arr]; const out=[]; while(out.length<Math.min(n,c.length)){ out.push(c.splice(Math.floor(Math.random()*c.length),1)[0]); } return out; }

let settings = JSON.parse(localStorage.getItem(KEY.settings) || 'null') || {shuffle:true, mode:'weekly', countPerCat:1};
let pools = JSON.parse(localStorage.getItem(KEY.pools) || 'null') || DEFAULT_POOLS;
localStorage.setItem(KEY.pools, JSON.stringify(pools));

function todayKey(){ return KEY.day(ymd(new Date())); }
function loadDay(){
  const k = todayKey();
  const last = localStorage.getItem(KEY.last);
  if(last && last!==k){
    const y = JSON.parse(localStorage.getItem(last) || 'null');
    if(y){ const score = Object.values(y.done||{}).filter(Boolean).length;
      const arr = JSON.parse(localStorage.getItem(KEY.archive) || '[]'); arr.push({date:last.replace('hl:day:',''), score});
      while(arr.length>14) arr.shift(); localStorage.setItem(KEY.archive, JSON.stringify(arr));
    }
  }
  localStorage.setItem(KEY.last, k);
  const d = JSON.parse(localStorage.getItem(k) || 'null');
  if(d) return d;
  const base = Object.keys(CATS).map(cat=>({cat,title:(pools[cat][0]?.title)||CATS[cat], desc:pools[cat][0]?.desc||'', id:`${cat}-${Date.now()}-${Math.random().toString(16).slice(2,6)}`}));
  const data = {tasks:base, done:{}}; localStorage.setItem(k, JSON.stringify(data)); return data;
}
let dayData = loadDay();
function saveDay(){ localStorage.setItem(todayKey(), JSON.stringify(dayData)); }

function render(){
  $('#today').textContent = fmtDateFa(new Date());
  const ul = $('#taskList'); ul.innerHTML='';
  dayData.tasks.forEach(t=>{
    const li = document.createElement('li'); li.className='task';
    const checked = dayData.done[t.id] ? 'checked':'';
    li.innerHTML = `<input type="checkbox" id="cb-${t.id}" class="checkbox" ${checked}>
      <div class="label"><div class="title">${CATS[t.cat]||'سایر'} — ${escapeHtml(t.title)}</div>${t.desc?`<div class="desc">${escapeHtml(t.desc)}</div>`:''}</div>`;
    ul.appendChild(li);
    li.querySelector('input').addEventListener('change',(e)=>{ dayData.done[t.id]=e.target.checked; saveDay(); updateProgress(); });
  });
  updateProgress(); renderArchive(); renderPools(); renderSettings();
}
function updateProgress(){ $('#progress').textContent = `${Object.values(dayData.done).filter(Boolean).length} / ${dayData.tasks.length}`; }
function renderArchive(){
  const wrap=$('#archive'); wrap.innerHTML='';
  const ar = JSON.parse(localStorage.getItem(KEY.archive) || '[]');
  const days=[]; for(let i=6;i>=0;i--){ const d=new Date(); d.setDate(d.getDate()-i);
    const label = new Intl.DateTimeFormat('fa-IR',{weekday:'short'}).format(d);
    let score = 0; if(ymd(d)===ymd(new Date())) score=Object.values(dayData.done).filter(Boolean).length;
    const found = ar.find(x=>x.date===ymd(d)); if(found) score=found.score;
    days.push({label,score});
  }
  days.forEach(d=>{ const el=document.createElement('div'); el.className='badge'; el.innerHTML=`<div class="score">${d.score}</div><div class="day">${d.label}</div>`; wrap.appendChild(el); });
}
function renderPools(){
  const wrap=$('#pools'); wrap.innerHTML='';
  Object.keys(CATS).forEach(cat=>{
    const box=document.createElement('div'); box.className='pool'; const items=pools[cat]||[];
    box.innerHTML = `<h3>${CATS[cat]} (${items.length})</h3>`;
    items.forEach(it=>{ const s=document.createElement('span'); s.className='token'; s.textContent=it.title; box.appendChild(s); });
    wrap.appendChild(box);
  });
}
function renderSettings(){
  $('#shuffleToggle').checked = !!settings.shuffle;
  (settings.mode==='weekly'?$('#modeWeekly'):$('#modeRandom')).checked = true;
  $('#countPerCat').value = String(settings.countPerCat||1);
}
function weekdayPlan(idx){ const plan=[{body:2,mind:1,future:1,supp:1},{body:2,mind:1,future:1,supp:1},{body:1,mind:2,future:1,supp:1},{body:1,mind:1,future:2,supp:1},{body:2,mind:1,future:1,supp:1},{body:1,mind:2,future:1,supp:1},{body:1,mind:1,future:2,supp:1}]; return plan[idx%7]; }
function generateToday(){
  const counts={}; if(settings.mode==='weekly'){ Object.assign(counts, weekdayPlan(new Date().getDay())); } else { Object.keys(CATS).forEach(c=>counts[c]=settings.countPerCat||1); }
  const tasks=[]; Object.entries(counts).forEach(([cat,n])=>{
    const pool = pools[cat]||[]; let picks = settings.shuffle? pickRandom(pool,n) : pool.slice(0,n);
    if(picks.length===0) picks=[{title:CATS[cat],desc:''}];
    picks.forEach(p=>tasks.push({cat,title:p.title,desc:p.desc||'',id:`${cat}-${Date.now()}-${Math.random().toString(16).slice(2,6)}`}));
  });
  dayData={tasks,done:{}}; saveDay(); render();
}

// add form
function autoCategorize(text){
  const t=(text||'').toLowerCase();
  const map={ body:['hiit','run','walk','gym','push','pull','squat','dead','cardio','دو','پیاده','ورزش','تمرین','شنا','دوچرخه','تردمیل','اسکات','لانج','کشش'],
              mind:['sleep','medit','breath','yoga','relax','خو','خواب','مدیت','تنفس','آرام','ذهن','استرس'],
              future:['cv','resume','linkedin','job','apply','portfolio','project','رزومه','لینکدین','کار','اپلای','پروژه'],
              supp:['omega','fish','berber','creatin','protein','supp','امگا','روغن','براب','کراتین','پروتئین','مکمل','قرص'] };
  for(const [cat,keys] of Object.entries(map)){ if(keys.some(k=>t.includes(k))) return cat; } return 'mind';
}
$('#autoCat').addEventListener('click',()=>{ const cat=autoCategorize($('#taskTitle').value.trim()); $('#taskCat').value=cat; });
$('#addTask').addEventListener('click',()=>{
  const title=$('#taskTitle').value.trim(); const desc=$('#taskDesc').value.trim(); let cat=$('#taskCat').value;
  if(!title) return alert('عنوان تسک را بنویس.');
  if(!cat) cat=autoCategorize(title);
  pools[cat]=pools[cat]||[]; pools[cat].push({title,desc}); localStorage.setItem(KEY.pools, JSON.stringify(pools));
  $('#taskTitle').value=''; $('#taskDesc').value=''; $('#taskCat').value='';
  renderPools(); alert('تسک به مخزن اضافه شد ✅');
});

// settings
$('#shuffleToggle').addEventListener('change',(e)=>{ settings.shuffle=e.target.checked; localStorage.setItem(KEY.settings, JSON.stringify(settings)); });
$('#modeWeekly').addEventListener('change',()=>{ settings.mode='weekly'; localStorage.setItem(KEY.settings, JSON.stringify(settings)); });
$('#modeRandom').addEventListener('change',()=>{ settings.mode='random'; localStorage.setItem(KEY.settings, JSON.stringify(settings)); });
$('#countPerCat').addEventListener('change',(e)=>{ settings.countPerCat=parseInt(e.target.value)||1; localStorage.setItem(KEY.settings, JSON.stringify(settings)); });
$('#regenBtn').addEventListener('click', generateToday);

// reset
$('#resetDay').addEventListener('click',(e)=>{ e.preventDefault(); if(confirm('امروز از اول؟')){ dayData.done={}; saveDay(); render(); } });

// ===== notifications & install =====
window.addEventListener('beforeinstallprompt',(e)=>{ e.preventDefault(); window._installPrompt=e; $('#installBtn').hidden=false; });
$('#installBtn').addEventListener('click', async()=>{ if(window._installPrompt){ window._installPrompt.prompt(); const res=await window._installPrompt.userChoice; if(res.outcome==='accepted') $('#installBtn').hidden=true; }});
async function enableNotifications(){
  if(!('Notification' in window)) return alert('مرورگر پشتیبانی نمی‌کند.');
  const permission = await Notification.requestPermission();
  if(permission!=='granted') return alert('اجازه ندادید.');
  if('serviceWorker' in navigator){ const reg = await navigator.serviceWorker.register('./sw.js'); scheduleDailyLocal(reg,21,0); alert('نوتیف فعال شد ✅'); }
}
$('#notifyBtn').addEventListener('click', enableNotifications);
function scheduleDailyLocal(reg,h,m){
  function schedule(){
    const now=new Date(); const t=new Date(); t.setHours(h,m,0,0); if(t<=now) t.setDate(t.getDate()+1);
    setTimeout(()=>{ reg.showNotification('Hero Lazy',{ body:'فقط دو تا ستون بزن، بقیش بیخیال 😅', icon:'icons/icon-192.png', badge:'icons/icon-192.png' }); schedule(); }, t-now);
  } schedule();
}

// ===== Voice Agent =====
const vt = $('#voiceText');
const agentOut = $('#agentResult');
let rec, listening=false;

function hasSpeech(){
  return 'webkitSpeechRecognition' in window || 'SpeechRecognition' in window;
}
function startVoice(){
  if(!hasSpeech()){ alert('Speech API روی این مرورگر در دسترس نیست. روی iOS باید از Safari و ژست کاربر استفاده شود.'); return; }
  const Rec = window.SpeechRecognition || window.webkitSpeechRecognition;
  rec = new Rec(); rec.lang='fa-IR'; rec.interimResults=true;
  rec.onresult = (e)=>{
    let txt=''; for(let i=e.resultIndex;i<e.results.length;i++){ txt += e.results[i][0].transcript; }
    vt.textContent = txt;
  };
  rec.onend = ()=>{ listening=false; $('#micBtn').textContent='🎙️ شروع ضبط'; processVoice(vt.textContent.trim()); };
  rec.start(); listening=true; $('#micBtn').textContent='⏹️ توقف';
}
function stopVoice(){ if(rec && listening){ rec.stop(); } }

$('#micBtn').addEventListener('click', ()=>{ listening ? stopVoice() : startVoice(); });

// intent parsing: very lightweight date/time parser for fa-IR & keywords
// Persian and Arabic digits become Latin digits, the zero width non joiner is removed,
// and the names of the weekdays are written as one word.
function normalizeText(text){
  return text.toLowerCase()
    .replace(/[۰-۹]/g, c=>String(c.charCodeAt(0)-0x06F0))
    .replace(/[٠-٩]/g, c=>String(c.charCodeAt(0)-0x0660))
    .replace(/\u200c/g, '')
    .replace(/(یک|دو|سه|چهار|پنج)\s+شنبه/g, '$1شنبه');
}
function parseIntent(text){
  const t = normalizeText(text);
  // intents: reminder (یادم بنداز/قرار/جلسه/meeting), add task (اضافه کن/ثبت کن)
  const isReminder = /یاد(?:م)? بنداز|قرار|جلسه|meeting|remind|alarm/.test(t);
  const isAdd = /اضافه کن|ثبت کن|بیار|add/.test(t) || !isReminder;

  // extract time: after the word for hour, or before a part of the day
  let time=null;
  const tm = t.match(/(?:ساعت|at)\s*(\d{1,2})(?::(\d{2}))?\s*(صبح|am|pm|عصر|شب)?/) || t.match(/(\d{1,2})(?::(\d{2}))?\s*(صبح|am|pm|عصر|شب)/);
  if(tm){
    let hh=parseInt(tm[1]); const mm=parseInt(tm[2]||'0'); const part=tm[3]||'';
    if(/pm|عصر|شب/.test(part) && hh<12) hh+=12;
    if(/صبح|am/.test(part) && hh===12) hh=0;
    if(hh<=23 && mm<60) time={h:hh,m:mm};
  }

  // extract day/date: today/tomorrow or weekday
  let date=new Date();
  if(/فردا|tomorrow/.test(t)){ date.setDate(date.getDate()+1); }
  const wd = ['یکشنبه','دوشنبه','سهشنبه','چهارشنبه','پنجشنبه','جمعه','شنبه']; // same order as getDay
  for(let i=0;i<wd.length;i++){ if(t.includes(wd[i])){ // advance to next that weekday
      const now = new Date(); let d = new Date(now);
      while(d.getDay() !== i) d.setDate(d.getDate()+1);
      date = d; break;
  }}
  const dm = t.match(/(\d{1,2})\s*(?:\/|-|\.)\s*(\d{1,2})/); // dd/mm
  if(dm){ const dd=parseInt(dm[1]); const mm=parseInt(dm[2])-1; const now=new Date(); date=new Date(now.getFullYear(),mm,dd); }

  // build payload
  return { isReminder, isAdd, text, date, time };
}

function scheduleReminder(payload){
  // store in local reminders and schedule local timer (best-effort; iOS background limits apply)
  const items = JSON.parse(localStorage.getItem(KEY.reminders) || '[]');
  const when = new Date(payload.date); if(payload.time){ when.setHours(payload.time.h,payload.time.m,0,0); }
  items.push({ text: payload.text, when: when.toISOString() });
  localStorage.setItem(KEY.reminders, JSON.stringify(items));

  // schedule setTimeout while app is open
  if('serviceWorker' in navigator){
    navigator.serviceWorker.getRegistration().then(reg=>{
      if(!reg) return;
      const now=new Date(); const t=new Date(when);
      const delay = t - now;
      if(delay>0 && delay < 1000*60*60*24*7){ // up to a week in foreground
        setTimeout(()=>{
          reg.showNotification('یادآور Hero Lazy', { body: payload.text, icon:'icons/icon-192.png' });
        }, delay);
      }
    });
  }
  return when;
}

function processVoice(text){
  if(!text){ agentOut.textContent = 'چیزی ضبط نشد.'; return; }
  const intent = parseIntent(text);
  if(intent.isReminder){
    const when = scheduleReminder(intent);
    agentOut.textContent = `یادآور ثبت شد: «${text}» برای ${new Intl.DateTimeFormat('fa-IR',{dateStyle:'medium', timeStyle:'short'}).format(when)}`;
  }else{
    // add as task to pool or today
    const cat = autoCategorize(text);
    pools[cat]=pools[cat]||[]; pools[cat].push({title:text, desc:''}); localStorage.setItem(KEY.pools, JSON.stringify(pools));
    // also append into today's list
    const item = {cat,title:text,desc:'(افزوده‌شده با صوت)', id:`${cat}-${Date.now()}-${Math.random().toString(16).slice(2,6)}`};
    dayData.tasks.push(item); saveDay(); render();
    agentOut.textContent = `تسک صوتی اضافه شد به «${CATS[cat]}»: ${text}`;
  }
}

// boot
if('serviceWorker' in navigator){ navigator.serviceWorker.register('./sw.js'); }
render();
