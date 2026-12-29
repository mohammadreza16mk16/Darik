const CACHE='daraeiban-v16';
const FILES=['./','index.html','style.css','js/app.js','js/core.js','js/db.js','js/views.js','js/backup.js','js/finance.js','js/debts.js','js/incomes.js','js/incomeviews.js','js/incomeui.js','js/debtviews.js','js/debtui.js','js/assets.js','js/assetui.js','js/goals.js','js/goalui.js','js/analysis.js','js/reports.js','js/security.js','js/native.js','js/reportsui.js','js/analysisui.js','fonts/vazirmatn.woff2','manifest.webmanifest','icons/192.png','icons/512.png'];
self.addEventListener('install',e=>e.waitUntil(caches.open(CACHE).then(c=>c.addAll(FILES.map(f=>new Request(f,{cache:'reload'})))).then(()=>self.skipWaiting())));
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(x=>x.startsWith('daraeiban-')&&x!==CACHE).map(x=>caches.delete(x))))));
self.addEventListener('fetch',e=>e.respondWith(caches.match(e.request,{ignoreSearch:true}).then(r=>r||fetch(e.request))));
self.addEventListener('notificationclick',e=>{e.notification.close();e.waitUntil(clients.matchAll({type:'window'}).then(c=>c[0]?c[0].focus():clients.openWindow('./#calendar')));});
