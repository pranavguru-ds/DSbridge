import { useState, useRef } from 'react';
import { AppLayout } from '@/components/AppLayout';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Badge } from '@/components/ui/badge';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger } from '@/components/ui/alert-dialog';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Plus, Loader2, Target, Eye, Edit, Trash2, Search, User, Calendar, Download, Upload, FileSpreadsheet, LayoutGrid, Table as TableIcon } from 'lucide-react';
import { OpportunityKanban } from '@/components/OpportunityKanban';
import { format } from 'date-fns';
import { useOpportunities, useDeleteOpportunity, useCreateOpportunity, DbOpportunity, CurrencyType } from '@/hooks/useOpportunities';
import { OpportunityDetails } from '@/components/OpportunityDetails';
import { NewOpportunityForm } from '@/components/NewOpportunityForm';
import { EditOpportunityForm } from '@/components/EditOpportunityForm';
import { useAuthContext } from '@/contexts/AuthContext';
import { StageBadge } from '@/components/StageBadge';
import { DealTypeBadge } from '@/components/DealTypeBadge';
import { Opportunity, Stage, DealType, ProductType, Platform } from '@/types/opportunity';
import { toast } from '@/hooks/use-toast';
import { downloadTemplate, exportOpportunities, parseImportFile, upsertOpportunities } from '@/lib/opportunityExcel';
import { useQueryClient } from '@tanstack/react-query';
import { useCustomFields, formatCustomFieldValue } from '@/hooks/useCustomFields';
import { ScrollArea, ScrollBar } from '@/components/ui/scroll-area';

const CURRENCY_SYMBOLS: Record<CurrencyType, string> = {
  USD: '$',
  EUR: '€',
  GBP: '£',
  INR: '₹',
  AUD: 'A$',
  CAD: 'C$',
  JPY: '¥',
  CNY: '¥',
};

function formatCurrency(amount: number | null, currency: CurrencyType): string {
  if (amount === null || amount === undefined) return '-';
  const symbol = CURRENCY_SYMBOLS[currency] || '$';
  return `${symbol}${amount.toLocaleString()}`;
}

// Convert DB opportunity to frontend Opportunity type
function toFrontendOpportunity(dbOpp: DbOpportunity): Opportunity {
  return {
    id: dbOpp.id as unknown as number,
    dealName: dbOpp.deal_name,
    partner: dbOpp.partner,
    partnerRelationsEmail: dbOpp.partner_relations_email || undefined,
    dealType: dbOpp.deal_type as DealType,
    productType: dbOpp.product_type as ProductType,
    sourceDbTech: dbOpp.source_db_tech || undefined,
    sourceDbScripts: dbOpp.source_db_scripts as any,
    sourceEtlTech: dbOpp.source_etl_tech || undefined,
    sourceEtlScripts: dbOpp.source_etl_scripts as any,
    targetDbTech: dbOpp.target_db_tech || undefined,
    targetDbScripts: dbOpp.target_db_scripts as any,
    targetEtlTech: dbOpp.target_etl_tech || undefined,
    targetEtlScripts: dbOpp.target_etl_scripts as any,
    totalScriptCount: dbOpp.total_script_count || undefined,
    platform: dbOpp.platform as Platform,
    contactName: dbOpp.contact_name,
    amount: dbOpp.amount || undefined,
    openingDate: dbOpp.opening_date,
    closingDate: dbOpp.closing_date || undefined,
    stage: dbOpp.stage as Stage,
    comments: dbOpp.comments || undefined,
    customFieldsData: (dbOpp.custom_fields_data as any) || {},
    createdAt: dbOpp.created_at,
    updatedAt: dbOpp.updated_at,
  };
}

export default function Opportunities() {
  const { data: opportunities, isLoading } = useOpportunities();
  const deleteOpportunity = useDeleteOpportunity();
  const createOpportunity = useCreateOpportunity();
  const { isAdmin, user } = useAuthContext();
  const queryClient = useQueryClient();
  const fileInputRef = useRef<HTMLInputElement>(null);
  const { data: customFields } = useCustomFields(false);
  const tableCustomFields = (customFields || []).filter((f) => f.display_in_table);
  
  const [searchTerm, setSearchTerm] = useState('');
  const [viewMode, setViewMode] = useState<'table' | 'kanban'>('table');
  const [filterStage, setFilterStage] = useState('all');
  const [filterDealType, setFilterDealType] = useState('all');
  const [isImporting, setIsImporting] = useState(false);
  
  const [selectedOpportunity, setSelectedOpportunity] = useState<Opportunity | null>(null);
  const [detailsOpen, setDetailsOpen] = useState(false);
  const [newFormOpen, setNewFormOpen] = useState(false);
  const [editFormOpen, setEditFormOpen] = useState(false);
  const [editingOpportunity, setEditingOpportunity] = useState<Opportunity | null>(null);

  const filteredOpportunities = opportunities?.filter(opp => {
    const matchesSearch = opp.deal_name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      opp.partner.toLowerCase().includes(searchTerm.toLowerCase()) ||
      opp.contact_name.toLowerCase().includes(searchTerm.toLowerCase());
    const matchesStage = filterStage === 'all' || opp.stage === filterStage;
    const matchesDealType = filterDealType === 'all' || opp.deal_type === filterDealType;
    return matchesSearch && matchesStage && matchesDealType;
  }) || [];

  const handleViewDetails = (dbOpp: DbOpportunity) => {
    setSelectedOpportunity(toFrontendOpportunity(dbOpp));
    setDetailsOpen(true);
  };

  const handleEditOpportunity = (dbOpp: DbOpportunity) => {
    setEditingOpportunity(toFrontendOpportunity(dbOpp));
    setEditFormOpen(true);
  };

  // Export all opportunities (full DB) to spec-compliant Excel
  const handleExport = async () => {
    if (!opportunities || opportunities.length === 0) {
      toast({
        title: 'No data to export',
        description: 'There are no opportunities to export.',
        variant: 'destructive',
      });
      return;
    }
    try {
      await exportOpportunities(opportunities);
      toast({
        title: 'Export successful',
        description: `${opportunities.length} opportunities exported.`,
      });
    } catch (err: any) {
      toast({
        title: 'Export failed',
        description: err?.message || 'Failed to generate Excel file.',
        variant: 'destructive',
      });
    }
  };

  // Download standardized template
  const handleDownloadTemplate = async () => {
    try {
      await downloadTemplate();
      toast({
        title: 'Template downloaded',
        description: 'Use this template to bulk-import opportunities.',
      });
    } catch (err: any) {
      toast({
        title: 'Template download failed',
        description: err?.message || 'Could not generate template.',
        variant: 'destructive',
      });
    }
  };

  // Handle file import (validate -> upsert by Deal Name)
  const handleImport = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;
    setIsImporting(true);

    try {
      const { rows, errors } = await parseImportFile(file);

      if (rows.length === 0 && errors.length > 0) {
        const preview = errors.slice(0, 5).map(e => `Row ${e.row}: ${e.error}`).join('\n');
        const more = errors.length > 5 ? `\n…and ${errors.length - 5} more` : '';
        toast({
          title: 'Import rejected',
          description: (
            <pre className="text-xs bg-muted p-2 rounded max-h-40 overflow-y-auto whitespace-pre-wrap">
              {preview}{more}
            </pre>
          ),
          variant: 'destructive',
          duration: 12000,
        });
        return;
      }

      const { created, updated, failed } = await upsertOpportunities(rows, user?.id || null);
      const allErrors = [...errors, ...failed];

      queryClient.invalidateQueries({ queryKey: ['opportunities'] });

      if (allErrors.length > 0) {
        const preview = allErrors.slice(0, 5).map(e => `Row ${e.row}: ${e.error}`).join('\n');
        const more = allErrors.length > 5 ? `\n…and ${allErrors.length - 5} more` : '';
        toast({
          title: created + updated > 0 ? 'Import completed with errors' : 'Import failed',
          description: (
            <div className="space-y-2">
              <p>Created {created}, updated {updated}. {allErrors.length} row(s) failed.</p>
              <pre className="text-xs bg-muted p-2 rounded max-h-40 overflow-y-auto whitespace-pre-wrap">
                {preview}{more}
              </pre>
            </div>
          ),
          variant: created + updated > 0 ? 'default' : 'destructive',
          duration: 12000,
        });
      } else {
        toast({
          title: 'Import successful',
          description: `Created ${created} new and updated ${updated} existing opportunities.`,
        });
      }
    } catch (error: any) {
      toast({
        title: 'Import failed',
        description: error?.message || 'Failed to read the Excel file.',
        variant: 'destructive',
      });
    } finally {
      setIsImporting(false);
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  };

  if (isLoading) {
    return (
      <AppLayout title="Opportunities" description="Manage your sales pipeline">
        <div className="flex items-center justify-center h-[calc(100vh-4rem)]">
          <Loader2 className="h-8 w-8 animate-spin text-primary" />
        </div>
      </AppLayout>
    );
  }

  return (
    <AppLayout title="Opportunities" description="Manage your sales pipeline">
      <div className="p-6 space-y-6">
        {/* Header */}
        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
          <div>
            <h2 className="text-2xl font-bold tracking-tight">All Opportunities</h2>
            <p className="text-muted-foreground">
              {opportunities?.length || 0} total opportunities in your pipeline
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            {/* Import */}
            <input
              type="file"
              ref={fileInputRef}
              accept=".xlsx,.xls"
              className="hidden"
              onChange={handleImport}
            />
            <Button 
              variant="outline" 
              onClick={handleDownloadTemplate}
              className="gap-2"
            >
              <FileSpreadsheet className="h-4 w-4" />
              Template
            </Button>
            <Button 
              variant="outline" 
              onClick={() => fileInputRef.current?.click()}
              disabled={isImporting}
              className="gap-2"
            >
              {isImporting ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <Upload className="h-4 w-4" />
              )}
              Import
            </Button>
            {/* Export */}
            <Button 
              variant="outline" 
              onClick={handleExport}
              className="gap-2"
            >
              <Download className="h-4 w-4" />
              Export
            </Button>
            {/* View toggle */}
            <Button
              variant="outline"
              onClick={() => setViewMode(viewMode === 'table' ? 'kanban' : 'table')}
              className="gap-2"
            >
              {viewMode === 'table' ? <LayoutGrid className="h-4 w-4" /> : <TableIcon className="h-4 w-4" />}
              {viewMode === 'table' ? 'Arrange' : 'Table View'}
            </Button>
            {/* New Opportunity */}
            <Button onClick={() => setNewFormOpen(true)} className="gap-2">
              <Plus className="h-4 w-4" />
              New Opportunity
            </Button>
          </div>
        </div>

        {viewMode === 'kanban' ? (
          <OpportunityKanban
            opportunities={opportunities || []}
            onCardClick={(opp) => handleViewDetails(opp)}
          />
        ) : (
        <>
        {/* Stats Cards */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-sm font-medium text-muted-foreground">Total Opportunities</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{opportunities?.length || 0}</div>
            </CardContent>
          </Card>
          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-sm font-medium text-muted-foreground">Active</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{opportunities?.filter(o => o.deal_type === 'Active').length || 0}</div>
            </CardContent>
          </Card>
          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-sm font-medium text-muted-foreground">Closed Won</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold text-success">{opportunities?.filter(o => o.stage === 'Closed Won').length || 0}</div>
            </CardContent>
          </Card>
          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-sm font-medium text-muted-foreground">Total Value</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">
                ${opportunities?.reduce((sum, o) => sum + (o.amount || 0), 0).toLocaleString() || '0'}
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Filters */}
        <div className="flex flex-col sm:flex-row gap-4">
          <div className="relative flex-1">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
            <Input
              placeholder="Search opportunities..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="pl-9"
            />
          </div>
          <Select value={filterStage} onValueChange={setFilterStage}>
            <SelectTrigger className="w-full sm:w-48">
              <SelectValue placeholder="Filter by stage" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Stages</SelectItem>
              <SelectItem value="Qualification">Qualification</SelectItem>
              <SelectItem value="Needs Analysis">Needs Analysis</SelectItem>
              <SelectItem value="Value Proposition">Value Proposition</SelectItem>
              <SelectItem value="Platform Demo">Platform Demo</SelectItem>
              <SelectItem value="Proof Of Concept (POC)">POC</SelectItem>
              <SelectItem value="Proposal/Price Quote">Proposal</SelectItem>
              <SelectItem value="Negotiation/Review">Negotiation</SelectItem>
              <SelectItem value="Closed Won">Closed Won</SelectItem>
              <SelectItem value="Closed Lost">Closed Lost</SelectItem>
            </SelectContent>
          </Select>
          <Select value={filterDealType} onValueChange={setFilterDealType}>
            <SelectTrigger className="w-full sm:w-48">
              <SelectValue placeholder="Filter by type" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Types</SelectItem>
              <SelectItem value="Cold">Cold</SelectItem>
              <SelectItem value="Warm">Warm</SelectItem>
              <SelectItem value="Active">Active</SelectItem>
              <SelectItem value="Prospect">Prospect</SelectItem>
            </SelectContent>
          </Select>
        </div>

        {/* Opportunities Table */}
        <Card>
          <CardContent className="p-0">
            {filteredOpportunities.length > 0 ? (
              <ScrollArea className="w-full max-h-[calc(100vh-22rem)]">
                <div style={{ minWidth: 900 + tableCustomFields.length * 180 }}>
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>Deal Name</TableHead>
                        <TableHead>Partner</TableHead>
                        <TableHead>Type</TableHead>
                        <TableHead>Amount</TableHead>
                        <TableHead>Stage</TableHead>
                        {tableCustomFields.map((f) => (
                          <TableHead key={f.id}>{f.field_label}</TableHead>
                        ))}
                        <TableHead>Created By</TableHead>
                        <TableHead>Created At</TableHead>
                        <TableHead className="text-right">Actions</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {filteredOpportunities.map((opp) => (
                        <TableRow key={opp.id}>
                          <TableCell className="font-medium">{opp.deal_name}</TableCell>
                          <TableCell>{opp.partner}</TableCell>
                          <TableCell>
                            <DealTypeBadge type={opp.deal_type as DealType} />
                          </TableCell>
                          <TableCell className="font-medium">
                            {formatCurrency(opp.amount, opp.currency_type)}
                          </TableCell>
                          <TableCell>
                            <StageBadge stage={opp.stage as Stage} />
                          </TableCell>
                          {tableCustomFields.map((f) => {
                            const data = (opp.custom_fields_data as Record<string, any>) || {};
                            return (
                              <TableCell key={f.id} className="text-sm">
                                {formatCustomFieldValue(f, data[f.field_key])}
                              </TableCell>
                            );
                          })}
                          <TableCell>
                            <div className="flex items-center gap-2 text-sm text-muted-foreground">
                              <User className="h-3 w-3" />
                              {opp.creator_name}
                            </div>
                          </TableCell>
                          <TableCell>
                            <div className="flex items-center gap-2 text-sm text-muted-foreground">
                              <Calendar className="h-3 w-3" />
                              {format(new Date(opp.created_at), 'MMM d, yyyy')}
                            </div>
                          </TableCell>
                          <TableCell className="text-right">
                            <div className="flex items-center justify-end gap-2">
                              <Button
                                variant="ghost"
                                size="icon"
                                onClick={() => handleViewDetails(opp)}
                              >
                                <Eye className="h-4 w-4" />
                              </Button>
                              <Button
                                variant="ghost"
                                size="icon"
                                onClick={() => handleEditOpportunity(opp)}
                              >
                                <Edit className="h-4 w-4" />
                              </Button>
                              {isAdmin && (
                                <AlertDialog>
                                  <AlertDialogTrigger asChild>
                                    <Button variant="ghost" size="icon" className="text-destructive hover:text-destructive">
                                      <Trash2 className="h-4 w-4" />
                                    </Button>
                                  </AlertDialogTrigger>
                                  <AlertDialogContent>
                                    <AlertDialogHeader>
                                      <AlertDialogTitle>Delete Opportunity</AlertDialogTitle>
                                      <AlertDialogDescription>
                                        Are you sure you want to delete "{opp.deal_name}"? This action cannot be undone.
                                      </AlertDialogDescription>
                                    </AlertDialogHeader>
                                    <AlertDialogFooter>
                                      <AlertDialogCancel>Cancel</AlertDialogCancel>
                                      <AlertDialogAction
                                        onClick={() => deleteOpportunity.mutate(opp.id)}
                                        className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
                                      >
                                        Delete
                                      </AlertDialogAction>
                                    </AlertDialogFooter>
                                  </AlertDialogContent>
                                </AlertDialog>
                              )}
                            </div>
                          </TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                </div>
                <ScrollBar orientation="horizontal" />
              </ScrollArea>
            ) : (
              <div className="flex flex-col items-center justify-center py-16 text-center">
                <div className="h-16 w-16 rounded-full bg-muted flex items-center justify-center mb-4">
                  <Target className="h-8 w-8 text-muted-foreground" />
                </div>
                <h3 className="text-lg font-semibold mb-2">No opportunities yet</h3>
                <p className="text-muted-foreground mb-4">Create your first opportunity to get started</p>
                <Button onClick={() => setNewFormOpen(true)} className="gap-2">
                  <Plus className="h-4 w-4" />
                  New Opportunity
                </Button>
              </div>
            )}
          </CardContent>
        </Card>
        </>
        )}
      </div>

      <OpportunityDetails
        opportunity={selectedOpportunity}
        open={detailsOpen}
        onClose={() => setDetailsOpen(false)}
      />

      <NewOpportunityForm
        open={newFormOpen}
        onClose={() => setNewFormOpen(false)}
        onCreateOpportunity={() => setNewFormOpen(false)}
      />

      <EditOpportunityForm
        open={editFormOpen}
        onClose={() => setEditFormOpen(false)}
        opportunity={editingOpportunity}
        onUpdateOpportunity={() => setEditFormOpen(false)}
      />
    </AppLayout>
  );
}