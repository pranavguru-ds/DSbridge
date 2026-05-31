import { useState } from 'react';
import { useAllDropdownOptions, useUpdateDropdownOption, useCreateDropdownOption, FIELD_TYPE_LABELS, DropdownFieldType } from '@/hooks/useDropdownOptions';
import { AppLayout } from '@/components/AppLayout';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Switch } from '@/components/ui/switch';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog';
import { toast } from '@/hooks/use-toast';
import { Plus, Loader2 } from 'lucide-react';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { ScriptTypesManager } from '@/components/ScriptTypesManager';
import { EtlScriptTypesManager } from '@/components/EtlScriptTypesManager';
import { InvoiceSettingsManager } from '@/components/InvoiceSettingsManager';
import { CustomFieldsManager } from '@/components/CustomFieldsManager';
import { ScrollArea, ScrollBar } from '@/components/ui/scroll-area';

const FIELD_TYPES: DropdownFieldType[] = [
  'partner',
  'product_type',
  'platform',
  'source_db_tech',
  'target_db_tech',
  'source_etl_tech',
  'target_etl_tech',
  'stage',
  'deal_type',
];

type AdminTab = 'dropdowns' | 'custom-fields' | 'db-script-types' | 'etl-script-types' | 'invoice-settings';

export default function AdminSettings() {
  const { data: allOptions, isLoading } = useAllDropdownOptions();
  const updateOption = useUpdateDropdownOption();
  const createOption = useCreateDropdownOption();
  
  const [selectedField, setSelectedField] = useState<DropdownFieldType>('partner');
  const [isAddDialogOpen, setIsAddDialogOpen] = useState(false);
  const [newOptionName, setNewOptionName] = useState('');
  const [activeTab, setActiveTab] = useState<AdminTab>('dropdowns');

  const filteredOptions = allOptions?.filter(opt => opt.field_type === selectedField) || [];

  const handleToggleEnabled = async (id: string, currentEnabled: boolean) => {
    try {
      await updateOption.mutateAsync({
        id,
        updates: { is_enabled: !currentEnabled },
      });
      toast({
        title: 'Success',
        description: `Option ${!currentEnabled ? 'enabled' : 'disabled'} successfully`,
      });
    } catch (error) {
      toast({
        title: 'Error',
        description: 'Failed to update option',
        variant: 'destructive',
      });
    }
  };

  const handleUpdateLabel = async (id: string, newLabel: string) => {
    try {
      await updateOption.mutateAsync({
        id,
        updates: { label: newLabel },
      });
      toast({
        title: 'Success',
        description: 'Label updated successfully',
      });
    } catch (error) {
      toast({
        title: 'Error',
        description: 'Failed to update label',
        variant: 'destructive',
      });
    }
  };

  const handleAddOption = async () => {
    const trimmedName = newOptionName.trim();
    
    if (!trimmedName) {
      toast({
        title: 'Error',
        description: 'Please enter an option name',
        variant: 'destructive',
      });
      return;
    }

    try {
      const maxSortOrder = Math.max(0, ...filteredOptions.map(o => o.sort_order));
      const autoValue = trimmedName.toLowerCase().replace(/\s+/g, '_').replace(/[^a-z0-9_]/g, '');
      
      await createOption.mutateAsync({
        field_type: selectedField,
        value: autoValue,
        label: trimmedName,
        is_enabled: true,
        sort_order: maxSortOrder + 1,
      });
      
      toast({
        title: 'Success',
        description: 'Option added successfully',
      });
      setIsAddDialogOpen(false);
      setNewOptionName('');
    } catch (error: any) {
      toast({
        title: 'Error',
        description: error.message || 'Failed to add option',
        variant: 'destructive',
      });
    }
  };

  if (isLoading) {
    return (
      <AppLayout title="Settings" description="Admin settings">
        <div className="flex items-center justify-center h-[calc(100vh-4rem)]">
          <Loader2 className="h-8 w-8 animate-spin text-primary" />
        </div>
      </AppLayout>
    );
  }

  return (
    <AppLayout title="Settings" description="Manage dropdown values, script types, and invoice settings">
      <div className="p-6 space-y-6">
        <Tabs value={activeTab} onValueChange={(v) => setActiveTab(v as AdminTab)}>
          <TabsList className="mb-6 flex-wrap h-auto">
            <TabsTrigger value="dropdowns">Dropdown Options</TabsTrigger>
            <TabsTrigger value="custom-fields">Custom Fields</TabsTrigger>
            <TabsTrigger value="db-script-types">DB Script Types</TabsTrigger>
            <TabsTrigger value="etl-script-types">ETL Script Types</TabsTrigger>
            <TabsTrigger value="invoice-settings">Invoice Settings</TabsTrigger>
          </TabsList>

          <TabsContent value="dropdowns">
            <Card>
              <CardHeader>
                <CardTitle>Dropdown Configuration</CardTitle>
                <CardDescription>
                  Add, edit, enable or disable dropdown values for each field. Disabled values won't appear in forms but existing opportunities will retain their saved values.
                </CardDescription>
              </CardHeader>
              <CardContent>
                <Tabs value={selectedField} onValueChange={(v) => setSelectedField(v as DropdownFieldType)}>
                  <ScrollArea className="w-full whitespace-nowrap mb-6">
                    <TabsList className="inline-flex h-auto gap-1">
                      {FIELD_TYPES.map((fieldType) => (
                        <TabsTrigger key={fieldType} value={fieldType} className="text-xs">
                          {FIELD_TYPE_LABELS[fieldType]}
                        </TabsTrigger>
                      ))}
                    </TabsList>
                    <ScrollBar orientation="horizontal" />
                  </ScrollArea>

                  {FIELD_TYPES.map((fieldType) => (
                    <TabsContent key={fieldType} value={fieldType}>
                      <div className="flex justify-between items-center mb-4">
                        <h3 className="text-lg font-semibold">{FIELD_TYPE_LABELS[fieldType]} Options</h3>
                        <Button onClick={() => setIsAddDialogOpen(true)} size="sm">
                          <Plus className="h-4 w-4 mr-2" />
                          Add Option
                        </Button>
                      </div>

                      <ScrollArea className="w-full max-h-[60vh]">
                        <div className="min-w-[500px]">
                          <Table>
                            <TableHeader>
                              <TableRow>
                                <TableHead>Option Name</TableHead>
                                <TableHead className="text-center">Enabled</TableHead>
                              </TableRow>
                            </TableHeader>
                            <TableBody>
                              {filteredOptions.length === 0 ? (
                                <TableRow>
                                  <TableCell colSpan={2} className="text-center text-muted-foreground py-8">
                                    No options configured for this field
                                  </TableCell>
                                </TableRow>
                              ) : (
                                filteredOptions.map((option) => (
                                  <TableRow key={option.id}>
                                    <TableCell>
                                      <Input
                                        defaultValue={option.label}
                                        className="max-w-[300px]"
                                        onBlur={(e) => {
                                          if (e.target.value !== option.label) {
                                            handleUpdateLabel(option.id, e.target.value);
                                          }
                                        }}
                                      />
                                    </TableCell>
                                    <TableCell className="text-center">
                                      <Switch
                                        checked={option.is_enabled}
                                        onCheckedChange={() => handleToggleEnabled(option.id, option.is_enabled)}
                                      />
                                    </TableCell>
                                  </TableRow>
                                ))
                              )}
                            </TableBody>
                          </Table>
                        </div>
                        <ScrollBar orientation="horizontal" />
                      </ScrollArea>
                    </TabsContent>
                  ))}
                </Tabs>
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="custom-fields">
            <CustomFieldsManager />
          </TabsContent>

          <TabsContent value="db-script-types">
            <ScriptTypesManager />
          </TabsContent>

          <TabsContent value="etl-script-types">
            <EtlScriptTypesManager />
          </TabsContent>

          <TabsContent value="invoice-settings">
            <InvoiceSettingsManager />
          </TabsContent>
        </Tabs>
      </div>

      <Dialog open={isAddDialogOpen} onOpenChange={setIsAddDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Add New {FIELD_TYPE_LABELS[selectedField]} Option</DialogTitle>
          </DialogHeader>
          <div className="space-y-4 py-4">
            <div className="space-y-2">
              <Label>Option Name</Label>
              <Input
                placeholder={`e.g., ${selectedField === 'partner' ? 'Acme Corp' : selectedField === 'stage' ? 'Negotiation' : 'New Option'}`}
                value={newOptionName}
                onChange={(e) => setNewOptionName(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    handleAddOption();
                  }
                }}
              />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => {
              setIsAddDialogOpen(false);
              setNewOptionName('');
            }}>
              Cancel
            </Button>
            <Button onClick={handleAddOption} disabled={createOption.isPending}>
              {createOption.isPending && <Loader2 className="h-4 w-4 mr-2 animate-spin" />}
              Add Option
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </AppLayout>
  );
}
