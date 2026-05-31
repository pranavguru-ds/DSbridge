import { useState } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Plus, Trash2, Calculator } from 'lucide-react';

interface ToolItem {
  id: string;
  toolName: string;
  taskDescription: string;
  unitRate: number;
  quantity: number;
  hours: number;
  total: number;
}

export function ToolTMCalculation() {
  const [items, setItems] = useState<ToolItem[]>([
    { id: '1', toolName: '', taskDescription: '', unitRate: 0, quantity: 0, hours: 0, total: 0 }
  ]);

  const [hourlyRate, setHourlyRate] = useState<number>(150);

  const addItem = () => {
    setItems([
      ...items,
      {
        id: Date.now().toString(),
        toolName: '',
        taskDescription: '',
        unitRate: 0,
        quantity: 0,
        hours: 0,
        total: 0
      }
    ]);
  };

  const removeItem = (id: string) => {
    if (items.length > 1) {
      setItems(items.filter(item => item.id !== id));
    }
  };

  const updateItem = (id: string, field: keyof ToolItem, value: string | number) => {
    setItems(items.map(item => {
      if (item.id !== id) return item;
      
      const updated = { ...item, [field]: value };
      
      // Recalculate total when relevant fields change
      if (field === 'unitRate' || field === 'quantity') {
        updated.total = updated.unitRate * updated.quantity;
      }
      
      return updated;
    }));
  };

  const totalHours = items.reduce((sum, item) => sum + item.hours, 0);
  const totalAmount = items.reduce((sum, item) => sum + item.total, 0);
  const tmAmount = totalHours * hourlyRate;
  const grandTotal = totalAmount + tmAmount;

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <CardTitle>Tool + T&M Calculation</CardTitle>
          <CardDescription>
            Calculate tool licensing and time & materials costs
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="space-y-2">
              <Label htmlFor="hourlyRate">Hourly Rate ($)</Label>
              <Input
                id="hourlyRate"
                type="number"
                min="0"
                value={hourlyRate}
                onChange={(e) => setHourlyRate(parseInt(e.target.value) || 0)}
              />
            </div>
          </div>

          <div className="overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead className="w-[180px]">Tool/Resource Name</TableHead>
                  <TableHead className="w-[250px]">Task Description</TableHead>
                  <TableHead className="w-[120px]">Unit Rate ($)</TableHead>
                  <TableHead className="w-[100px]">Quantity</TableHead>
                  <TableHead className="w-[100px]">Hours</TableHead>
                  <TableHead className="w-[120px]">Total ($)</TableHead>
                  <TableHead className="w-[60px]">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {items.map((item) => (
                  <TableRow key={item.id}>
                    <TableCell>
                      <Input
                        value={item.toolName}
                        onChange={(e) => updateItem(item.id, 'toolName', e.target.value)}
                        placeholder="Tool name"
                      />
                    </TableCell>
                    <TableCell>
                      <Input
                        value={item.taskDescription}
                        onChange={(e) => updateItem(item.id, 'taskDescription', e.target.value)}
                        placeholder="Task description"
                      />
                    </TableCell>
                    <TableCell>
                      <Input
                        type="number"
                        min="0"
                        step="0.01"
                        value={item.unitRate}
                        onChange={(e) => updateItem(item.id, 'unitRate', parseFloat(e.target.value) || 0)}
                      />
                    </TableCell>
                    <TableCell>
                      <Input
                        type="number"
                        min="0"
                        value={item.quantity}
                        onChange={(e) => updateItem(item.id, 'quantity', parseInt(e.target.value) || 0)}
                      />
                    </TableCell>
                    <TableCell>
                      <Input
                        type="number"
                        min="0"
                        step="0.5"
                        value={item.hours}
                        onChange={(e) => updateItem(item.id, 'hours', parseFloat(e.target.value) || 0)}
                      />
                    </TableCell>
                    <TableCell>
                      <span className="font-medium">{item.total.toFixed(2)}</span>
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
            Add Item
          </Button>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Calculator className="h-5 w-5" />
            Cost Summary
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
            <div className="p-4 rounded-lg bg-muted/50">
              <p className="text-sm text-muted-foreground">Total Hours</p>
              <p className="text-2xl font-bold">{totalHours.toFixed(1)}</p>
            </div>
            <div className="p-4 rounded-lg bg-muted/50">
              <p className="text-sm text-muted-foreground">Tool/Resource Cost</p>
              <p className="text-2xl font-bold">${totalAmount.toFixed(2)}</p>
            </div>
            <div className="p-4 rounded-lg bg-muted/50">
              <p className="text-sm text-muted-foreground">T&M Cost</p>
              <p className="text-2xl font-bold">${tmAmount.toFixed(2)}</p>
            </div>
            <div className="p-4 rounded-lg bg-primary/10 border border-primary/20">
              <p className="text-sm text-muted-foreground">Grand Total</p>
              <p className="text-2xl font-bold text-primary">${grandTotal.toFixed(2)}</p>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
