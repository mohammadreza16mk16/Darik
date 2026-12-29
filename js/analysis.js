// تحلیل و پیش‌بینی؛ منطق خالص. مبالغ ریال.
import {counted,occurrences,monthKey} from './incomes.js';
import {rows,addDays,addMonths,diffDays} from './debts.js';
import {summary} from './core.js';
import {claimBalance} from './finance.js';
import {norm,isCash,valueAt} from './assets.js';
import * as G from './goals.js';
const live=a=>(a||[]).filter(x=>!x.deletedAt),sum=(a,f=x=>x)=>a.reduce((s,x)=>s+f(x),0);
const avg=a=>a.length?sum(a)/a.length:0,sd=a=>a.length<2?0:Math.sqrt(sum(a,x=>(x-avg(a))**2)/(a.length-1));
export function analyze(d,today){
 const inc=live(d.incomes).map(x=>({date:x.date.slice(0,10),v:counted(x),rec:!!x.recurringId})).filter(x=>x.date<=today);
 const exp=live(d.expenses).filter(e=>!e.assetId&&e.date<=today); // خرید دارایی هزینه نیست
 const first=[...inc.filter(x=>x.v),...exp].map(x=>x.date).sort()[0];
 const month=k=>{const key=monthKey(addMonths(today,k)),i=inc.filter(x=>monthKey(x.date)===key),e=exp.filter(x=>monthKey(x.date)===key),income=sum(i,x=>x.v),expense=sum(e,x=>x.amountRial);
  return {key,income,expense,net:income-expense,otherIncome:sum(i.filter(x=>!x.rec),x=>x.v),otherExpense:sum(e.filter(x=>!x.installmentId),x=>x.amountRial)};};
 const chart=Array.from({length:12},(_,i)=>month(i-11));
 const hist=first?chart.slice(5,11).filter(m=>m.key>=monthKey(first)):[],n=hist.length;
 const average={income:Math.round(avg(hist.map(m=>m.income))),expense:Math.round(avg(hist.map(m=>m.expense)))};
 const s=summary(d),claims=sum(live(d.claims),c=>claimBalance(c,live(d.receipts)));
 const assets=live(d.assets).map(norm),accounts=assets.filter(a=>isCash(a.type)),cash=sum(accounts,a=>a.amountRial);
 const inst=rows(d,today).filter(i=>i.left>0);
 const totals={assets:s.assets,debts:s.debts,net:s.net,income:sum(inc,x=>x.v),expense:sum(exp,x=>x.amountRial),claims,upcoming:sum(inst.filter(i=>i.days>=0),i=>i.left),overdue:sum(inst.filter(i=>i.days<0),i=>i.left),cash,savings:s.savings};
 // پیش‌بینی: k=0 باقی‌مانده ماه جاری
 let end=today,rest=0;while(monthKey(addDays(end,1))===monthKey(today)){end=addDays(end,1);rest++;}
 const future=live(d.recurrings).flatMap(r=>occurrences({...r,since:today},addDays(today,230)).map(date=>({key:monthKey(date),v:counted(r)})));
 const est={income:avg(hist.map(m=>m.otherIncome)),expense:avg(hist.map(m=>m.otherExpense))};
 const forecast=Array.from({length:7},(_,k)=>{const key=monthKey(addMonths(today,k)),part=k?1:rest/30;
  return {key,part,fixedIncome:sum(future.filter(x=>x.key===key),x=>x.v),estIncome:Math.round(est.income*part),
   installments:sum(inst.filter(i=>monthKey(i.dueDate)===key||(!k&&i.days<0)),i=>i.left),estExpense:Math.round(est.expense*part)};});
 const spread=n>1?Math.hypot(sd(hist.map(m=>m.otherIncome)),sd(hist.map(m=>m.otherExpense))):null;
 const goals=live(d.goals).map(G.norm).map(g=>{const p=G.progress(g,today),from=addDays(today,-90),age=Math.min(90,Math.max(30,diffDays(g.startDate||from,today)));
  const rate=Math.round(sum(g.moves.filter(m=>m.date>from&&m.date<=today),m=>m.kind==='out'?-m.amountRial:m.amountRial)/(age/30.44));
  const span=g.targetDate?diffDays(g.startDate,g.targetDate):0,expected=span>0?g.targetRial*Math.min(1,Math.max(0,diffDays(g.startDate,today)/span)):0;
  return {name:g.name,...p,rate,behind:!p.done&&(p.overdue||p.have<expected*.9)};});
 const a={today,totals,chart,hist,n,average,forecast,spread,goals,confidence:n<3?'کم':n<6?'متوسط':'نسبتاً خوب'};
 a.alerts=alerts(a,d,inst,accounts);return a;}
function alerts({today,hist,n,chart,goals,forecast,totals},d,inst,accounts){const out=[];
 if(n>=3){const last=hist[n-1],before=hist.slice(0,-1),e=avg(before.map(m=>m.expense)),i=avg(before.map(m=>m.income)),net=avg(before.map(m=>m.net));
  if(e&&(last.expense>e*1.3||chart[11].expense>e*1.3))out.push('افزایش غیرعادی هزینه: بیش از ۳۰٪ بالاتر از میانگین ماه‌های قبل.');
  if(last.income<i*.8)out.push('کاهش درآمد: ماه گذشته بیش از ۲۰٪ کمتر از میانگین قبل بود.');
  if(last.net<net-Math.abs(net)*.2)out.push('کاهش جریان نقدی در ماه گذشته.');}
 const ago=addDays(today,-30),old=sum(accounts,a=>valueAt(a,ago));
 if(old&&totals.cash<old*.9)out.push('موجودی نقد نسبت به ۳۰ روز پیش بیش از ۱۰٪ کم شده است.');
 if(totals.overdue)out.push('قسط معوق دارید.');
 const soon=inst.filter(i=>i.days>=0&&i.days<=7).length;if(soon)out.push(`${soon.toLocaleString('fa-IR')} قسط تا ۷ روز آینده سررسید می‌شود.`);
 const added=sum(live(d.debts).filter(x=>x.startDate>ago&&x.startDate<=today),x=>x.amountRial),paid=sum(live(d.expenses).filter(e=>e.debtId&&e.date>ago),e=>e.amountRial);
 if(added>paid)out.push('بدهی در ۳۰ روز اخیر افزایش یافته است.');
 for(const g of goals)if(g.behind)out.push(`از هدف پس‌انداز «${g.name}» عقب هستید.`);
 if(scenario({today,forecast,totals,goals,spread:null}).months.some(m=>m.cash<0))out.push('با روند فعلی، موجودی نقد پیش‌بینی‌شده منفی می‌شود.');
 return out;}
// درصدها روی درآمد و هزینه اعمال می‌شوند؛ اقساط قراردادی ثابت می‌مانند
export function scenario(a,{income=0,expense=0,extra=0}={}){let cash=a.totals.cash,parts=0;
 const months=a.forecast.map(f=>{const i=Math.round((f.fixedIncome+f.estIncome)*(1+income/100)),e=f.installments+Math.round(f.estExpense*(1+expense/100));cash+=i-e;parts+=f.part??1;
  const band=a.spread==null?null:Math.round(a.spread*Math.sqrt(parts));return {key:f.key,income:i,expense:e,net:i-e,cash,band};});
 const goals=a.goals.map(g=>{const rate=g.rate+extra,m=g.left?(rate>0?Math.ceil(g.left/rate):null):0;return {name:g.name,rate,months:m,date:m===null||m>600?null:addMonths(a.today,m)};});
 return {months,goals,monthlyNet:Math.round(avg(months.slice(1).map(m=>m.net)))};}
