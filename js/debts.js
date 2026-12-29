// منطق خالص بدهی، وام و اقساط. مبالغ ریال صحیح؛ تاریخ‌ها YYYY-MM-DD؛ ماه‌ها شمسی.
export const METHODS={annuity:'قسط ثابت، سود بر مانده',equal:'اصل مساوی، سود بر مانده',flat:'سود ساده بر کل اصل'};
const DAY=864e5,at=s=>Date.parse(s+'T12:00:00Z'),iso=t=>new Date(t).toISOString().slice(0,10);
export const addDays=(s,n)=>iso(at(s)+n*DAY);
export const diffDays=(a,b)=>Math.round((at(b)-at(a))/DAY);
const fmt=new Intl.DateTimeFormat('en-u-ca-persian',{timeZone:'UTC',year:'numeric',month:'numeric',day:'numeric'});
const memo=new Map();
export const jalali=s=>{if(memo.has(s))return memo.get(s);const p=Object.fromEntries(fmt.formatToParts(at(s)).map(x=>[x.type,parseInt(x.value)]));const out=Object.freeze([p.year,p.month,p.day]);memo.set(s,out);return out;};
export function addMonths(s,k){const [y,m,d]=jalali(s),target=y*12+m-1+k,mid=addDays(s,Math.round(k*30.44));let best;
 for(let i=-45;i<=45;i++){const c=addDays(mid,i),[cy,cm,cd]=jalali(c);if(cy*12+cm-1===target&&cd<=d)best=c;}return best;}
export function schedule({principalRial:P,rate=0,count:n,period=1,startDate,method='annuity',firstDue}){
 if(!Number.isSafeInteger(P)||P<=0)throw Error('مبلغ باید عدد صحیح مثبت باشد.');
 if(!Number.isInteger(n)||n<1||n>600)throw Error('تعداد اقساط باید بین ۱ تا ۶۰۰ باشد.');
 if(!(rate>=0&&rate<=200))throw Error('نرخ سود نامعتبر است.');
 if(!METHODS[method])throw Error('روش محاسبه نامعتبر است.');
 const r=rate/100*period/12,base=Math.floor(P/n);let amounts;
 if(method==='flat'){const total=P+Math.round(P*r*n),each=Math.floor(total/n);amounts=Array.from({length:n},(_,i)=>i<n-1?each:total-each*(n-1));}
 else if(method==='equal')amounts=Array.from({length:n},(_,i)=>(i<n-1?base:P-base*(n-1))+Math.round((P-base*i)*r));
 else{const pmt=Math.round(r?P*r/(1-(1+r)**-n):P/n);let bal=P;amounts=Array.from({length:n},(_,i)=>{const int=Math.round(bal*r);if(i===n-1)return bal+int;bal-=pmt-int;return pmt;});}
 if(amounts.some(a=>!Number.isSafeInteger(a)||a<=0))throw Error('با این مقادیر برنامه اقساط معتبر ساخته نمی‌شود.');
 return amounts.map((amountRial,i)=>({n:i+1,amountRial,dueDate:firstDue?addMonths(firstDue,i*period):addMonths(startDate,(i+1)*period)}));
}
const live=a=>a.filter(x=>!x.deletedAt);
export const paidFor=(expenses,key,id)=>live(expenses).filter(e=>e[key]===id).reduce((s,e)=>s+e.amountRial,0);
export function rows(d,today){const debts=new Map(live(d.debts).map(x=>[x.id,x]));
 return live(d.installments).filter(i=>debts.has(i.debtId)).map(i=>{const debt=debts.get(i.debtId),paid=paidFor(d.expenses,'installmentId',i.id),left=i.amountRial-paid,days=diffDays(today,i.dueDate);
  const status=left<=0?'paid':days<0?'overdue':paid?'partial':'upcoming';
  return {...i,debt,paid,left,days,status,remind:left>0&&!debt.remindOff&&days<=(debt.remindDays??3)};}).sort((a,b)=>a.dueDate.localeCompare(b.dueDate));}
export function totals(d,today){const list=rows(d,today),sum=(a,k)=>a.reduce((s,x)=>s+x[k],0),month=s=>jalali(s).slice(0,2).join('/'),now=month(today);
 const ids=new Set(live(d.debts).map(x=>x.id)),payments=live(d.expenses).filter(e=>ids.has(e.debtId));
 return {total:live(d.debts).reduce((s,x)=>s+x.amountRial-paidFor(d.expenses,'debtId',x.id),0),paid:sum(payments,'amountRial'),
  count:list.filter(x=>x.left>0).length,overdue:sum(list.filter(x=>x.status==='overdue'),'left'),
  monthPaid:sum(payments.filter(e=>month(e.date)===now),'amountRial'),
  next30:sum(list.filter(x=>x.left>0&&x.days>=0&&x.days<=30),'left')};}
