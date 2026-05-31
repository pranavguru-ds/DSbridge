import { useState } from 'react';
import { useAllScriptTypes, useCreateScriptType, useUpdateScriptType, useDeleteScriptType } from '@/hooks/useScriptTypes';
import { useDropdownOptions } from '@/hooks/useDropdownOptions';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Switch } from '@/components/ui/switch';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { toast } from '@/hooks/use-toast';
import { Plus, Loader2, Trash2 } from 'lucide-react';

export function ScriptTypesManager() {
  const { data: allScriptTypes, isLoading: loadingScripts } = useAllScriptTypes(true);
  const { data: sourceDbTechs, isLoading: loadingTechs } = useDropdownOptions('source_db_tech');
  const createScriptType = useCreateScriptType();
  const updateScriptType = useUpdateScriptType();
  const deleteScriptType = useDeleteScriptType();

  const [selectedTech, setSelectedTech] = useState<string>('');
  const [isAddDialogOpen, setIsAddDialogOpen] = useState(false);
  const [newScriptTypeName, setNewScriptTypeName] = useState('');
  const [selectedTechForAdd, setSelectedTechForAdd] = useState<string>('');

  const isLoading = loadingScripts || loadingTechs;

  // Group script types by source DB technology
  const scriptTypesByTech = allScriptTypes?.reduce((acc, st) => {
    if (!acc[st.source_db_tech]) {
      acc[st.source_db_tech] = [];
    }
    acc[st.source_db_tech].push(st);
    return acc;
  }, {} as Record<string, typeof allScriptTypes>) || {};

  // Get unique source DB technologies from script types
  const techsWithScripts = Object.keys(scriptTypesByTech).sort();
  
  // All available techs from dropdown options
  const allTechs = sourceDbTechs?.map(t => t.label) || [];

  // Filter script types based on selected tech
  const filteredScriptTypes = selectedTech 
    ? scriptTypesByTech[selectedTech] || []
    : allScriptTypes || [];

  const handleToggleEnabled = async (id: string, currentEnabled: boolean) => {
    try {
      await updateScriptType.mutateAsync({
        id,
        updates: { is_enabled: !currentEnabled },
      });
      toast({
        title: 'Success',
        description: `Script type ${!currentEnabled ? 'enabled' : 'disabled'} successfully`,
      });
    } catch (error) {
      toast({
        title: 'Error',
        description: 'Failed to update script type',
        variant: 'destructive',
      });
    }
  };

  const handleDelete = async (id: string) => {
    try {
      await deleteScriptType.mutateAsync(id);
      toast({
        title: 'Success',
        description: 'Script type deleted successfully',
      });
    } catch (error) {
      toast({
        title: 'Error',
        description: 'Failed to delete script type',
        variant: 'destructive',
      });
    }
  };

  const handleAddScriptType = async () => {
    const trimmedName = newScriptTypeName.trim();
    
    if (!trimmedName || !selectedTechForAdd) {
      toast({
        title: 'Error',
        description: 'Please enter a script type name and select a technology',
        variant: 'destructive',
      });
      return;
    }

    try {
      const existingForTech = scriptTypesByTech[selectedTechForAdd] || [];
      const maxSortOrder = Math.max(0, ...existingForTech.map(st => st.sort_order));
      
      await createScriptType.mutateAsync({
        source_db_tech: selectedTechForAdd,
        script_type: trimmedName,
        is_enabled: true,
        sort_order: maxSortOrder + 1,
      });
      
      toast({
        title: 'Success',
        description: 'Script type added successfully',
      });
      setIsAddDialogOpen(false);
      setNewScriptTypeName('');
      setSelectedTechForAdd('');
    } catch (error: any) {
      toast({
        title: 'Error',
        description: error.message?.includes('duplicate') 
          ? 'This script type already exists for the selected technology'
          : error.message || 'Failed to add script type',
        variant: 'destructive',
      });
    }
  };

  if (isLoading) {
    return (
      <div className="flex items-center justify-center py-8">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    );
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle>Script Types Configuration</CardTitle>
        <CardDescription>
          Manage which script types are available for each Source DB Technology. These script types will appear in the opportunity forms when the corresponding technology is selected.
        </CardDescription>
      </CardHeader>
      <CardContent>
        <div className="flex flex-wrap gap-4 mb-6">
          <div className="flex-1 min-w-[200px]">
            <Label className="mb-2 block">Filter by Source DB Technology</Label>
            <Select value={selectedTech} onValueChange={setSelectedTech}>
              <SelectTrigger>
                <SelectValue placeholder="All Technologies" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="">All Technologies</SelectItem>
                {techsWithScripts.map((tech) => (
                  <SelectItem key={tech} value={tech}>
                    {tech}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div className="flex items-end">
            <Button onClick={() => setIsAddDialogOpen(true)}>
              <Plus className="h-4 w-4 mr-2" />
              Add Script Type
            </Button>
          </div>
        </div>

        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Source DB Technology</TableHead>
              <TableHead>Script Type</TableHead>
              <TableHead className="text-center">Enabled</TableHead>
              <TableHead className="text-center w-20">Actions</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {filteredScriptTypes.length === 0 ? (
              <TableRow>
                <TableCell colSpan={4} className="text-center text-muted-foreground py-8">
                  No script types configured
                </TableCell>
              </TableRow>
            ) : (
              filteredScriptTypes.map((scriptType) => (
                <TableRow key={scriptType.id}>
                  <TableCell className="font-medium">{scriptType.source_db_tech}</TableCell>
                  <TableCell>{scriptType.script_type}</TableCell>
                  <TableCell className="text-center">
                    <Switch
                      checked={scriptType.is_enabled}
                      onCheckedChange={() => handleToggleEnabled(scriptType.id, scriptType.is_enabled)}
                    />
                  </TableCell>
                  <TableCell className="text-center">
                    <Button
                      variant="ghost"
                      size="icon"
                      onClick={() => handleDelete(scriptType.id)}
                      className="text-destructive hover:text-destructive"
                    >
                      <Trash2 className="h-4 w-4" />
                    </Button>
                  </TableCell>
                </TableRow>
              ))
            )}
          </TableBody>
        </Table>
      </CardContent>

      <Dialog open={isAddDialogOpen} onOpenChange={setIsAddDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Add New Script Type</DialogTitle>
          </DialogHeader>
          <div className="space-y-4 py-4">
            <div className="space-y-2">
              <Label>Source DB Technology</Label>
              <Select value={selectedTechForAdd} onValueChange={setSelectedTechForAdd}>
                <SelectTrigger>
                  <SelectValue placeholder="Select a technology" />
                </SelectTrigger>
                <SelectContent>
                  {allTechs.map((tech) => (
                    <SelectItem key={tech} value={tech}>
                      {tech}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Label>Script Type Name</Label>
              <Input
                placeholder="e.g., Stored Procedures, DDLs, etc."
                value={newScriptTypeName}
                onChange={(e) => setNewScriptTypeName(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    handleAddScriptType();
                  }
                }}
              />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => {
              setIsAddDialogOpen(false);
              setNewScriptTypeName('');
              setSelectedTechForAdd('');
            }}>
              Cancel
            </Button>
            <Button onClick={handleAddScriptType} disabled={createScriptType.isPending}>
              {createScriptType.isPending && <Loader2 className="h-4 w-4 mr-2 animate-spin" />}
              Add Script Type
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </Card>
  );
}
