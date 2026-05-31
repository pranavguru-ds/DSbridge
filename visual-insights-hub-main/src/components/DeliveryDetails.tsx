import { useState, useMemo } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Progress } from '@/components/ui/progress';
import { Separator } from '@/components/ui/separator';
import { Check, X, Edit2, Save, Loader2, Receipt, FileText, CheckCircle, AlertCircle } from 'lucide-react';
import { DeliveryProject, DeliveryScript, useUpdateDeliveryScript } from '@/hooks/useDelivery';
import { useAuthContext } from '@/contexts/AuthContext';
import { cn } from '@/lib/utils';

interface DeliveryDetailsProps {
  project: DeliveryProject;
  onClose: () => void;
}

const CURRENCIES: Record<string, string> = {
  USD: '$',
  EUR: '€',
  GBP: '£',
  INR: '₹',
  AUD: 'A$',
  CAD: 'C$',
  JPY: '¥',
  CNY: '¥',
};

export function DeliveryDetails({ project, onClose }: DeliveryDetailsProps) {
  const { user, roles, isAdmin } = useAuthContext();
  const updateScript = useUpdateDeliveryScript();
  
  const [editingScriptId, setEditingScriptId] = useState<string | null>(null);
  const [editValues, setEditValues] = useState<{
    delivered_count: number;
    approved_count: number;
    remarks: string;
  }>({ delivered_count: 0, approved_count: 0, remarks: '' });

  const isProjectManager = roles.includes('project_manager');
  const canEdit = isProjectManager || isAdmin;

  // Calculate invoicing stats
  const invoicingStats = useMemo(() => {
    if (!project.scripts) return { totalApproved: 0, totalInvoiced: 0, totalRemaining: 0 };
    
    const totalApproved = project.scripts.reduce((sum, s) => sum + s.approved_count, 0);
    const totalInvoiced = project.scripts.reduce((sum, s) => sum + (s.invoiced_count || 0), 0);
    const totalRemaining = totalApproved - totalInvoiced;
    
    return { totalApproved, totalInvoiced, totalRemaining };
  }, [project.scripts]);

  const handleEdit = (script: DeliveryScript) => {
    setEditingScriptId(script.id);
    setEditValues({
      delivered_count: script.delivered_count,
      approved_count: script.approved_count,
      remarks: script.remarks || '',
    });
  };

  const handleSave = async (scriptId: string) => {
    await updateScript.mutateAsync({
      id: scriptId,
      delivered_count: editValues.delivered_count,
      approved_count: editValues.approved_count,
      remarks: editValues.remarks,
      approved_by: user?.id,
      approved_date: new Date().toISOString(),
    });
    setEditingScriptId(null);
  };

  const handleCancel = () => {
    setEditingScriptId(null);
    setEditValues({ delivered_count: 0, approved_count: 0, remarks: '' });
  };

  const getStatusBadge = (status: string) => {
    switch (status) {
      case 'Completed':
        return <Badge className="bg-success/10 text-success border-success/20">Completed</Badge>;
      case 'In Progress':
        return <Badge className="bg-primary/10 text-primary border-primary/20">In Progress</Badge>;
      default:
        return <Badge variant="secondary">Pending</Badge>;
    }
  };

  const currencySymbol = CURRENCIES[project.currency_type] || '$';

  return (
    <div className="space-y-6 animate-fade-in">
      {/* Project Summary */}
      <div className="grid gap-4 md:grid-cols-2">
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">Project Info</CardTitle>
          </CardHeader>
          <CardContent className="space-y-2">
            <div className="flex justify-between">
              <span className="text-muted-foreground">Partner:</span>
              <span className="font-medium">{project.partner}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-muted-foreground">Contact:</span>
              <span className="font-medium">{project.contact_name || 'N/A'}</span>
            </div>
            {!isProjectManager && (
              <div className="flex justify-between">
                <span className="text-muted-foreground">Amount:</span>
                <span className="font-medium">{currencySymbol}{(project.amount || 0).toLocaleString()}</span>
              </div>
            )}
            <div className="flex justify-between">
              <span className="text-muted-foreground">Closed Won:</span>
              <span className="font-medium">{new Date(project.closed_won_date).toLocaleDateString()}</span>
            </div>
          </CardContent>
        </Card>
        
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">Progress Overview</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="flex items-center gap-4">
              <Progress value={project.progress_percentage} className="flex-1 h-3" />
              <span className="text-xl font-bold">{project.progress_percentage}%</span>
            </div>
            <div className="grid grid-cols-4 gap-2 text-center">
              <div>
                <div className="text-lg font-bold">{project.total_planned}</div>
                <div className="text-xs text-muted-foreground">Planned</div>
              </div>
              <div>
                <div className="text-lg font-bold text-primary">{project.total_delivered}</div>
                <div className="text-xs text-muted-foreground">Delivered</div>
              </div>
              <div>
                <div className="text-lg font-bold text-success">{project.total_approved}</div>
                <div className="text-xs text-muted-foreground">Approved</div>
              </div>
              <div>
                <div className="text-lg font-bold text-warning">{project.total_pending}</div>
                <div className="text-xs text-muted-foreground">Pending</div>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      <Separator />

      {/* Scripts Table */}
      <div>
        <h3 className="text-lg font-semibold mb-4">Script Tracking</h3>
        {project.scripts && project.scripts.length > 0 ? (
          <div className="overflow-x-auto rounded-lg border">
            <Table>
              <TableHeader>
                <TableRow className="bg-muted/50">
                  <TableHead>Script Type</TableHead>
                  <TableHead className="text-center">Planned</TableHead>
                  <TableHead className="text-center">Delivered</TableHead>
                  <TableHead className="text-center">Approved</TableHead>
                  <TableHead className="text-center">Pending</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead>Remarks</TableHead>
                  {canEdit && <TableHead className="text-right">Actions</TableHead>}
                </TableRow>
              </TableHeader>
              <TableBody>
                {project.scripts.map((script, index) => (
                  <TableRow 
                    key={script.id}
                    className={cn(
                      "animate-fade-in transition-colors",
                      editingScriptId === script.id && "bg-primary/5"
                    )}
                    style={{ animationDelay: `${index * 50}ms` }}
                  >
                    <TableCell className="font-medium">{script.script_type}</TableCell>
                    <TableCell className="text-center">
                      <Badge variant="outline" className="bg-muted">{script.planned_count}</Badge>
                    </TableCell>
                    <TableCell className="text-center">
                      {editingScriptId === script.id ? (
                        <Input
                          type="number"
                          min={0}
                          max={script.planned_count}
                          value={editValues.delivered_count}
                          onChange={(e) => setEditValues(prev => ({
                            ...prev,
                            delivered_count: parseInt(e.target.value) || 0
                          }))}
                          className="w-20 mx-auto text-center"
                        />
                      ) : (
                        <span className="font-medium text-primary">{script.delivered_count}</span>
                      )}
                    </TableCell>
                    <TableCell className="text-center">
                      {editingScriptId === script.id ? (
                        <Input
                          type="number"
                          min={0}
                          max={script.planned_count}
                          value={editValues.approved_count}
                          onChange={(e) => setEditValues(prev => ({
                            ...prev,
                            approved_count: parseInt(e.target.value) || 0
                          }))}
                          className="w-20 mx-auto text-center"
                        />
                      ) : (
                        <span className="font-medium text-success">{script.approved_count}</span>
                      )}
                    </TableCell>
                    <TableCell className="text-center">
                      <span className="font-medium text-warning">
                        {script.planned_count - script.approved_count}
                      </span>
                    </TableCell>
                    <TableCell>{getStatusBadge(script.approved_count >= script.planned_count ? 'Completed' : script.delivered_count > 0 ? 'In Progress' : 'Pending')}</TableCell>
                    <TableCell className="max-w-[200px]">
                      {editingScriptId === script.id ? (
                        <Textarea
                          value={editValues.remarks}
                          onChange={(e) => setEditValues(prev => ({ ...prev, remarks: e.target.value }))}
                          placeholder="Add remarks..."
                          className="min-h-[60px]"
                        />
                      ) : (
                        <span className="text-sm text-muted-foreground truncate block">
                          {script.remarks || '-'}
                        </span>
                      )}
                    </TableCell>
                    {canEdit && (
                      <TableCell className="text-right">
                        {editingScriptId === script.id ? (
                          <div className="flex items-center justify-end gap-1">
                            <Button
                              variant="ghost"
                              size="icon"
                              onClick={() => handleSave(script.id)}
                              disabled={updateScript.isPending}
                              className="h-8 w-8 text-success hover:text-success hover:bg-success/10"
                            >
                              {updateScript.isPending ? (
                                <Loader2 className="h-4 w-4 animate-spin" />
                              ) : (
                                <Save className="h-4 w-4" />
                              )}
                            </Button>
                            <Button
                              variant="ghost"
                              size="icon"
                              onClick={handleCancel}
                              className="h-8 w-8 text-destructive hover:text-destructive hover:bg-destructive/10"
                            >
                              <X className="h-4 w-4" />
                            </Button>
                          </div>
                        ) : (
                          <Button
                            variant="ghost"
                            size="icon"
                            onClick={() => handleEdit(script)}
                            className="h-8 w-8 hover:bg-primary/10 hover:text-primary"
                          >
                            <Edit2 className="h-4 w-4" />
                          </Button>
                        )}
                      </TableCell>
                    )}
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
        ) : (
          <div className="text-center py-8 text-muted-foreground">
            No script entries found for this project.
          </div>
        )}
      </div>

      {/* Invoicing Status Section */}
      {project.total_approved > 0 && (
        <>
          <Separator />
          <div>
            <h3 className="text-lg font-semibold mb-4 flex items-center gap-2">
              <Receipt className="h-5 w-5" />
              Invoicing Status
            </h3>
            
            {/* Summary Cards */}
            <div className="grid gap-4 md:grid-cols-3 mb-4">
              <Card className="bg-success/5 border-success/20">
                <CardContent className="pt-4">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-sm text-muted-foreground">Total Approved</p>
                      <p className="text-2xl font-bold text-success">{invoicingStats.totalApproved}</p>
                    </div>
                    <CheckCircle className="h-8 w-8 text-success/50" />
                  </div>
                </CardContent>
              </Card>
              
              <Card className="bg-primary/5 border-primary/20">
                <CardContent className="pt-4">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-sm text-muted-foreground">Already Invoiced</p>
                      <p className="text-2xl font-bold text-primary">{invoicingStats.totalInvoiced}</p>
                    </div>
                    <FileText className="h-8 w-8 text-primary/50" />
                  </div>
                </CardContent>
              </Card>
              
              <Card className={cn(
                invoicingStats.totalRemaining > 0 
                  ? "bg-warning/5 border-warning/20" 
                  : "bg-muted border-muted"
              )}>
                <CardContent className="pt-4">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-sm text-muted-foreground">Available to Invoice</p>
                      <p className={cn(
                        "text-2xl font-bold",
                        invoicingStats.totalRemaining > 0 ? "text-warning" : "text-muted-foreground"
                      )}>
                        {invoicingStats.totalRemaining}
                      </p>
                    </div>
                    <AlertCircle className={cn(
                      "h-8 w-8",
                      invoicingStats.totalRemaining > 0 ? "text-warning/50" : "text-muted-foreground/50"
                    )} />
                  </div>
                </CardContent>
              </Card>
            </div>

            {/* Per Script Type Breakdown */}
            <Card>
              <CardHeader className="pb-2">
                <CardTitle className="text-sm font-medium">Breakdown by Script Type</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="overflow-x-auto">
                  <Table>
                    <TableHeader>
                      <TableRow className="bg-muted/30">
                        <TableHead>Script Type</TableHead>
                        <TableHead className="text-center">Approved</TableHead>
                        <TableHead className="text-center">Invoiced</TableHead>
                        <TableHead className="text-center">Remaining</TableHead>
                        <TableHead>Invoice Progress</TableHead>
                        <TableHead>Status</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {project.scripts?.filter(s => s.approved_count > 0).map((script, index) => {
                        const invoiced = script.invoiced_count || 0;
                        const remaining = script.approved_count - invoiced;
                        const invoiceProgress = script.approved_count > 0 
                          ? Math.round((invoiced / script.approved_count) * 100) 
                          : 0;
                        
                        return (
                          <TableRow 
                            key={script.id}
                            className="animate-fade-in"
                            style={{ animationDelay: `${index * 30}ms` }}
                          >
                            <TableCell className="font-medium">{script.script_type}</TableCell>
                            <TableCell className="text-center">
                              <Badge variant="outline" className="bg-success/10 text-success border-success/20">
                                {script.approved_count}
                              </Badge>
                            </TableCell>
                            <TableCell className="text-center">
                              <Badge variant="outline" className="bg-primary/10 text-primary border-primary/20">
                                {invoiced}
                              </Badge>
                            </TableCell>
                            <TableCell className="text-center">
                              {remaining > 0 ? (
                                <Badge variant="outline" className="bg-warning/10 text-warning border-warning/20">
                                  {remaining}
                                </Badge>
                              ) : (
                                <Badge variant="outline" className="bg-muted text-muted-foreground">
                                  0
                                </Badge>
                              )}
                            </TableCell>
                            <TableCell>
                              <div className="flex items-center gap-2 min-w-[120px]">
                                <Progress 
                                  value={invoiceProgress} 
                                  className={cn(
                                    "h-2 flex-1",
                                    invoiceProgress >= 100 && "bg-success/20"
                                  )}
                                />
                                <span className="text-xs font-medium w-10 text-right">
                                  {invoiceProgress}%
                                </span>
                              </div>
                            </TableCell>
                            <TableCell>
                              {invoiceProgress >= 100 ? (
                                <Badge className="bg-success/10 text-success border-success/20">
                                  <CheckCircle className="h-3 w-3 mr-1" />
                                  Fully Invoiced
                                </Badge>
                              ) : invoiceProgress > 0 ? (
                                <Badge className="bg-primary/10 text-primary border-primary/20">
                                  <FileText className="h-3 w-3 mr-1" />
                                  Partially Invoiced
                                </Badge>
                              ) : (
                                <Badge variant="secondary">
                                  <AlertCircle className="h-3 w-3 mr-1" />
                                  Not Invoiced
                                </Badge>
                              )}
                            </TableCell>
                          </TableRow>
                        );
                      })}
                    </TableBody>
                  </Table>
                </div>
                
                {invoicingStats.totalRemaining > 0 && (
                  <div className="mt-4 p-3 rounded-lg bg-warning/10 border border-warning/20">
                    <p className="text-sm text-warning flex items-center gap-2">
                      <AlertCircle className="h-4 w-4" />
                      <span>
                        <strong>{invoicingStats.totalRemaining}</strong> approved scripts are available for invoicing. 
                        Go to the Invoices page to create a new invoice.
                      </span>
                    </p>
                  </div>
                )}
                
                {invoicingStats.totalRemaining === 0 && invoicingStats.totalApproved > 0 && (
                  <div className="mt-4 p-3 rounded-lg bg-success/10 border border-success/20">
                    <p className="text-sm text-success flex items-center gap-2">
                      <CheckCircle className="h-4 w-4" />
                      <span>All approved scripts have been invoiced.</span>
                    </p>
                  </div>
                )}
              </CardContent>
            </Card>
          </div>
        </>
      )}
    </div>
  );
}
