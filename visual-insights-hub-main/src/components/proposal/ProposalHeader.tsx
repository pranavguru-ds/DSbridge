import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Calendar } from 'lucide-react';

interface ProposalHeaderProps {
  partner: string;
  customer: string;
  scope: string;
  scopeDate: string;
  onPartnerChange: (value: string) => void;
  onCustomerChange: (value: string) => void;
  onScopeChange: (value: string) => void;
  onScopeDateChange: (value: string) => void;
  readOnly?: boolean;
}

export function ProposalHeader({
  partner,
  customer,
  scope,
  scopeDate,
  onPartnerChange,
  onCustomerChange,
  onScopeChange,
  onScopeDateChange,
  readOnly = false,
}: ProposalHeaderProps) {
  return (
    <Card className="animate-fade-in">
      <CardHeader className="pb-4">
        <CardTitle className="text-lg font-semibold flex items-center gap-2">
          <Calendar className="h-5 w-5 text-primary" />
          Proposal Details
        </CardTitle>
      </CardHeader>
      <CardContent>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="space-y-2">
            <Label htmlFor="partner">Partner</Label>
            <Input
              id="partner"
              value={partner}
              onChange={(e) => onPartnerChange(e.target.value)}
              placeholder="Partner name"
              disabled={readOnly}
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="customer">Customer</Label>
            <Input
              id="customer"
              value={customer}
              onChange={(e) => onCustomerChange(e.target.value)}
              placeholder="Customer name"
              disabled={readOnly}
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="scope">Scope</Label>
            <Input
              id="scope"
              value={scope}
              onChange={(e) => onScopeChange(e.target.value)}
              placeholder="e.g., Source DB/ETL to Target DB/ETL"
              disabled={readOnly}
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="scopeDate">Scope Date</Label>
            <Input
              id="scopeDate"
              type="date"
              value={scopeDate}
              onChange={(e) => onScopeDateChange(e.target.value)}
              disabled={readOnly}
            />
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
