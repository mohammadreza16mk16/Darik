import {formatISODate} from './core.js';
import * as db from './db.js';
import * as G from './goals.js';
import {isCash,norm} from './assets.js';
import {money,unitOf,num,currencyLabel,inputMoney} from './core.js';
import {today} from './debtviews.js';
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const panel=b=>`<section class="panel">${b}</section>`;
const fa=s=>formatISODate(s);
const input=(label,name,type='text',value='',extra='')=>`<label class="field">${label}<input name="${name}" type="${type}" value="${esc(value)}" ${extra}></label>`;
const pick=(label,name,opts,sel)=>`<label class="field">${label}<select name="${name}">${opts.map(([k,v])=>`<option value="${esc(k)}" ${k===sel?'selected':''}>${esc(v)}</option>`).join('')}</select></label>`;
const form=(kind,id,body,label)=>`<form data-goal-form="${kind}" data-id="${id}" class="form-grid">${body}<div><button>${label}</button></div></form>`;
const amountInput=(label,name,value='',extra='required')=>input(`${label} (${currencyLabel()})`,name,'number',inputMoney(value),`min="1" step="1" ${extra}`);
const fields=(g,t)=>input('نام قلک','name','text',g.name,'required')+pick('نوع هدف','category',G.CATEGORIES.map(x=>[x,x]),g.category)+pick('آیکون','icon',G.ICONS.map(x=>[x,x]),g.icon)+input('تصویر اختیاری','image','file','','accept="image/*"')+amountInput('مبلغ هدف','target',g.targetRial||'')+input('تاریخ شروع','startDate','date',g.startDate||t,'required')+input('تاریخ هدف','targetDate','date',g.targetDate,'required')+input('توضیحات','description','text',g.description);
const pic=g=>g.image?`<img class="goal-pic" src="${esc(g.image)}" alt="">`:`<span class="goal-pic">${esc(g.icon||G.ICONS[0])}</span>`;
const left=p=>p.done?'🎉 به هدف رسیدید':p.overdue?'مهلت تمام شده':`${num(p.days)} روز مانده`;
const bar=p=>`<div class="track"><i data-w="${Math.min(1,p.ratio)}"></i></div>`;
const pct=p=>num(Math.floor(p.ratio*100))+'٪';
function chart(g,h,m){if(!h.length)return '<p>هنوز واریزی ثبت نشده است.</p>';const x0=Date.parse(h[0].date),span=Date.parse(h.at(-1).date)-x0||1,max=Math.max(g.targetRial,...h.map(x=>x.balance))||1,y=v=>40-v/max*40;
 let prev=0;const pts=h.map(x=>{const px=(Date.parse(x.date)-x0)/span*100,s=`${px},${y(prev)} ${px},${y(x.balance)}`;prev=x.balance;return s;}).join(' ');
 return `<svg viewBox="-2 -2 104 44" class="line" direction="ltr" role="img" aria-label="روند پس‌انداز"><line x1="0" x2="100" y1="${y(g.targetRial)}" y2="${y(g.targetRial)}" stroke="#d28b32" stroke-dasharray="2 2" stroke-width=".6"/><polyline fill="none" stroke="#0b7f7d" stroke-width="1" points="${pts} 100,${y(prev)}"/></svg><small>خط‌چین: مبلغ هدف (${m(g.targetRial)})</small>`;}
export function goalPage(d,id){const u=unitOf(d),m=v=>money(v,u),t=today(),list=d.goals.filter(g=>!g.deletedAt).map(G.norm);
 const refs=[['external','پولی که در دارایی‌ها ثبت نشده'],...d.assets.filter(a=>!a.deletedAt).map(norm).filter(a=>isCash(a.type)).map(a=>[a.id,`${a.name} (${m(a.amountRial)})`]),...list.filter(g=>g.id!==id).map(g=>[`goal:${g.id}`,`قلک ${g.name} (${m(G.saved(g))})`])];
 const name=r=>refs.find(x=>x[0]===r)?.[1].replace(/ \(.*\)$/,'')||'';
 if(id){const g=list.find(x=>x.id===id);if(!g)return panel('<a href="#goals">قلک پیدا نشد؛ بازگشت</a>');const p=G.progress(g,t),h=G.history(g);
  const rows=l=>[...l].reverse().map(x=>`<div class="row"><span>${x.kind==='out'?'برداشت':'واریز'} · ${fa(x.date)}<br><small>${esc([x.note,name(x.ref)].filter(Boolean).join(' · '))}</small></span><span><b class="${x.kind==='out'?'neg':'pos'}">${m(x.amountRial)}</b><br><small>مانده: ${m(x.balance)}</small></span></div>`).join('')||'<p>موردی نیست.</p>';
  return `<a href="#goals">← همه قلک‌ها</a>`+panel(`<div class="goal-head">${pic(g)}<div><h2>${esc(g.name)}</h2><small>${esc(g.category||'')} · ${fa(g.startDate||t)} تا ${g.targetDate?fa(g.targetDate):'—'}</small></div></div><p>${esc(g.description)}</p>${bar(p)}<div class="stats"><div>پیشرفت<strong>${pct(p)}</strong></div><div>جمع‌شده<strong>${m(p.have)}</strong></div><div>باقی‌مانده<strong>${m(p.left)}</strong></div></div><p>${left(p)}</p>`)
  +(p.daily?panel(`<h2>پیشنهاد پس‌انداز</h2><div class="stats"><div>روزانه<strong>${m(p.daily)}</strong></div><div>هفتگی<strong>${m(p.weekly)}</strong></div><div>ماهانه<strong>${m(p.monthly)}</strong></div></div>`):p.overdue?panel('<p class="warning">برای دیدن پیشنهاد جدید، تاریخ هدف را جلو ببرید.</p>'):'')
  +['in','out'].map(k=>panel(`<h2>${k==='in'?'واریز':'برداشت'}</h2>${form(k,id,amountInput('مبلغ','amount')+input('تاریخ','date','date',t,`required max="${t}"`)+pick(k==='in'?'از':'به','ref',refs)+input(k==='in'?'توضیحات':'دلیل برداشت','note','text','',k==='out'?'required':''),k==='in'?'ثبت واریز':'ثبت برداشت')}`)).join('')
  +panel(`<h2>نمودار پیشرفت</h2>${chart(g,h,m)}<h2>تاریخچه</h2>${rows(h)}<details><summary>فقط برداشت‌ها</summary>${rows(h.filter(x=>x.kind==='out'))}</details>`)
  +panel(`<details><summary>ویرایش قلک</summary>${form('edit',id,fields(g,t),'ذخیره')}</details><button class="danger" data-drop-goal="${id}">حذف قلک</button>`);}
 return panel(`<span>مجموع پس‌انداز قلک‌ها</span><h2>${m(G.totalSaved(list))}</h2><small>مانده تا همه اهداف: ${m(list.reduce((s,g)=>s+G.progress(g,t).left,0))}</small>`)
  +`<div class="goals">${list.map(g=>{const p=G.progress(g,t);return `<a class="panel goal" href="#goals/${g.id}"><div class="goal-head">${pic(g)}<div><b>${esc(g.name)}</b><br><small>${left(p)}</small></div></div>${bar(p)}<div class="row"><span>${m(p.have)} از ${m(g.targetRial)}</span><b>${pct(p)}</b></div></a>`;}).join('')}</div>`
  +(list.length?'':panel('<p>هنوز قلکی ندارید؛ اولین هدف خود را بسازید.</p>'))
  +panel(`<h2>قلک جدید</h2>${form('add','',fields({},t)+amountInput('مبلغ اولیه (اختیاری)','initial','','')+pick('منبع مبلغ اولیه','ref',refs),'ساخت قلک')}`);}
export function bindGoals({safe,render,toast,fileData}){
 document.addEventListener('submit',safe(async e=>{const f=e.target,k=f.dataset.goalForm;if(!k)return;e.preventDefault();const b=f.querySelector('button');if(b.disabled)return;b.disabled=true;
  try{const v=Object.fromEntries(new FormData(f));if(f.elements.image){const file=f.elements.image.files[0];if(file&&!file.type.startsWith('image/'))throw Error('فایل باید تصویر باشد.');v.image=await fileData(file);}
   await db.goalOp(k,f.dataset.id,{...v,today:today()});await render();toast('ذخیره شد.');}finally{b.disabled=false;}}));
 document.addEventListener('click',safe(async e=>{const id=e.target.closest('button')?.dataset.dropGoal;if(id&&confirm('این قلک حذف شود؟')){await db.goalOp('drop',id);location.hash='goals';toast('قلک حذف شد.');}}));
}
