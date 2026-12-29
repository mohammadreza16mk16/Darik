// پل اندروید: ذخیره فایل و چاپ در WebView
if(globalThis.Android){const blobs=new Map(),make=URL.createObjectURL.bind(URL);
 URL.createObjectURL=b=>{const u=make(b);blobs.set(u,b);return u;};
 HTMLAnchorElement.prototype.click=function(){const b=blobs.get(this.href);if(!b)return HTMLElement.prototype.click.call(this);blobs.delete(this.href);const r=new FileReader();r.onload=()=>Android.save(this.download,r.result.split(',')[1],b.type);r.readAsDataURL(b);};
 window.print=()=>Android.print();}
