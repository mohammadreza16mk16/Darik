import test from 'node:test';
import assert from 'node:assert/strict';
import { money, summary, month } from '../js/core.js';
import { validate, ALL, normalizeBackup } from '../js/backup.js';
import {receivedTotal,claimBalance,validateReceipt} from '../js/finance.js';
const empty = (version=2) => ({app:'daraeiban',version,exportedAt:'2026-12-29T16:30:00.000Z',data:Object.fromEntries(ALL.map(s=>[s,[]]))});
test('تبدیل تومان و ریال',()=>{assert.equal(money(1000,'toman'),'۱۰۰ تومان');assert.equal(money(1000,'rial'),'۱٬۰۰۰ ریال');});
test('ارزش خالص بدون رکورد حذف‌شده',()=>assert.equal(summary({assets:[{amountRial:50},{amountRial:9,deletedAt:'x'}],receivables:[{amountRial:10}],debts:[{amountRial:20}]}).net,40));
test('ماه شمسی',()=>{const m=month(new Date(2026,11,29,12));assert.equal(m.today,8);assert.equal(m.days.length,30);});
test('پشتیبان نسخه ۲ معتبر و ساختار دقیق دارد',()=>assert.equal(validate(empty()),true));
test('پشتیبان خراب، بخش ناقص و نسخه ناشناخته رد می‌شود',()=>{const f=empty();delete f.data.assets;assert.throws(()=>validate(f));assert.throws(()=>validate(null));const g=empty(99);assert.throws(()=>validate(g));});
test('شناسه تکراری در یک بخش رد می‌شود',()=>{const f=empty();f.data.assets=[{id:'a'},{id:'a'}];assert.throws(()=>validate(f));});
test('مبلغ منفی یا اعشاری رد می‌شود',()=>{for(const n of [-1,1.5,Number.MAX_SAFE_INTEGER+1]){const f=empty();f.data.assets=[{id:'a',amountRial:n}];assert.throws(()=>validate(f));}});
test('نسخه ۱ به نسخه ۲ نرمال می‌شود و داده حفظ می‌شود',()=>{const f=empty(1);f.data.assets=[{id:'old',amountRial:250}];const n=normalizeBackup(f);assert.equal(n.version,5);assert.equal(n.data.assets[0].id,'old');assert.equal(n.data.assets[0].amountRial,250);assert.ok(n.data.assets[0].createdAt);});
test('تاریخچه باید تاریخ و شرح معتبر داشته باشد',()=>{const f=empty();f.data.history=[{id:'h',at:'bad',text:'ویرایش'}];assert.throws(()=>validate(f));});

test('پشتیبان نسخه ۳ همه مخازن جدید را می‌خواهد',()=>{const f=empty(3);assert.equal(validate(f),true);delete f.data.people;assert.throws(()=>validate(f));});
test('دریافت مرحله‌ای در داده‌های نسخه ۳ قابل پشتیبان‌گیری است',()=>{const f=empty(3);f.data.people=[{id:'p',name:'آزمون'}];f.data.claims=[{id:'c',personId:'p',amountRial:1000}];f.data.receipts=[{id:'r',claimId:'c',personId:'p',amountRial:400}];f.data.incomes=[{id:'i',linkedReceiptId:'r',amountRial:400}];assert.equal(validate(f),true);});

test('محاسبه مانده طلب پس از دریافت‌های مرحله‌ای',()=>{const c={id:'c',amountRial:10000},r=[{claimId:'c',amountRial:2500},{claimId:'c',amountRial:1500},{claimId:'other',amountRial:900}];assert.equal(receivedTotal('c',r),4000);assert.equal(claimBalance(c,r),6000);});
test('دریافت بیش از مانده بدون تأیید صریح رد می‌شود',()=>{const c={id:'c',amountRial:5000},r=[{claimId:'c',amountRial:4000}];assert.throws(()=>validateReceipt(c,r,1001,false));assert.equal(validateReceipt(c,r,1001,true).overpayment,1);});
test('تسویه کامل با دریافت برابر مانده',()=>{const c={id:'c',amountRial:800},r=[{claimId:'c',amountRial:300}];assert.equal(claimBalance(c,r),500);assert.equal(claimBalance(c,[...r,{claimId:'c',amountRial:500}]),0);});
