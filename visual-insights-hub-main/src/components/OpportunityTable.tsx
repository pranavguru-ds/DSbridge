import { useState } from 'react';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Opportunity, DealType, Stage } from '@/types/opportunity';
import { StageBadge } from './StageBadge';
import { DealTypeBadge } from './DealTypeBadge';
import { Eye, Search, Pencil } from 'lucide-react';

interface OpportunityTableProps {
  opportunities: Opportunity[];
  onViewDetails: (opportunity: Opportunity) => void;
  onEditOpportunity?: (opportunity: Opportunity) => void;
}

export function OpportunityTable({ opportunities, onViewDetails, onEditOpportunity }: OpportunityTableProps) {
  const [searchTerm, setSearchTerm] = useState('');
  const [filterDealType, setFilterDealType] = useState<string>('all');
  const [filterStage, setFilterStage] = useState<string>('all');

  const filteredOpportunities = opportunities.filter((opp) => {
    const matchesSearch = 
      opp.dealName.toLowerCase().includes(searchTerm.toLowerCase()) ||
      opp.partner.toLowerCase().includes(searchTerm.toLowerCase()) ||
      opp.contactName.toLowerCase().includes(searchTerm.toLowerCase());
    
    const matchesDealType = filterDealType === 'all' || opp.dealType === filterDealType;
    const matchesStage = filterStage === 'all' || opp.stage === filterStage;

    return matchesSearch && matchesDealType && matchesStage;
  });

  const formatCurrency = (amount?: number) => {
    if (!amount) return '-';
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: 'USD',
      minimumFractionDigits: 0,
    }).format(amount);
  };

  const formatDate = (date?: string) => {
    if (!date) return '-';
    return new Date(date).toLocaleDateString('en-US', {
      month: 'short',
      day: 'numeric',
      year: 'numeric',
    });
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
        <div className="relative flex-1 max-w-sm">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            placeholder="Search opportunities..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="pl-9"
          />
        </div>
        <div className="flex gap-2">
          <Select value={filterDealType} onValueChange={setFilterDealType}>
            <SelectTrigger className="w-[150px]">
              <SelectValue placeholder="Deal Type" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Types</SelectItem>
              <SelectItem value="Cold">Cold</SelectItem>
              <SelectItem value="Warm">Warm</SelectItem>
              <SelectItem value="Active">Active</SelectItem>
              <SelectItem value="Prospect">Prospect</SelectItem>
            </SelectContent>
          </Select>
          <Select value={filterStage} onValueChange={setFilterStage}>
            <SelectTrigger className="w-[180px]">
              <SelectValue placeholder="Stage" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Stages</SelectItem>
              <SelectItem value="Qualification">Qualification</SelectItem>
              <SelectItem value="Platform Demo">Platform Demo</SelectItem>
              <SelectItem value="Proof Of Concept (POC)">POC</SelectItem>
              <SelectItem value="Proposal/Price Quote">Proposal</SelectItem>
              <SelectItem value="Negotiation/Review">Negotiation</SelectItem>
              <SelectItem value="Closed Won">Closed Won</SelectItem>
              <SelectItem value="Closed Lost">Closed Lost</SelectItem>
            </SelectContent>
          </Select>
        </div>
      </div>

      <div className="rounded-lg border bg-card">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Deal Name</TableHead>
              <TableHead>Partner</TableHead>
              <TableHead>Type</TableHead>
              <TableHead>Product</TableHead>
              <TableHead>Amount</TableHead>
              <TableHead>Total Scripts</TableHead>
              <TableHead>Stage</TableHead>
              <TableHead>Closing Date</TableHead>
              <TableHead className="w-[100px]">Actions</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {filteredOpportunities.length === 0 ? (
              <TableRow>
                <TableCell colSpan={10} className="h-24 text-center text-muted-foreground">
                  No opportunities found.
                </TableCell>
              </TableRow>
            ) : (
              filteredOpportunities.map((opp) => (
                <TableRow key={opp.id} className="cursor-pointer hover:bg-muted/50" onClick={() => onViewDetails(opp)}>
                  <TableCell className="font-medium">{opp.dealName}</TableCell>
                  <TableCell className="text-muted-foreground">{opp.partner}</TableCell>
                  <TableCell>
                    <DealTypeBadge type={opp.dealType} />
                  </TableCell>
                  <TableCell className="text-sm">{opp.productType}</TableCell>
                  <TableCell className="font-medium">{formatCurrency(opp.amount)}</TableCell>
                  <TableCell className="text-center font-medium">{opp.totalScriptCount || 0}</TableCell>
                  <TableCell>
                    <StageBadge stage={opp.stage} />
                  </TableCell>
                  <TableCell className="text-muted-foreground">{formatDate(opp.closingDate)}</TableCell>
                  <TableCell>
                    <div className="flex gap-1">
                      <Button
                        variant="ghost"
                        size="icon"
                        onClick={(e) => {
                          e.stopPropagation();
                          onViewDetails(opp);
                        }}
                      >
                        <Eye className="h-4 w-4" />
                      </Button>
                      {onEditOpportunity && (
                        <Button
                          variant="ghost"
                          size="icon"
                          onClick={(e) => {
                            e.stopPropagation();
                            onEditOpportunity(opp);
                          }}
                        >
                          <Pencil className="h-4 w-4" />
                        </Button>
                      )}
                    </div>
                  </TableCell>
                </TableRow>
              ))
            )}
          </TableBody>
        </Table>
      </div>
    </div>
  );
}
