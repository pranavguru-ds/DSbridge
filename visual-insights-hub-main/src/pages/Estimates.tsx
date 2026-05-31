import { AppLayout } from '@/components/AppLayout';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { ObjectSummary } from '@/components/estimates/ObjectSummary';
import { ToolTMCalculation } from '@/components/estimates/ToolTMCalculation';
import { ManualEffortComplexity } from '@/components/estimates/ManualEffortComplexity';

const Estimates = () => {
  return (
    <AppLayout title="Estimates" description="Generate estimates with object summaries and calculations">
      <div className="p-6 space-y-6">
        <Tabs defaultValue="object-summary" className="space-y-4">
          <TabsList className="grid w-full grid-cols-3 lg:w-auto lg:inline-grid">
            <TabsTrigger value="object-summary">Object Summary</TabsTrigger>
            <TabsTrigger value="tool-tm">Tool + T&M Calculation</TabsTrigger>
            <TabsTrigger value="manual-effort">Manual Effort & Time Complexity</TabsTrigger>
          </TabsList>

          <TabsContent value="object-summary" className="space-y-4">
            <ObjectSummary />
          </TabsContent>

          <TabsContent value="tool-tm" className="space-y-4">
            <ToolTMCalculation />
          </TabsContent>

          <TabsContent value="manual-effort" className="space-y-4">
            <ManualEffortComplexity />
          </TabsContent>
        </Tabs>
      </div>
    </AppLayout>
  );
};

export default Estimates;
