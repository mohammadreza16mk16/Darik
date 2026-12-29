import test from 'node:test';
import assert from 'node:assert/strict';
import {analyze,scenario} from '../js/analysis.js';
const T='2026-12-29',dates=['2026-10-05','2026-11-05','2026-12-05'];
const world=(inc=[],exp=[],o={})=>({assets:[{id:'b',type:'موجودی حساب بانکی',amountRial:1000,qty:1000,trades:[],prices:[],buyDate:'2026-01-01'}],receivables:[],debts:[],installments:[],goals:[],claims:[],receipts:[],recurrings:[],
 incomes:inc.map((v,i)=>({id:'i'+i,date:dates[i],amountRial:v})),expenses:exp.map((v,i)=>({id:'e'+i,date:dates[i],amountRial:v})),...o});
test('بدون داده: هیچ عدد ساختگی',()=>{const a=analyze(world(),T);assert.equal(a.n,0);assert.equal(a.spread,null);assert.deepEqual(a.alerts,[]);assert.ok(scenario(a).months.every(m=>m.cash===1000&&m.band===null));});
test('داده ثابت: میانگین، پیش‌بینی و سناریو',()=>{const a=analyze(world([500,500,500],[300,300,300]),T);
 assert.deepEqual([a.n,a.average.income,a.average.expense,a.spread],[3,500,300,0]);
 const s=scenario(a),next=s.months[1];assert.deepEqual([next.income,next.expense],[500,300]);
 assert.equal(s.months[6].cash-s.months[0].cash,1200);
 assert.equal(scenario(a,{income:-20}).months[1].net,100);assert.equal(scenario(a,{expense:15}).months[1].expense,345);});
test('هشدار کاهش درآمد و افزایش هزینه',()=>{const t=analyze(world([500,500,100],[100,100,2000]),T).alerts.join();assert.match(t,/کاهش درآمد/);assert.match(t,/افزایش غیرعادی/);assert.match(t,/جریان نقدی/);assert.match(t,/منفی/);});
test('اقساط ثابت‌اند؛ خرید دارایی و درآمد طلب حساب نمی‌شود',()=>{const d=world([],[],{debts:[{id:'d',amountRial:200,startDate:'2026-01-01'}],installments:[{id:'x',debtId:'d',dueDate:'2027-01-01',amountRial:200}],
  expenses:[{date:dates[0],amountRial:50,assetId:'g'}],incomes:[{date:dates[0],amountRial:70,linkedReceiptId:'r'}],claims:[{id:'c',amountRial:100}],receipts:[{claimId:'c',amountRial:70}]});
 const a=analyze(d,T);assert.deepEqual([a.totals.income,a.totals.expense,a.totals.claims,a.totals.upcoming,a.totals.net],[0,0,30,200,830]);
 assert.equal(scenario(a,{expense:50}).months[0].expense,200);assert.match(a.alerts.join(),/۱ قسط/);});
test('زمان رسیدن به هدف',()=>{const a=analyze(world([],[],{goals:[{id:'g',name:'سفر',targetRial:1000,startDate:'2026-09-30',targetDate:'2027-09-30',moves:[{kind:'in',amountRial:300,date:'2026-12-01'}]}]}),T);
 assert.equal(a.goals[0].rate,101);assert.equal(scenario(a).goals[0].months,7);assert.equal(scenario(a,{extra:249}).goals[0].months,2);});
