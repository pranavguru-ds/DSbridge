import { useState, useCallback, useEffect } from 'react';
import { AppLayout } from '@/components/AppLayout';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Separator } from '@/components/ui/separator';
import { Badge } from '@/components/ui/badge';
import { FileSpreadsheet, Save, RefreshCw, History, GitCompare } from 'lucide-react';
import { useOpportunities, useUpdateOpportunity } from '@/hooks/useOpportunities';
import { useProposals, useCreateProposal, useLatestProposal, DbProposal } from '@/hooks/useProposals';
import { ProposalHeader } from '@/components/proposal/ProposalHeader';
import { ScopeSection } from '@/components/proposal/ScopeSection';
import { PricingConfigCard } from '@/components/proposal/PricingConfigCard';
import { PricingBreakdownTable } from '@/components/proposal/PricingBreakdownTable';
import { SummaryCards } from '@/components/proposal/SummaryCards';
import { EffortReferenceCard } from '@/components/proposal/EffortReferenceCard';
import { TechnologySummaryCard } from '@/components/proposal/TechnologySummaryCard';
import { useProposalCalculations } from '@/hooks/useProposalCalculations';
import {
  ScopeItem,
  PricingConfig,
  ConversionType,
  ComplexityEffort,
  DEFAULT_PRICING_CONFIG,
  DEFAULT_COMPLEXITY_DISTRIBUTION,
  ETL_COMPLEXITY_DISTRIBUTION,
  DEFAULT_EFFORT_CONFIG,
} from '@/types/proposal';
import { Skeleton } from '@/components/ui/skeleton';
import { toast } from '@/hooks/use-toast';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog';
import { ScrollArea } from '@/components/ui/scroll-area';
import { format } from 'date-fns';

function generateId() {
  return Math.random().toString(36).substring(2, 11);
}

function detectConversionType(scriptType: string): ConversionType {
  const lower = scriptType.toLowerCase();
  if (lower.includes('table')) return 'DB Tables';
  if (lower.includes('view')) return 'DB Views';
  if (lower.includes('script') || lower.includes('sp') || lower.includes('procedure')) return 'DB Scripts/SPs';
  if (lower.includes('job')) return 'ETL Jobs';
  if (lower.includes('workflow') || lower.includes('sequence')) return 'Workflow/Sequence';
  if (lower.includes('idmc')) return 'IDMC';
  return 'ETL Jobs';
}

// Comparison row component for version comparison
function ComparisonRow({ 
  label, 
  oldValue, 
  newValue, 
  isCurrency = false, 
  decimals = 0,
  highlight = false 
}: { 
  label: string; 
  oldValue: number; 
  newValue: number; 
  isCurrency?: boolean; 
  decimals?: number;
  highlight?: boolean;
}) {
  const formatValue = (val: number) => {
    if (isCurrency) {
      return `$${val.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
    }
    return val.toLocaleString(undefined, { minimumFractionDigits: decimals, maximumFractionDigits: decimals });
  };

  const diff = newValue - oldValue;
  const percentChange = oldValue !== 0 ? ((diff / oldValue) * 100) : 0;

  return (
    <div className={`grid grid-cols-3 gap-4 text-sm py-2 ${highlight ? 'font-semibold bg-muted/50 px-2 rounded' : ''}`}>
      <div>{label}</div>
      <div className="text-center">{formatValue(oldValue)}</div>
      <div className="text-center flex items-center justify-center gap-2">
        <span>{formatValue(newValue)}</span>
        {diff !== 0 && (
          <span className={`text-xs ${diff > 0 ? 'text-red-500' : 'text-green-500'}`}>
            ({diff > 0 ? '+' : ''}{percentChange.toFixed(1)}%)
          </span>
        )}
      </div>
    </div>
  );
}

const Proposal = () => {
  const { data: opportunities, isLoading: loadingOpportunities } = useOpportunities();
  const updateOpportunity = useUpdateOpportunity();
  const createProposal = useCreateProposal();
  
  // Filter opportunities at "Proposal/Price Quote" or "Proposal" stage
  const proposalOpportunities = opportunities?.filter(
    (opp) => opp.stage === 'Proposal/Price Quote' || opp.stage === 'Proposal'
  ) || [];

  const [selectedOpportunityId, setSelectedOpportunityId] = useState<string>('');
  const [partner, setPartner] = useState('');
  const [customer, setCustomer] = useState('');
  const [scope, setScope] = useState('Source DB/ETL to Target DB/ETL');
  const [scopeDate, setScopeDate] = useState(new Date().toISOString().split('T')[0]);
  const [projectMonths, setProjectMonths] = useState(6);
  const [pricingConfig, setPricingConfig] = useState<PricingConfig>(DEFAULT_PRICING_CONFIG);
  const [scopeItems, setScopeItems] = useState<ScopeItem[]>([]);
  const [showVersionHistory, setShowVersionHistory] = useState(false);
  const [compareVersion, setCompareVersion] = useState<DbProposal | null>(null);

  // Fetch proposals for selected opportunity
  const { data: proposals } = useProposals(selectedOpportunityId);
  const { data: latestProposal } = useLatestProposal(selectedOpportunityId);

  // Calculate pricing based on scope items
  const calculations = useProposalCalculations(scopeItems, pricingConfig, projectMonths);

  // Save full proposal to database
  const handleSaveFullProposal = useCallback(() => {
    if (!selectedOpportunityId) {
      toast({
        title: 'No Opportunity Selected',
        description: 'Please select an opportunity first',
        variant: 'destructive',
      });
      return;
    }

    createProposal.mutate({
      opportunity_id: selectedOpportunityId,
      partner,
      customer,
      scope,
      scope_date: scopeDate,
      project_months: projectMonths,
      scope_items: scopeItems,
      pricing_config: pricingConfig,
      total_object_count: calculations.totalObjectCount,
      total_manual_effort_hours: calculations.totalManualEffortHours,
      person_months: calculations.personMonths,
      person_days: calculations.personDays,
      avg_per_object_effort: calculations.avgPerObjectEffort,
      fte_required: calculations.fteRequired,
      total_license_cost: calculations.totalLicenseCost,
      total_professional_service_cost: calculations.totalProfessionalServiceCost,
      grand_total: calculations.grandTotal,
      total_per_object_cost: calculations.totalPerObjectCost,
      technology_summaries: calculations.technologySummaries,
    });

    // Also update the opportunity amount
    const opportunity = opportunities?.find((o) => o.id === selectedOpportunityId);
    if (opportunity) {
      updateOpportunity.mutate({
        id: selectedOpportunityId,
        deal_name: opportunity.deal_name,
        partner: opportunity.partner,
        deal_type: opportunity.deal_type,
        product_type: opportunity.product_type,
        platform: opportunity.platform,
        contact_name: opportunity.contact_name,
        stage: opportunity.stage,
        amount: calculations.grandTotal,
      });
    }
  }, [selectedOpportunityId, partner, customer, scope, scopeDate, projectMonths, scopeItems, pricingConfig, calculations, createProposal, opportunities, updateOpportunity]);

  // Load a specific proposal version
  const loadProposalVersion = useCallback((proposal: DbProposal) => {
    setPartner(proposal.partner);
    setCustomer(proposal.customer);
    setScope(proposal.scope || 'Source DB/ETL to Target DB/ETL');
    setScopeDate(proposal.scope_date);
    setProjectMonths(proposal.project_months);
    setScopeItems(proposal.scope_items as unknown as ScopeItem[]);
    setPricingConfig(proposal.pricing_config as unknown as PricingConfig);
    setShowVersionHistory(false);
    toast({
      title: 'Version Loaded',
      description: `Loaded version ${proposal.version_number}`,
    });
  }, []);

  // Load opportunity data
  const handleOpportunitySelect = useCallback((opportunityId: string) => {
    setSelectedOpportunityId(opportunityId);
    const opportunity = opportunities?.find((o) => o.id === opportunityId);
    
    if (opportunity) {
      setPartner(opportunity.partner);
      setCustomer(opportunity.deal_name);
      
      // Build scope description
      const scopeDesc = [
        opportunity.source_db_tech,
        opportunity.source_etl_tech,
        'to',
        opportunity.target_db_tech,
        opportunity.target_etl_tech,
      ].filter(Boolean).join(' ');
      setScope(scopeDesc || 'Source DB/ETL to Target DB/ETL');

      // Build scope items from opportunity scripts
      const newScopeItems: ScopeItem[] = [];

      // Parse source DB scripts
      if (opportunity.source_db_scripts && Array.isArray(opportunity.source_db_scripts)) {
        (opportunity.source_db_scripts as any[]).forEach((script: any) => {
          if (script.count > 0) {
            const conversionType = detectConversionType(script.type);
            newScopeItems.push({
              id: generateId(),
              source: `Source ${script.type}`,
              target: `Target ${script.type}`,
              count: script.count,
              conversionType,
              effortOverride: { ...DEFAULT_EFFORT_CONFIG[conversionType] },
              ...DEFAULT_COMPLEXITY_DISTRIBUTION,
            });
          }
        });
      }

      // Parse source ETL scripts
      if (opportunity.source_etl_scripts && Array.isArray(opportunity.source_etl_scripts)) {
        (opportunity.source_etl_scripts as any[]).forEach((script: any) => {
          if (script.count > 0) {
            const conversionType = detectConversionType(script.type);
            newScopeItems.push({
              id: generateId(),
              source: `Source ${script.type}`,
              target: `Target ${script.type}`,
              count: script.count,
              conversionType,
              effortOverride: { ...DEFAULT_EFFORT_CONFIG[conversionType] },
              ...ETL_COMPLEXITY_DISTRIBUTION,
            });
          }
        });
      }

      // Parse target DB scripts (if different from source)
      if (opportunity.target_db_scripts && Array.isArray(opportunity.target_db_scripts)) {
        (opportunity.target_db_scripts as any[]).forEach((script: any) => {
          if (script.count > 0) {
            // Check if already added from source
            const exists = newScopeItems.some(
              (item) => item.target === `Target ${script.type}`
            );
            if (!exists) {
              const conversionType = detectConversionType(script.type);
              newScopeItems.push({
                id: generateId(),
                source: `Source ${script.type}`,
                target: `Target ${script.type}`,
                count: script.count,
                conversionType,
                effortOverride: { ...DEFAULT_EFFORT_CONFIG[conversionType] },
                ...DEFAULT_COMPLEXITY_DISTRIBUTION,
              });
            }
          }
        });
      }

      setScopeItems(newScopeItems);
      toast({
        title: 'Opportunity Loaded',
        description: `Loaded data from "${opportunity.deal_name}"`,
      });
    }
  }, [opportunities]);

  const handleAddScopeItem = () => {
    const conversionType: ConversionType = 'DB Tables';
    setScopeItems([
      ...scopeItems,
      {
        id: generateId(),
        source: '',
        target: '',
        count: 0,
        conversionType,
        effortOverride: { ...DEFAULT_EFFORT_CONFIG[conversionType] },
        simplePercent: 40,
        mediumPercent: 30,
        complexPercent: 15,
        veryComplexPercent: 15,
      },
    ]);
  };

  const handleUpdateScopeItem = (id: string, field: keyof ScopeItem, value: string | number | ComplexityEffort | ConversionType) => {
    setScopeItems(
      scopeItems.map((item) => {
        if (item.id !== id) return item;
        
        // When conversion type changes, reset effort to defaults
        if (field === 'conversionType') {
          return {
            ...item,
            conversionType: value as ConversionType,
            effortOverride: { ...DEFAULT_EFFORT_CONFIG[value as ConversionType] },
          };
        }
        
        return { ...item, [field]: value };
      })
    );
  };

  const handleRemoveScopeItem = (id: string) => {
    setScopeItems(scopeItems.filter((item) => item.id !== id));
  };

  const handleReset = () => {
    setSelectedOpportunityId('');
    setPartner('');
    setCustomer('');
    setScope('Source DB/ETL to Target DB/ETL');
    setScopeDate(new Date().toISOString().split('T')[0]);
    setScopeItems([]);
    setPricingConfig(DEFAULT_PRICING_CONFIG);
    setProjectMonths(6);
    toast({
      title: 'Reset',
      description: 'Proposal form has been reset',
    });
  };

  return (
    <AppLayout title="Proposal Generator" description="Generate detailed proposals with effort estimation and pricing">
      <div className="p-6 space-y-6">
        {/* Opportunity Selection */}
        <Card className="animate-fade-in">
          <CardHeader className="pb-4">
            <div className="flex items-center justify-between">
              <CardTitle className="text-lg font-semibold flex items-center gap-2">
                <FileSpreadsheet className="h-5 w-5 text-primary" />
                Select Opportunity
                {latestProposal && (
                  <Badge variant="outline" className="ml-2">
                    v{latestProposal.version_number}
                  </Badge>
                )}
              </CardTitle>
              <div className="flex gap-2">
                {proposals && proposals.length > 0 && (
                  <Dialog open={showVersionHistory} onOpenChange={setShowVersionHistory}>
                    <DialogTrigger asChild>
                      <Button variant="outline" className="gap-2">
                        <History className="h-4 w-4" />
                        Version History ({proposals.length})
                      </Button>
                    </DialogTrigger>
                    <DialogContent className="max-w-2xl">
                      <DialogHeader>
                        <DialogTitle>Proposal Version History</DialogTitle>
                        <DialogDescription>
                          View and load previous versions of this proposal
                        </DialogDescription>
                      </DialogHeader>
                      <ScrollArea className="max-h-[400px]">
                        <div className="space-y-2">
                          {proposals.map((proposal) => (
                            <Card key={proposal.id} className={proposal.is_latest ? 'border-primary' : ''}>
                              <CardContent className="p-4">
                                <div className="flex items-center justify-between">
                                  <div>
                                    <div className="flex items-center gap-2">
                                      <span className="font-medium">Version {proposal.version_number}</span>
                                      {proposal.is_latest && (
                                        <Badge variant="default" className="text-xs">Latest</Badge>
                                      )}
                                    </div>
                                    <p className="text-sm text-muted-foreground">
                                      Created: {format(new Date(proposal.created_at), 'MMM d, yyyy h:mm a')}
                                    </p>
                                    <p className="text-sm">
                                      Grand Total: ${proposal.grand_total.toLocaleString()}
                                    </p>
                                  </div>
                                  <div className="flex gap-2">
                                    <Button
                                      variant="outline"
                                      size="sm"
                                      onClick={() => setCompareVersion(proposal)}
                                    >
                                      <GitCompare className="h-4 w-4 mr-1" />
                                      Compare
                                    </Button>
                                    <Button
                                      variant="secondary"
                                      size="sm"
                                      onClick={() => loadProposalVersion(proposal)}
                                    >
                                      Load
                                    </Button>
                                  </div>
                                </div>
                              </CardContent>
                            </Card>
                          ))}
                        </div>
                      </ScrollArea>
                    </DialogContent>
                  </Dialog>
                )}
                <Button variant="outline" onClick={handleReset} className="gap-2">
                  <RefreshCw className="h-4 w-4" />
                  Reset
                </Button>
                <Button 
                  className="gap-2" 
                  onClick={handleSaveFullProposal}
                  disabled={!selectedOpportunityId || scopeItems.length === 0 || createProposal.isPending}
                >
                  <Save className="h-4 w-4" />
                  {createProposal.isPending ? 'Saving...' : 'Save Proposal'}
                </Button>
              </div>
            </div>
          </CardHeader>
          <CardContent>
            {loadingOpportunities ? (
              <Skeleton className="h-10 w-full" />
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label>Opportunity (Proposal Stage)</Label>
                  <Select value={selectedOpportunityId} onValueChange={handleOpportunitySelect}>
                    <SelectTrigger>
                      <SelectValue placeholder="Select an opportunity..." />
                    </SelectTrigger>
                    <SelectContent>
                      {proposalOpportunities.length === 0 ? (
                        <SelectItem value="_none" disabled>
                          No opportunities in Proposal stage
                        </SelectItem>
                      ) : (
                        proposalOpportunities.map((opp) => (
                          <SelectItem key={opp.id} value={opp.id}>
                            {opp.deal_name} - {opp.partner}
                          </SelectItem>
                        ))
                      )}
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-2">
                  <Label htmlFor="projectMonths">Project Duration (Months)</Label>
                  <Input
                    id="projectMonths"
                    type="number"
                    value={projectMonths}
                    onChange={(e) => setProjectMonths(parseInt(e.target.value) || 1)}
                    min={1}
                    max={24}
                  />
                </div>
              </div>
            )}
          </CardContent>
        </Card>

        {/* Proposal Header */}
        <ProposalHeader
          partner={partner}
          customer={customer}
          scope={scope}
          scopeDate={scopeDate}
          onPartnerChange={setPartner}
          onCustomerChange={setCustomer}
          onScopeChange={setScope}
          onScopeDateChange={setScopeDate}
        />

        {/* Scope Section */}
        <ScopeSection
          scopeItems={scopeItems}
          onAddItem={handleAddScopeItem}
          onUpdateItem={handleUpdateScopeItem}
          onRemoveItem={handleRemoveScopeItem}
        />

        {scopeItems.length > 0 && (
          <>
            <Separator />

            {/* Pricing Configuration */}
            <PricingConfigCard
              config={pricingConfig}
              onConfigChange={setPricingConfig}
            />

            {/* Summary Cards */}
            <SummaryCards
              totalObjectCount={calculations.totalObjectCount}
              totalManualEffortHours={calculations.totalManualEffortHours}
              personMonths={calculations.personMonths}
              personDays={calculations.personDays}
              avgPerObjectEffort={calculations.avgPerObjectEffort}
              fteRequired={calculations.fteRequired}
              projectMonths={projectMonths}
              grandTotal={calculations.grandTotal}
              totalLicenseCost={calculations.totalLicenseCost}
              totalProfessionalServiceCost={calculations.totalProfessionalServiceCost}
              totalPerObjectCost={calculations.totalPerObjectCost}
            />

            {/* Technology-wise Summary */}
            <TechnologySummaryCard 
              summaries={calculations.technologySummaries}
            />

            {/* Pricing Breakdown Table */}
            <PricingBreakdownTable
              lines={calculations.lines}
              totalLicenseCost={calculations.totalLicenseCost}
              totalProfessionalServiceCost={calculations.totalProfessionalServiceCost}
              grandTotal={calculations.grandTotal}
            />
          </>
        )}

        {/* Effort Reference */}
        <EffortReferenceCard />

        {/* Version Comparison Dialog */}
        <Dialog open={!!compareVersion} onOpenChange={(open) => !open && setCompareVersion(null)}>
          <DialogContent className="max-w-4xl max-h-[80vh] overflow-y-auto">
            <DialogHeader>
              <DialogTitle>Compare with Version {compareVersion?.version_number}</DialogTitle>
              <DialogDescription>
                Comparing current values with saved version
              </DialogDescription>
            </DialogHeader>
            {compareVersion && (
              <div className="space-y-4">
                <div className="grid grid-cols-3 gap-4 text-sm">
                  <div className="font-medium">Metric</div>
                  <div className="font-medium text-center">Version {compareVersion.version_number}</div>
                  <div className="font-medium text-center">Current</div>
                </div>
                <Separator />
                <ComparisonRow
                  label="Total Objects"
                  oldValue={compareVersion.total_object_count}
                  newValue={calculations.totalObjectCount}
                />
                <ComparisonRow
                  label="Total Effort Hours"
                  oldValue={compareVersion.total_manual_effort_hours}
                  newValue={calculations.totalManualEffortHours}
                  decimals={2}
                />
                <ComparisonRow
                  label="Person Months"
                  oldValue={compareVersion.person_months}
                  newValue={calculations.personMonths}
                  decimals={2}
                />
                <ComparisonRow
                  label="FTE Required"
                  oldValue={compareVersion.fte_required}
                  newValue={calculations.fteRequired}
                  decimals={2}
                />
                <Separator />
                <ComparisonRow
                  label="License Cost"
                  oldValue={compareVersion.total_license_cost}
                  newValue={calculations.totalLicenseCost}
                  isCurrency
                />
                <ComparisonRow
                  label="Professional Service Cost"
                  oldValue={compareVersion.total_professional_service_cost}
                  newValue={calculations.totalProfessionalServiceCost}
                  isCurrency
                />
                <ComparisonRow
                  label="Grand Total"
                  oldValue={compareVersion.grand_total}
                  newValue={calculations.grandTotal}
                  isCurrency
                  highlight
                />
              </div>
            )}
          </DialogContent>
        </Dialog>
      </div>
    </AppLayout>
  );
};

export default Proposal;
