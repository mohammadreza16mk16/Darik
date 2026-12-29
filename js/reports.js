// گزارش‌ها، رویدادها و خروجی فایل؛ منطق خالص
import {jalali,rows,paidFor,addDays,addMonths} from './debts.js';
import {formatISODate,isGregorianCalendar} from './core.js';
import {counted,natureOf,NATURES,monthKey,weekStart,occurrences} from './incomes.js';
import {claimBalance} from './finance.js';
import {norm} from './assets.js';
import * as G from './goals.js';
const live=a=>(a||[]).filter(x=>!x.deletedAt),day=s=>String(s||'').slice(0,10);
export const TYPES={income:'درآمدها',expense:'هزینه‌ها',debts:'بدهی‌ها',claims:'طلب‌ها',installments:'اقساط',assets:'دارایی‌ها',savings:'پس‌اندازها',cashflow:'جریان نقدی',networth:'خالص دارایی'};
export const PERIODS={all:'همه',today:'امروز',yesterday:'دیروز',week:'هفته جاری',month:'ماه جاری',lastMonth:'ماه گذشته',year:'سال جاری',custom:'بازه دلخواه'};
export const fa=s=>formatISODate(s,{year:'numeric',month:'2-digit',day:'2-digit'});
export function fromJalali(text){const [y,m,d]=String(text).replace(/[۰-۹]/g,c=>'۰۱۲۳۴۵۶۷۸۹'.indexOf(c)).split(/[\/-]/).map(Number);
 if(y>1300&&y<1500&&m>0&&m<13&&d>0&&d<32){const guess=addDays(`${y+621}-03-21`,(m<8?(m-1)*31:(m-1)*30+6)+d-1);for(let i=-3;i<=3;i++){const s=addDays(guess,i),j=jalali(s);if(j[0]===y&&j[1]===m&&j[2]===d)return s;}}
 throw Error('تاریخ شمسی نامعتبر است (مثال: ۱۴۰۵/۱۰/۰۸).');}
export function fromGregorian(text){const [y,m,d]=String(text).replace(/[۰-۹]/g,c=>'۰۱۲۳۴۵۶۷۸۹'.indexOf(c)).split(/[\/-]/).map(Number);const dt=new Date(Date.UTC(y,m-1,d));if(y>1900&&y<2200&&dt.getUTCFullYear()===y&&dt.getUTCMonth()===m-1&&dt.getUTCDate()===d)return `${y}-${String(m).padStart(2,'0')}-${String(d).padStart(2,'0')}`;throw Error('تاریخ میلادی نامعتبر است (مثال: ۲۰۲۶/۱۲/۳۰).');}
export const fromCalendar=text=>isGregorianCalendar()?fromGregorian(text):fromJalali(text);
export function inPeriod(date,p,today,from,to){if(p==='all')return true;if(!date)return false;
 if(p==='today')return date===today;if(p==='yesterday')return date===addDays(today,-1);if(p==='week')return weekStart(date)===weekStart(today);
 if(p==='month')return monthKey(date)===monthKey(today);if(p==='lastMonth')return monthKey(date)===monthKey(addMonths(today,-1));
 if(p==='year')return jalali(date)[0]===jalali(today)[0];return (!from||date>=from)&&(!to||date<=to);}
const r=(date,title,cat,type,amount,extra)=>({date:day(date),title:title||'',cat:cat||'سایر',type,amount,extra});
const spend=e=>r(e.date,e.description||e.category,e.category,e.assetId?'خرید دارایی':e.debtId?'پرداخت قسط':'هزینه',e.amountRial);
function source(t,d,today){const goals=live(d.goals).map(G.norm),claims=live(d.claims),assets=live(d.assets).map(norm);
 const balance=c=>claimBalance(c,live(d.receipts)),left=x=>x.amountRial-paidFor(d.expenses||[],'debtId',x.id);
 switch(t){
 case 'income':return live(d.incomes).map(x=>r(x.date,x.title||x.description,x.category,NATURES[natureOf(x)],x.amountRial,counted(x)));
 case 'expense':return live(d.expenses).filter(e=>!e.assetId).map(spend);
 case 'debts':return live(d.debts).map(x=>r(x.startDate||x.createdAt,x.title,x.kind,left(x)>0?'باز':'تسویه',x.amountRial,left(x)));
 case 'claims':return claims.map(c=>r(c.createdDate||c.createdAt,c.title,c.kind,balance(c)>0?'باز':'تسویه',c.amountRial,balance(c)));
 case 'installments':return rows(d,today).map(i=>r(i.dueDate,i.debt.title,i.debt.kind,{paid:'پرداخت‌شده',overdue:'معوق',partial:'جزئی',upcoming:'آینده'}[i.status],i.amountRial,i.left));
 case 'assets':return assets.map(a=>r(a.buyDate,a.name,a.type,'دارایی',a.amountRial,a.cost));
 case 'savings':return goals.flatMap(g=>g.moves.map(m=>r(m.date,g.name,g.category,m.kind==='out'?'برداشت':'واریز',m.kind==='out'?-m.amountRial:m.amountRial)));
 case 'cashflow':return [...live(d.incomes).filter(x=>natureOf(x)!=='transfer').map(x=>r(x.date,x.title||x.description,x.category,'ورودی',x.amountRial)),...live(d.expenses).map(spend).map(x=>({...x,type:'خروجی',amount:-x.amount}))];
 case 'networth':return [...assets.map(a=>r(today,a.name,'دارایی','دارایی',a.amountRial)),...goals.map(g=>r(today,g.name,'قلک','دارایی',G.saved(g))),
  ...claims.map(c=>r(today,c.title,'طلب','دارایی',balance(c))),
  ...live(d.debts).map(x=>r(today,x.title,'بدهی','بدهی',-left(x)))];}
 return [];}
const EXTRA={income:'سهم در درآمد',debts:'مانده',claims:'مانده',installments:'مانده',assets:'بهای خرید'};
export function report(d,f,today){const all=source(f.type,d,today),now=f.type==='networth';
 const list=all.filter(x=>(now||inPeriod(x.date,f.period||'all',today,f.from,f.to))&&(!f.cat||x.cat===f.cat)&&(!f.kind||x.type===f.kind)).sort((a,b)=>b.date.localeCompare(a.date));
 const add=k=>list.reduce((s,x)=>s+(x[k]||0),0);
 return {title:'گزارش '+TYPES[f.type],list,extra:EXTRA[f.type],total:add('amount'),extraTotal:add('extra'),cats:[...new Set(all.map(x=>x.cat))],kinds:[...new Set(all.map(x=>x.type))]};}
export function table(rep,unit){const u=unit==='rial'?'ریال':'تومان',v=n=>unit==='rial'?n:n/10;
 return [['تاریخ','عنوان','دسته','نوع',`مبلغ (${u})`,...(rep.extra?[`${rep.extra} (${u})`]:[])],
  ...rep.list.map(x=>[fa(x.date),x.title,x.cat,x.type,v(x.amount),...(rep.extra?[v(x.extra)]:[])]),['','جمع','','',v(rep.total),...(rep.extra?[v(rep.extraTotal)]:[])]];}
export const csv=t=>'\ufeff'+t.map(row=>row.map(c=>{let s=String(c);if(typeof c==='string'&&/^[=+\-@\t\r]/.test(s))s="'"+s;return `"${s.replace(/"/g,'""')}"`;}).join(',')).join('\r\n');
const crc=b=>{let c=~0;for(const x of b){c^=x;for(let i=0;i<8;i++)c=c>>>1^(c&1?0xedb88320:0);}return ~c>>>0;};
function zip(files){const enc=new TextEncoder(),out=[],dir=[];let at=0;
 const bytes=(...p)=>{const a=[];for(const [v,n] of p)for(let i=0;i<n;i++)a.push(v>>>8*i&255);return new Uint8Array(a);};
 for(const [name,text] of files){const n=enc.encode(name),b=enc.encode(text),meta=[[20,2],[0x800,2],[0,2],[0,2],[33,2],[crc(b),4],[b.length,4],[b.length,4],[n.length,2],[0,2]];
  const head=bytes([0x04034b50,4],...meta);out.push(head,n,b);dir.push(bytes([0x02014b50,4],[20,2],...meta,[0,2],[0,2],[0,2],[0,4],[at,4]),n);at+=head.length+n.length+b.length;}
 const size=dir.reduce((s,x)=>s+x.length,0),all=[...out,...dir,bytes([0x06054b50,4],[0,4],[files.length,2],[files.length,2],[size,4],[at,4],[0,2])];
 const res=new Uint8Array(all.reduce((s,x)=>s+x.length,0));let p=0;for(const x of all){res.set(x,p);p+=x.length;}return res;}
export function xlsx(t){const x=s=>String(s).replace(/[\x00-\x08\x0b\x0c\x0e-\x1f]/g,'').replace(/[<>&"]/g,c=>`&#${c.charCodeAt(0)};`);
 const ns='http://schemas.openxmlformats.org/',rel=(type,target)=>`<?xml version="1.0"?><Relationships xmlns="${ns}package/2006/relationships"><Relationship Id="r1" Type="${ns}officeDocument/2006/relationships/${type}" Target="${target}"/></Relationships>`,ct='application/vnd.openxmlformats-officedocument.spreadsheetml.';
 return zip([['[Content_Types].xml',`<?xml version="1.0"?><Types xmlns="${ns}package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Override PartName="/xl/workbook.xml" ContentType="${ct}sheet.main+xml"/><Override PartName="/xl/s.xml" ContentType="${ct}worksheet+xml"/></Types>`],
 ['_rels/.rels',rel('officeDocument','xl/workbook.xml')],['xl/_rels/workbook.xml.rels',rel('worksheet','s.xml')],
 ['xl/workbook.xml',`<workbook xmlns="${ns}spreadsheetml/2006/main" xmlns:r="${ns}officeDocument/2006/relationships"><sheets><sheet name="گزارش" sheetId="1" r:id="r1"/></sheets></workbook>`],
 ['xl/s.xml',`<worksheet xmlns="${ns}spreadsheetml/2006/main"><sheetViews><sheetView workbookViewId="0" rightToLeft="1"/></sheetViews><cols><col min="1" max="6" width="22" customWidth="1"/></cols><sheetData>${t.map(row=>`<row>${row.map(c=>typeof c==='number'?`<c><v>${c}</v></c>`:`<c t="inlineStr"><is><t>${x(c)}</t></is></c>`).join('')}</row>`).join('')}</sheetData></worksheet>`]]);}
export function events(d,from,to,today){const out=[],add=(key,date,type,title,keep,lead,off)=>{if(date&&date>=from&&date<=to)out.push({key,date,type,title,keep,lead,off});};
 for(const i of rows(d,today))if(i.left>0)add('i:'+i.id,i.dueDate,'قسط',`${i.debt.title}، قسط ${i.n}`,true,i.debt.remindDays,i.debt.remindOff);
 for(const c of live(d.claims))if(claimBalance(c,live(d.receipts))>0)add('c:'+c.id,c.dueDate,'طلب',c.title||'طلب',true);
 for(const x of live(d.debts).filter(x=>x.recordType!=='debt'))if(x.amountRial>paidFor(d.expenses||[],'debtId',x.id))add('d:'+x.id,x.dueDate,'بدهی',`سررسید نهایی ${x.title}`,true,x.remindDays,x.remindOff);
 for(const x of live(d.recurrings))for(const s of occurrences(x,to))add(`r:${x.id}:${s}`,s,'درآمد',x.title);
 for(const g of live(d.goals).map(G.norm))if(G.saved(g)<g.targetRial)add('g:'+g.id,g.targetDate,'هدف',g.name,true);
 for(const e of live(d.events).filter(e=>e.type==='personal'))for(const s of e.repeat?occurrences({freq:e.repeat,startDate:e.date},to):[e.date])add(`p:${e.id}:${s}`,s,'یادداشت',e.title);
 return out.sort((a,b)=>a.date.localeCompare(b.date));}
export const config=d=>({days:3,time:'09:00',again:'daily',notify:false,...live(d.events).find(e=>e.id==='cfg')});
export function reminders(d,today){const c=config(d),state=new Map(live(d.events).filter(e=>e.type==='state').map(e=>[e.id,e]));
 return events(d,'0000',addDays(today,90),today).filter(e=>{const s=state.get('state:'+e.key);return !e.off&&!s?.off&&!(s?.snooze>today)&&today>=addDays(e.date,-(e.lead??c.days))&&(e.keep||e.date>=addDays(today,-7));});}
