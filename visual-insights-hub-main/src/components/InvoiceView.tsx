import { useRef } from 'react';
import { Invoice } from '@/types/invoice';
import { useInvoiceSettings, INVOICE_SETTING_KEYS } from '@/hooks/useInvoiceSettings';
import { Button } from '@/components/ui/button';
import { Separator } from '@/components/ui/separator';
import { Badge } from '@/components/ui/badge';
import { Download, Printer } from 'lucide-react';
import { format } from 'date-fns';

interface InvoiceViewProps {
  invoice: Invoice;
}

const statusColors: Record<string, string> = {
  draft: 'bg-muted text-muted-foreground',
  sent: 'bg-blue-500/10 text-blue-600 dark:text-blue-400',
  paid: 'bg-success/10 text-success',
  overdue: 'bg-destructive/10 text-destructive',
};

export function InvoiceView({ invoice }: InvoiceViewProps) {
  const printRef = useRef<HTMLDivElement>(null);
  const { data: settings } = useInvoiceSettings();

  const companyName = settings?.[INVOICE_SETTING_KEYS.COMPANY_NAME] || 'DataSwitch';
  const companyTagline = settings?.[INVOICE_SETTING_KEYS.COMPANY_TAGLINE] || 'Connecting Data';
  const companyLogoUrl = settings?.[INVOICE_SETTING_KEYS.COMPANY_LOGO_URL] || '';
  const footerCompanyName = settings?.[INVOICE_SETTING_KEYS.FOOTER_COMPANY_NAME] || `For ${companyName} Inc`;

  const handlePrint = () => {
    const printContent = printRef.current;
    if (!printContent) return;

    const printWindow = window.open('', '_blank');
    if (!printWindow) return;

    printWindow.document.write(`
      <!DOCTYPE html>
      <html>
        <head>
          <title>Invoice ${invoice.invoice_no}</title>
          <style>
            * { box-sizing: border-box; margin: 0; padding: 0; }
            body { font-family: system-ui, -apple-system, sans-serif; padding: 40px; color: #1a1a1a; max-width: 800px; margin: 0 auto; }
            .header { display: flex; justify-content: flex-end; align-items: center; margin-bottom: 40px; }
            .logo-section { display: flex; align-items: center; gap: 12px; }
            .logo-icon { width: 48px; height: 48px; }
            .company-name { font-size: 28px; font-weight: bold; }
            .company-tagline { font-size: 14px; color: #666; }
            .addresses-and-info { display: flex; justify-content: space-between; margin-bottom: 40px; }
            .addresses { flex: 1; }
            .address-block { margin-bottom: 24px; }
            .address-block h3 { font-size: 12px; font-weight: 700; text-transform: uppercase; color: #1a1a1a; margin-bottom: 8px; }
            .address-block p { font-size: 14px; line-height: 1.6; white-space: pre-line; }
            .invoice-info { text-align: right; }
            .invoice-info-row { display: flex; justify-content: flex-end; gap: 16px; margin-bottom: 8px; font-size: 14px; }
            .invoice-info-label { color: #666; }
            .invoice-info-value { font-weight: 600; min-width: 100px; text-align: right; }
            .line-items { margin-bottom: 24px; }
            .line-items-header { background: #7ed957; color: white; display: grid; grid-template-columns: 40px 1fr 1fr 120px 60px 100px; padding: 12px 16px; font-weight: 600; font-size: 12px; text-transform: uppercase; }
            .line-items-row { display: grid; grid-template-columns: 40px 1fr 1fr 120px 60px 100px; padding: 16px; border-bottom: 1px solid #e5e7eb; }
            .line-items-row:last-child { border-bottom: none; }
            .total-section { display: flex; justify-content: flex-end; margin-bottom: 40px; }
            .total-box { background: #7ed957; color: white; padding: 16px 24px; display: flex; gap: 48px; font-weight: 700; font-size: 16px; }
            .bank-details { margin-bottom: 32px; }
            .bank-details h3 { font-size: 14px; font-weight: 700; margin-bottom: 16px; }
            .bank-details p { font-size: 14px; line-height: 1.8; }
            .notes-section { margin-bottom: 40px; }
            .notes-section h3 { font-size: 14px; font-weight: 700; margin-bottom: 8px; }
            .notes-section p { font-size: 14px; }
            .footer { margin-top: 60px; }
            .footer-company { font-size: 16px; font-weight: 600; font-style: italic; margin-bottom: 60px; }
            .signature-line { border-bottom: 1px solid #1a1a1a; width: 200px; margin-bottom: 8px; }
            .signature-label { font-size: 14px; }
            @media print { 
              body { padding: 20px; } 
              .line-items-header { -webkit-print-color-adjust: exact; print-color-adjust: exact; }
              .total-box { -webkit-print-color-adjust: exact; print-color-adjust: exact; }
            }
          </style>
        </head>
        <body>
          ${printContent.innerHTML}
        </body>
      </html>
    `);
    printWindow.document.close();
    printWindow.focus();
    printWindow.print();
  };

  const getCurrencySymbol = (currencyType?: string) => {
    const symbols: Record<string, string> = {
      USD: '$', EUR: '€', GBP: '£', INR: '₹', AUD: 'A$', CAD: 'C$', JPY: '¥', CNY: '¥'
    };
    return symbols[currencyType || 'USD'] || '$';
  };

  const currencySymbol = getCurrencySymbol((invoice as any).currency_type);

  return (
    <div className="space-y-6">
      {/* Actions */}
      <div className="flex justify-between items-center print:hidden">
        <Badge className={`${statusColors[invoice.status]}`}>
          {invoice.status.charAt(0).toUpperCase() + invoice.status.slice(1)}
        </Badge>
        <div className="flex gap-2">
          <Button variant="outline" size="sm" onClick={handlePrint}>
            <Printer className="h-4 w-4 mr-2" />
            Print
          </Button>
          <Button variant="outline" size="sm" onClick={handlePrint}>
            <Download className="h-4 w-4 mr-2" />
            Download PDF
          </Button>
        </div>
      </div>

      {/* Invoice Content */}
      <div ref={printRef} className="bg-card p-8 rounded-lg border">
        {/* Header with Logo */}
        <div className="flex justify-end items-center mb-8">
          <div className="flex items-center gap-3">
            {companyLogoUrl ? (
              <img src={companyLogoUrl} alt={companyName} className="h-12 w-12 object-contain" />
            ) : (
              <svg className="h-12 w-12" viewBox="0 0 48 48" fill="none">
                <circle cx="16" cy="16" r="8" fill="#7ed957"/>
                <circle cx="32" cy="16" r="8" fill="#7ed957"/>
                <circle cx="24" cy="32" r="8" fill="#7ed957"/>
              </svg>
            )}
            <div>
              <h2 className="text-2xl font-bold">{companyName}</h2>
              <p className="text-sm text-muted-foreground">{companyTagline}</p>
            </div>
          </div>
        </div>

        {/* Addresses and Invoice Info */}
        <div className="flex justify-between mb-8">
          <div className="space-y-6">
            <div>
              <h3 className="text-xs font-bold uppercase mb-2">Bill To:</h3>
              <p className="text-sm whitespace-pre-line">{invoice.bill_to_address || 'Not specified'}</p>
            </div>
            <div>
              <h3 className="text-xs font-bold uppercase mb-2">Ship To:</h3>
              <p className="text-sm whitespace-pre-line">{invoice.ship_to_address || 'Not specified'}</p>
            </div>
          </div>
          <div className="text-right space-y-2">
            <div className="flex justify-end gap-4">
              <span className="text-sm text-muted-foreground">INVOICE NO:</span>
              <span className="text-sm font-semibold w-24 text-right">{invoice.invoice_no.replace('INV-', '')}</span>
            </div>
            <div className="flex justify-end gap-4">
              <span className="text-sm text-muted-foreground">INVOICE DATE:</span>
              <span className="text-sm font-semibold w-24 text-right">{format(new Date(invoice.invoice_date), 'dd.MM.yyyy')}</span>
            </div>
            <div className="flex justify-end gap-4">
              <span className="text-sm text-muted-foreground">DUE DATE:</span>
              <span className="text-sm font-semibold w-24 text-right">{format(new Date(invoice.due_date), 'dd.MM.yyyy')}</span>
            </div>
          </div>
        </div>

        {/* Line Items Table */}
        <div className="mb-6">
          <div className="bg-primary text-primary-foreground grid grid-cols-12 px-4 py-3 font-semibold text-xs uppercase rounded-t">
            <div className="col-span-1">#</div>
            <div className="col-span-3">Product or Service</div>
            <div className="col-span-3">Description</div>
            <div className="col-span-2 text-right">Unit / Hour Price</div>
            <div className="col-span-1 text-right">QTY</div>
            <div className="col-span-2 text-right">Total</div>
          </div>
          <div className="border border-t-0 rounded-b">
            {invoice.line_items.map((item, index) => {
              const parts = item.description.includes(' - ') 
                ? [item.description.split(' - ')[0], item.description.split(' - ').slice(1).join(' - ')]
                : [item.description, ''];
              
              return (
                <div key={index} className="grid grid-cols-12 px-4 py-4 border-b last:border-b-0 text-sm">
                  <div className="col-span-1 text-muted-foreground">{index + 1}</div>
                  <div className="col-span-3">{parts[0]}</div>
                  <div className="col-span-3 text-muted-foreground">{parts[1]}</div>
                  <div className="col-span-2 text-right">{Number(item.rate).toLocaleString()}</div>
                  <div className="col-span-1 text-right">{item.quantity}</div>
                  <div className="col-span-2 text-right font-medium">{currencySymbol}{Number(item.amount).toLocaleString()}</div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Total */}
        <div className="flex justify-end mb-8">
          <div className="bg-primary text-primary-foreground px-6 py-4 rounded flex gap-12 font-bold text-lg">
            <span>TOTAL</span>
            <span>{currencySymbol}{Number(invoice.total).toLocaleString()}</span>
          </div>
        </div>

        <Separator className="my-6" />

        {/* Bank Details */}
        {(invoice.bank_name || invoice.bank_account_number || invoice.bank_account_name) && (
          <div className="mb-6">
            <h3 className="font-bold text-sm mb-3">BANK DETAILS</h3>
            <div className="text-sm space-y-1">
              {invoice.bank_account_name && <p>Beneficiary Name: {invoice.bank_account_name}</p>}
              {invoice.bank_account_number && <p>Account Number: {invoice.bank_account_number}</p>}
              {invoice.bank_routing_number && <p>Routing Number: {invoice.bank_routing_number}</p>}
              {invoice.bank_name && <p>Bank Name: {invoice.bank_name}</p>}
              {invoice.bank_swift_code && <p>SWIFT Code: {invoice.bank_swift_code}</p>}
              {invoice.bank_address && <p>Address: {invoice.bank_address}</p>}
            </div>
          </div>
        )}

        {/* Notes */}
        {invoice.notes && (
          <div className="mb-8">
            <h3 className="font-bold text-sm mb-2">NOTES:</h3>
            <p className="text-sm">{invoice.notes}</p>
          </div>
        )}

        {/* Footer */}
        <div className="mt-12">
          <p className="text-lg font-semibold italic mb-16">{footerCompanyName}</p>
          <div>
            <div className="w-48 border-b border-foreground mb-2"></div>
            <p className="text-sm">Authorised Signatory</p>
          </div>
        </div>
      </div>
    </div>
  );
}
