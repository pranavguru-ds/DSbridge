import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Opportunity, ScriptEntry } from '@/types/opportunity';
import { StageBadge } from './StageBadge';
import { DealTypeBadge } from './DealTypeBadge';
import { Badge } from '@/components/ui/badge';
import { Separator } from '@/components/ui/separator';

interface OpportunityDetailsProps {
  opportunity: Opportunity | null;
  open: boolean;
  onClose: () => void;
}

function ScriptList({ scripts, label }: { scripts?: ScriptEntry[]; label: string }) {
  if (!scripts || scripts.length === 0) return null;
  
  const total = scripts.reduce((sum, s) => sum + s.count, 0);
  
  return (
    <div>
      <h4 className="text-sm font-semibold text-muted-foreground mb-2">{label}</h4>
      <div className="space-y-1">
        {scripts.map((script, idx) => (
          <div key={idx} className="flex justify-between text-sm">
            <span>{script.type}</span>
            <span className="font-medium">{script.count}</span>
          </div>
        ))}
        <div className="flex justify-between text-sm font-semibold border-t pt-1 mt-1">
          <span>Subtotal</span>
          <span>{total}</span>
        </div>
      </div>
    </div>
  );
}

export function OpportunityDetails({ opportunity, open, onClose }: OpportunityDetailsProps) {
  if (!opportunity) return null;

  const formatCurrency = (amount?: number) => {
    if (!amount) return 'Not specified';
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: 'USD',
      minimumFractionDigits: 0,
    }).format(amount);
  };

  const formatDate = (date?: string) => {
    if (!date) return 'Not set';
    return new Date(date).toLocaleDateString('en-US', {
      month: 'long',
      day: 'numeric',
      year: 'numeric',
    });
  };

  const hasScripts = 
    (opportunity.sourceDbScripts?.length || 0) > 0 ||
    (opportunity.targetDbScripts?.length || 0) > 0 ||
    (opportunity.sourceEtlScripts?.length || 0) > 0 ||
    (opportunity.targetEtlScripts?.length || 0) > 0;

  return (
    <Dialog open={open} onOpenChange={onClose}>
      <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="text-2xl">{opportunity.dealName}</DialogTitle>
        </DialogHeader>
        
        <div className="space-y-6 py-4">
          <div className="flex flex-wrap gap-2">
            <DealTypeBadge type={opportunity.dealType} />
            <StageBadge stage={opportunity.stage} />
            <Badge variant="outline">{opportunity.platform}</Badge>
            {opportunity.totalScriptCount !== undefined && opportunity.totalScriptCount > 0 && (
              <Badge variant="secondary">Total Scripts: {opportunity.totalScriptCount}</Badge>
            )}
          </div>

          <Separator />

          <div className="grid grid-cols-2 gap-6">
            <div>
              <h4 className="text-sm font-semibold text-muted-foreground mb-1">Partner</h4>
              <p className="text-base">{opportunity.partner}</p>
            </div>
            <div>
              <h4 className="text-sm font-semibold text-muted-foreground mb-1">Contact</h4>
              <p className="text-base">{opportunity.contactName}</p>
            </div>
            <div>
              <h4 className="text-sm font-semibold text-muted-foreground mb-1">Product Type</h4>
              <p className="text-base">{opportunity.productType}</p>
            </div>
            <div>
              <h4 className="text-sm font-semibold text-muted-foreground mb-1">Amount</h4>
              <p className="text-base font-semibold text-primary">{formatCurrency(opportunity.amount)}</p>
            </div>
          </div>

          <Separator />

          <div className="grid grid-cols-2 gap-6">
            <div>
              <h4 className="text-sm font-semibold text-muted-foreground mb-1">Opening Date</h4>
              <p className="text-base">{formatDate(opportunity.openingDate)}</p>
            </div>
            <div>
              <h4 className="text-sm font-semibold text-muted-foreground mb-1">Expected Closing</h4>
              <p className="text-base">{formatDate(opportunity.closingDate)}</p>
            </div>
          </div>

          {(opportunity.sourceDbTech || opportunity.targetDbTech) && (
            <>
              <Separator />
              <div>
                <h3 className="text-lg font-semibold mb-4">Technical Details</h3>
                <div className="grid grid-cols-2 gap-6">
                  {opportunity.sourceDbTech && (
                    <div>
                      <h4 className="text-sm font-semibold text-muted-foreground mb-1">Source Database</h4>
                      <p className="text-base">{opportunity.sourceDbTech}</p>
                    </div>
                  )}
                  {opportunity.targetDbTech && (
                    <div>
                      <h4 className="text-sm font-semibold text-muted-foreground mb-1">Target Database</h4>
                      <p className="text-base">{opportunity.targetDbTech}</p>
                    </div>
                  )}
                  {opportunity.sourceEtlTech && (
                    <div>
                      <h4 className="text-sm font-semibold text-muted-foreground mb-1">Source ETL</h4>
                      <p className="text-base">{opportunity.sourceEtlTech}</p>
                    </div>
                  )}
                  {opportunity.targetEtlTech && (
                    <div>
                      <h4 className="text-sm font-semibold text-muted-foreground mb-1">Target ETL</h4>
                      <p className="text-base">{opportunity.targetEtlTech}</p>
                    </div>
                  )}
                </div>
              </div>
            </>
          )}

          {hasScripts && (
            <>
              <Separator />
              <div>
                <h3 className="text-lg font-semibold mb-4">Script Details</h3>
                <div className="grid grid-cols-2 gap-6">
                  <ScriptList scripts={opportunity.sourceDbScripts} label="Source DB Scripts" />
                  <ScriptList scripts={opportunity.targetDbScripts} label="Target DB Scripts" />
                  <ScriptList scripts={opportunity.sourceEtlScripts} label="Source ETL Scripts" />
                  <ScriptList scripts={opportunity.targetEtlScripts} label="Target ETL Scripts" />
                </div>
                <div className="mt-4 p-3 bg-muted rounded-lg">
                  <div className="flex justify-between font-semibold">
                    <span>Total Script Count</span>
                    <span className="text-primary">{opportunity.totalScriptCount || 0}</span>
                  </div>
                </div>
              </div>
            </>
          )}

          {opportunity.comments && (
            <>
              <Separator />
              <div>
                <h4 className="text-sm font-semibold text-muted-foreground mb-2">Comments</h4>
                <p className="text-base leading-relaxed">{opportunity.comments}</p>
              </div>
            </>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
}
