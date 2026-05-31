import { useState, useEffect, useMemo } from 'react';
import { useCreateInvoice, useUpdateInvoice } from '@/hooks/useInvoices';
import { useDeliveryProjects } from '@/hooks/useDelivery';
import { useInvoiceSettings, INVOICE_SETTING_KEYS } from '@/hooks/useInvoiceSettings';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Card, CardContent } from '@/components/ui/card';
import { Separator } from '@/components/ui/separator';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Badge } from '@/components/ui/badge';
import { Plus, Trash2, Loader2, AlertCircle, CheckCircle2 } from 'lucide-react';
import { Invoice, LineItem } from '@/types/invoice';
import { CurrencyType } from '@/hooks/useOpportunities';

interface InvoiceFormProps {
  invoice?: Invoice;
  onSuccess?: () => void;
}

interface ScriptAvailability {
  scriptType: string;
  approved: number;
  alreadyInvoiced: number;
  available: number;
}

const CURRENCIES: { value: CurrencyType; label: string; symbol: string }[] = [
  { value: 'USD', label: 'USD', symbol: '$' },
  { value: 'EUR', label: 'EUR', symbol: '€' },
  { value: 'GBP', label: 'GBP', symbol: '£' },
  { value: 'INR', label: 'INR', symbol: '₹' },
  { value: 'AUD', label: 'AUD', symbol: 'A$' },
  { value: 'CAD', label: 'CAD', symbol: 'C$' },
  { value: 'JPY', label: 'JPY', symbol: '¥' },
  { value: 'CNY', label: 'CNY', symbol: '¥' },
];

export function InvoiceForm({ invoice, onSuccess }: InvoiceFormProps) {
  const createInvoice = useCreateInvoice();
  const updateInvoice = useUpdateInvoice();
  const { data: deliveryProjects } = useDeliveryProjects();
  const { data: invoiceSettings } = useInvoiceSettings();
  const isEditing = !!invoice;

  // Get delivery projects with approved scripts
  const projectsWithApproved = useMemo(() => {
    return (deliveryProjects || []).filter(p => 
      p.scripts?.some(s => s.approved_count > 0)
    );
  }, [deliveryProjects]);

  const [formData, setFormData] = useState({
    opportunity_id: invoice?.opportunity_id || '',
    opportunity_name: invoice?.opportunity_name || '',
    currency_type: (invoice as any)?.currency_type || 'USD' as CurrencyType,
    terms: invoice?.terms || 'Net 45',
    invoice_date: invoice?.invoice_date || new Date().toISOString().split('T')[0],
    due_date: invoice?.due_date || '',
    ship_to_address: invoice?.ship_to_address || '',
    bill_to_address: invoice?.bill_to_address || '',
    bank_name: invoice?.bank_name || '',
    bank_account_name: invoice?.bank_account_name || '',
    bank_account_number: invoice?.bank_account_number || '',
    bank_routing_number: invoice?.bank_routing_number || '',
    bank_swift_code: invoice?.bank_swift_code || '',
    bank_address: (invoice as any)?.bank_address || '',
    status: invoice?.status || 'draft' as const,
    notes: invoice?.notes || '',
  });

  const [lineItems, setLineItems] = useState<(LineItem & { product_name?: string })[]>(
    invoice?.line_items?.map(item => ({
      ...item,
      product_name: item.description.split(' - ')[0] || '',
      description: item.description.includes(' - ') ? item.description.split(' - ').slice(1).join(' - ') : item.description,
    })) || []
  );

  const [selectedProjectId, setSelectedProjectId] = useState<string>('');

  // Load default bank details from settings when not editing
  useEffect(() => {
    if (!isEditing && invoiceSettings) {
      setFormData(prev => ({
        ...prev,
        bank_name: prev.bank_name || invoiceSettings[INVOICE_SETTING_KEYS.BANK_NAME] || '',
        bank_account_name: prev.bank_account_name || invoiceSettings[INVOICE_SETTING_KEYS.BANK_ACCOUNT_NAME] || '',
        bank_account_number: prev.bank_account_number || invoiceSettings[INVOICE_SETTING_KEYS.BANK_ACCOUNT_NUMBER] || '',
        bank_routing_number: prev.bank_routing_number || invoiceSettings[INVOICE_SETTING_KEYS.BANK_ROUTING_NUMBER] || '',
        bank_swift_code: prev.bank_swift_code || invoiceSettings[INVOICE_SETTING_KEYS.BANK_SWIFT_CODE] || '',
        bank_address: prev.bank_address || invoiceSettings[INVOICE_SETTING_KEYS.BANK_ADDRESS] || '',
        notes: prev.notes || invoiceSettings[INVOICE_SETTING_KEYS.DEFAULT_NOTES] || '',
      }));
    }
  }, [invoiceSettings, isEditing]);

  // Get available scripts for selected project
  const scriptAvailability = useMemo((): ScriptAvailability[] => {
    const project = projectsWithApproved.find(p => p.id === selectedProjectId);
    if (!project?.scripts) return [];

    return project.scripts
      .filter(s => s.approved_count > 0)
      .map(s => ({
        scriptType: s.script_type,
        approved: s.approved_count,
        alreadyInvoiced: s.invoiced_count || 0,
        available: s.approved_count - (s.invoiced_count || 0),
      }))
      .filter(s => s.available > 0 || lineItems.some(li => li.product_name === s.scriptType || li.description === s.scriptType));
  }, [selectedProjectId, projectsWithApproved, lineItems]);

  const currencySymbol = CURRENCIES.find(c => c.value === formData.currency_type)?.symbol || '$';

  useEffect(() => {
    if (formData.invoice_date && formData.terms) {
      const invoiceDate = new Date(formData.invoice_date);
      const days = formData.terms === 'Net 30' ? 30 : formData.terms === 'Net 45' ? 45 : formData.terms === 'Net 60' ? 60 : 0;
      if (days > 0) {
        invoiceDate.setDate(invoiceDate.getDate() + days);
        setFormData(prev => ({ ...prev, due_date: invoiceDate.toISOString().split('T')[0] }));
      }
    }
  }, [formData.invoice_date, formData.terms]);

  const handleProjectChange = (projectId: string) => {
    const project = projectsWithApproved.find(p => p.id === projectId);
    if (project) {
      setSelectedProjectId(projectId);
      setFormData(prev => ({
        ...prev,
        opportunity_id: project.opportunity_id,
        opportunity_name: project.deal_name,
        currency_type: project.currency_type as CurrencyType,
      }));
      // Clear line items when project changes
      setLineItems([]);
    }
  };

  const addScriptLineItem = (scriptType: string) => {
    const availability = scriptAvailability.find(s => s.scriptType === scriptType);
    if (!availability || availability.available <= 0) return;

    // Check if already added
    if (lineItems.some(li => li.product_name === scriptType)) return;

    setLineItems(prev => [...prev, {
      id: crypto.randomUUID(),
      product_name: scriptType,
      description: '',
      quantity: 1,
      rate: 0,
      amount: 0,
    }]);
  };

  const addManualLineItem = () => {
    setLineItems(prev => [...prev, {
      id: crypto.randomUUID(),
      product_name: '',
      description: '',
      quantity: 1,
      rate: 0,
      amount: 0,
    }]);
  };

  const removeLineItem = (id: string) => {
    setLineItems(lineItems.filter(item => item.id !== id));
  };

  const updateLineItem = (id: string, field: string, value: string | number) => {
    setLineItems(lineItems.map(item => {
      if (item.id === id) {
        const updated = { ...item, [field]: value };
        
        // Validate quantity against available for script types
        if (field === 'quantity' && updated.product_name) {
          const availability = scriptAvailability.find(s => s.scriptType === updated.product_name);
          if (availability) {
            const maxAllowed = availability.available;
            updated.quantity = Math.min(Math.max(1, Number(value)), maxAllowed);
          }
        }
        
        if (field === 'quantity' || field === 'rate') {
          updated.amount = updated.quantity * updated.rate;
        }
        return updated;
      }
      return item;
    }));
  };

  const getMaxQuantity = (productName: string): number | undefined => {
    const availability = scriptAvailability.find(s => s.scriptType === productName);
    return availability?.available;
  };

  const subtotal = lineItems.reduce((sum, item) => sum + item.amount, 0);
  const total = subtotal;

  // Validation errors
  const validationErrors = useMemo(() => {
    const errors: string[] = [];
    
    lineItems.forEach(item => {
      if (item.product_name) {
        const availability = scriptAvailability.find(s => s.scriptType === item.product_name);
        if (availability && item.quantity > availability.available) {
          errors.push(`${item.product_name}: Quantity (${item.quantity}) exceeds available (${availability.available})`);
        }
      }
    });
    
    return errors;
  }, [lineItems, scriptAvailability]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (validationErrors.length > 0) return;

    // Combine product_name and description for storage
    const processedLineItems = lineItems.map(item => ({
      id: item.id,
      description: item.product_name ? (item.description ? `${item.product_name} - ${item.description}` : item.product_name) : item.description,
      quantity: item.quantity,
      rate: item.rate,
      amount: item.amount,
    }));

    const invoiceData = {
      ...formData,
      line_items: processedLineItems,
      subtotal,
      total,
    };

    if (isEditing && invoice) {
      await updateInvoice.mutateAsync({ id: invoice.id, ...invoiceData });
    } else {
      await createInvoice.mutateAsync(invoiceData);
    }

    onSuccess?.();
  };

  const isSubmitting = createInvoice.isPending || updateInvoice.isPending;

  return (
    <form onSubmit={handleSubmit} className="space-y-6">
      <div className="space-y-4">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="space-y-2">
            <Label>Select Delivery Project</Label>
            <Select value={selectedProjectId} onValueChange={handleProjectChange}>
              <SelectTrigger>
                <SelectValue placeholder="Select a project with approved scripts" />
              </SelectTrigger>
              <SelectContent>
                {projectsWithApproved.length === 0 ? (
                  <SelectItem value="_empty" disabled>No projects with approved scripts</SelectItem>
                ) : (
                  projectsWithApproved.map(project => (
                    <SelectItem key={project.id} value={project.id}>
                      {project.deal_name} - {project.partner}
                    </SelectItem>
                  ))
                )}
              </SelectContent>
            </Select>
          </div>

          <div className="space-y-2">
            <Label>Currency</Label>
            <Select value={formData.currency_type} onValueChange={(v: CurrencyType) => setFormData(prev => ({ ...prev, currency_type: v }))}>
              <SelectTrigger><SelectValue /></SelectTrigger>
              <SelectContent>
                {CURRENCIES.map(c => (
                  <SelectItem key={c.value} value={c.value}>{c.label} ({c.symbol})</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        </div>

        {/* Script Availability Summary */}
        {selectedProjectId && scriptAvailability.length > 0 && (
          <Card className="bg-muted/30 border-dashed">
            <CardContent className="p-4">
              <Label className="text-sm font-medium mb-3 block">Available Scripts for Invoicing</Label>
              <div className="flex flex-wrap gap-2">
                {scriptAvailability.map(script => (
                  <Badge 
                    key={script.scriptType}
                    variant={lineItems.some(li => li.product_name === script.scriptType) ? "default" : "outline"}
                    className={`cursor-pointer transition-all ${
                      lineItems.some(li => li.product_name === script.scriptType) 
                        ? 'bg-primary' 
                        : 'hover:bg-primary/10'
                    }`}
                    onClick={() => addScriptLineItem(script.scriptType)}
                  >
                    {script.scriptType}: {script.available} available
                    {script.alreadyInvoiced > 0 && (
                      <span className="ml-1 text-xs opacity-70">({script.alreadyInvoiced} invoiced)</span>
                    )}
                  </Badge>
                ))}
              </div>
              <p className="text-xs text-muted-foreground mt-2">Click on a script type to add it as a line item</p>
            </CardContent>
          </Card>
        )}

        {selectedProjectId && scriptAvailability.length === 0 && (
          <Alert>
            <AlertCircle className="h-4 w-4" />
            <AlertDescription>
              No approved scripts available for invoicing in this project. All approved quantities may have already been invoiced.
            </AlertDescription>
          </Alert>
        )}

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div className="space-y-2">
            <Label>Terms</Label>
            <Select value={formData.terms} onValueChange={(v) => setFormData(prev => ({ ...prev, terms: v }))}>
              <SelectTrigger><SelectValue /></SelectTrigger>
              <SelectContent>
                <SelectItem value="Net 30">Net 30</SelectItem>
                <SelectItem value="Net 45">Net 45</SelectItem>
                <SelectItem value="Net 60">Net 60</SelectItem>
                <SelectItem value="Due on Receipt">Due on Receipt</SelectItem>
              </SelectContent>
            </Select>
          </div>
          <div className="space-y-2">
            <Label>Invoice Date</Label>
            <Input type="date" value={formData.invoice_date} onChange={(e) => setFormData(prev => ({ ...prev, invoice_date: e.target.value }))} />
          </div>
          <div className="space-y-2">
            <Label>Due Date</Label>
            <Input type="date" value={formData.due_date} onChange={(e) => setFormData(prev => ({ ...prev, due_date: e.target.value }))} />
          </div>
        </div>
      </div>

      <Separator />

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div className="space-y-2">
          <Label>Bill To</Label>
          <Textarea value={formData.bill_to_address} onChange={(e) => setFormData(prev => ({ ...prev, bill_to_address: e.target.value }))} placeholder="Name&#10;Company&#10;Address" rows={4} />
        </div>
        <div className="space-y-2">
          <Label>Ship To</Label>
          <Textarea value={formData.ship_to_address} onChange={(e) => setFormData(prev => ({ ...prev, ship_to_address: e.target.value }))} placeholder="Name&#10;Company&#10;Address" rows={4} />
        </div>
      </div>

      <Separator />

      {/* Line Items Table */}
      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <Label className="text-base font-semibold">Products or Services</Label>
          <div className="flex gap-2">
            {lineItems.length > 0 && (
              <Badge variant="secondary" className="gap-1">
                <CheckCircle2 className="h-3 w-3" />
                {lineItems.length} item(s)
              </Badge>
            )}
            <Button type="button" variant="outline" size="sm" onClick={addManualLineItem}>
              <Plus className="h-4 w-4 mr-2" />
              Add Item
            </Button>
          </div>
        </div>

        {lineItems.length === 0 ? (
          <Card className="bg-muted/20 border-dashed">
            <CardContent className="p-8 text-center text-muted-foreground">
              {selectedProjectId 
                ? "Click on available scripts above or 'Add Item' to add line items"
                : "Select a delivery project to see available scripts, or add items manually"
              }
            </CardContent>
          </Card>
        ) : (
          <div className="border rounded-lg overflow-hidden">
            <table className="w-full">
              <thead className="bg-primary text-primary-foreground">
                <tr>
                  <th className="px-4 py-3 text-left font-semibold text-sm w-12">#</th>
                  <th className="px-4 py-3 text-left font-semibold text-sm">PRODUCT OR SERVICE</th>
                  <th className="px-4 py-3 text-left font-semibold text-sm">DESCRIPTION</th>
                  <th className="px-4 py-3 text-right font-semibold text-sm">UNIT / HOUR PRICE</th>
                  <th className="px-4 py-3 text-right font-semibold text-sm">QTY</th>
                  <th className="px-4 py-3 text-right font-semibold text-sm">TOTAL</th>
                  <th className="px-4 py-3 w-12"></th>
                </tr>
              </thead>
              <tbody>
                {lineItems.map((item, index) => {
                  const maxQty = getMaxQuantity(item.product_name || '');
                  const isOverLimit = maxQty !== undefined && item.quantity > maxQty;
                  
                  return (
                    <tr key={item.id} className={`border-b ${isOverLimit ? 'bg-destructive/5' : ''}`}>
                      <td className="px-4 py-3 text-muted-foreground">{index + 1}</td>
                      <td className="px-4 py-3">
                        <Input 
                          value={item.product_name || ''} 
                          onChange={(e) => updateLineItem(item.id, 'product_name', e.target.value)}
                          placeholder="Product/Service"
                          className="bg-transparent border-0 p-0 h-auto focus-visible:ring-0"
                        />
                      </td>
                      <td className="px-4 py-3">
                        <Input 
                          value={item.description} 
                          onChange={(e) => updateLineItem(item.id, 'description', e.target.value)}
                          placeholder="Description"
                          className="bg-transparent border-0 p-0 h-auto focus-visible:ring-0"
                        />
                      </td>
                      <td className="px-4 py-3 text-right">
                        <Input 
                          type="number" 
                          min="0" 
                          step="0.01" 
                          value={item.rate} 
                          onChange={(e) => updateLineItem(item.id, 'rate', Number(e.target.value))}
                          className="bg-transparent border-0 p-0 h-auto text-right focus-visible:ring-0 w-24 ml-auto"
                        />
                      </td>
                      <td className="px-4 py-3 text-right">
                        <Input 
                          type="number" 
                          min="1" 
                          max={maxQty}
                          value={item.quantity} 
                          onChange={(e) => updateLineItem(item.id, 'quantity', Number(e.target.value))}
                          className={`bg-transparent border-0 p-0 h-auto text-right focus-visible:ring-0 w-16 ml-auto ${isOverLimit ? 'text-destructive' : ''}`}
                          title={maxQty !== undefined ? `Max: ${maxQty}` : undefined}
                        />
                      </td>
                      <td className="px-4 py-3 text-right font-medium">
                        {currencySymbol}{item.amount.toLocaleString()}
                      </td>
                      <td className="px-4 py-3">
                        <Button 
                          type="button" 
                          variant="ghost" 
                          size="icon" 
                          onClick={() => removeLineItem(item.id)}
                          className="text-destructive hover:text-destructive h-8 w-8"
                        >
                          <Trash2 className="h-4 w-4" />
                        </Button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}

        {validationErrors.length > 0 && (
          <Alert variant="destructive">
            <AlertCircle className="h-4 w-4" />
            <AlertDescription>
              <ul className="list-disc list-inside">
                {validationErrors.map((error, i) => (
                  <li key={i}>{error}</li>
                ))}
              </ul>
            </AlertDescription>
          </Alert>
        )}

        {/* Total Section */}
        <div className="flex justify-end">
          <div className="w-72 bg-primary text-primary-foreground rounded-lg p-4">
            <div className="flex justify-between text-lg font-bold">
              <span>TOTAL</span>
              <span>{currencySymbol}{total.toLocaleString()}</span>
            </div>
          </div>
        </div>
      </div>

      <Separator />

      {/* Bank Details - Read only for non-admins, uses settings as default */}
      <div className="space-y-4">
        <Label className="text-base font-semibold">Bank Details</Label>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="space-y-2">
            <Label>Beneficiary Name</Label>
            <Input 
              value={formData.bank_account_name} 
              onChange={(e) => setFormData(prev => ({ ...prev, bank_account_name: e.target.value }))} 
              placeholder="e.g., ABC Inc."
              disabled
              className="bg-muted"
            />
          </div>
          <div className="space-y-2">
            <Label>Account Number</Label>
            <Input 
              value={formData.bank_account_number} 
              onChange={(e) => setFormData(prev => ({ ...prev, bank_account_number: e.target.value }))} 
              placeholder="e.g., 100000000"
              disabled
              className="bg-muted"
            />
          </div>
          <div className="space-y-2">
            <Label>Routing Number</Label>
            <Input 
              value={formData.bank_routing_number} 
              onChange={(e) => setFormData(prev => ({ ...prev, bank_routing_number: e.target.value }))} 
              placeholder="e.g., 000000009"
              disabled
              className="bg-muted"
            />
          </div>
          <div className="space-y-2">
            <Label>Bank Name</Label>
            <Input 
              value={formData.bank_name} 
              onChange={(e) => setFormData(prev => ({ ...prev, bank_name: e.target.value }))} 
              placeholder="e.g., Financial Group Bank"
              disabled
              className="bg-muted"
            />
          </div>
          <div className="space-y-2">
            <Label>Bank Address</Label>
            <Input 
              value={formData.bank_address} 
              onChange={(e) => setFormData(prev => ({ ...prev, bank_address: e.target.value }))} 
              placeholder="e.g., 4501 23rd"
              disabled
              className="bg-muted"
            />
          </div>
          <div className="space-y-2">
            <Label>Status</Label>
            <Select value={formData.status} onValueChange={(v: 'draft' | 'sent' | 'paid' | 'overdue') => setFormData(prev => ({ ...prev, status: v }))}>
              <SelectTrigger><SelectValue /></SelectTrigger>
              <SelectContent>
                <SelectItem value="draft">Draft</SelectItem>
                <SelectItem value="sent">Sent</SelectItem>
                <SelectItem value="paid">Paid</SelectItem>
                <SelectItem value="overdue">Overdue</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </div>
      </div>

      <div className="space-y-2">
        <Label>Notes</Label>
        <Textarea 
          value={formData.notes || ''} 
          onChange={(e) => setFormData(prev => ({ ...prev, notes: e.target.value }))} 
          placeholder="Additional notes"
          rows={3}
        />
      </div>

      <div className="flex justify-end gap-3">
        <Button type="submit" disabled={isSubmitting || !formData.opportunity_name || lineItems.length === 0 || validationErrors.length > 0}>
          {isSubmitting && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
          {isEditing ? 'Update Invoice' : 'Create Invoice'}
        </Button>
      </div>
    </form>
  );
}
