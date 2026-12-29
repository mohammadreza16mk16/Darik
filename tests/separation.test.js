import test from 'node:test';
import assert from 'node:assert/strict';
import {debtPage,installmentPage} from '../js/debtviews.js';
const d={people:[{id:'p1',name:'علی رضایی'}],debts:[
 {id:'d1',recordType:'debt',title:'قرض شخصی',personId:'p1',creditor:'',startDate:'2026-12-01',dueDate:'2026-12-20',amountRial:100,remindDays:3},
 {id:'i1',recordType:'installment',title:'خرید لپ‌تاپ',personId:'p1',startDate:'2026-12-01',dueDate:'2027-01-01',amountRial:200,count:4}
],installments:[
 {id:'x1',debtId:'d1',n:1,amountRial:100,dueDate:'2026-12-20'},
 {id:'x2',debtId:'i1',n:1,amountRial:50,dueDate:'2027-01-01'}
],expenses:[],assets:[]};
test('صفحه اقساط مستقل است و واژه بدهی در آن نمایش داده نمی‌شود',()=>{const html=installmentPage(d);assert.doesNotMatch(html,/بدهی/);assert.match(html,/علی رضایی/);assert.match(html,/خرید لپ‌تاپ/);assert.doesNotMatch(html,/قرض شخصی/);});
test('صفحه بدهی مستقل است و شخص مرتبط اختیاری است',()=>{const html=debtPage(d);assert.match(html,/شخص مرتبط/);assert.match(html,/علی رضایی/);assert.match(html,/قرض شخصی/);assert.doesNotMatch(html,/<select name="personId" required>/);assert.doesNotMatch(html,/خرید لپ‌تاپ/);});
