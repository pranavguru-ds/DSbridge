import { useState, useEffect, useMemo } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Calendar } from '@/components/ui/calendar';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { DealType, ProductType, Platform, Stage, Opportunity, ScriptEntry, DB_SCRIPT_TYPES, ETL_SCRIPT_TYPES, DbScriptType } from '@/types/opportunity';
import { toast } from 'sonner';
import { format, parseISO } from 'date-fns';
import { CalendarIcon, Loader2 } from 'lucide-react';
import { cn } from '@/lib/utils';
import { ScriptTypeSelector } from './ScriptTypeSelector';
import { SearchableSelect } from './SearchableSelect';
import { useDropdownOptions } from '@/hooks/useDropdownOptions';
import { useUpdateOpportunity, CurrencyType } from '@/hooks/useOpportunities';
import { useScriptTypes } from '@/hooks/useScriptTypes';
import { CustomFieldsSection } from './CustomFieldsSection';

interface EditOpportunityFormProps {
  open: boolean;
  onClose: () => void;
  opportunity: Opportunity | null;
  onUpdateOpportunity: (opportunity: Opportunity, previousStage: Stage) => void;
}

const CURRENCIES: { value: CurrencyType; label: string }[] = [
  { value: 'USD', label: 'USD ($)' },
  { value: 'EUR', label: 'EUR (€)' },
  { value: 'GBP', label: 'GBP (£)' },
  { value: 'INR', label: 'INR (₹)' },
  { value: 'AUD', label: 'AUD (A$)' },
  { value: 'CAD', label: 'CAD (C$)' },
  { value: 'JPY', label: 'JPY (¥)' },
  { value: 'CNY', label: 'CNY (¥)' },
];

export const EditOpportunityForm = ({ open, onClose, opportunity, onUpdateOpportunity }: EditOpportunityFormProps) => {
  const updateOpportunity = useUpdateOpportunity();
  
  const [formData, setFormData] = useState({
    dealName: '',
    partner: '',
    partnerRelationsEmail: '',
    contactPerson: '',
    product: '',
    platform: '',
    stage: 'Qualification',
    dealType: 'Active',
    amount: '',
    currencyType: 'USD' as CurrencyType,
    openingDate: undefined as Date | undefined,
    closingDate: undefined as Date | undefined,
    sourceDbTech: '',
    targetDbTech: '',
    sourceEtlTech: '',
    targetEtlTech: '',
    notes: '',
  });

  const [sourceDbScripts, setSourceDbScripts] = useState<ScriptEntry[]>([]);
  const [targetDbScripts, setTargetDbScripts] = useState<ScriptEntry[]>([]);
  const [sourceEtlScripts, setSourceEtlScripts] = useState<ScriptEntry[]>([]);
  const [targetEtlScripts, setTargetEtlScripts] = useState<ScriptEntry[]>([]);
  const [customFieldsData, setCustomFieldsData] = useState<Record<string, any>>({});

  const [previousStage, setPreviousStage] = useState<Stage>('Qualification');

  // Fetch dropdown options from database
  const { data: partnerOptions, isLoading: loadingPartners } = useDropdownOptions('partner');
  const { data: productOptions, isLoading: loadingProducts } = useDropdownOptions('product_type');
  const { data: platformOptions, isLoading: loadingPlatforms } = useDropdownOptions('platform');
  const { data: sourceDbOptions, isLoading: loadingSourceDb } = useDropdownOptions('source_db_tech');
  const { data: targetDbOptions, isLoading: loadingTargetDb } = useDropdownOptions('target_db_tech');
  const { data: sourceEtlOptions, isLoading: loadingSourceEtl } = useDropdownOptions('source_etl_tech');
  const { data: targetEtlOptions, isLoading: loadingTargetEtl } = useDropdownOptions('target_etl_tech');
  const { data: stageOptions, isLoading: loadingStages } = useDropdownOptions('stage');
  const { data: dealTypeOptions, isLoading: loadingDealTypes } = useDropdownOptions('deal_type');
  
  // Fetch script types from database
  const { data: sourceDbScriptTypes } = useScriptTypes(formData.sourceDbTech || undefined);

  const isLoadingOptions = loadingPartners || loadingProducts || loadingPlatforms || 
    loadingSourceDb || loadingTargetDb || loadingSourceEtl || loadingTargetEtl || 
    loadingStages || loadingDealTypes;
    
  // Get available script types for the selected source DB tech
  const availableSourceDbScriptTypes = useMemo(() => {
    return sourceDbScriptTypes?.map(st => st.script_type as DbScriptType) || DB_SCRIPT_TYPES;
  }, [sourceDbScriptTypes]);

  const totalScriptCount = useMemo(() => {
    return [
      ...sourceDbScripts,
      ...targetDbScripts,
      ...sourceEtlScripts,
      ...targetEtlScripts
    ].reduce((sum, s) => sum + s.count, 0);
  }, [sourceDbScripts, targetDbScripts, sourceEtlScripts, targetEtlScripts]);

  // Helper to get options with current value included (for data safety)
  const getOptionsWithCurrentValue = (options: any[] | undefined, currentValue: string) => {
    const baseOptions = options?.map(opt => ({ value: opt.label, label: opt.label })) || [];
    if (currentValue && !baseOptions.some(opt => opt.value === currentValue)) {
      return [{ value: currentValue, label: `${currentValue} (legacy)` }, ...baseOptions];
    }
    return baseOptions;
  };

  useEffect(() => {
    if (opportunity) {
      setFormData({
        dealName: opportunity.dealName,
        partner: opportunity.partner,
        partnerRelationsEmail: opportunity.partnerRelationsEmail || '',
        contactPerson: opportunity.contactName,
        product: opportunity.productType,
        platform: opportunity.platform,
        stage: opportunity.stage,
        dealType: opportunity.dealType,
        amount: opportunity.amount?.toString() || '',
        currencyType: 'USD',
        openingDate: opportunity.openingDate ? parseISO(opportunity.openingDate) : undefined,
        closingDate: opportunity.closingDate ? parseISO(opportunity.closingDate) : undefined,
        sourceDbTech: opportunity.sourceDbTech || '',
        targetDbTech: opportunity.targetDbTech || '',
        sourceEtlTech: opportunity.sourceEtlTech || '',
        targetEtlTech: opportunity.targetEtlTech || '',
        notes: opportunity.comments || '',
      });
      setSourceDbScripts(opportunity.sourceDbScripts || []);
      setTargetDbScripts(opportunity.targetDbScripts || []);
      setSourceEtlScripts(opportunity.sourceEtlScripts || []);
      setTargetEtlScripts(opportunity.targetEtlScripts || []);
      setCustomFieldsData(opportunity.customFieldsData || {});
      setPreviousStage(opportunity.stage);
    }
  }, [opportunity]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!opportunity) return;

    if (!formData.dealName || !formData.partner || !formData.contactPerson || !formData.product || !formData.platform) {
      toast.error('Please fill in all required fields');
      return;
    }

    try {
      await updateOpportunity.mutateAsync({
        id: String(opportunity.id),
        deal_name: formData.dealName,
        partner: formData.partner,
        partner_relations_email: formData.partnerRelationsEmail || undefined,
        deal_type: formData.dealType,
        product_type: formData.product,
        source_db_tech: formData.sourceDbTech || undefined,
        source_db_scripts: sourceDbScripts.length > 0 ? JSON.parse(JSON.stringify(sourceDbScripts)) : [],
        source_etl_tech: formData.sourceEtlTech || undefined,
        source_etl_scripts: sourceEtlScripts.length > 0 ? JSON.parse(JSON.stringify(sourceEtlScripts)) : [],
        target_db_tech: formData.targetDbTech || undefined,
        target_db_scripts: targetDbScripts.length > 0 ? JSON.parse(JSON.stringify(targetDbScripts)) : [],
        target_etl_tech: formData.targetEtlTech || undefined,
        target_etl_scripts: targetEtlScripts.length > 0 ? JSON.parse(JSON.stringify(targetEtlScripts)) : [],
        total_script_count: totalScriptCount > 0 ? totalScriptCount : undefined,
        platform: formData.platform,
        contact_name: formData.contactPerson,
        amount: formData.amount ? parseFloat(formData.amount) : undefined,
        currency_type: formData.currencyType,
        opening_date: formData.openingDate ? format(formData.openingDate, 'yyyy-MM-dd') : opportunity.openingDate,
        closing_date: formData.closingDate ? format(formData.closingDate, 'yyyy-MM-dd') : undefined,
        stage: formData.stage,
        comments: formData.notes || undefined,
        custom_fields_data: customFieldsData,
      });

      onUpdateOpportunity(opportunity, previousStage);
      onClose();
    } catch (error) {
      // Error handled in hook
    }
  };

  if (!opportunity) return null;

  return (
    <Dialog open={open} onOpenChange={onClose}>
      <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="text-2xl">Edit Opportunity</DialogTitle>
          <DialogDescription>
            Update the details for this opportunity.
          </DialogDescription>
        </DialogHeader>

        {isLoadingOptions ? (
          <div className="flex items-center justify-center py-12">
            <Loader2 className="h-8 w-8 animate-spin text-primary" />
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-6 mt-4">
            {/* Deal Information */}
            <div className="space-y-4">
              <h3 className="text-lg font-semibold">Deal Information</h3>
              
              <div className="grid gap-4 md:grid-cols-2">
                <div className="space-y-2">
                  <Label htmlFor="edit-dealName">Deal Name *</Label>
                  <Input
                    id="edit-dealName"
                    value={formData.dealName}
                    onChange={(e) => setFormData({ ...formData, dealName: e.target.value })}
                    placeholder="Acme Migration Project"
                    required
                  />
                </div>

                <div className="space-y-2">
                  <Label>Partner *</Label>
                  <SearchableSelect
                    options={getOptionsWithCurrentValue(partnerOptions, formData.partner)}
                    value={formData.partner}
                    onValueChange={(value) => setFormData({ ...formData, partner: value })}
                    placeholder="Select partner..."
                    searchPlaceholder="Search partners..."
                  />
                </div>
              </div>

              <div className="grid gap-4 md:grid-cols-2">
                <div className="space-y-2">
                  <Label htmlFor="edit-contactPerson">Contact Name *</Label>
                  <Input
                    id="edit-contactPerson"
                    value={formData.contactPerson}
                    onChange={(e) => setFormData({ ...formData, contactPerson: e.target.value })}
                    placeholder="John Doe"
                    required
                  />
                </div>

                <div className="space-y-2">
                  <Label htmlFor="edit-partnerRelationsEmail">Partner Relations Email</Label>
                  <Input
                    id="edit-partnerRelationsEmail"
                    type="email"
                    value={formData.partnerRelationsEmail}
                    onChange={(e) => setFormData({ ...formData, partnerRelationsEmail: e.target.value })}
                    placeholder="partner@dspartner.com"
                  />
                </div>
              </div>

              <div className="grid gap-4 md:grid-cols-2">
                <div className="space-y-2">
                  <Label>Opening Date</Label>
                  <Popover>
                    <PopoverTrigger asChild>
                      <Button
                        variant="outline"
                        className={cn(
                          "w-full justify-start text-left font-normal",
                          !formData.openingDate && "text-muted-foreground"
                        )}
                      >
                        <CalendarIcon className="mr-2 h-4 w-4" />
                        {formData.openingDate ? format(formData.openingDate, "PPP") : <span>Pick a date</span>}
                      </Button>
                    </PopoverTrigger>
                    <PopoverContent className="w-auto p-0" align="start">
                      <Calendar
                        mode="single"
                        selected={formData.openingDate}
                        onSelect={(date) => setFormData({ ...formData, openingDate: date })}
                        initialFocus
                        className="pointer-events-auto"
                      />
                    </PopoverContent>
                  </Popover>
                </div>

                <div className="space-y-2">
                  <Label>Closing Date</Label>
                  <Popover>
                    <PopoverTrigger asChild>
                      <Button
                        variant="outline"
                        className={cn(
                          "w-full justify-start text-left font-normal",
                          !formData.closingDate && "text-muted-foreground"
                        )}
                      >
                        <CalendarIcon className="mr-2 h-4 w-4" />
                        {formData.closingDate ? format(formData.closingDate, "PPP") : <span>Pick a date</span>}
                      </Button>
                    </PopoverTrigger>
                    <PopoverContent className="w-auto p-0" align="start">
                      <Calendar
                        mode="single"
                        selected={formData.closingDate}
                        onSelect={(date) => setFormData({ ...formData, closingDate: date })}
                        initialFocus
                        className="pointer-events-auto"
                      />
                    </PopoverContent>
                  </Popover>
                </div>
              </div>
            </div>

            {/* Product & Platform */}
            <div className="space-y-4">
              <h3 className="text-lg font-semibold">Product & Platform</h3>
              
              <div className="grid gap-4 md:grid-cols-2">
                <div className="space-y-2">
                  <Label>Product Type *</Label>
                  <SearchableSelect
                    options={getOptionsWithCurrentValue(productOptions, formData.product)}
                    value={formData.product}
                    onValueChange={(value) => setFormData({ ...formData, product: value })}
                    placeholder="Select product..."
                    searchPlaceholder="Search products..."
                  />
                </div>

                <div className="space-y-2">
                  <Label>Platform *</Label>
                  <SearchableSelect
                    options={getOptionsWithCurrentValue(platformOptions, formData.platform)}
                    value={formData.platform}
                    onValueChange={(value) => setFormData({ ...formData, platform: value })}
                    placeholder="Select platform..."
                    searchPlaceholder="Search platforms..."
                  />
                </div>
              </div>
            </div>

            {/* Source DB Section */}
            <div className="space-y-4">
              <h3 className="text-lg font-semibold">Source DB</h3>
              
              <div className="space-y-2">
                <Label>Source DB Technology</Label>
                <SearchableSelect
                  options={getOptionsWithCurrentValue(sourceDbOptions, formData.sourceDbTech)}
                  value={formData.sourceDbTech}
                  onValueChange={(value) => {
                    setFormData({ ...formData, sourceDbTech: value });
                    // Clear existing scripts when technology changes
                    setSourceDbScripts([]);
                  }}
                  placeholder="Select technology..."
                  searchPlaceholder="Search technologies..."
                />
              </div>

              {formData.sourceDbTech && (
                <ScriptTypeSelector
                  label="Source DB Script Types"
                  scripts={sourceDbScripts}
                  onChange={setSourceDbScripts}
                  scriptTypes={availableSourceDbScriptTypes}
                  idPrefix="edit-source-db"
                />
              )}
            </div>

            {/* Target DB Section */}
            <div className="space-y-4">
              <h3 className="text-lg font-semibold">Target DB</h3>
              
              <div className="space-y-2">
                <Label>Target DB Technology</Label>
                <SearchableSelect
                  options={getOptionsWithCurrentValue(targetDbOptions, formData.targetDbTech)}
                  value={formData.targetDbTech}
                  onValueChange={(value) => setFormData({ ...formData, targetDbTech: value })}
                  placeholder="Select technology..."
                  searchPlaceholder="Search technologies..."
                />
              </div>

              <ScriptTypeSelector
                label="Target DB Script Types"
                scripts={targetDbScripts}
                onChange={setTargetDbScripts}
                scriptTypes={DB_SCRIPT_TYPES}
                idPrefix="edit-target-db"
              />
            </div>

            {/* Source ETL Section */}
            <div className="space-y-4">
              <h3 className="text-lg font-semibold">Source ETL</h3>
              
              <div className="space-y-2">
                <Label>Source ETL Technology</Label>
                <SearchableSelect
                  options={getOptionsWithCurrentValue(sourceEtlOptions, formData.sourceEtlTech)}
                  value={formData.sourceEtlTech}
                  onValueChange={(value) => setFormData({ ...formData, sourceEtlTech: value })}
                  placeholder="Select technology..."
                  searchPlaceholder="Search technologies..."
                />
              </div>

              <ScriptTypeSelector
                label="Source ETL Script Types"
                scripts={sourceEtlScripts}
                onChange={setSourceEtlScripts}
                scriptTypes={ETL_SCRIPT_TYPES}
                idPrefix="edit-source-etl"
              />
            </div>

            {/* Target ETL Section */}
            <div className="space-y-4">
              <h3 className="text-lg font-semibold">Target ETL</h3>
              
              <div className="space-y-2">
                <Label>Target ETL Technology</Label>
                <SearchableSelect
                  options={getOptionsWithCurrentValue(targetEtlOptions, formData.targetEtlTech)}
                  value={formData.targetEtlTech}
                  onValueChange={(value) => setFormData({ ...formData, targetEtlTech: value })}
                  placeholder="Select technology..."
                  searchPlaceholder="Search technologies..."
                />
              </div>

              <ScriptTypeSelector
                label="Target ETL Script Types"
                scripts={targetEtlScripts}
                onChange={setTargetEtlScripts}
                scriptTypes={ETL_SCRIPT_TYPES}
                idPrefix="edit-target-etl"
              />
            </div>

            {/* Total Script Count */}
            {totalScriptCount > 0 && (
              <div className="rounded-lg border bg-muted/50 p-4">
                <div className="flex items-center justify-between">
                  <span className="text-lg font-semibold">Total Script Count</span>
                  <span className="text-2xl font-bold text-primary">{totalScriptCount}</span>
                </div>
              </div>
            )}

            {/* Stage & Deal Type */}
            <div className="space-y-4">
              <h3 className="text-lg font-semibold">Stage & Deal Type</h3>
              
              <div className="grid gap-4 md:grid-cols-2">
                <div className="space-y-2">
                  <Label>Stage</Label>
                  <SearchableSelect
                    options={getOptionsWithCurrentValue(stageOptions, formData.stage)}
                    value={formData.stage}
                    onValueChange={(value) => setFormData({ ...formData, stage: value })}
                    placeholder="Select stage..."
                    searchPlaceholder="Search stages..."
                  />
                </div>

                <div className="space-y-2">
                  <Label>Deal Type</Label>
                  <SearchableSelect
                    options={getOptionsWithCurrentValue(dealTypeOptions, formData.dealType)}
                    value={formData.dealType}
                    onValueChange={(value) => setFormData({ ...formData, dealType: value })}
                    placeholder="Select deal type..."
                    searchPlaceholder="Search deal types..."
                  />
                </div>
              </div>
            </div>

            {/* Amount */}
            <div className="space-y-4">
              <h3 className="text-lg font-semibold">Value</h3>
              
              <div className="grid gap-4 md:grid-cols-2">
                <div className="space-y-2">
                  <Label htmlFor="edit-amount">Amount</Label>
                  <Input
                    id="edit-amount"
                    type="number"
                    value={formData.amount}
                    onChange={(e) => setFormData({ ...formData, amount: e.target.value })}
                    placeholder="100000"
                    min="0"
                    step="0.01"
                  />
                </div>

                <div className="space-y-2">
                  <Label>Currency</Label>
                  <Select 
                    value={formData.currencyType} 
                    onValueChange={(value: CurrencyType) => setFormData({ ...formData, currencyType: value })}
                  >
                    <SelectTrigger>
                      <SelectValue placeholder="Select currency" />
                    </SelectTrigger>
                    <SelectContent>
                      {CURRENCIES.map(c => (
                        <SelectItem key={c.value} value={c.value}>{c.label}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              </div>
            </div>

            {/* Custom Fields */}
            <CustomFieldsSection values={customFieldsData} onChange={setCustomFieldsData} />

            {/* Notes */}
            <div className="space-y-2">
              <Label htmlFor="edit-notes">Notes</Label>
              <Textarea
                id="edit-notes"
                value={formData.notes}
                onChange={(e) => setFormData({ ...formData, notes: e.target.value })}
                placeholder="Additional notes about this opportunity..."
                rows={3}
              />
            </div>

            {/* Submit */}
            <div className="flex justify-end gap-3">
              <Button type="button" variant="outline" onClick={onClose}>
                Cancel
              </Button>
              <Button type="submit" disabled={updateOpportunity.isPending}>
                {updateOpportunity.isPending && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                Update Opportunity
              </Button>
            </div>
          </form>
        )}
      </DialogContent>
    </Dialog>
  );
};
