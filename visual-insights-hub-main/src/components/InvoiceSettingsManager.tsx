import { useState, useEffect, useRef } from 'react';
import { useInvoiceSettings, useBulkUpdateInvoiceSettings, INVOICE_SETTING_KEYS } from '@/hooks/useInvoiceSettings';
import { supabase } from '@/integrations/supabase/client';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Separator } from '@/components/ui/separator';
import { toast } from '@/hooks/use-toast';
import { Loader2, Save, Upload, X, Image } from 'lucide-react';

export function InvoiceSettingsManager() {
  const { data: settings, isLoading } = useInvoiceSettings();
  const updateSettings = useBulkUpdateInvoiceSettings();
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [isUploading, setIsUploading] = useState(false);

  const [formData, setFormData] = useState({
    [INVOICE_SETTING_KEYS.COMPANY_NAME]: '',
    [INVOICE_SETTING_KEYS.COMPANY_TAGLINE]: '',
    [INVOICE_SETTING_KEYS.COMPANY_LOGO_URL]: '',
    [INVOICE_SETTING_KEYS.BANK_NAME]: '',
    [INVOICE_SETTING_KEYS.BANK_ACCOUNT_NAME]: '',
    [INVOICE_SETTING_KEYS.BANK_ACCOUNT_NUMBER]: '',
    [INVOICE_SETTING_KEYS.BANK_ROUTING_NUMBER]: '',
    [INVOICE_SETTING_KEYS.BANK_SWIFT_CODE]: '',
    [INVOICE_SETTING_KEYS.BANK_ADDRESS]: '',
    [INVOICE_SETTING_KEYS.FOOTER_COMPANY_NAME]: '',
    [INVOICE_SETTING_KEYS.DEFAULT_NOTES]: '',
  });

  useEffect(() => {
    if (settings) {
      setFormData(prev => ({
        ...prev,
        ...Object.fromEntries(
          Object.entries(settings).filter(([key]) => key in prev)
        ),
      }));
    }
  }, [settings]);

  const handleFileSelect = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    // Validate file type
    if (!file.type.startsWith('image/')) {
      toast({
        title: 'Invalid file type',
        description: 'Please upload an image file (PNG, JPG, etc.)',
        variant: 'destructive',
      });
      return;
    }

    // Validate file size (max 2MB)
    if (file.size > 2 * 1024 * 1024) {
      toast({
        title: 'File too large',
        description: 'Please upload an image smaller than 2MB',
        variant: 'destructive',
      });
      return;
    }

    setIsUploading(true);
    try {
      const fileExt = file.name.split('.').pop();
      const fileName = `company-logo-${Date.now()}.${fileExt}`;

      const { error: uploadError } = await supabase.storage
        .from('company-logos')
        .upload(fileName, file, { upsert: true });

      if (uploadError) throw uploadError;

      const { data: { publicUrl } } = supabase.storage
        .from('company-logos')
        .getPublicUrl(fileName);

      setFormData(prev => ({ ...prev, [INVOICE_SETTING_KEYS.COMPANY_LOGO_URL]: publicUrl }));
      
      toast({
        title: 'Logo uploaded',
        description: 'Click Save Settings to apply the new logo',
      });
    } catch (error: any) {
      toast({
        title: 'Upload failed',
        description: error.message || 'Failed to upload logo',
        variant: 'destructive',
      });
    } finally {
      setIsUploading(false);
      if (fileInputRef.current) {
        fileInputRef.current.value = '';
      }
    }
  };

  const handleRemoveLogo = () => {
    setFormData(prev => ({ ...prev, [INVOICE_SETTING_KEYS.COMPANY_LOGO_URL]: '' }));
  };

  const handleSave = async () => {
    try {
      await updateSettings.mutateAsync(formData);
      toast({
        title: 'Success',
        description: 'Invoice settings saved successfully',
      });
    } catch (error: any) {
      toast({
        title: 'Error',
        description: error.message || 'Failed to save settings',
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

  const logoUrl = formData[INVOICE_SETTING_KEYS.COMPANY_LOGO_URL];

  return (
    <Card>
      <CardHeader>
        <CardTitle>Invoice Template Settings</CardTitle>
        <CardDescription>
          Configure the default header, bank details, and footer that appear on all invoices.
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-6">
        {/* Header Settings */}
        <div className="space-y-4">
          <h3 className="text-lg font-semibold">Header</h3>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label>Company Name</Label>
              <Input
                value={formData[INVOICE_SETTING_KEYS.COMPANY_NAME]}
                onChange={(e) => setFormData(prev => ({ ...prev, [INVOICE_SETTING_KEYS.COMPANY_NAME]: e.target.value }))}
                placeholder="e.g., DataSwitch"
              />
            </div>
            <div className="space-y-2">
              <Label>Company Tagline</Label>
              <Input
                value={formData[INVOICE_SETTING_KEYS.COMPANY_TAGLINE]}
                onChange={(e) => setFormData(prev => ({ ...prev, [INVOICE_SETTING_KEYS.COMPANY_TAGLINE]: e.target.value }))}
                placeholder="e.g., Connecting Data"
              />
            </div>
            
            {/* Logo Upload Section */}
            <div className="space-y-2 md:col-span-2">
              <Label>Company Logo</Label>
              <div className="flex items-start gap-4">
                {logoUrl ? (
                  <div className="relative group">
                    <div className="w-24 h-24 border rounded-lg overflow-hidden bg-muted flex items-center justify-center">
                      <img 
                        src={logoUrl} 
                        alt="Company logo" 
                        className="max-w-full max-h-full object-contain"
                      />
                    </div>
                    <Button
                      type="button"
                      variant="destructive"
                      size="icon"
                      className="absolute -top-2 -right-2 h-6 w-6 rounded-full opacity-0 group-hover:opacity-100 transition-opacity"
                      onClick={handleRemoveLogo}
                    >
                      <X className="h-3 w-3" />
                    </Button>
                  </div>
                ) : (
                  <div className="w-24 h-24 border-2 border-dashed rounded-lg flex items-center justify-center bg-muted/50">
                    <Image className="h-8 w-8 text-muted-foreground" />
                  </div>
                )}
                <div className="flex-1 space-y-2">
                  <input
                    ref={fileInputRef}
                    type="file"
                    accept="image/*"
                    onChange={handleFileSelect}
                    className="hidden"
                  />
                  <Button
                    type="button"
                    variant="outline"
                    onClick={() => fileInputRef.current?.click()}
                    disabled={isUploading}
                  >
                    {isUploading ? (
                      <>
                        <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                        Uploading...
                      </>
                    ) : (
                      <>
                        <Upload className="h-4 w-4 mr-2" />
                        Upload Logo
                      </>
                    )}
                  </Button>
                  <p className="text-xs text-muted-foreground">
                    PNG, JPG up to 2MB. Recommended: 200x200px or larger.
                  </p>
                </div>
              </div>
            </div>
          </div>
        </div>

        <Separator />

        {/* Bank Details */}
        <div className="space-y-4">
          <h3 className="text-lg font-semibold">Bank Details</h3>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label>Bank Name</Label>
              <Input
                value={formData[INVOICE_SETTING_KEYS.BANK_NAME]}
                onChange={(e) => setFormData(prev => ({ ...prev, [INVOICE_SETTING_KEYS.BANK_NAME]: e.target.value }))}
                placeholder="e.g., Financial Group Bank"
              />
            </div>
            <div className="space-y-2">
              <Label>Beneficiary Name (Account Name)</Label>
              <Input
                value={formData[INVOICE_SETTING_KEYS.BANK_ACCOUNT_NAME]}
                onChange={(e) => setFormData(prev => ({ ...prev, [INVOICE_SETTING_KEYS.BANK_ACCOUNT_NAME]: e.target.value }))}
                placeholder="e.g., ABC Inc."
              />
            </div>
            <div className="space-y-2">
              <Label>Account Number</Label>
              <Input
                value={formData[INVOICE_SETTING_KEYS.BANK_ACCOUNT_NUMBER]}
                onChange={(e) => setFormData(prev => ({ ...prev, [INVOICE_SETTING_KEYS.BANK_ACCOUNT_NUMBER]: e.target.value }))}
                placeholder="e.g., 100000000"
              />
            </div>
            <div className="space-y-2">
              <Label>Routing Number</Label>
              <Input
                value={formData[INVOICE_SETTING_KEYS.BANK_ROUTING_NUMBER]}
                onChange={(e) => setFormData(prev => ({ ...prev, [INVOICE_SETTING_KEYS.BANK_ROUTING_NUMBER]: e.target.value }))}
                placeholder="e.g., 000000009"
              />
            </div>
            <div className="space-y-2">
              <Label>SWIFT Code</Label>
              <Input
                value={formData[INVOICE_SETTING_KEYS.BANK_SWIFT_CODE]}
                onChange={(e) => setFormData(prev => ({ ...prev, [INVOICE_SETTING_KEYS.BANK_SWIFT_CODE]: e.target.value }))}
                placeholder="e.g., ABCDUS33"
              />
            </div>
            <div className="space-y-2">
              <Label>Bank Address</Label>
              <Input
                value={formData[INVOICE_SETTING_KEYS.BANK_ADDRESS]}
                onChange={(e) => setFormData(prev => ({ ...prev, [INVOICE_SETTING_KEYS.BANK_ADDRESS]: e.target.value }))}
                placeholder="e.g., 4501 23rd Ave, City, State"
              />
            </div>
          </div>
        </div>

        <Separator />

        {/* Footer Settings */}
        <div className="space-y-4">
          <h3 className="text-lg font-semibold">Footer</h3>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label>Footer Company Name</Label>
              <Input
                value={formData[INVOICE_SETTING_KEYS.FOOTER_COMPANY_NAME]}
                onChange={(e) => setFormData(prev => ({ ...prev, [INVOICE_SETTING_KEYS.FOOTER_COMPANY_NAME]: e.target.value }))}
                placeholder="e.g., For DataSwitch Inc"
              />
            </div>
          </div>
          <div className="space-y-2">
            <Label>Default Notes</Label>
            <Textarea
              value={formData[INVOICE_SETTING_KEYS.DEFAULT_NOTES]}
              onChange={(e) => setFormData(prev => ({ ...prev, [INVOICE_SETTING_KEYS.DEFAULT_NOTES]: e.target.value }))}
              placeholder="e.g., Our Bank only accepts payment in USD"
              rows={3}
            />
          </div>
        </div>

        <div className="flex justify-end">
          <Button onClick={handleSave} disabled={updateSettings.isPending}>
            {updateSettings.isPending ? (
              <Loader2 className="h-4 w-4 mr-2 animate-spin" />
            ) : (
              <Save className="h-4 w-4 mr-2" />
            )}
            Save Settings
          </Button>
        </div>
      </CardContent>
    </Card>
  );
}
