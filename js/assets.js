// منطق خالص دارایی‌ها. مبالغ ریال صحیح؛ مقدار می‌تواند اعشاری باشد.
export const TYPES=['پول نقد','موجودی حساب بانکی','طلا','سکه','ارز','خودرو','ملک','زمین','سهام','صندوق سرمایه‌گذاری','ارز دیجیتال','سایر دارایی‌ها'];
export const isCash=t=>t===TYPES[0]||t===TYPES[1];
const uid=()=>crypto.randomUUID();
const round=q=>Math.round(q*1e8)/1e8;
const money=(v,zero=false)=>{const n=Number(v);if(v===''||!Number.isSafeInteger(n)||n<0||(!zero&&!n))throw Error('مبلغ باید عدد صحیح مثبت باشد.');return n;};
const amount=v=>{const n=round(Number(v));if(!(n>0&&Number.isFinite(n)))throw Error('مقدار باید بیشتر از صفر باشد.');return n;};
const day=s=>{if(!/^\d{4}-\d{2}-\d{2}$/.test(s)||Number.isNaN(Date.parse(s)))throw Error('تاریخ معتبر نیست.');return s;};
const value=(q,p)=>{const v=Math.round(q*p);if(!Number.isSafeInteger(v))throw Error('ارزش دارایی بیش از حد بزرگ است.');return v;};
// دارایی‌های قدیمی که فقط amountRial دارند
export const norm=a=>a.qty===undefined?{...a,type:a.type||'سایر دارایی‌ها',name:a.name||a.title||'دارایی',qty:1,price:a.amountRial||0,cost:a.amountRial||0,buyDate:(a.createdAt||new Date().toISOString()).slice(0,10),prices:[],trades:[]}:a;
export const profit=a=>isCash(a.type)?0:a.amountRial-a.cost;
export const percent=a=>a.cost&&!isCash(a.type)?profit(a)/a.cost*100:null;
const find=(data,id)=>{const a=data.assets.find(x=>x.id===id&&!x.deletedAt);if(!a)throw Error('دارایی پیدا نشد.');return norm(a);};
// ثبت طرف نقدی معامله: sign منفی = خروج وجه، مثبت = ورود وجه
export function moveCash(data,put,cashId,sign,sum,date){if(cashId==='external')return;const c=find(data,cashId);if(!isCash(c.type))throw Error('حساب انتخاب‌شده نقدی نیست.');
 const qty=c.qty+sign*sum;if(qty<0)throw Error('موجودی حساب کافی نیست.');
 put('assets',{...c,qty,cost:qty,amountRial:qty,trades:[...c.trades,{id:uid(),kind:sign<0?'out':'in',date,qty:sum,amount:sum}]});}
function outflow(data,put,a,sum,date,cashId){moveCash(data,put,cashId,-1,sum,date);put('expenses',{id:uid(),assetId:a.id,cashId,amountRial:sum,date,category:'خرید دارایی',description:`خرید ${a.name}`});}
export function create(data,put,v){const type=v.type,cash=isCash(type);if(!TYPES.includes(type))throw Error('نوع دارایی نامعتبر است.');if(!v.name?.trim())throw Error('نام دارایی الزامی است.');
 const date=day(v.buyDate),qty=cash?money(v.qty):amount(v.qty),unit=cash?1:money(v.buyPrice,true),price=cash?1:v.price?money(v.price,true):unit,cost=value(qty,unit);
 const a={id:uid(),name:v.name.trim(),type,qty,price,cost,amountRial:value(qty,price),buyDate:date,place:v.place||'',description:v.description||'',image:v.image||null,
  prices:cash?[]:[{date,price:unit},...(v.price?[{date:v.today,price}]:[])],trades:[{id:uid(),kind:'open',date,qty,amount:cost}]};
 if(!cash&&v.cashId){if(!cost)throw Error('برای خرید، قیمت خرید را وارد کنید.');outflow(data,put,a,cost,date,v.cashId);}
 put('assets',a);return a.id;}
export function edit(data,put,id,v){const a=find(data,id);if(!v.name?.trim())throw Error('نام دارایی الزامی است.');put('assets',{...a,name:v.name.trim(),place:v.place||'',description:v.description||'',image:v.image||a.image||null});}
export function setPrice(data,put,id,v){const a=find(data,id),date=day(v.date);if(isCash(a.type)){const qty=money(v.price,true);return put('assets',{...a,qty,cost:qty,amountRial:qty,trades:[...a.trades,{id:uid(),kind:'set',date,qty,amount:qty}]});}
 const price=money(v.price,true),prices=[...a.prices.filter(p=>p.date!==date),{date,price}].sort((x,y)=>x.date.localeCompare(y.date)),last=prices.at(-1).price;
 put('assets',{...a,prices,price:last,amountRial:value(a.qty,last)});}
export function buy(data,put,id,v){const a=find(data,id),date=day(v.date);if(isCash(a.type))throw Error('برای حساب نقدی از «ثبت موجودی» استفاده کنید.');
 const q=amount(v.qty),sum=money(v.total),qty=round(a.qty+q);if(v.cashId)outflow(data,put,a,sum,date,v.cashId);
 put('assets',{...a,qty,cost:a.cost+sum,amountRial:value(qty,a.price),trades:[...a.trades,{id:uid(),kind:'buy',date,qty:q,amount:sum}]});}
export function sell(data,put,id,v){const a=find(data,id),date=day(v.date);if(isCash(a.type))throw Error('حساب نقدی فروختنی نیست.');
 const q=amount(v.qty),sum=money(v.total);if(q>a.qty)throw Error('مقدار فروش بیشتر از موجودی است.');if(date<a.buyDate)throw Error('تاریخ فروش قبل از خرید است.');
 const qty=round(a.qty-q),part=qty?Math.round(a.cost*q/a.qty):a.cost;moveCash(data,put,v.cashId||'external',1,sum,date);
 // درآمد با ماهیت «فروش دارایی»: در گزارش درآمد فقط سود شمرده می‌شود
 put('incomes',{id:uid(),linkedAssetId:a.id,cashId:v.cashId||'external',title:`فروش ${a.name}`,amountRial:sum,costRial:part,nature:'asset',category:'فروش دارایی',date,description:''});
 put('assets',{...a,qty,cost:a.cost-part,amountRial:value(qty,a.price),trades:[...a.trades,{id:uid(),kind:'sell',date,qty:q,amount:sum,cost:part}]});}
export const realized=a=>(a.trades||[]).filter(t=>t.kind==='sell').reduce((s,t)=>s+t.amount-t.cost,0);
// ارزش یک دارایی در پایان روز d
export function valueAt(a,d){if(!a.trades.length)return d>=a.buyDate?a.amountRial:0;let q=0;for(const t of [...a.trades].sort((x,y)=>x.date.localeCompare(y.date))){if(t.date>d)continue;if(t.kind==='set')q=t.qty;else q+=['sell','out'].includes(t.kind)?-t.qty:t.qty;}
 if(isCash(a.type))return Math.max(0,q);const p=a.prices.filter(p=>p.date<=d).at(-1)||a.prices[0];return Math.round(Math.max(0,q)*(p?p.price:a.price));}
export const dates=list=>[...new Set(list.flatMap(a=>[...a.trades,...a.prices].map(x=>x.date)))].sort();
export const series=list=>dates(list).map(d=>({date:d,value:list.reduce((s,a)=>s+valueAt(a,d),0)}));
export function dashboard(rows){const all=rows.filter(a=>!a.deletedAt).map(norm),total=all.reduce((s,a)=>s+a.amountRial,0);
 const types=TYPES.map(t=>({type:t,value:all.filter(a=>a.type===t).reduce((s,a)=>s+a.amountRial,0)})).filter(x=>x.value>0);
 return {all,total,types,gain:all.filter(a=>profit(a)>0),loss:all.filter(a=>profit(a)<0),profit:all.reduce((s,a)=>s+profit(a),0),realized:all.reduce((s,a)=>s+realized(a),0),series:series(all)};}
