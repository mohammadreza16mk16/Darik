import test from 'node:test';
import assert from 'node:assert/strict';
import {counted,occurrences,stats,weekStart} from '../js/incomes.js';
test('جلوگیری از دوباره‌شماری',()=>{assert.equal(counted({amountRial:100,linkedReceiptId:'r'}),0);assert.equal(counted({amountRial:100,nature:'transfer'}),0);assert.equal(counted({amountRial:100,category:'فروش دارایی',costRial:70}),30);assert.equal(counted({amountRial:50,category:'فروش دارایی',costRial:70}),0);});
test('تکرار هفتگی، ماهانه، سالانه، پایان و توقف',()=>{const r=(freq,o={})=>occurrences({freq,startDate:'2026-03-21',...o},'2026-05-22');assert.equal(r('weekly').length,9);assert.equal(r('monthly').length,3);assert.equal(r('yearly').length,1);assert.equal(r('monthly',{endDate:'2026-04-30'}).length,2);assert.equal(r('monthly',{paused:true}).length,0);assert.equal(r('monthly',{since:'2026-05-01'}).length,1);});
test('جمع‌ها و سهم دسته‌ها',()=>{assert.equal(weekStart('2026-12-29'),'2026-12-26');const x=(date,amountRial,category='حقوق')=>({date,amountRial,category});
 const s=stats([x('2026-12-29',10),x('2026-12-26',20),x('2026-12-25',30,'اجاره'),x('2026-11-25',40),x('2027-01-05',99),{...x('2026-12-29',5),deletedAt:'x'}],'2026-12-29');
 assert.deepEqual([s.day,s.week,s.month,s.year,s.months[10].total],[10,30,60,100,40]);assert.equal(s.shares[0].share,0.7);});
