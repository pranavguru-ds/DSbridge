import { useState, useMemo, useCallback } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Badge } from '@/components/ui/badge';
import { ChartContainer, ChartTooltip, ChartTooltipContent } from '@/components/ui/chart';
import { PieChart, Pie, Cell } from 'recharts';
import { 
  FileText, 
  Building2, 
  Users, 
  ArrowRight, 
  Database, 
  Layers, 
  Save, 
  Download, 
  ChevronRight,
  AlertCircle,
  CheckCircle2,
  TrendingUp
} from 'lucide-react';
import { useOpportunities, DbOpportunity } from '@/hooks/useOpportunities';
import { toast } from '@/hooks/use-toast';

interface TechnologyRow {
  id: string;
  sourceType: 'DB' | 'ETL';
  sourceTech: string;
  targetTech: string;
  totalObjects: number;
  simple: number;
  medium: number;
  complex: number;
  veryComplex: number;
}

interface ComplexityTotals {
  simple: number;
  medium: number;
  complex: number;
  veryComplex: number;
  total: number;
}

// Updated default percentages: 20:30:30:20
const COMPLEXITY_PRESETS = {
  simple: 20,
  medium: 30,
  complex: 30,
  veryComplex: 20,
};

const COMPLEXITY_COLORS = {
  simple: 'hsl(142, 76%, 36%)',
  medium: 'hsl(48, 96%, 53%)',
  complex: 'hsl(25, 95%, 53%)',
  veryComplex: 'hsl(0, 84%, 60%)',
};

export function ObjectSummary() {
  const { data: opportunities, isLoading } = useOpportunities();
  const [selectedOpportunityId, setSelectedOpportunityId] = useState<string>('');
  const [technologyRows, setTechnologyRows] = useState<TechnologyRow[]>([]);
  const [validationErrors, setValidationErrors] = useState<Record<string, string>>({});

  // Filter opportunities with Stage = "Proposal/Price Quote"
  const proposalOpportunities = useMemo(() => {
    return opportunities?.filter(opp => 
      opp.stage === 'Proposal/Price Quote' || opp.stage === 'Proposal'
    ) || [];
  }, [opportunities]);

  // Get selected opportunity details
  const selectedOpportunity = useMemo(() => {
    return proposalOpportunities.find(opp => opp.id === selectedOpportunityId);
  }, [proposalOpportunities, selectedOpportunityId]);

  // Calculate total script count from opportunity
  const calculateTotalObjects = useCallback((opportunity: DbOpportunity, type: 'DB' | 'ETL'): number => {
    if (type === 'DB') {
      const scripts = opportunity.source_db_scripts as Array<{ type: string; count: number }> | null;
      if (scripts && Array.isArray(scripts)) {
        return scripts.reduce((sum, script) => sum + (script.count || 0), 0);
      }
    } else {
      const scripts = opportunity.source_etl_scripts as Array<{ type: string; count: number }> | null;
      if (scripts && Array.isArray(scripts)) {
        return scripts.reduce((sum, script) => sum + (script.count || 0), 0);
      }
    }
    return 0;
  }, []);

  // Generate technology rows from opportunity
  const generateTechnologyRows = useCallback((opportunity: DbOpportunity): TechnologyRow[] => {
    const rows: TechnologyRow[] = [];
    
    // Add DB technology mapping if source OR target exists
    if (opportunity.source_db_tech || opportunity.target_db_tech) {
      const totalObjects = calculateTotalObjects(opportunity, 'DB');
      rows.push({
        id: `db-${Date.now()}`,
        sourceType: 'DB',
        sourceTech: opportunity.source_db_tech || 'N/A',
        targetTech: opportunity.target_db_tech || 'N/A',
        totalObjects: totalObjects,
        simple: COMPLEXITY_PRESETS.simple,
        medium: COMPLEXITY_PRESETS.medium,
        complex: COMPLEXITY_PRESETS.complex,
        veryComplex: COMPLEXITY_PRESETS.veryComplex,
      });
    }

    // Add ETL technology mapping if source OR target exists
    if (opportunity.source_etl_tech || opportunity.target_etl_tech) {
      const totalObjects = calculateTotalObjects(opportunity, 'ETL');
      rows.push({
        id: `etl-${Date.now() + 1}`,
        sourceType: 'ETL',
        sourceTech: opportunity.source_etl_tech || 'N/A',
        targetTech: opportunity.target_etl_tech || 'N/A',
        totalObjects: totalObjects,
        simple: COMPLEXITY_PRESETS.simple,
        medium: COMPLEXITY_PRESETS.medium,
        complex: COMPLEXITY_PRESETS.complex,
        veryComplex: COMPLEXITY_PRESETS.veryComplex,
      });
    }

    return rows;
  }, [calculateTotalObjects]);

  // Handle opportunity selection
  const handleOpportunityChange = (opportunityId: string) => {
    setSelectedOpportunityId(opportunityId);
    setValidationErrors({});
    
    const opportunity = proposalOpportunities.find(opp => opp.id === opportunityId);
    if (opportunity) {
      const rows = generateTechnologyRows(opportunity);
      setTechnologyRows(rows);
    } else {
      setTechnologyRows([]);
    }
  };

  // Parse number input - handles empty string and prevents extra zeros
  const parseNumberInput = (value: string): number => {
    if (value === '' || value === null || value === undefined) return 0;
    const parsed = parseInt(value, 10);
    return isNaN(parsed) ? 0 : parsed;
  };

  // Update row value
  const updateRow = (rowId: string, field: keyof TechnologyRow, value: number) => {
    setTechnologyRows(rows => 
      rows.map(row => {
        if (row.id !== rowId) return row;
        
        const newRow = { ...row, [field]: value };
        
        // Validate complexity percentages
        if (['simple', 'medium', 'complex', 'veryComplex'].includes(field)) {
          const total = newRow.simple + newRow.medium + newRow.complex + newRow.veryComplex;
          if (total !== 100) {
            setValidationErrors(prev => ({
              ...prev,
              [rowId]: `Complexity must total 100% (currently ${total}%)`
            }));
          } else {
            setValidationErrors(prev => {
              const { [rowId]: _, ...rest } = prev;
              return rest;
            });
          }
        }
        
        return newRow;
      })
    );
  };

  // Calculate totals
  const totals = useMemo((): ComplexityTotals => {
    return technologyRows.reduce((acc, row) => {
      const simpleCount = Math.round(row.totalObjects * row.simple / 100);
      const mediumCount = Math.round(row.totalObjects * row.medium / 100);
      const complexCount = Math.round(row.totalObjects * row.complex / 100);
      const veryComplexCount = row.totalObjects - simpleCount - mediumCount - complexCount;
      
      return {
        simple: acc.simple + simpleCount,
        medium: acc.medium + mediumCount,
        complex: acc.complex + complexCount,
        veryComplex: acc.veryComplex + veryComplexCount,
        total: acc.total + row.totalObjects,
      };
    }, { simple: 0, medium: 0, complex: 0, veryComplex: 0, total: 0 });
  }, [technologyRows]);

  // Get dominant complexity
  const dominantComplexity = useMemo(() => {
    if (totals.total === 0) return 'N/A';
    const complexities = [
      { name: 'Simple', count: totals.simple },
      { name: 'Medium', count: totals.medium },
      { name: 'Complex', count: totals.complex },
      { name: 'Very Complex', count: totals.veryComplex },
    ];
    return complexities.reduce((max, curr) => curr.count > max.count ? curr : max).name;
  }, [totals]);

  // Chart data
  const chartData = useMemo(() => [
    { name: 'Simple', value: totals.simple, fill: COMPLEXITY_COLORS.simple },
    { name: 'Medium', value: totals.medium, fill: COMPLEXITY_COLORS.medium },
    { name: 'Complex', value: totals.complex, fill: COMPLEXITY_COLORS.complex },
    { name: 'Very Complex', value: totals.veryComplex, fill: COMPLEXITY_COLORS.veryComplex },
  ].filter(d => d.value > 0), [totals]);

  const chartConfig = {
    simple: { label: 'Simple', color: COMPLEXITY_COLORS.simple },
    medium: { label: 'Medium', color: COMPLEXITY_COLORS.medium },
    complex: { label: 'Complex', color: COMPLEXITY_COLORS.complex },
    veryComplex: { label: 'Very Complex', color: COMPLEXITY_COLORS.veryComplex },
  };

  // Check if form is valid
  const isValid = useMemo(() => {
    if (!selectedOpportunity || technologyRows.length === 0) return false;
    if (Object.keys(validationErrors).length > 0) return false;
    return technologyRows.every(row => row.totalObjects > 0);
  }, [selectedOpportunity, technologyRows, validationErrors]);

  // Actions
  const handleSaveDraft = () => {
    if (!isValid) {
      toast({
        title: 'Validation Error',
        description: 'Please fix all errors before saving',
        variant: 'destructive',
      });
      return;
    }
    toast({
      title: 'Draft Saved',
      description: 'Your object summary has been saved as a draft',
    });
  };

  const handleExport = () => {
    toast({
      title: 'Export Started',
      description: 'Your summary is being exported',
    });
  };

  const handleProceed = () => {
    if (!isValid) {
      toast({
        title: 'Validation Error',
        description: 'Please fix all errors before proceeding',
        variant: 'destructive',
      });
      return;
    }
    toast({
      title: 'Proceeding',
      description: 'Moving to Tool + T&M Calculation',
    });
  };

  return (
    <div className="space-y-6">
      {/* Opportunity Selection */}
      <Card className="border-0 shadow-sm">
        <CardHeader className="pb-4">
          <div className="flex items-center gap-3">
            <div className="p-2 rounded-lg bg-primary/10">
              <FileText className="h-5 w-5 text-primary" />
            </div>
            <div>
              <CardTitle className="text-lg">Select Opportunity</CardTitle>
              <CardDescription>
                Choose a proposal-stage opportunity to generate the object summary
              </CardDescription>
            </div>
          </div>
        </CardHeader>
        <CardContent>
          <div className="max-w-md">
            <Label htmlFor="opportunity-select" className="mb-2 block text-sm font-medium">
              Opportunity (Proposal Stage Only)
            </Label>
            <Select
              value={selectedOpportunityId}
              onValueChange={handleOpportunityChange}
            >
              <SelectTrigger id="opportunity-select" className="w-full h-11">
                <SelectValue placeholder={isLoading ? "Loading..." : "Select an opportunity"} />
              </SelectTrigger>
              <SelectContent>
                {proposalOpportunities.length === 0 ? (
                  <div className="p-4 text-center text-sm text-muted-foreground">
                    No opportunities in Proposal stage
                  </div>
                ) : (
                  proposalOpportunities.map(opp => (
                    <SelectItem key={opp.id} value={opp.id}>
                      {opp.deal_name} - {opp.partner}
                    </SelectItem>
                  ))
                )}
              </SelectContent>
            </Select>
          </div>
        </CardContent>
      </Card>

      {/* Opportunity Details (Read-Only) */}
      {selectedOpportunity && (
        <Card className="border-0 shadow-sm">
          <CardHeader className="pb-4">
            <CardTitle className="text-lg">Opportunity Details</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              <div className="p-4 rounded-lg bg-muted/30">
                <Label className="text-muted-foreground text-xs uppercase tracking-wide">
                  Opportunity Name
                </Label>
                <div className="flex items-center gap-2 mt-2">
                  <FileText className="h-4 w-4 text-primary" />
                  <span className="font-medium">{selectedOpportunity.deal_name}</span>
                </div>
              </div>
              
              <div className="p-4 rounded-lg bg-muted/30">
                <Label className="text-muted-foreground text-xs uppercase tracking-wide">
                  Account / Customer
                </Label>
                <div className="flex items-center gap-2 mt-2">
                  <Building2 className="h-4 w-4 text-primary" />
                  <span className="font-medium">{selectedOpportunity.contact_name}</span>
                </div>
              </div>
              
              <div className="p-4 rounded-lg bg-muted/30">
                <Label className="text-muted-foreground text-xs uppercase tracking-wide">
                  Partner
                </Label>
                <div className="flex items-center gap-2 mt-2">
                  <Users className="h-4 w-4 text-primary" />
                  <span className="font-medium">{selectedOpportunity.partner}</span>
                </div>
              </div>
              
              {(selectedOpportunity.source_db_tech || selectedOpportunity.target_db_tech) && (
                <div className="p-4 rounded-lg bg-muted/30">
                  <Label className="text-muted-foreground text-xs uppercase tracking-wide">
                    Source DB
                  </Label>
                  <div className="flex items-center gap-2 mt-2">
                    <Database className="h-4 w-4 text-primary" />
                    <span className="font-medium">{selectedOpportunity.source_db_tech || 'N/A'}</span>
                  </div>
                </div>
              )}
              
              {(selectedOpportunity.source_db_tech || selectedOpportunity.target_db_tech) && (
                <div className="p-4 rounded-lg bg-muted/30">
                  <Label className="text-muted-foreground text-xs uppercase tracking-wide">
                    Target DB
                  </Label>
                  <div className="flex items-center gap-2 mt-2">
                    <Database className="h-4 w-4 text-primary" />
                    <span className="font-medium">{selectedOpportunity.target_db_tech || 'N/A'}</span>
                  </div>
                </div>
              )}
              
              {(selectedOpportunity.source_etl_tech || selectedOpportunity.target_etl_tech) && (
                <div className="p-4 rounded-lg bg-muted/30">
                  <Label className="text-muted-foreground text-xs uppercase tracking-wide">
                    Source ETL
                  </Label>
                  <div className="flex items-center gap-2 mt-2">
                    <Layers className="h-4 w-4 text-primary" />
                    <span className="font-medium">{selectedOpportunity.source_etl_tech || 'N/A'}</span>
                  </div>
                </div>
              )}
              
              {(selectedOpportunity.source_etl_tech || selectedOpportunity.target_etl_tech) && (
                <div className="p-4 rounded-lg bg-muted/30">
                  <Label className="text-muted-foreground text-xs uppercase tracking-wide">
                    Target ETL
                  </Label>
                  <div className="flex items-center gap-2 mt-2">
                    <Layers className="h-4 w-4 text-primary" />
                    <span className="font-medium">{selectedOpportunity.target_etl_tech || 'N/A'}</span>
                  </div>
                </div>
              )}
              
              <div className="p-4 rounded-lg bg-muted/30">
                <Label className="text-muted-foreground text-xs uppercase tracking-wide">
                  Platform
                </Label>
                <div className="flex items-center gap-2 mt-2">
                  <Badge className="font-normal">{selectedOpportunity.platform}</Badge>
                </div>
              </div>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Technology Scope Table - Redesigned */}
      {technologyRows.length > 0 && (
        <Card className="border-0 shadow-sm">
          <CardHeader className="pb-4">
            <div className="flex items-center gap-3">
              <div className="p-2 rounded-lg bg-primary/10">
                <Database className="h-5 w-5 text-primary" />
              </div>
              <div>
                <CardTitle className="text-lg">Technology Scope & Complexity</CardTitle>
                <CardDescription>
                  Enter object counts and complexity distribution for each technology mapping
                </CardDescription>
              </div>
            </div>
          </CardHeader>
          <CardContent className="space-y-6">
            {technologyRows.map((row) => {
              const percentTotal = row.simple + row.medium + row.complex + row.veryComplex;
              const hasError = validationErrors[row.id] || row.totalObjects <= 0;
              const isPercentValid = percentTotal === 100;
              
              return (
                <div 
                  key={row.id} 
                  className={`p-5 rounded-xl border-2 transition-all ${
                    hasError 
                      ? 'border-destructive/30 bg-destructive/5' 
                      : isPercentValid && row.totalObjects > 0
                        ? 'border-green-500/30 bg-green-50/50 dark:bg-green-950/20'
                        : 'border-border bg-card'
                  }`}
                >
                  {/* Row Header */}
                  <div className="flex items-center justify-between mb-4">
                    <div className="flex items-center gap-3">
                      <Badge 
                        variant={row.sourceType === 'DB' ? 'default' : 'secondary'}
                        className="text-xs font-medium"
                      >
                        {row.sourceType}
                      </Badge>
                      <div className="flex items-center gap-2 text-sm font-medium">
                        <span>{row.sourceTech}</span>
                        <ArrowRight className="h-4 w-4 text-muted-foreground" />
                        <span>{row.targetTech}</span>
                      </div>
                    </div>
                    <div className="flex items-center gap-2">
                      {isPercentValid && row.totalObjects > 0 ? (
                        <div className="flex items-center gap-1.5 text-green-600">
                          <CheckCircle2 className="h-4 w-4" />
                          <span className="text-xs font-medium">Valid</span>
                        </div>
                      ) : (
                        <div className="flex items-center gap-1.5 text-destructive">
                          <AlertCircle className="h-4 w-4" />
                          <span className="text-xs font-medium">
                            {!isPercentValid ? `${percentTotal}% (need 100%)` : 'Enter count'}
                          </span>
                        </div>
                      )}
                    </div>
                  </div>

                  {/* Input Fields */}
                  <div className="grid grid-cols-2 md:grid-cols-5 gap-4">
                    {/* Total Objects */}
                    <div className="space-y-2">
                      <Label className="text-xs font-medium text-muted-foreground">
                        Total Objects
                      </Label>
                      <Input
                        type="number"
                        min="1"
                        value={row.totalObjects === 0 ? '' : row.totalObjects}
                        onChange={(e) => updateRow(row.id, 'totalObjects', parseNumberInput(e.target.value))}
                        placeholder="0"
                        className={`h-11 text-center font-medium ${
                          row.totalObjects <= 0 ? 'border-destructive focus-visible:ring-destructive' : ''
                        }`}
                      />
                    </div>

                    {/* Simple % */}
                    <div className="space-y-2">
                      <Label className="text-xs font-medium flex items-center gap-1.5">
                        <span className="w-2 h-2 rounded-full" style={{ backgroundColor: COMPLEXITY_COLORS.simple }} />
                        Simple %
                      </Label>
                      <Input
                        type="number"
                        min="0"
                        max="100"
                        value={row.simple === 0 ? '' : row.simple}
                        onChange={(e) => updateRow(row.id, 'simple', parseNumberInput(e.target.value))}
                        className={`h-11 text-center font-medium ${
                          !isPercentValid ? 'border-warning focus-visible:ring-warning' : ''
                        }`}
                      />
                    </div>

                    {/* Medium % */}
                    <div className="space-y-2">
                      <Label className="text-xs font-medium flex items-center gap-1.5">
                        <span className="w-2 h-2 rounded-full" style={{ backgroundColor: COMPLEXITY_COLORS.medium }} />
                        Medium %
                      </Label>
                      <Input
                        type="number"
                        min="0"
                        max="100"
                        value={row.medium === 0 ? '' : row.medium}
                        onChange={(e) => updateRow(row.id, 'medium', parseNumberInput(e.target.value))}
                        className={`h-11 text-center font-medium ${
                          !isPercentValid ? 'border-warning focus-visible:ring-warning' : ''
                        }`}
                      />
                    </div>

                    {/* Complex % */}
                    <div className="space-y-2">
                      <Label className="text-xs font-medium flex items-center gap-1.5">
                        <span className="w-2 h-2 rounded-full" style={{ backgroundColor: COMPLEXITY_COLORS.complex }} />
                        Complex %
                      </Label>
                      <Input
                        type="number"
                        min="0"
                        max="100"
                        value={row.complex === 0 ? '' : row.complex}
                        onChange={(e) => updateRow(row.id, 'complex', parseNumberInput(e.target.value))}
                        className={`h-11 text-center font-medium ${
                          !isPercentValid ? 'border-warning focus-visible:ring-warning' : ''
                        }`}
                      />
                    </div>

                    {/* Very Complex % */}
                    <div className="space-y-2">
                      <Label className="text-xs font-medium flex items-center gap-1.5">
                        <span className="w-2 h-2 rounded-full" style={{ backgroundColor: COMPLEXITY_COLORS.veryComplex }} />
                        Very Complex %
                      </Label>
                      <Input
                        type="number"
                        min="0"
                        max="100"
                        value={row.veryComplex === 0 ? '' : row.veryComplex}
                        onChange={(e) => updateRow(row.id, 'veryComplex', parseNumberInput(e.target.value))}
                        className={`h-11 text-center font-medium ${
                          !isPercentValid ? 'border-warning focus-visible:ring-warning' : ''
                        }`}
                      />
                    </div>
                  </div>

                  {/* Calculated Distribution for this row */}
                  {row.totalObjects > 0 && isPercentValid && (
                    <div className="mt-4 pt-4 border-t border-border/50">
                      <div className="flex items-center gap-4 text-sm">
                        <span className="text-muted-foreground">Distribution:</span>
                        <div className="flex gap-3 flex-wrap">
                          <span className="flex items-center gap-1.5">
                            <span className="w-2 h-2 rounded-full" style={{ backgroundColor: COMPLEXITY_COLORS.simple }} />
                            {Math.round(row.totalObjects * row.simple / 100)}
                          </span>
                          <span className="flex items-center gap-1.5">
                            <span className="w-2 h-2 rounded-full" style={{ backgroundColor: COMPLEXITY_COLORS.medium }} />
                            {Math.round(row.totalObjects * row.medium / 100)}
                          </span>
                          <span className="flex items-center gap-1.5">
                            <span className="w-2 h-2 rounded-full" style={{ backgroundColor: COMPLEXITY_COLORS.complex }} />
                            {Math.round(row.totalObjects * row.complex / 100)}
                          </span>
                          <span className="flex items-center gap-1.5">
                            <span className="w-2 h-2 rounded-full" style={{ backgroundColor: COMPLEXITY_COLORS.veryComplex }} />
                            {row.totalObjects - Math.round(row.totalObjects * row.simple / 100) - Math.round(row.totalObjects * row.medium / 100) - Math.round(row.totalObjects * row.complex / 100)}
                          </span>
                        </div>
                      </div>
                    </div>
                  )}
                </div>
              );
            })}
          </CardContent>
        </Card>
      )}

      {/* Visual Summary */}
      {selectedOpportunity && totals.total > 0 && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* KPI Cards */}
          <div className="lg:col-span-2 grid grid-cols-1 sm:grid-cols-3 gap-4">
            <Card className="border-0 shadow-sm bg-gradient-to-br from-primary/10 to-primary/5">
              <CardContent className="pt-6">
                <div className="flex items-center gap-4">
                  <div className="p-3 rounded-xl bg-primary/20">
                    <Database className="h-6 w-6 text-primary" />
                  </div>
                  <div>
                    <p className="text-sm text-muted-foreground">Total Objects</p>
                    <p className="text-3xl font-bold">{totals.total.toLocaleString()}</p>
                  </div>
                </div>
              </CardContent>
            </Card>
            
            <Card className="border-0 shadow-sm bg-gradient-to-br from-secondary/50 to-secondary/30">
              <CardContent className="pt-6">
                <div className="flex items-center gap-4">
                  <div className="p-3 rounded-xl bg-secondary">
                    <TrendingUp className="h-6 w-6 text-secondary-foreground" />
                  </div>
                  <div>
                    <p className="text-sm text-muted-foreground">Dominant Complexity</p>
                    <p className="text-2xl font-bold">{dominantComplexity}</p>
                  </div>
                </div>
              </CardContent>
            </Card>
            
            <Card className="border-0 shadow-sm bg-gradient-to-br from-accent/50 to-accent/30">
              <CardContent className="pt-6">
                <div className="flex items-center gap-4">
                  <div className="p-3 rounded-xl bg-accent">
                    <Layers className="h-6 w-6 text-accent-foreground" />
                  </div>
                  <div>
                    <p className="text-sm text-muted-foreground">Technologies</p>
                    <p className="text-3xl font-bold">{technologyRows.length}</p>
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>

          {/* Donut Chart */}
          <Card className="border-0 shadow-sm">
            <CardHeader className="pb-2">
              <CardTitle className="text-sm font-medium">Complexity Distribution</CardTitle>
            </CardHeader>
            <CardContent>
              <ChartContainer config={chartConfig} className="h-[180px]">
                <PieChart>
                  <Pie
                    data={chartData}
                    cx="50%"
                    cy="50%"
                    innerRadius={45}
                    outerRadius={70}
                    paddingAngle={3}
                    dataKey="value"
                    strokeWidth={0}
                  >
                    {chartData.map((entry, index) => (
                      <Cell key={`cell-${index}`} fill={entry.fill} />
                    ))}
                  </Pie>
                  <ChartTooltip content={<ChartTooltipContent />} />
                </PieChart>
              </ChartContainer>
              <div className="flex flex-wrap justify-center gap-3 mt-3">
                {chartData.map((item) => (
                  <div key={item.name} className="flex items-center gap-1.5 text-xs">
                    <div className="w-2.5 h-2.5 rounded-full" style={{ backgroundColor: item.fill }} />
                    <span className="text-muted-foreground">{item.name}</span>
                    <span className="font-medium">{item.value}</span>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        </div>
      )}

      {/* Calculated Object Distribution Summary */}
      {totals.total > 0 && (
        <Card className="border-0 shadow-sm">
          <CardContent className="py-5">
            <h4 className="font-medium mb-4 text-sm">Object Distribution Summary</h4>
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
              <div className="flex items-center gap-3 p-3 rounded-lg bg-green-50 dark:bg-green-950/30">
                <div className="w-4 h-4 rounded-full" style={{ backgroundColor: COMPLEXITY_COLORS.simple }} />
                <div>
                  <div className="text-xs text-muted-foreground">Simple</div>
                  <div className="font-semibold">{totals.simple} objects</div>
                </div>
              </div>
              <div className="flex items-center gap-3 p-3 rounded-lg bg-yellow-50 dark:bg-yellow-950/30">
                <div className="w-4 h-4 rounded-full" style={{ backgroundColor: COMPLEXITY_COLORS.medium }} />
                <div>
                  <div className="text-xs text-muted-foreground">Medium</div>
                  <div className="font-semibold">{totals.medium} objects</div>
                </div>
              </div>
              <div className="flex items-center gap-3 p-3 rounded-lg bg-orange-50 dark:bg-orange-950/30">
                <div className="w-4 h-4 rounded-full" style={{ backgroundColor: COMPLEXITY_COLORS.complex }} />
                <div>
                  <div className="text-xs text-muted-foreground">Complex</div>
                  <div className="font-semibold">{totals.complex} objects</div>
                </div>
              </div>
              <div className="flex items-center gap-3 p-3 rounded-lg bg-red-50 dark:bg-red-950/30">
                <div className="w-4 h-4 rounded-full" style={{ backgroundColor: COMPLEXITY_COLORS.veryComplex }} />
                <div>
                  <div className="text-xs text-muted-foreground">Very Complex</div>
                  <div className="font-semibold">{totals.veryComplex} objects</div>
                </div>
              </div>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Actions */}
      {selectedOpportunity && (
        <Card className="border-0 shadow-sm">
          <CardContent className="py-5">
            <div className="flex flex-col sm:flex-row gap-3 justify-between items-center">
              <div className="flex gap-3">
                <Button variant="outline" onClick={handleSaveDraft} className="h-10">
                  <Save className="h-4 w-4 mr-2" />
                  Save Draft
                </Button>
                <Button variant="outline" onClick={handleExport} className="h-10">
                  <Download className="h-4 w-4 mr-2" />
                  Export
                </Button>
              </div>
              <Button onClick={handleProceed} disabled={!isValid} className="h-10">
                Proceed to Tool + T&M
                <ChevronRight className="h-4 w-4 ml-2" />
              </Button>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Empty State */}
      {!selectedOpportunity && (
        <Card className="border-dashed border-2">
          <CardContent className="py-16">
            <div className="text-center text-muted-foreground">
              <div className="p-4 rounded-full bg-muted/50 w-fit mx-auto mb-4">
                <FileText className="h-10 w-10 opacity-50" />
              </div>
              <h3 className="text-lg font-medium mb-2">Select an Opportunity</h3>
              <p className="text-sm max-w-sm mx-auto">
                Choose a proposal-stage opportunity above to start building your object summary
              </p>
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
