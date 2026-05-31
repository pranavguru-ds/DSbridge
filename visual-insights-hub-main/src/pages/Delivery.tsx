import { useState } from 'react';
import { AppLayout } from '@/components/AppLayout';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Progress } from '@/components/ui/progress';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from '@/components/ui/dialog';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Skeleton } from '@/components/ui/skeleton';
import { Loader2, Package, Eye, UserPlus, TrendingUp, Clock, CheckCircle, AlertCircle } from 'lucide-react';
import { useDeliveryProjects, useProjectManagers, useAssignProjectManager, DeliveryProject } from '@/hooks/useDelivery';
import { useAuthContext } from '@/contexts/AuthContext';
import { DeliveryDetails } from '@/components/DeliveryDetails';
import { cn } from '@/lib/utils';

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

function StatCardSkeleton({ delay = 0 }: { delay?: number }) {
  return (
    <Card className="animate-pulse" style={{ animationDelay: `${delay}ms` }}>
      <CardHeader className="flex flex-row items-center justify-between pb-2">
        <Skeleton className="h-4 w-24" />
        <Skeleton className="h-4 w-4 rounded" />
      </CardHeader>
      <CardContent>
        <Skeleton className="h-8 w-12" />
      </CardContent>
    </Card>
  );
}

function TableRowSkeleton({ delay = 0 }: { delay?: number }) {
  return (
    <TableRow className="animate-pulse" style={{ animationDelay: `${delay}ms` }}>
      <TableCell><Skeleton className="h-4 w-32" /></TableCell>
      <TableCell><Skeleton className="h-4 w-24" /></TableCell>
      <TableCell><Skeleton className="h-6 w-20 rounded-full" /></TableCell>
      <TableCell>
        <div className="flex items-center gap-2">
          <Skeleton className="h-2 w-24 rounded-full" />
          <Skeleton className="h-4 w-10" />
        </div>
      </TableCell>
      <TableCell className="text-center"><Skeleton className="h-4 w-8 mx-auto" /></TableCell>
      <TableCell className="text-center"><Skeleton className="h-4 w-8 mx-auto" /></TableCell>
      <TableCell className="text-center"><Skeleton className="h-4 w-8 mx-auto" /></TableCell>
      <TableCell className="text-center"><Skeleton className="h-4 w-8 mx-auto" /></TableCell>
      <TableCell><Skeleton className="h-6 w-20 rounded-full" /></TableCell>
      <TableCell className="text-right"><Skeleton className="h-8 w-16 ml-auto" /></TableCell>
    </TableRow>
  );
}

export default function Delivery() {
  const { isAdmin } = useAuthContext();
  const { data: projects, isLoading } = useDeliveryProjects();
  const { data: projectManagers } = useProjectManagers();
  const assignPM = useAssignProjectManager();
  
  const [selectedProject, setSelectedProject] = useState<DeliveryProject | null>(null);
  const [assignDialogOpen, setAssignDialogOpen] = useState(false);
  const [projectToAssign, setProjectToAssign] = useState<DeliveryProject | null>(null);
  const [selectedPMId, setSelectedPMId] = useState<string>('');

  const handleAssignPM = async () => {
    if (projectToAssign && selectedPMId) {
      await assignPM.mutateAsync({ 
        projectId: projectToAssign.id, 
        managerId: selectedPMId === 'unassign' ? null : selectedPMId 
      });
      setAssignDialogOpen(false);
      setProjectToAssign(null);
      setSelectedPMId('');
    }
  };

  const getStatusBadge = (status: string, progress: number) => {
    if (progress >= 100) {
      return (
        <Badge className="bg-success/10 text-success border-success/20 animate-fade-in">
          <CheckCircle className="h-3 w-3 mr-1" />
          Completed
        </Badge>
      );
    }
    if (progress > 0) {
      return (
        <Badge className="bg-primary/10 text-primary border-primary/20 animate-fade-in">
          <TrendingUp className="h-3 w-3 mr-1" />
          In Progress
        </Badge>
      );
    }
    return (
      <Badge variant="secondary" className="animate-fade-in">
        <Clock className="h-3 w-3 mr-1" />
        Pending
      </Badge>
    );
  };

  // Summary stats
  const totalProjects = projects?.length || 0;
  const completedProjects = projects?.filter(p => p.progress_percentage >= 100).length || 0;
  const inProgressProjects = projects?.filter(p => p.progress_percentage > 0 && p.progress_percentage < 100).length || 0;
  const totalApproved = projects?.reduce((sum, p) => sum + p.total_approved, 0) || 0;

  return (
    <AppLayout title="Delivery / Milestones" description="Track project deliverables and script approvals">
      <div className="p-6 space-y-6">
        {/* Summary Cards */}
        <div className="grid gap-4 md:grid-cols-4">
          {isLoading ? (
            <>
              <StatCardSkeleton delay={0} />
              <StatCardSkeleton delay={100} />
              <StatCardSkeleton delay={200} />
              <StatCardSkeleton delay={300} />
            </>
          ) : (
            <>
              <Card className="animate-fade-in hover:shadow-lg transition-all duration-300 hover:-translate-y-1">
                <CardHeader className="flex flex-row items-center justify-between pb-2">
                  <CardTitle className="text-sm font-medium text-muted-foreground">Total Projects</CardTitle>
                  <Package className="h-4 w-4 text-muted-foreground" />
                </CardHeader>
                <CardContent>
                  <div className="text-2xl font-bold">{totalProjects}</div>
                </CardContent>
              </Card>
              
              <Card className="animate-fade-in hover:shadow-lg transition-all duration-300 hover:-translate-y-1" style={{ animationDelay: '100ms' }}>
                <CardHeader className="flex flex-row items-center justify-between pb-2">
                  <CardTitle className="text-sm font-medium text-muted-foreground">In Progress</CardTitle>
                  <TrendingUp className="h-4 w-4 text-primary" />
                </CardHeader>
                <CardContent>
                  <div className="text-2xl font-bold text-primary">{inProgressProjects}</div>
                </CardContent>
              </Card>
              
              <Card className="animate-fade-in hover:shadow-lg transition-all duration-300 hover:-translate-y-1" style={{ animationDelay: '200ms' }}>
                <CardHeader className="flex flex-row items-center justify-between pb-2">
                  <CardTitle className="text-sm font-medium text-muted-foreground">Completed</CardTitle>
                  <CheckCircle className="h-4 w-4 text-success" />
                </CardHeader>
                <CardContent>
                  <div className="text-2xl font-bold text-success">{completedProjects}</div>
                </CardContent>
              </Card>
              
              <Card className="animate-fade-in hover:shadow-lg transition-all duration-300 hover:-translate-y-1" style={{ animationDelay: '300ms' }}>
                <CardHeader className="flex flex-row items-center justify-between pb-2">
                  <CardTitle className="text-sm font-medium text-muted-foreground">Total Approved Scripts</CardTitle>
                  <AlertCircle className="h-4 w-4 text-warning" />
                </CardHeader>
                <CardContent>
                  <div className="text-2xl font-bold">{totalApproved}</div>
                </CardContent>
              </Card>
            </>
          )}
        </div>

        {/* Projects Table */}
        <Card className="animate-fade-in overflow-hidden" style={{ animationDelay: '400ms' }}>
          <CardHeader>
            <CardTitle>Delivery Projects</CardTitle>
            <CardDescription>
              Projects from Closed Won opportunities with script tracking
            </CardDescription>
          </CardHeader>
          <CardContent>
            {isLoading ? (
              <div className="overflow-x-auto">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Deal Name</TableHead>
                      <TableHead>Partner</TableHead>
                      <TableHead>Project Manager</TableHead>
                      <TableHead className="text-center">Progress</TableHead>
                      <TableHead className="text-center">Planned</TableHead>
                      <TableHead className="text-center">Delivered</TableHead>
                      <TableHead className="text-center">Approved</TableHead>
                      <TableHead className="text-center">Pending</TableHead>
                      <TableHead>Status</TableHead>
                      <TableHead className="text-right">Actions</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {[...Array(5)].map((_, i) => (
                      <TableRowSkeleton key={i} delay={i * 50} />
                    ))}
                  </TableBody>
                </Table>
              </div>
            ) : projects?.length === 0 ? (
              <div className="flex flex-col items-center justify-center py-12 text-center animate-fade-in">
                <div className="h-16 w-16 rounded-full bg-muted flex items-center justify-center mb-4 animate-pulse">
                  <Package className="h-8 w-8 text-muted-foreground" />
                </div>
                <h3 className="text-lg font-semibold mb-2">No Delivery Projects Yet</h3>
                <p className="text-muted-foreground max-w-md">
                  Delivery projects are automatically created when an opportunity stage is changed to "Closed Won".
                </p>
              </div>
            ) : (
              <div className="overflow-x-auto">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Deal Name</TableHead>
                      <TableHead>Partner</TableHead>
                      <TableHead>Project Manager</TableHead>
                      <TableHead className="text-center">Progress</TableHead>
                      <TableHead className="text-center">Planned</TableHead>
                      <TableHead className="text-center">Delivered</TableHead>
                      <TableHead className="text-center">Approved</TableHead>
                      <TableHead className="text-center">Pending</TableHead>
                      <TableHead>Status</TableHead>
                      <TableHead className="text-right">Actions</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {projects?.map((project, index) => (
                      <TableRow 
                        key={project.id}
                        className="animate-fade-in hover:bg-muted/50 transition-colors"
                        style={{ animationDelay: `${(index + 1) * 50}ms` }}
                      >
                        <TableCell className="font-medium">{project.deal_name}</TableCell>
                        <TableCell>{project.partner}</TableCell>
                        <TableCell>
                          {project.project_manager_name ? (
                            <Badge variant="outline" className="font-normal">
                              {project.project_manager_name}
                            </Badge>
                          ) : (
                            <span className="text-muted-foreground text-sm">Unassigned</span>
                          )}
                        </TableCell>
                        <TableCell>
                          <div className="flex items-center gap-2 min-w-[120px]">
                            <Progress 
                              value={project.progress_percentage} 
                              className={cn(
                                "h-2 flex-1",
                                project.progress_percentage >= 100 && "bg-success/20"
                              )}
                            />
                            <span className="text-sm font-medium w-12 text-right">
                              {project.progress_percentage}%
                            </span>
                          </div>
                        </TableCell>
                        <TableCell className="text-center font-medium">{project.total_planned}</TableCell>
                        <TableCell className="text-center text-primary font-medium">{project.total_delivered}</TableCell>
                        <TableCell className="text-center text-success font-medium">{project.total_approved}</TableCell>
                        <TableCell className="text-center text-warning font-medium">{project.total_pending}</TableCell>
                        <TableCell>{getStatusBadge(project.status, project.progress_percentage)}</TableCell>
                        <TableCell className="text-right">
                          <div className="flex items-center justify-end gap-2">
                            <Button
                              variant="ghost"
                              size="icon"
                              onClick={() => setSelectedProject(project)}
                              className="hover:bg-primary/10 hover:text-primary transition-colors"
                            >
                              <Eye className="h-4 w-4" />
                            </Button>
                            {isAdmin && (
                              <Button
                                variant="ghost"
                                size="icon"
                                onClick={() => {
                                  setProjectToAssign(project);
                                  setSelectedPMId(project.project_manager_id || '');
                                  setAssignDialogOpen(true);
                                }}
                                className="hover:bg-primary/10 hover:text-primary transition-colors"
                              >
                                <UserPlus className="h-4 w-4" />
                              </Button>
                            )}
                          </div>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Project Details Dialog */}
      <Dialog open={!!selectedProject} onOpenChange={() => setSelectedProject(null)}>
        <DialogContent className="max-w-4xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle className="text-xl">Delivery Details</DialogTitle>
            <DialogDescription>
              {selectedProject?.deal_name} - {selectedProject?.partner}
            </DialogDescription>
          </DialogHeader>
          {selectedProject && (
            <DeliveryDetails 
              project={selectedProject} 
              onClose={() => setSelectedProject(null)} 
            />
          )}
        </DialogContent>
      </Dialog>

      {/* Assign PM Dialog */}
      <Dialog open={assignDialogOpen} onOpenChange={setAssignDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Assign Project Manager</DialogTitle>
            <DialogDescription>
              Select a project manager for "{projectToAssign?.deal_name}"
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4 py-4">
            <Select value={selectedPMId} onValueChange={setSelectedPMId}>
              <SelectTrigger>
                <SelectValue placeholder="Select a project manager" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="unassign">-- Unassign --</SelectItem>
                {projectManagers?.map(pm => (
                  <SelectItem key={pm.user_id} value={pm.user_id}>
                    {pm.full_name || pm.email}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            <div className="flex justify-end gap-3">
              <Button variant="outline" onClick={() => setAssignDialogOpen(false)}>
                Cancel
              </Button>
              <Button onClick={handleAssignPM} disabled={assignPM.isPending}>
                {assignPM.isPending && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                Assign
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </AppLayout>
  );
}
