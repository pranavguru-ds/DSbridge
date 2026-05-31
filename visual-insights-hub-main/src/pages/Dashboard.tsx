import { AppLayout } from '@/components/AppLayout';
import { MetricCard } from '@/components/MetricCard';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { DollarSign, TrendingUp, Briefcase, Target, FileText, CheckCircle } from 'lucide-react';
import { useInvoices } from '@/hooks/useInvoices';
import { useOpportunities } from '@/hooks/useOpportunities';
import { Link } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { useAuthContext } from '@/contexts/AuthContext';

export default function Dashboard() {
  const { data: invoices } = useInvoices();
  const { data: opportunities = [] } = useOpportunities();
  const { roles } = useAuthContext();

  const isProjectManager = roles.includes('project_manager') && !roles.includes('admin');

  // Calculate opportunity metrics
  const totalPipelineValue = opportunities.reduce((sum, opp) => sum + (opp.amount || 0), 0);
  const activeDeals = opportunities.filter(opp => opp.deal_type === 'Active').length;
  const closedWon = opportunities.filter(opp => opp.stage === 'Closed Won').length;
  const avgDealSize = totalPipelineValue / (opportunities.length || 1);

  // Calculate invoice metrics
  const totalInvoiceValue = invoices?.reduce((sum, inv) => sum + Number(inv.total), 0) || 0;
  const paidInvoices = invoices?.filter(inv => inv.status === 'paid').length || 0;

  // Get recent activities (last 5 opportunities by closing date)
  const recentOpportunities = [...opportunities]
    .sort((a, b) => {
      const dateA = a.closing_date ? new Date(a.closing_date).getTime() : 0;
      const dateB = b.closing_date ? new Date(b.closing_date).getTime() : 0;
      return dateB - dateA;
    })
    .slice(0, 5);

  // Stage distribution
  const stageDistribution = opportunities.reduce((acc, opp) => {
    acc[opp.stage] = (acc[opp.stage] || 0) + 1;
    return acc;
  }, {} as Record<string, number>);

  return (
    <AppLayout title="Dashboard" description="Overview of your sales performance">
      <div className="p-6 space-y-6">
        {/* Key Metrics */}
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
          {!isProjectManager && (
            <MetricCard
              title="Total Pipeline Value"
              value={new Intl.NumberFormat('en-US', {
                style: 'currency',
                currency: 'USD',
                minimumFractionDigits: 0,
              }).format(totalPipelineValue)}
              icon={DollarSign}
              trend={{ value: '+12.5% from last month', positive: true }}
            />
          )}
          <MetricCard
            title="Active Deals"
            value={activeDeals}
            icon={Briefcase}
          />
          <MetricCard
            title="Closed Won"
            value={closedWon}
            icon={Target}
            trend={{ value: '20% win rate', positive: true }}
          />
          {!isProjectManager && (
            <MetricCard
              title="Avg Deal Size"
              value={new Intl.NumberFormat('en-US', {
                style: 'currency',
                currency: 'USD',
                minimumFractionDigits: 0,
              }).format(avgDealSize)}
              icon={TrendingUp}
            />
          )}
        </div>

        {/* Secondary Metrics - Hidden for Project Managers */}
        {!isProjectManager && (
          <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
            <MetricCard
              title="Total Invoices"
              value={invoices?.length || 0}
              icon={FileText}
            />
            <MetricCard
              title="Invoice Value"
              value={new Intl.NumberFormat('en-US', {
                style: 'currency',
                currency: 'USD',
                minimumFractionDigits: 0,
              }).format(totalInvoiceValue)}
              icon={DollarSign}
            />
            <MetricCard
              title="Paid Invoices"
              value={paidInvoices}
              icon={CheckCircle}
            />
          </div>
        )}

        {/* Content Grid */}
        <div className="grid gap-6 lg:grid-cols-2">
          {/* Recent Opportunities */}
          <Card>
            <CardHeader className="flex flex-row items-center justify-between">
              <CardTitle className="text-lg">Recent Opportunities</CardTitle>
              {!isProjectManager && (
                <Link to="/opportunities">
                  <Button variant="ghost" size="sm">View All</Button>
                </Link>
              )}
            </CardHeader>
            <CardContent className="space-y-4">
              {recentOpportunities.length === 0 ? (
                <p className="text-sm text-muted-foreground text-center py-4">No opportunities yet</p>
              ) : (
                recentOpportunities.map((opp) => (
                  <div key={opp.id} className="flex items-center justify-between p-3 rounded-lg bg-muted/50">
                    <div className="space-y-1">
                      <p className="font-medium text-sm">{opp.deal_name}</p>
                      <p className="text-xs text-muted-foreground">{opp.contact_name}</p>
                    </div>
                    <div className="text-right">
                      {!isProjectManager && (
                        <p className="font-medium text-sm">
                          ${(opp.amount || 0).toLocaleString()}
                        </p>
                      )}
                      <Badge variant="outline" className="text-xs">
                        {opp.stage}
                      </Badge>
                    </div>
                  </div>
                ))
              )}
            </CardContent>
          </Card>

          {/* Stage Distribution */}
          <Card>
            <CardHeader>
              <CardTitle className="text-lg">Pipeline by Stage</CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              {Object.keys(stageDistribution).length === 0 ? (
                <p className="text-sm text-muted-foreground text-center py-4">No data available</p>
              ) : (
                Object.entries(stageDistribution).map(([stage, count]) => {
                  const percentage = Math.round((count / opportunities.length) * 100);
                  return (
                    <div key={stage} className="space-y-2">
                      <div className="flex items-center justify-between text-sm">
                        <span className="truncate flex-1">{stage}</span>
                        <span className="font-medium ml-2">{count} ({percentage}%)</span>
                      </div>
                      <div className="h-2 rounded-full bg-muted overflow-hidden">
                        <div
                          className="h-full rounded-full bg-primary transition-all"
                          style={{ width: `${percentage}%` }}
                        />
                      </div>
                    </div>
                  );
                })
              )}
            </CardContent>
          </Card>
        </div>

        {/* Quick Actions - Hidden for Project Managers */}
        {!isProjectManager && (
          <Card>
            <CardHeader>
              <CardTitle className="text-lg">Quick Actions</CardTitle>
            </CardHeader>
            <CardContent className="flex flex-wrap gap-3">
              <Link to="/opportunities">
                <Button variant="outline" className="gap-2">
                  <Target className="h-4 w-4" />
                  New Opportunity
                </Button>
              </Link>
              <Link to="/invoices">
                <Button variant="outline" className="gap-2">
                  <FileText className="h-4 w-4" />
                  Create Invoice
                </Button>
              </Link>
            </CardContent>
          </Card>
        )}
      </div>
    </AppLayout>
  );
}
