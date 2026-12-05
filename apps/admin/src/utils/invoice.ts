export interface TaxInvoiceData {
  invoiceNo: string;
  dateFormatted: string;
  studentName: string;
  studentEmail: string;
  studentAddress: string;
  method: string;
  paymentId: string;
  placeOfSupply: string;
  forTitle: string;
  forSubtitle: string;
  sacCode: string;
  amount: number;
  statusLabel?: 'Paid' | 'Pending' | 'Refunded';
}

export function formatInrExact(num: number): string {
  return `₹${num.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
}

export function computeTaxBreakdown(totalAmount: number) {
  const total = Number(totalAmount || 0);
  const taxable = total / 1.18;
  const halfTax = (total - taxable) / 2;
  return { taxable, cgst: halfTax, sgst: halfTax, total };
}

export function numberToWordsInr(num: number): string {
  const n = Math.round(num);
  if (n === 0) return 'Zero rupees only';
  const ones = ['', 'One', 'Two', 'Three', 'Four', 'Five', 'Six', 'Seven', 'Eight', 'Nine', 'Ten',
    'Eleven', 'Twelve', 'Thirteen', 'Fourteen', 'Fifteen', 'Sixteen', 'Seventeen', 'Eighteen', 'Nineteen'];
  const tens = ['', '', 'Twenty', 'Thirty', 'Forty', 'Fifty', 'Sixty', 'Seventy', 'Eighty', 'Ninety'];
  const convertHundreds = (val: number): string => {
    let out = '';
    if (val >= 100) {
      out += `${ones[Math.floor(val / 100)]} hundred `;
      val %= 100;
    }
    if (val >= 20) {
      out += `${tens[Math.floor(val / 10)]} `;
      val %= 10;
    }
    if (val > 0) {
      out += `${ones[val]} `;
    }
    return out.trim();
  };
  let rem = n;
  const parts: string[] = [];
  if (rem >= 100000) {
    parts.push(`${convertHundreds(Math.floor(rem / 100000))} lakh`);
    rem %= 100000;
  }
  if (rem >= 1000) {
    parts.push(`${convertHundreds(Math.floor(rem / 1000))} thousand`);
    rem %= 1000;
  }
  if (rem > 0) {
    parts.push(convertHundreds(rem));
  }
  const joined = parts.join(' ').trim().toLowerCase();
  return `${joined.charAt(0).toUpperCase()}${joined.slice(1)} rupees only`;
}

export function printTaxInvoice(record: TaxInvoiceData) {
  const logoUrl = `${window.location.origin}/admin-logo.jpg`;
  const taxBreakdown = computeTaxBreakdown(record.amount);
  const totalLabel = record.statusLabel && record.statusLabel !== 'Paid' ? 'Total amount' : 'Total paid';
  const html = `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="UTF-8" />
<title>Invoice ${record.invoiceNo} - Diviine Infinity Numerology</title>
<style>
  @page { size: A4; margin: 16mm; }
  body { font-family: Arial, sans-serif; background: #fff; color: #241a4a; margin: 0; padding: 0; }
  .card { max-width: 720px; margin: 0 auto; background: #fff; padding: 8px; }
  .header { display: flex; justify-content: space-between; align-items: flex-start; border-bottom: 1px solid #ece7f3; padding-bottom: 20px; }
  .brand { display: flex; align-items: center; gap: 12px; }
  .brand img { width: 44px; height: 44px; border-radius: 10px; object-fit: cover; }
  .brand h1 { margin: 0; font-size: 20px; font-weight: 700; }
  .muted { color: #6d6285; font-size: 12px; margin: 3px 0 0; }
  .right { text-align: right; }
  .grid { display: flex; justify-content: space-between; gap: 24px; margin: 20px 0; font-size: 12.5px; }
  table { width: 100%; border-collapse: collapse; margin: 16px 0; font-size: 12.5px; }
  th { background: #faf7f2; text-align: left; padding: 10px 12px; color: #8a7ea3; font-size: 10.5px; text-transform: uppercase; letter-spacing: 1px; border-bottom: 1px solid #ece7f3; }
  td { padding: 12px; border-bottom: 1px solid #ece7f3; }
  .totals { max-width: 260px; margin-left: auto; font-size: 12.5px; }
  .totals div { display: flex; justify-content: space-between; margin-bottom: 6px; color: #6d6285; }
  .totals .grand { font-weight: 700; font-size: 14px; color: #241a4a; border-top: 1px solid #ece7f3; padding-top: 8px; margin-top: 8px; }
  .footer { font-size: 11px; color: #8a7ea3; border-top: 1px solid #ece7f3; padding-top: 14px; margin-top: 20px; }
</style>
</head>
<body>
  <div class="card">
    <div class="header">
      <div class="brand">
        <img src="${logoUrl}" alt="Diviine Infinity" />
        <div>
          <h1>Diviine Infinity Numerology</h1>
          <p class="muted">123, Green Valley Road, Indiranagar, Bengaluru 560038</p>
          <p class="muted">GSTIN 29ABCDE1234F1Z5 · support@diviineinfinity.com</p>
        </div>
      </div>
      <div class="right">
        <div style="font-weight:700;font-size:16px;letter-spacing:1.5px;">TAX INVOICE</div>
        <div style="font-size:12px;font-weight:700;margin-top:4px;">No. ${record.invoiceNo}</div>
        <div class="muted">Date ${record.dateFormatted}</div>
      </div>
    </div>
    <div class="grid">
      <div>
        <div style="font-size:10px;font-weight:700;color:#8a7ea3;letter-spacing:1.2px;">BILL TO</div>
        <div style="font-weight:700;margin-top:4px;">${record.studentName}</div>
        <div class="muted">${record.studentEmail}</div>
        <div class="muted">${record.studentAddress}</div>
      </div>
      <div class="right">
        <div style="font-size:10px;font-weight:700;color:#8a7ea3;letter-spacing:1.2px;">PAYMENT</div>
        <div style="font-weight:700;margin-top:4px;">${record.method}</div>
        <div class="muted">Ref ${record.paymentId}</div>
        <div class="muted">Place of supply: ${record.placeOfSupply}</div>
      </div>
    </div>
    <table>
      <thead>
        <tr><th>Description</th><th>SAC</th><th>Qty</th><th style="text-align:right;">Amount</th></tr>
      </thead>
      <tbody>
        <tr>
          <td><strong>${record.forTitle}</strong><br/><span class="muted">${record.forSubtitle}</span></td>
          <td>${record.sacCode}</td>
          <td>1</td>
          <td style="text-align:right;font-weight:700;">${formatInrExact(taxBreakdown.taxable)}</td>
        </tr>
      </tbody>
    </table>
    <div class="totals">
      <div><span>Taxable value</span><span>${formatInrExact(taxBreakdown.taxable)}</span></div>
      <div><span>CGST 9%</span><span>${formatInrExact(taxBreakdown.cgst)}</span></div>
      <div><span>SGST 9%</span><span>${formatInrExact(taxBreakdown.sgst)}</span></div>
      <div class="grand"><span>${totalLabel}</span><span>${formatInrExact(taxBreakdown.total)}</span></div>
    </div>
    <div class="footer">Amount in words: <strong>${numberToWordsInr(record.amount)}</strong>. This is a computer-generated invoice.</div>
  </div>
</body>
</html>`;
  const printWin = window.open('', '_blank', 'width=860,height=920');
  if (printWin) {
    printWin.document.open();
    printWin.document.write(html);
    printWin.document.close();
    printWin.focus();
    setTimeout(() => {
      printWin.print();
    }, 300);
  } else {
    window.print();
  }
}
