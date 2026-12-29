import test from 'node:test';
import assert from 'node:assert/strict';
import {writeFileSync} from 'node:fs';
import * as R from '../js/reports.js';
const T='2026-12-29';
const d={incomes:[{date:T,amountRial:100,title:'=1+1',category:'حقوق'},{date:'2026-12-28',amountRial:50,category:'اجاره'},{date:'2026-12-05',amountRial:30,linkedReceiptId:'r'}],expenses:[{date:T,amountRial:40,category:'خوراک'}],
 debts:[],installments:[],claims:[{id:'c',title:'طلب',amountRial:500,dueDate:'2027-01-01'}],receipts:[],recurrings:[],goals:[],assets:[],events:[{id:'p',type:'personal',title:'بیمه',date:'2026-11-22',repeat:'monthly'}]};
test('تاریخ شمسی رفت‌وبرگشت',()=>{assert.equal(R.fromJalali('۱۴۰۵/۱۰/۰۸'),T);assert.equal(R.fromJalali('1405/1/1'),'2026-03-21');assert.equal(R.fromJalali('1403/12/30'),'2025-03-20');assert.throws(()=>R.fromJalali('1404/12/30'));});
test('فیلترها و جمع',()=>{const sum=f=>R.report(d,{type:'income',...f},T).total;
 assert.deepEqual(['today','yesterday','month','lastMonth','year','all'].map(period=>sum({period})),[100,50,150,30,180,180]);
 assert.equal(sum({period:'custom',from:'2026-12-28',to:'2026-12-28'}),50);assert.equal(sum({cat:'حقوق'}),100);
 assert.equal(R.report(d,{type:'cashflow'},T).total,140);assert.equal(R.report(d,{type:'networth'},T).total,500);
 for(const type in R.TYPES)assert.ok(R.table(R.report(d,{type},T),'toman').length>=2);});
test('CSV و Excel',()=>{const t=R.table(R.report(d,{type:'income'},T),'rial'),c=R.csv(t);assert.ok(c.startsWith('\ufeff'));assert.match(c,/"'=1\+1"/);writeFileSync('/tmp/r.xlsx',R.xlsx(t));});
test('رویداد و یادآور',()=>{assert.deepEqual(R.events(d,'2026-12-22','2027-01-20',T).map(e=>e.type),['یادداشت','طلب']);
 assert.ok(R.reminders(d,T).some(e=>e.key==='c:c'));
 for(const s of [{off:true},{snooze:'2026-12-30'}])assert.ok(!R.reminders({...d,events:[{id:'state:c:c',type:'state',...s}]},T).some(e=>e.key==='c:c'));});

test('تبدیل تاریخ میلادی به تاریخ استاندارد ذخیره‌سازی',()=>{assert.equal(R.fromGregorian('۲۰۲۶/۱۲/۳۰'),'2026-12-30');assert.throws(()=>R.fromGregorian('۲۰۲۶/۱۳/۳۰'));});
