import * as db from './db.js';
import * as A from './assets.js';
import {money,unitOf,formatISODate,currencyLabel,inputMoney} from './core.js';
import {today} from './debtviews.js';
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const panel=b=>`<section class="panel">${b}</section>`;
const fa=s=>formatISODate(s);
const n=v=>v.toLocaleString('fa-IR',{maximumFractionDigits:8});
const input=(label,name,type='text',value='',extra='')=>`<label class="field">${label}<input name="${name}" type="${type}" value="${esc(value)}" ${extra}></label>`;
const pick=(label,name,opts)=>`<label class="field">${label}<select name="${name}">${opts.map(([k,v])=>`<option value="${esc(k)}">${esc(v)}</option>`).join('')}</select></label>`;
const form=(kind,id,body,label)=>`<form data-asset-form="${kind}" data-id="${id}" class="form-grid">${body}<div><button>${label}</button></div></form>`;
const COLORS=['#0b7f7d','#13233f','#d28b32','#2fd0c4','#a63838','#6b5bb5','#3f8f3f','#c25b8a','#4a7fc1','#8a6d3b','#607087','#999999'];
function donut(types,total){let at=25;return `<svg viewBox="0 0 42 42" class="donut" role="img" aria-label="ترکیب دارایی‌ها">${types.map(t=>{const p=t.value/total*100,c=`<circle cx="21" cy="21" r="15.915" fill="none" stroke="${COLORS[A.TYPES.indexOf(t.type)]}" stroke-width="7" stroke-dasharray="${p} ${100-p}" stroke-dashoffset="${at}"/>`;at-=p;return c;}).join('')}</svg>`;}
function line(s,m){if(s.length<2)return '<p>برای نمودار، دست‌کم دو تاریخ لازم است.</p>';const t=s.map(x=>Date.parse(x.date)),max=Math.max(...s.map(x=>x.value))||1,span=t.at(-1)-t[0];
 return `<svg viewBox="-2 -2 104 44" class="line" direction="ltr" role="img" aria-label="تغییر ارزش"><polyline fill="none" stroke="#0b7f7d" stroke-width="1" points="${s.map((x,i)=>`${(t[i]-t[0])/span*100},${40-x.value/max*40}`).join(' ')}"/></svg><details><summary>مقادیر (${n(s.length)})</summary>${[...s].reverse().map(x=>`<div class="row"><span>${fa(x.date)}</span><b>${m(x.value)}</b></div>`).join('')}</details>`;}
const change=(a,m)=>{const p=A.percent(a);return p===null?'':`<small class="${A.profit(a)<0?'neg':'pos'}">${A.profit(a)<0?'زیان':'سود'} ${m(Math.abs(A.profit(a)))} (${n(Math.round(Math.abs(p)*100)/100)}٪)</small>`;};
const item=(a,m)=>`<a class="row" href="#assets/${a.id}"><span>${esc(a.name)}<br><small>${esc(a.type)}</small></span><span><b>${m(a.amountRial)}</b><br>${change(a,m)}</span></a>`;
export function assetPage(d,id){const u=unitOf(d),m=v=>money(v,u),s=A.dashboard(d.assets),t=today();
 const cash=[['external','پولی که در دارایی‌ها ثبت نشده'],...s.all.filter(a=>A.isCash(a.type)).map(a=>[a.id,`${a.name} (${m(a.amountRial)})`])];
 const image=input('تصویر اختیاری','image','file','','accept="image/*"');
 if(id){const a=s.all.find(x=>x.id===id);if(!a)return panel('<a href="#assets">دارایی پیدا نشد؛ بازگشت</a>');const c=A.isCash(a.type),date=input('تاریخ','date','date',t,`required max="${t}"`);
  return `<a href="#assets">← همه دارایی‌ها</a>`+panel(`<h2>${esc(a.name)}</h2>${item(a,m)}${c?'':`<p>مقدار: ${n(a.qty)} · بهای خرید: ${m(a.cost)} · آخرین قیمت واحد: ${m(a.price)}${a.prices.length?` (${fa(a.prices.at(-1).date)})`:''} · سود تحقق‌یافته: ${m(A.realized(a))}</p>`}<p>تاریخ خرید: ${fa(a.buyDate)} · محل: ${esc(a.place||'—')}</p><p>${esc(a.description)}</p>${a.image?`<img class="person-photo" src="${esc(a.image)}" alt="">`:''}`)
  +panel(`<h2>${c?'ثبت موجودی فعلی':'ثبت قیمت روز'}</h2>${form('price',id,input(c?`موجودی (${currencyLabel()})`:`قیمت هر واحد (${currencyLabel()})`,'price','number','','min="0" step="1" required')+date,'ثبت')}`)
  +(c?'':['buy','sell'].map(k=>panel(`<h2>${k==='buy'?'خرید بیشتر':'فروش'}</h2>${form(k,id,input('مقدار','qty','number','','min="0" step="any" required')+input(`مبلغ کل (${currencyLabel()})`,'total','number','','min="1" step="1" required')+date+pick(k==='buy'?'پرداخت از':'واریز به','cashId',cash),k==='buy'?'ثبت خرید':'ثبت فروش')}`)).join(''))
  +panel(`<h2>تاریخچه ارزش</h2>${line(A.series([a]),m)}<h2>گردش</h2>${[...a.trades].reverse().map(x=>`<div class="row"><span>${{open:'ثبت اولیه',buy:'خرید',sell:'فروش',in:'ورود وجه',out:'خروج وجه',set:'اصلاح موجودی'}[x.kind]} · ${fa(x.date)}${A.isCash(a.type)?'':` · ${n(x.qty)} واحد`}</span><b>${m(x.amount)}</b></div>`).join('')}`)
  +panel(`<details><summary>ویرایش مشخصات</summary>${form('edit',id,input('نام','name','text',a.name,'required')+input('محل نگهداری','place','text',a.place)+input('توضیحات','description','text',a.description)+image,'ذخیره')}</details><button class="danger" data-drop-asset="${id}">حذف دارایی</button>`);}
 return panel(`<span>مجموع ارزش دارایی‌ها</span><h2>${m(s.total)}</h2><p>سود/زیان تحقق‌نیافته: <bdi>${m(s.profit)}</bdi> · تحقق‌یافته: <bdi>${m(s.realized)}</bdi></p>`)
  +(s.total?panel(`<h2>ترکیب دارایی‌ها</h2>${donut(s.types,s.total)}${s.types.map(x=>`<div class="row"><span><svg width="10" height="10"><rect width="10" height="10" fill="${COLORS[A.TYPES.indexOf(x.type)]}"/></svg> ${x.type}</span><b>${m(x.value)} · ${n(Math.round(x.value/s.total*100))}٪</b></div>`).join('')}`):'')
  +panel(`<h2>تغییر ارزش کل</h2>${line(s.series,m)}`)
  +[['دارایی‌های سودده',s.gain],['دارایی‌های زیان‌ده',s.loss],['همه دارایی‌ها',s.all]].map(([h,l])=>panel(`<h2>${h}</h2>${l.map(a=>item(a,m)).join('')||'<p>موردی نیست.</p>'}`)).join('')
  +panel(`<h2>ثبت دارایی</h2>${form('add','',input('نام دارایی','name','text','','required')+pick('نوع','type',A.TYPES.map(x=>[x,x]))+input(`تعداد یا مقدار (برای نقد و حساب: موجودی به ${currencyLabel()})`,'qty','number','','min="0" step="any" required')+input(`قیمت خرید هر واحد (${currencyLabel()}؛ برای نقد لازم نیست)`,'buyPrice','number','','min="0" step="1"')+input(`قیمت فعلی هر واحد (${currencyLabel()}؛ اختیاری)`,'price','number','','min="0" step="1"')+input('تاریخ خرید','buyDate','date',t,`required max="${t}"`)+pick('ثبت خروج وجه','cashId',[['','ندارد؛ از قبل داشته‌ام'],...cash])+input('محل نگهداری','place')+input('توضیحات','description')+image,'ثبت دارایی')}`);}
export function bindAssets({safe,render,toast,fileData}){
 document.addEventListener('submit',safe(async e=>{const f=e.target,k=f.dataset.assetForm;if(!k)return;e.preventDefault();const b=f.querySelector('button');if(b.disabled)return;b.disabled=true;
  try{const v=Object.fromEntries(new FormData(f));if(f.elements.image){const file=f.elements.image.files[0];if(file&&!file.type.startsWith('image/'))throw Error('فایل باید تصویر باشد.');v.image=await fileData(file);}
   await db.assetOp(k,f.dataset.id,{...v,today:today()});await render();toast('ذخیره شد.');}finally{b.disabled=false;}}));
 document.addEventListener('click',safe(async e=>{const id=e.target.closest('button')?.dataset.dropAsset;if(id&&confirm('این دارایی حذف شود؟ خرید و فروش‌های ثبت‌شده و اثر آن‌ها بر حساب نقدی برنمی‌گردد.')){await db.remove('assets',id);location.hash='assets';toast('دارایی حذف شد.');}}));
}
