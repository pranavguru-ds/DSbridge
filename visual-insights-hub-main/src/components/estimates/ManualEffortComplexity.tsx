import { useState } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Plus, Trash2, Clock, AlertTriangle } from 'lucide-react';

interface EffortItem {
  id: string;
  taskName: string;
  description: string;
  complexity: 'Low' | 'Medium' | 'High' | 'Critical';
  estimatedHours: number;
  resources: number;
  totalEffort: number;
  riskLevel: 'Low' | 'Medium' | 'High';
  notes: string;
}

const complexityMultipliers = {
  Low: 1,
  Medium: 1.5,
  High: 2,
  Critical: 3
};

const complexityColors = {
  Low: 'text-green-600 bg-green-100 dark:bg-green-900/30 dark:text-green-400',
  Medium: 'text-yellow-600 bg-yellow-100 dark:bg-yellow-900/30 dark:text-yellow-400',
  High: 'text-orange-600 bg-orange-100 dark:bg-orange-900/30 dark:text-orange-400',
  Critical: 'text-red-600 bg-red-100 dark:bg-red-900/30 dark:text-red-400'
};

const riskColors = {
  Low: 'text-green-600',
  Medium: 'text-yellow-600',
  High: 'text-red-600'
};

export function ManualEffortComplexity() {
  const [items, setItems] = useState<EffortItem[]>([
    { 
      id: '1', 
      taskName: '', 
      description: '', 
      complexity: 'Low', 
      estimatedHours: 0, 
      resources: 1, 
      totalEffort: 0,
      riskLevel: 'Low',
      notes: ''
    }
  ]);

  const [contingencyPercent, setContingencyPercent] = useState<number>(20);

  const addItem = () => {
    setItems([
      ...items,
      {
        id: Date.now().toString(),
        taskName: '',
        description: '',
        complexity: 'Low',
        estimatedHours: 0,
        resources: 1,
        totalEffort: 0,
        riskLevel: 'Low',
        notes: ''
      }
    ]);
  };

  const removeItem = (id: string) => {
    if (items.length > 1) {
      setItems(items.filter(item => item.id !== id));
    }
  };

  const updateItem = (id: string, field: keyof EffortItem, value: string | number) => {
    setItems(items.map(item => {
      if (item.id !== id) return item;
      
      const updated = { ...item, [field]: value };
      
      // Recalculate total effort when relevant fields change
      if (field === 'estimatedHours' || field === 'resources' || field === 'complexity') {
        const multiplier = complexityMultipliers[updated.complexity as keyof typeof complexityMultipliers];
        updated.totalEffort = updated.estimatedHours * updated.resources * multiplier;
      }
      
      return updated;
    }));
  };

  const totalBaseHours = items.reduce((sum, item) => sum + item.estimatedHours, 0);
  const totalEffort = items.reduce((sum, item) => sum + item.totalEffort, 0);
  const contingencyHours = totalEffort * (contingencyPercent / 100);
  const grandTotalHours = totalEffort + contingencyHours;

  const highRiskCount = items.filter(item => item.riskLevel === 'High').length;
  const criticalComplexityCount = items.filter(item => item.complexity === 'Critical' || item.complexity === 'High').length;

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <CardTitle>Manual Effort & Time Complexity</CardTitle>
          <CardDescription>
            Define manual tasks with complexity factors and risk assessments
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label htmlFor="contingency">Contingency Buffer (%)</Label>
              <Input
                id="contingency"
                type="number"
                min="0"
                max="100"
                value={contingencyPercent}
                onChange={(e) => setContingencyPercent(parseInt(e.target.value) || 0)}
              />
              <p className="text-xs text-muted-foreground">
                Additional buffer added to total estimate for unforeseen circumstances
              </p>
            </div>
          </div>

          <div className="overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead className="w-[180px]">Task Name</TableHead>
                  <TableHead className="w-[200px]">Description</TableHead>
                  <TableHead className="w-[120px]">Complexity</TableHead>
                  <TableHead className="w-[100px]">Base Hours</TableHead>
                  <TableHead className="w-[90px]">Resources</TableHead>
                  <TableHead className="w-[110px]">Total Effort</TableHead>
                  <TableHead className="w-[100px]">Risk Level</TableHead>
                  <TableHead className="w-[150px]">Notes</TableHead>
                  <TableHead className="w-[60px]">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {items.map((item) => (
                  <TableRow key={item.id}>
                    <TableCell>
                      <Input
                        value={item.taskName}
                        onChange={(e) => updateItem(item.id, 'taskName', e.target.value)}
                        placeholder="Task name"
                      />
                    </TableCell>
                    <TableCell>
                      <Input
                        value={item.description}
                        onChange={(e) => updateItem(item.id, 'description', e.target.value)}
                        placeholder="Brief description"
                      />
                    </TableCell>
                    <TableCell>
                      <select
                        value={item.complexity}
                        onChange={(e) => updateItem(item.id, 'complexity', e.target.value)}
                        className="w-full h-9 px-3 rounded-md border border-input bg-background text-sm"
                      >
                        <option value="Low">Low (1x)</option>
                        <option value="Medium">Medium (1.5x)</option>
                        <option value="High">High (2x)</option>
                        <option value="Critical">Critical (3x)</option>
                      </select>
                    </TableCell>
                    <TableCell>
                      <Input
                        type="number"
                        min="0"
                        step="0.5"
                        value={item.estimatedHours}
                        onChange={(e) => updateItem(item.id, 'estimatedHours', parseFloat(e.target.value) || 0)}
                      />
                    </TableCell>
                    <TableCell>
                      <Input
                        type="number"
                        min="1"
                        value={item.resources}
                        onChange={(e) => updateItem(item.id, 'resources', parseInt(e.target.value) || 1)}
                      />
                    </TableCell>
                    <TableCell>
                      <span className={`inline-flex items-center px-2 py-1 rounded-md text-sm font-medium ${complexityColors[item.complexity]}`}>
                        {item.totalEffort.toFixed(1)}h
                      </span>
                    </TableCell>
                    <TableCell>
                      <select
                        value={item.riskLevel}
                        onChange={(e) => updateItem(item.id, 'riskLevel', e.target.value)}
                        className="w-full h-9 px-3 rounded-md border border-input bg-background text-sm"
                      >
                        <option value="Low">Low</option>
                        <option value="Medium">Medium</option>
                        <option value="High">High</option>
                      </select>
                    </TableCell>
                    <TableCell>
                      <Input
                        value={item.notes}
                        onChange={(e) => updateItem(item.id, 'notes', e.target.value)}
                        placeholder="Notes"
                      />
                    </TableCell>
                    <TableCell>
                      <Button
                        variant="ghost"
                        size="icon"
                        onClick={() => removeItem(item.id)}
                        disabled={items.length === 1}
                        className="text-destructive hover:text-destructive"
                      >
                        <Trash2 className="h-4 w-4" />
                      </Button>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>

          <Button onClick={addItem} variant="outline" size="sm">
            <Plus className="h-4 w-4 mr-2" />
            Add Task
          </Button>
        </CardContent>
      </Card>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Clock className="h-5 w-5" />
              Effort Summary
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              <div className="flex justify-between items-center py-2 border-b">
                <span className="text-muted-foreground">Base Hours</span>
                <span className="font-medium">{totalBaseHours.toFixed(1)} hrs</span>
              </div>
              <div className="flex justify-between items-center py-2 border-b">
                <span className="text-muted-foreground">Adjusted Effort (with complexity)</span>
                <span className="font-medium">{totalEffort.toFixed(1)} hrs</span>
              </div>
              <div className="flex justify-between items-center py-2 border-b">
                <span className="text-muted-foreground">Contingency ({contingencyPercent}%)</span>
                <span className="font-medium">+{contingencyHours.toFixed(1)} hrs</span>
              </div>
              <div className="flex justify-between items-center py-2 text-lg">
                <span className="font-semibold">Total Estimated Effort</span>
                <span className="font-bold text-primary">{grandTotalHours.toFixed(1)} hrs</span>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <AlertTriangle className="h-5 w-5" />
              Risk Assessment
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              <div className="flex justify-between items-center py-2 border-b">
                <span className="text-muted-foreground">High Risk Tasks</span>
                <span className={`font-medium ${highRiskCount > 0 ? 'text-red-600' : 'text-green-600'}`}>
                  {highRiskCount}
                </span>
              </div>
              <div className="flex justify-between items-center py-2 border-b">
                <span className="text-muted-foreground">High/Critical Complexity Tasks</span>
                <span className={`font-medium ${criticalComplexityCount > 0 ? 'text-orange-600' : 'text-green-600'}`}>
                  {criticalComplexityCount}
                </span>
              </div>
              <div className="flex justify-between items-center py-2 border-b">
                <span className="text-muted-foreground">Total Tasks</span>
                <span className="font-medium">{items.length}</span>
              </div>
              <div className="p-4 rounded-lg bg-muted/50">
                <p className="text-sm text-muted-foreground">
                  {highRiskCount === 0 && criticalComplexityCount === 0 
                    ? '✅ Low overall project risk. Standard processes should apply.'
                    : highRiskCount > 2 || criticalComplexityCount > 3
                    ? '⚠️ High project risk. Consider additional review cycles and buffer time.'
                    : '⚡ Moderate risk. Monitor high-complexity items closely.'}
                </p>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
