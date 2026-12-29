import * as db from './db.js';
import * as R from './reports.js';
import {jalali,addDays,addMonths} from './debts.js';
import {unitOf,num,date,isGregorianCalendar} from './core.js';
import {today} from './debtviews.js';
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>`&#${c.charCodeAt(0)};`);
const panel=(b,c='')=>`<section class="panel ${c}">${b}</section>`;
const opts=(o,sel)=>Object.entries(o).map(([k,v])=>`<option value="${esc(k)}" ${String(k)===String(sel)?'selected':''}>${esc(v)}</option>`).join('');
const pick=(l,n,o,s)=>`<label class="field">${l}<select name="${n}">${opts(o,s)}</select></label>`;
const input=(l,n,v='',extra='',type='text')=>`<label class="field">${l}<input name="${n}" type="${type}" value="${esc(v)}" ${extra}></label>`;
let data,f={type:'income',period:'month',cat:'',kind:'',fromText:'',toText:''},offset=0;
function current(){const q={...f};if(q.period==='custom'){if(q.fromText)q.from=R.fromCalendar(q.fromText);if(q.toText)q.to=R.fromCalendar(q.toText);}return R.report(data,q,today());}
function result(){let rep;try{rep=current();}catch(e){return `<p class="warning">${esc(e.message)}</p>`;}
 const t=R.table(rep,unitOf(data)),cell=c=>esc(typeof c==='number'?num(c):c);
 return `<h2>${rep.title} · ${f.type==='networth'?'وضعیت امروز':R.PERIODS[f.period]}</h2><small>تهیه: ${R.fa(today())}${f.period==='custom'?` · از ${esc(f.fromText||'ابتدا')} تا ${esc(f.toText||'انتها')}`:''}${f.cat?' · '+esc(f.cat):''}${f.kind?' · '+esc(f.kind):''}</small><div class="scroll"><table>${t.map((row,i)=>`<tr>${row.map(c=>i?`<td>${cell(c)}</td>`:`<th>${cell(c)}</th>`).join('')}</tr>`).join('')}</table></div>${rep.list.length?'':'<p>در این بازه رکوردی نیست.</p>'}`;}
function box(){const rep=R.report(data,{type:f.type},today()),all=a=>({'':'همه',...Object.fromEntries(a.map(x=>[x,x]))});
 return `<form id="rep-form" class="form-grid noprint">${pick('گزارش','type',R.TYPES,f.type)}${pick('بازه','period',R.PERIODS,f.period)}${pick('دسته‌بندی','cat',all(rep.cats),f.cat)}${pick('نوع تراکنش','kind',all(rep.kinds),f.kind)}${input(`از (${isGregorianCalendar()?'میلادی':'شمسی'}، در بازه دلخواه)`,'fromText',f.fromText,`placeholder="${isGregorianCalendar()?'۲۰۲۶/۰۱/۰۱':'۱۴۰۵/۰۱/۰۱'}"`)}${input(`تا (${isGregorianCalendar()?'میلادی':'شمسی'})`,'toText',f.toText,`placeholder="${isGregorianCalendar()?'۲۰۲۶/۱۲/۳۰':'۱۴۰۵/۱۲/۲۹'}"`)}</form><p class="noprint"><button data-export="pdf">PDF / چاپ</button> <button data-export="xlsx">Excel</button> <button data-export="csv">CSV</button></p><div id="rep">${result()}</div>`;}
export function reportsPage(d){data=d;return panel(box(),'report');}
export function calendarPage(d){data=d;const t=today(),c=R.config(d);let s=addMonths(t,offset);if(isGregorianCalendar()){const d=new Date(s+'T12:00:00Z');d.setUTCDate(1);s=d.toISOString().slice(0,10);}else s=addDays(s,1-jalali(s)[2]);
 const days=[s];while(isGregorianCalendar()?new Date(addDays(days.at(-1),1)+'T12:00:00Z').getUTCMonth()===new Date(s+'T12:00:00Z').getUTCMonth():jalali(addDays(days.at(-1),1))[1]===jalali(s)[1])days.push(addDays(days.at(-1),1));
 const ev=R.events(d,s,days.at(-1),t),off=new Set(d.events.filter(e=>e.type==='state'&&e.off&&!e.deletedAt).map(e=>e.id)),due=R.reminders(d,t);
 const line=(e,btn)=>`<div class="row"><span>${e.type}: ${esc(e.title)}<br><small>${R.fa(e.date)}</small></span><span>${btn}</span></div>`;
 const btn=(a,k,l)=>`<button data-rem="${a}" data-key="${esc(k)}">${l}</button> `;
 return panel(`<h2>یادآورهای فعال</h2>${due.map(e=>line(e,btn('snooze',e.key,'تعویق ۱ روز')+btn('week',e.key,'۱ هفته')+btn('off',e.key,'غیرفعال'))).join('')||'<p>یادآور فعالی ندارید.</p>'}`)
 +panel(`<p><button data-cal="-1">ماه قبل</button> <button data-cal="0">امروز</button> <button data-cal="1">ماه بعد</button></p><h2>${date(new Date(s+'T12:00:00'),{month:'long',year:'numeric'})}</h2><div class="cal">${[...'شیدسچپج'].map(x=>`<b>${x}</b>`).join('')}${'<span></span>'.repeat((new Date(s+'T12:00:00Z').getUTCDay()+1)%7)}${days.map((x,i)=>{const n=ev.filter(e=>e.date===x).length;return `<span class="${x===t?'now':''}">${num(i+1)}${n?`<small> •${num(n)}</small>`:''}</span>`;}).join('')}</div>${ev.map(e=>line(e,off.has('state:'+e.key)?btn('on',e.key,'فعال‌سازی'):'')).join('')||'<p>رویدادی در این ماه نیست.</p>'}`)
 +panel(`<h2>یادداشت و یادآور شخصی</h2><form id="event-form" class="form-grid">${input('عنوان','title','','required')}${input(`تاریخ ${isGregorianCalendar()?'میلادی':'شمسی'}`,'date',R.fa(t),'required')}${pick('تکرار','repeat',{'':'ندارد',weekly:'هفتگی',monthly:'ماهانه',yearly:'سالانه'})}<div><button>افزودن</button></div></form>${d.events.filter(e=>e.type==='personal'&&!e.deletedAt).map(e=>`<div class="row"><span>${esc(e.title)} · ${R.fa(e.date)}</span><button class="danger" data-drop-event="${esc(e.id)}">حذف</button></div>`).join('')}`)
 +panel(`<h2>تنظیمات یادآور</h2><form id="cfg-form" class="form-grid">${input('چند روز قبل','days',c.days,'min="0" max="90" required','number')}${input('ساعت اعلان','time',c.time,'required','time')}${pick('تکرار اعلان','again',{once:'یک بار',daily:'هر روز'},c.again)}${pick('اعلان دستگاه','notify',{'':'خاموش',1:'روشن'},c.notify?1:'')}<div><button>ذخیره</button></div></form><p class="warning">اعلان فقط وقتی برنامه باز است (یا هنوز در پس‌زمینه فعال مانده) ارسال می‌شود. با بسته بودن برنامه اعلانی نمی‌رسد. برای اقساط، «چند روز قبل» از تنظیم همان بدهی خوانده می‌شود.</p>`);}
export async function notify(d){const c=R.config(d),now=new Date();if(!c.notify||globalThis.Notification?.permission!=='granted'||now.toTimeString().slice(0,5)<c.time)return;
 const reg=await navigator.serviceWorker?.getRegistration();
 for(const e of R.reminders(d,today())){const k=`daraeiban-n:${e.key}${c.again==='daily'?':'+today():''}`;try{if(localStorage.getItem(k))continue;
  const o={body:`${e.title} · ${R.fa(e.date)}`,tag:e.key,lang:'fa',dir:'rtl',icon:'icons/192.png'};if(reg)await reg.showNotification('یادآور '+e.type,o);else new Notification('یادآور '+e.type,o);localStorage.setItem(k,'1');}catch{}}}
const save=(name,body,type)=>{const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([body],{type}));a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(a.href),1000);};
export function bindReports({safe,render,toast}){
 setInterval(async()=>{if(globalThis.Notification?.permission!=='granted')return;try{await notify(await db.readAll());}catch{}},60000);
 document.addEventListener('change',e=>{const form=e.target.closest('#rep-form');if(!form)return;const n=e.target.name;f={...f,[n]:e.target.value};if(n==='type'){f.cat=f.kind='';document.querySelector('.report').innerHTML=box();}else document.querySelector('#rep').innerHTML=result();});
 document.addEventListener('submit',safe(async e=>{const el=e.target;if(!['rep-form','event-form','cfg-form'].includes(el.id))return;e.preventDefault();const v=Object.fromEntries(new FormData(el));
  if(el.id==='rep-form')return;
  if(el.id==='event-form')await db.save('events',{type:'personal',title:v.title.trim(),date:R.fromCalendar(v.date),repeat:v.repeat});
  else{if(v.notify&&await globalThis.Notification?.requestPermission()!=='granted')throw Error('مجوز اعلان داده نشد یا این مرورگر پشتیبانی نمی‌کند.');await db.save('events',{id:'cfg',type:'cfg',days:Number(v.days),time:v.time,again:v.again,notify:!!v.notify});}
  await render();toast('ذخیره شد.');}));
 document.addEventListener('click',safe(async e=>{const x=e.target.closest('button')?.dataset;if(!x)return;
  if(x.export){const rep=current(),t=R.table(rep,unitOf(data)),name=`daraeiban-${f.type}-${today()}`;
   if(x.export==='pdf')print();else if(x.export==='csv')save(name+'.csv',R.csv(t),'text/csv;charset=utf-8');else save(name+'.xlsx',R.xlsx(t),'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');}
  if(x.cal){offset=x.cal==='0'?0:offset+Number(x.cal);await render();}
  if(x.rem){await db.save('events',{id:'state:'+x.key,type:'state',off:x.rem==='off',snooze:x.rem==='snooze'?addDays(today(),1):x.rem==='week'?addDays(today(),7):''});await render();}
  if(x.dropEvent&&confirm('حذف شود؟')){await db.remove('events',x.dropEvent);await render();}}));}
