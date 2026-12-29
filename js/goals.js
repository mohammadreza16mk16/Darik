// منطق خالص قلک‌ها. هر جابه‌جایی انتقال داخلی است و هرگز درآمد یا هزینه ثبت نمی‌شود.
import {moveCash} from './assets.js';
import {diffDays} from './debts.js';
export const CATEGORIES=['خرید خودرو','خرید خانه','سفر','خرید تجهیزات','سرمایه‌گذاری','سایر اهداف'];
export const ICONS=['🐖','🚗','🏠','✈️','💻','📈','🎓','🎁'];
const uid=()=>crypto.randomUUID();
const money=v=>{const n=Number(v);if(!Number.isSafeInteger(n)||n<=0)throw Error('مبلغ باید عدد صحیح مثبت باشد.');return n;};
const day=(s,today)=>{if(!/^\d{4}-\d{2}-\d{2}$/.test(s)||Number.isNaN(Date.parse(s)))throw Error('تاریخ معتبر نیست.');if(today&&s>today)throw Error('تاریخ نباید در آینده باشد.');return s;};
export const norm=g=>({...g,name:g.name||g.title||'قلک',moves:g.moves||[],targetRial:g.targetRial||0});
const signed=m=>m.kind==='out'?-m.amountRial:m.amountRial;
export const saved=g=>(g.moves||[]).reduce((s,m)=>s+signed(m),0);
export const totalSaved=list=>(list||[]).filter(g=>!g.deletedAt).reduce((s,g)=>s+saved(g),0);
export function history(g){let sum=0;return [...g.moves].sort((a,b)=>a.date.localeCompare(b.date)||(a.kind==='out')-(b.kind==='out')).map(m=>({...m,balance:sum+=signed(m)}));}
const find=(data,id)=>{const g=data.goals.find(x=>x.id===id&&!x.deletedAt);if(!g)throw Error('قلک پیدا نشد.');return norm(g);};
function push(data,put,id,move){const g=find(data,id),next={...g,moves:[...g.moves,{id:uid(),...move}]};if(history(next).some(m=>m.balance<0))throw Error('موجودی قلک در این تاریخ کافی نیست.');put('goals',next);}
// طرف دیگر انتقال: external، شناسه حساب نقدی، یا goal:شناسه
function other(data,put,ref,sign,amountRial,date,note){if(ref.startsWith('goal:'))push(data,put,ref.slice(5),{kind:sign<0?'out':'in',amountRial,date,note});else moveCash(data,put,ref,sign,amountRial,date);}
export function transfer(data,put,id,v,kind){const amountRial=money(v.amount),date=day(v.date,v.today),ref=v.ref||'external',note=(v.note||'').trim();
 if(kind==='out'&&!note)throw Error('دلیل برداشت الزامی است.');if(ref===`goal:${id}`)throw Error('مبدأ و مقصد یکسان است.');
 push(data,put,id,{kind,amountRial,date,note,ref});
 other(data,put,ref,kind==='out'?1:-1,amountRial,date,note||`انتقال ${kind==='out'?'از':'به'} قلک ${find(data,id).name}`);}
function fields(v){if(!v.name?.trim())throw Error('نام قلک الزامی است.');const startDate=day(v.startDate),targetDate=day(v.targetDate);if(targetDate<startDate)throw Error('تاریخ هدف قبل از تاریخ شروع است.');
 return {name:v.name.trim(),targetRial:money(v.target),startDate,targetDate,category:CATEGORIES.includes(v.category)?v.category:'سایر اهداف',icon:ICONS.includes(v.icon)?v.icon:ICONS[0],description:v.description||''};}
export function create(data,put,v){const id=uid();put('goals',{id,...fields(v),image:v.image||null,moves:[]});
 if(Number(v.initial))transfer(data,put,id,{amount:v.initial,date:v.startDate>v.today?v.today:v.startDate,today:v.today,ref:v.ref,note:'مبلغ اولیه'},'in');return id;}
export function edit(data,put,id,v){const g=find(data,id);put('goals',{...g,...fields(v),image:v.image||g.image||null});}
export function drop(data,put,id){const g=find(data,id);if(saved(g))throw Error('ابتدا موجودی قلک را برداشت یا منتقل کنید.');put('goals',{...g,deletedAt:new Date().toISOString()});}
export function progress(g,today){const have=saved(g),left=Math.max(0,g.targetRial-have),days=g.targetDate?diffDays(today,g.targetDate):0;
 const per=len=>left&&days>0?Math.ceil(left/Math.max(1,Math.ceil(days/len))):0;
 return {have,left,days,ratio:g.targetRial?have/g.targetRial:0,done:g.targetRial>0&&!left,overdue:left>0&&days<=0,daily:per(1),weekly:per(7),monthly:per(365.25/12)};}
