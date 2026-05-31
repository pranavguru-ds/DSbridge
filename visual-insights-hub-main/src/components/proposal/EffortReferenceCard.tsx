import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Info } from 'lucide-react';
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from '@/components/ui/accordion';

interface EffortRow {
  scriptType: string;
  complexity: string;
  postAutomationHrs: string;
  manualBuildHrs: string;
  tluRange: string;
  lastMile: number;
  syntaxValidation: number;
  bugFix: number;
  totalEffort: number;
  automationPercent: string;
}

const dbEffortData: EffortRow[] = [
  { scriptType: 'DB SQL (Views, SPs, Functions, Package)', complexity: 'Simple', postAutomationHrs: '1.8 hrs', manualBuildHrs: '3 hrs', tluRange: '<25', lastMile: 0.81, syntaxValidation: 0.5, bugFix: 0.5, totalEffort: 1.81, automationPercent: '90%' },
  { scriptType: '', complexity: 'Medium', postAutomationHrs: '3.7 hrs', manualBuildHrs: '6 hrs', tluRange: '25-50', lastMile: 1.22, syntaxValidation: 1, bugFix: 1.5, totalEffort: 3.72, automationPercent: '80%' },
  { scriptType: '', complexity: 'Complex', postAutomationHrs: '5.4 hrs', manualBuildHrs: '12 hrs', tluRange: '50-75', lastMile: 2.44, syntaxValidation: 1, bugFix: 2, totalEffort: 5.44, automationPercent: '75%' },
  { scriptType: '', complexity: 'Very Complex', postAutomationHrs: '7.25 hrs', manualBuildHrs: '18 hrs', tluRange: '75-100', lastMile: 3.25, syntaxValidation: 2, bugFix: 2, totalEffort: 7.25, automationPercent: '75%' },
];

const etlEffortData: EffortRow[] = [
  { scriptType: 'ETL Conversion - Job Conversions', complexity: 'Simple', postAutomationHrs: '2 hrs', manualBuildHrs: '6 hrs', tluRange: '<25', lastMile: 1, syntaxValidation: 0.5, bugFix: 0.5, totalEffort: 2.0, automationPercent: '70%' },
  { scriptType: '', complexity: 'Medium', postAutomationHrs: '4 hrs', manualBuildHrs: '12 hrs', tluRange: '25-50', lastMile: 1.5, syntaxValidation: 1, bugFix: 1.5, totalEffort: 4.0, automationPercent: '70%' },
  { scriptType: '', complexity: 'Complex', postAutomationHrs: '6 hrs', manualBuildHrs: '24 hrs', tluRange: '50-75', lastMile: 3, syntaxValidation: 1, bugFix: 2, totalEffort: 6.0, automationPercent: '65%' },
  { scriptType: '', complexity: 'Very Complex', postAutomationHrs: '8 hrs', manualBuildHrs: '40 hrs', tluRange: '75-100', lastMile: 4, syntaxValidation: 2, bugFix: 2, totalEffort: 8.0, automationPercent: '55%' },
];

const EffortTable = ({ data, title }: { data: EffortRow[]; title: string }) => (
  <div className="space-y-2">
    <h4 className="font-medium text-sm text-muted-foreground">{title}</h4>
    <Table>
      <TableHeader>
        <TableRow>
          <TableHead>Complexity</TableHead>
          <TableHead className="text-right">Post-Auto (hrs)</TableHead>
          <TableHead className="text-right">Manual Build (hrs)</TableHead>
          <TableHead>TLU Range</TableHead>
          <TableHead className="text-right">Last Mile</TableHead>
          <TableHead className="text-right">Syntax Val</TableHead>
          <TableHead className="text-right">Bug Fix</TableHead>
          <TableHead className="text-right">Total Effort</TableHead>
          <TableHead className="text-right">Automation %</TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {data.map((row, idx) => (
          <TableRow key={idx}>
            <TableCell>
              <span className={`inline-flex items-center px-2 py-1 rounded-full text-xs font-medium ${
                row.complexity === 'Simple' ? 'bg-green-100 text-green-800 dark:bg-green-900/30 dark:text-green-400' :
                row.complexity === 'Medium' ? 'bg-yellow-100 text-yellow-800 dark:bg-yellow-900/30 dark:text-yellow-400' :
                row.complexity === 'Complex' ? 'bg-orange-100 text-orange-800 dark:bg-orange-900/30 dark:text-orange-400' :
                'bg-red-100 text-red-800 dark:bg-red-900/30 dark:text-red-400'
              }`}>
                {row.complexity}
              </span>
            </TableCell>
            <TableCell className="text-right">{row.postAutomationHrs}</TableCell>
            <TableCell className="text-right">{row.manualBuildHrs}</TableCell>
            <TableCell>{row.tluRange}</TableCell>
            <TableCell className="text-right">{row.lastMile}</TableCell>
            <TableCell className="text-right">{row.syntaxValidation}</TableCell>
            <TableCell className="text-right">{row.bugFix}</TableCell>
            <TableCell className="text-right font-medium">{row.totalEffort}</TableCell>
            <TableCell className="text-right">
              <span className="text-green-600 dark:text-green-400 font-medium">{row.automationPercent}</span>
            </TableCell>
          </TableRow>
        ))}
      </TableBody>
    </Table>
  </div>
);

export function EffortReferenceCard() {
  return (
    <Card className="animate-fade-in">
      <CardHeader className="pb-4">
        <CardTitle className="text-lg font-semibold flex items-center gap-2">
          <Info className="h-5 w-5 text-primary" />
          Effort Reference Tables
        </CardTitle>
      </CardHeader>
      <CardContent>
        <Accordion type="single" collapsible className="w-full">
          <AccordionItem value="db">
            <AccordionTrigger>DB SQL Effort Matrix (With Automation)</AccordionTrigger>
            <AccordionContent>
              <EffortTable data={dbEffortData} title="DB SQL (Views, Stored Procedures, Functions, Oracle Package)" />
            </AccordionContent>
          </AccordionItem>
          <AccordionItem value="etl">
            <AccordionTrigger>ETL Effort Matrix (With Automation)</AccordionTrigger>
            <AccordionContent>
              <EffortTable data={etlEffortData} title="ETL Conversion - Job Conversions" />
            </AccordionContent>
          </AccordionItem>
        </Accordion>
      </CardContent>
    </Card>
  );
}
