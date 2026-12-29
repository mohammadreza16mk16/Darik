// منطق خالص درآمد. مبالغ ریال؛ تاریخ YYYY-MM-DD؛ ماه و سال شمسی؛ هفته از شنبه.
import {addDays,addMonths,jalali} from './debts.js';
export const DEFAULT_CATEGORIES=['حقوق','درآمد کسب‌وکار','فروش دارایی','سود سرمایه‌گذاری','اجاره','دریافت طلب','سایر درآمدها'];
export const NATURES={income:'درآمد جدید',claim:'دریافت طلب (درآمد جدید نیست)',transfer:'انتقال بین حساب‌ها (درآمد نیست)',asset:'فروش دارایی (فقط سود)'};
export const FREQ={weekly:'هفتگی',monthly:'ماهانه',yearly:'سالانه'};
export const natureOf=x=>x.linkedReceiptId?'claim':x.nature||(x.category==='دریافت طلب'?'claim':x.category==='فروش دارایی'?'asset':'income');
// سهم واقعی هر رکورد در درآمد
export const counted=x=>{const n=natureOf(x);return n==='income'?x.amountRial:n==='asset'&&Number.isSafeInteger(x.costRial)?Math.max(0,x.amountRial-x.costRial):0;};
export function occurrences(r,today){const out=[],end=r.endDate&&r.endDate<today?r.endDate:today;if(r.paused)return out;
 for(let k=0;k<3000;k++){const d=r.freq==='weekly'?addDays(r.startDate,7*k):addMonths(r.startDate,k*(r.freq==='yearly'?12:1));if(d>end)break;if(!r.since||d>r.since)out.push(d);}return out;}
export const weekStart=s=>addDays(s,-((new Date(s+'T12:00:00Z').getUTCDay()+1)%7));
export const monthKey=s=>{const [y,m]=jalali(s);return `${y}/${String(m).padStart(2,'0')}`;};
export function stats(list,today){const all=list.filter(x=>!x.deletedAt).map(x=>({d:x.date.slice(0,10),v:counted(x),c:x.category||'سایر درآمدها'})).filter(x=>x.d<=today&&x.v>0);
 const sum=f=>all.filter(f).reduce((s,x)=>s+x.v,0),wk=weekStart(today),[y,m]=jalali(today);
 const months=Array.from({length:12},(_,i)=>{const t=y*12+m-1-(11-i),key=`${Math.floor(t/12)}/${String(t%12+1).padStart(2,'0')}`;return {key,total:sum(x=>monthKey(x.d)===key)};});
 const byCat={};for(const x of all)byCat[x.c]=(byCat[x.c]||0)+x.v;const grand=sum(()=>true);
 return {day:sum(x=>x.d===today),week:sum(x=>x.d>=wk),month:months[11].total,year:sum(x=>jalali(x.d)[0]===y),months,
  shares:Object.entries(byCat).sort((a,b)=>b[1]-a[1]).map(([name,total])=>({name,total,share:total/grand}))};}
