// محاسبات مستقل مطالبات — همه مبالغ به ریال صحیح هستند.
export function receivedTotal(claimId,receipts=[]){return receipts.filter(r=>r.claimId===claimId&&!r.deletedAt).reduce((sum,r)=>sum+r.amountRial,0);}
export function claimBalance(claim,receipts=[]){return claim.amountRial-receivedTotal(claim.id,receipts);}
export function validateReceipt(claim,receipts,amountRial,allowOverpayment=false){if(!Number.isSafeInteger(amountRial)||amountRial<=0)throw Error('مبلغ دریافتی باید عدد صحیح و بیشتر از صفر باشد.');const remaining=claimBalance(claim,receipts);if(amountRial>remaining&&!allowOverpayment)throw Error('مبلغ دریافتی از مانده طلب بیشتر است. برای ثبت اضافه‌پرداخت باید تأیید صریح انجام شود.');return {remaining,overpayment:Math.max(0,amountRial-remaining)};}
