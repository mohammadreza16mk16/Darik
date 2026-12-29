// منطق مالی و تاریخ؛ مستقل از رابط کاربری. مبالغ همیشه به ریال و عدد صحیح ذخیره می‌شوند.
export const num = n => new Intl.NumberFormat('fa-IR').format(n);
export const money = (rial, unit) => `${num(unit === 'rial' ? rial : Math.round(rial / 10))} ${unit === 'rial' ? 'ریال' : 'تومان'}`;
export const unitOf = d => d.settings.find(s => s.id === 'unit')?.value === 'rial' ? 'rial' : 'toman';
export function summary(d) {
  const sum = list => list.filter(r => !r.deletedAt).reduce((t, r) => t + (r.amountRial || 0), 0);
  const assets = sum(d.assets), receivables = sum(d.receivables), debts = sum(d.debts) - (d.debts||[]).filter(x=>!x.deletedAt).reduce((t,x)=>t+(d.expenses||[]).filter(e=>e.debtId===x.id&&!e.deletedAt).reduce((a,e)=>a+e.amountRial,0),0);
  const savings = (d.goals || []).filter(g => !g.deletedAt).reduce((t, g) => t + (g.moves || []).reduce((a, m) => a + (m.kind === 'out' ? -m.amountRial : m.amountRial), 0), 0);
  const claims = (d.claims||[]).filter(c=>!c.deletedAt).reduce((t,c)=>t+(c.amountRial-(d.receipts||[]).filter(r=>r.claimId===c.id&&!r.deletedAt).reduce((a,r)=>a+r.amountRial,0)),0);
  return { assets, receivables, debts, savings, claims, net: assets + receivables + claims + savings - debts };
}
let calendarType = 'jalali';
let currencyType = 'toman';
export const setCurrencyType = value => { currencyType = value === 'rial' ? 'rial' : 'toman'; };
export const currencyLabel = () => currencyType === 'rial' ? 'ریال' : 'تومان';
export const displayMoney = value => `${num(currencyType === 'rial' ? value : Math.round((Number(value)||0)/10))} ${currencyLabel()}`;
export const inputMoney = value => value===''||value==null?'':String(currencyType === 'rial' ? value : Math.round(Number(value)/10));
export const toStoredMoney = value => { const n=Number(value); return currencyType === 'rial' ? n : n*10; };
export const setCalendarType = value => { calendarType = value === 'gregorian' ? 'gregorian' : 'jalali'; };
export const calendarLocale = () => calendarType === 'gregorian' ? 'fa-IR-u-ca-gregory' : 'fa-IR-u-ca-persian';
export const isGregorianCalendar = () => calendarType === 'gregorian';
export const formatISODate = (s, options={year:'numeric',month:'2-digit',day:'2-digit'}) => s ? new Intl.DateTimeFormat(calendarLocale(), {timeZone:'UTC', ...options}).format(new Date(String(s).slice(0,10)+'T12:00:00Z')) : '';
export const date = (d, o) => {
  const F = calendarLocale();
  if (o) return new Intl.DateTimeFormat(F, o).format(d);
  const p = Object.fromEntries(new Intl.DateTimeFormat(F, { dateStyle: 'full' }).formatToParts(d).map(x => [x.type, x.value]));
  return `${p.weekday} ${p.day} ${p.month} ${p.year}`;
};
const dayNo = d => +new Intl.DateTimeFormat(calendarType === 'gregorian' ? 'en-US-u-ca-gregory' : 'en-u-ca-persian', { day: 'numeric' }).format(d);
export function month(today = new Date()) {
  const at = n => new Date(today.getFullYear(), today.getMonth(), today.getDate() + n, 12);
  let first, offset;
  if (calendarType === 'gregorian') {
    first = new Date(today.getFullYear(), today.getMonth(), 1, 12);
    offset = first.getDay();
  } else {
    first = at(1 - dayNo(today));
    offset = (first.getDay() + 1) % 7;
  }
  const days = [];
  for (let i = 0; i < 32; i++) {
    const d = new Date(first); d.setDate(first.getDate() + i);
    if (i && (calendarType === 'gregorian' ? d.getMonth() !== first.getMonth() : dayNo(d) === 1)) break;
    days.push(dayNo(d));
  }
  return { title: `${date(today, { month: 'long' })} ${date(today, { year: 'numeric' })}`, offset, days, today: dayNo(today) };
}
