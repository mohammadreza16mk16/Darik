import * as db from './db.js';
export function bindDebts({safe,render,toast}){
 const done=async m=>{await render();toast(m);};
 document.addEventListener('submit',safe(async e=>{const f=e.target,k=f.dataset.debtForm;if(!k)return;e.preventDefault();const v=Object.fromEntries(new FormData(f)),id=f.dataset.id;
  if(k==='create'){if(v.personId&&!v.creditor?.trim())v.creditor=f.querySelector('[name=personId]')?.selectedOptions?.[0]?.textContent?.trim()||'';await db.createDebt(v);}
  if(k==='edit-payment')await db.editPayment(id,{amountRial:Number(v.amount),date:v.date,cashId:v.cashId});
  if(k==='edit-debt'){ const old=await db.read('debts',id);const personId=v.personId||null;await db.save('debts',{...old,title:v.title.trim(),personId,creditor:(v.creditor||'').trim(),description:v.description||''});}
  if(k==='pay')await db.pay(id,{id:f.dataset.pay,amountRial:Number(v.amount),date:v.date,cashId:v.cashId});
  if(k==='edit')await db.editInstallment(id,{amountRial:Number(v.amount),dueDate:v.date,shift:!!v.shift});
  if(k==='add')await db.addInstallment(id,{amountRial:Number(v.amount),dueDate:v.date});
  if(k==='remind'){const d=await db.read('debts',id);await db.save('debts',{...d,remindDays:Number(v.remindDays),remindOff:!!v.remindOff});}
  await done('ذخیره شد.');}));
 document.addEventListener('click',safe(async e=>{const b=e.target.closest('button'),x=b?.dataset;if(!x)return;
  if(x.dropDebt){const item=await db.read('debts',x.dropDebt),isPlan=item?.recordType==='installment'||item?.kind==='خرید اقساطی',msg=isPlan?'این برنامه اقساط حذف شود؟ پرداخت‌های ثبت‌شده در سوابق باقی می‌مانند.':'این بدهی حذف شود؟ پرداخت‌های ثبت‌شده در سوابق باقی می‌مانند.';if(confirm(msg)){await db.dropDebt(x.dropDebt);location.hash=isPlan?'installments':'debts';}}
  if(x.dropInst&&confirm('این قسط حذف شود؟')){await db.dropInstallment(x.dropInst);await done('قسط حذف شد.');}
  if(x.void&&confirm('این پرداخت ابطال شود؟')){await db.dropExpense(x.void);await done('پرداخت ابطال شد.');}}));
}
