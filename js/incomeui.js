import * as db from './db.js';
import {currencyLabel,displayMoney} from './core.js';
import {today} from './debtviews.js';
export function applyFilter(){const box=document.querySelector('#inc-filter');if(!box)return;const f=n=>box.querySelector(`[name=${n}]`).value,q=f('q').trim().toLowerCase(),cat=f('cat'),from=f('from'),to=f('to'),sort=f('sort'),list=document.querySelector('#inc-list');let n=0,sum=0;
 const key={new:(a,b)=>b.dataset.date.localeCompare(a.dataset.date),old:(a,b)=>a.dataset.date.localeCompare(b.dataset.date),high:(a,b)=>b.dataset.amount-a.dataset.amount,low:(a,b)=>a.dataset.amount-b.dataset.amount}[sort];
 [...list.querySelectorAll('.inc')].sort(key).forEach(e=>{const x=e.dataset;e.hidden=!((!q||x.search.includes(q))&&(!cat||x.cat===cat)&&(!from||x.date>=from)&&(!to||x.date<=to));if(!e.hidden){n++;sum+=Number(x.counted);}list.append(e);});
 document.querySelector('#inc-total').textContent=`${n.toLocaleString('fa-IR')} مورد، درآمد واقعی: ${displayMoney(sum)}`;}
export function bindIncomes({safe,render,toast}){
 const done=async m=>{await render();toast(m);};
 document.addEventListener('input',e=>{if(e.target.closest('#inc-filter'))applyFilter();});
 document.addEventListener('submit',safe(async e=>{const f=e.target,k=f.dataset.incForm;if(!k)return;e.preventDefault();const v=Object.fromEntries(new FormData(f)),id=f.dataset.id;
  if(k==='category')await db.addCategory(v.name);
  else if(k==='rec')await db.saveRecurring(v,id,today());
  else if(k==='add'&&v.freq!=='once')await db.saveRecurring(v,null,today());
  else await db.saveIncome(v,id);
  await done('ذخیره شد.');}));
 document.addEventListener('click',safe(async e=>{const x=e.target.closest('button')?.dataset;if(!x)return;
  if(x.dropInc&&confirm('این درآمد حذف شود؟')){await db.remove('incomes',x.dropInc);await done('درآمد حذف شد.');}
  if(x.dropRec&&confirm('این تکرار حذف شود؟ درآمدهای ثبت‌شده قبلی می‌مانند.')){await db.remove('recurrings',x.dropRec);await done('تکرار حذف شد.');}
  if(x.toggleRec){await db.toggleRecurring(x.toggleRec,today());await done('ذخیره شد.');}}));
}
