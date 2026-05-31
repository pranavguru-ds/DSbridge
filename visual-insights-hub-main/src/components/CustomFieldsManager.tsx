import { useState } from 'react';
import {
  useCustomFields,
  useCreateCustomField,
  useUpdateCustomField,
  useDeleteCustomField,
  CustomField,
  CustomFieldType,
  FIELD_TYPE_LABELS,
  DEFAULT_CURRENCY_OPTIONS,
  CustomFieldOption,
  CustomCurrencyOption,
  slugify,
} from '@/hooks/useCustomFields';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Switch } from '@/components/ui/switch';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
  DialogDescription,
} from '@/components/ui/dialog';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Plus, Trash2, Edit, Loader2, X } from 'lucide-react';
import { toast } from '@/hooks/use-toast';

const SELECTABLE_TYPES: CustomFieldType[] = ['multi_select', 'searchable_select'];

interface FieldDialogState {
  open: boolean;
  editing: CustomField | null;
}

const emptyForm = () => ({
  field_label: '',
  field_type: 'text' as CustomFieldType,
  options: [] as CustomFieldOption[],
  currency_options: DEFAULT_CURRENCY_OPTIONS as CustomCurrencyOption[],
  display_in_table: false,
  is_enabled: true,
});

export function CustomFieldsManager() {
  const { data: fields, isLoading } = useCustomFields(true);
  const createField = useCreateCustomField();
  const updateField = useUpdateCustomField();
  const deleteField = useDeleteCustomField();

  const [dialog, setDialog] = useState<FieldDialogState>({ open: false, editing: null });
  const [form, setForm] = useState(emptyForm());
  const [newOption, setNewOption] = useState('');

  const openCreate = () => {
    setForm(emptyForm());
    setDialog({ open: true, editing: null });
  };

  const openEdit = (f: CustomField) => {
    setForm({
      field_label: f.field_label,
      field_type: f.field_type,
      options: f.options || [],
      currency_options: f.currency_options?.length ? f.currency_options : DEFAULT_CURRENCY_OPTIONS,
      display_in_table: f.display_in_table,
      is_enabled: f.is_enabled,
    });
    setDialog({ open: true, editing: f });
  };

  const closeDialog = () => {
    setDialog({ open: false, editing: null });
    setForm(emptyForm());
    setNewOption('');
  };

  const addOption = () => {
    const v = newOption.trim();
    if (!v) return;
    if (form.options.some((o) => o.label.toLowerCase() === v.toLowerCase())) {
      toast({ title: 'Duplicate option', variant: 'destructive' });
      return;
    }
    setForm({ ...form, options: [...form.options, { value: slugify(v), label: v }] });
    setNewOption('');
  };

  const removeOption = (idx: number) => {
    setForm({ ...form, options: form.options.filter((_, i) => i !== idx) });
  };

  const handleSave = async () => {
    const label = form.field_label.trim();
    if (!label) {
      toast({ title: 'Field name is required', variant: 'destructive' });
      return;
    }
    if (SELECTABLE_TYPES.includes(form.field_type) && form.options.length === 0) {
      toast({ title: 'Add at least one option for list/dropdown fields', variant: 'destructive' });
      return;
    }

    const payload = {
      field_key: dialog.editing?.field_key || slugify(label),
      field_label: label,
      field_type: form.field_type,
      options: SELECTABLE_TYPES.includes(form.field_type) ? form.options : [],
      currency_options: form.field_type === 'currency' ? form.currency_options : [],
      display_in_table: form.display_in_table,
      is_enabled: form.is_enabled,
      sort_order: dialog.editing?.sort_order ?? (fields?.length ?? 0),
    };

    try {
      if (dialog.editing) {
        await updateField.mutateAsync({ id: dialog.editing.id, updates: payload });
        toast({ title: 'Custom field updated' });
      } else {
        await createField.mutateAsync(payload);
        toast({ title: 'Custom field created' });
      }
      closeDialog();
    } catch (e: any) {
      toast({ title: 'Save failed', description: e?.message, variant: 'destructive' });
    }
  };

  const handleToggle = async (f: CustomField, key: 'is_enabled' | 'display_in_table') => {
    try {
      await updateField.mutateAsync({ id: f.id, updates: { [key]: !f[key] } });
    } catch (e: any) {
      toast({ title: 'Update failed', description: e?.message, variant: 'destructive' });
    }
  };

  const handleDelete = async (f: CustomField) => {
    if (!confirm(`Delete custom field "${f.field_label}"? This will hide its data from the table.`)) return;
    try {
      await deleteField.mutateAsync(f.id);
      toast({ title: 'Custom field deleted' });
    } catch (e: any) {
      toast({ title: 'Delete failed', description: e?.message, variant: 'destructive' });
    }
  };

  return (
    <Card>
      <CardHeader className="flex flex-row items-start justify-between gap-4">
        <div>
          <CardTitle>Custom Fields</CardTitle>
          <CardDescription>
            Define additional fields for opportunities. Toggle "Display in Opportunity Table" to show
            a field as a separate column in the listing.
          </CardDescription>
        </div>
        <Button onClick={openCreate} size="sm" className="gap-2">
          <Plus className="h-4 w-4" />
          Add Custom Field
        </Button>
      </CardHeader>
      <CardContent>
        {isLoading ? (
          <div className="flex items-center justify-center py-8">
            <Loader2 className="h-6 w-6 animate-spin text-primary" />
          </div>
        ) : (
          <ScrollArea className="w-full">
            <div className="min-w-[800px]">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Field Name</TableHead>
                    <TableHead>Type</TableHead>
                    <TableHead>Options</TableHead>
                    <TableHead className="text-center">Display in Table</TableHead>
                    <TableHead className="text-center">Enabled</TableHead>
                    <TableHead className="text-right">Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {fields && fields.length > 0 ? (
                    fields.map((f) => (
                      <TableRow key={f.id}>
                        <TableCell className="font-medium">{f.field_label}</TableCell>
                        <TableCell className="text-muted-foreground text-sm">
                          {FIELD_TYPE_LABELS[f.field_type]}
                        </TableCell>
                        <TableCell className="text-sm text-muted-foreground max-w-[280px] truncate">
                          {f.field_type === 'currency'
                            ? `${f.currency_options.length} currencies`
                            : SELECTABLE_TYPES.includes(f.field_type)
                            ? f.options.map((o) => o.label).join(', ') || '—'
                            : '—'}
                        </TableCell>
                        <TableCell className="text-center">
                          <Switch
                            checked={f.display_in_table}
                            onCheckedChange={() => handleToggle(f, 'display_in_table')}
                          />
                        </TableCell>
                        <TableCell className="text-center">
                          <Switch
                            checked={f.is_enabled}
                            onCheckedChange={() => handleToggle(f, 'is_enabled')}
                          />
                        </TableCell>
                        <TableCell className="text-right">
                          <div className="flex justify-end gap-1">
                            <Button variant="ghost" size="icon" onClick={() => openEdit(f)}>
                              <Edit className="h-4 w-4" />
                            </Button>
                            <Button variant="ghost" size="icon" onClick={() => handleDelete(f)}>
                              <Trash2 className="h-4 w-4 text-destructive" />
                            </Button>
                          </div>
                        </TableCell>
                      </TableRow>
                    ))
                  ) : (
                    <TableRow>
                      <TableCell colSpan={6} className="text-center text-muted-foreground py-8">
                        No custom fields defined yet.
                      </TableCell>
                    </TableRow>
                  )}
                </TableBody>
              </Table>
            </div>
          </ScrollArea>
        )}
      </CardContent>

      <Dialog open={dialog.open} onOpenChange={(o) => (!o ? closeDialog() : null)}>
        <DialogContent className="max-w-lg max-h-[85vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>{dialog.editing ? 'Edit' : 'Add'} Custom Field</DialogTitle>
            <DialogDescription>
              Custom fields apply to all existing and future opportunity records.
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-4 py-2">
            <div className="space-y-2">
              <Label>Field Name</Label>
              <Input
                value={form.field_label}
                onChange={(e) => setForm({ ...form, field_label: e.target.value })}
                placeholder="e.g., Region, Lead Source, Budget"
              />
            </div>

            <div className="space-y-2">
              <Label>Field Type</Label>
              <Select
                value={form.field_type}
                onValueChange={(v) => setForm({ ...form, field_type: v as CustomFieldType })}
                disabled={!!dialog.editing}
              >
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {(Object.keys(FIELD_TYPE_LABELS) as CustomFieldType[]).map((t) => (
                    <SelectItem key={t} value={t}>
                      {FIELD_TYPE_LABELS[t]}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              {dialog.editing && (
                <p className="text-xs text-muted-foreground">
                  Field type cannot be changed after creation.
                </p>
              )}
            </div>

            {SELECTABLE_TYPES.includes(form.field_type) && (
              <div className="space-y-2">
                <Label>Options</Label>
                <div className="flex gap-2">
                  <Input
                    value={newOption}
                    onChange={(e) => setNewOption(e.target.value)}
                    placeholder="Enter an option and press Enter"
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') {
                        e.preventDefault();
                        addOption();
                      }
                    }}
                  />
                  <Button type="button" variant="outline" onClick={addOption}>
                    Add
                  </Button>
                </div>
                <div className="flex flex-wrap gap-2 mt-2">
                  {form.options.map((opt, idx) => (
                    <span
                      key={idx}
                      className="inline-flex items-center gap-1 rounded-md bg-muted px-2 py-1 text-sm"
                    >
                      {opt.label}
                      <button
                        type="button"
                        className="text-muted-foreground hover:text-destructive"
                        onClick={() => removeOption(idx)}
                      >
                        <X className="h-3 w-3" />
                      </button>
                    </span>
                  ))}
                </div>
              </div>
            )}

            {form.field_type === 'currency' && (
              <div className="space-y-2">
                <Label>Available Currencies</Label>
                <p className="text-xs text-muted-foreground">
                  Users will be able to choose any of: {form.currency_options.map((c) => c.code).join(', ')}.
                </p>
              </div>
            )}

            <div className="flex items-center justify-between rounded-md border p-3">
              <div>
                <Label className="cursor-pointer">Display in Opportunity Table</Label>
                <p className="text-xs text-muted-foreground">
                  Show this field as a separate column in the opportunities listing.
                </p>
              </div>
              <Switch
                checked={form.display_in_table}
                onCheckedChange={(v) => setForm({ ...form, display_in_table: v })}
              />
            </div>

            <div className="flex items-center justify-between rounded-md border p-3">
              <div>
                <Label className="cursor-pointer">Enabled</Label>
                <p className="text-xs text-muted-foreground">
                  Disabled fields are hidden from forms and the table.
                </p>
              </div>
              <Switch
                checked={form.is_enabled}
                onCheckedChange={(v) => setForm({ ...form, is_enabled: v })}
              />
            </div>
          </div>

          <DialogFooter>
            <Button variant="outline" onClick={closeDialog}>
              Cancel
            </Button>
            <Button onClick={handleSave} disabled={createField.isPending || updateField.isPending}>
              {(createField.isPending || updateField.isPending) && (
                <Loader2 className="h-4 w-4 mr-2 animate-spin" />
              )}
              Save Field
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </Card>
  );
}
