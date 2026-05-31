import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { DollarSign } from 'lucide-react';
import { PricingConfig } from '@/types/proposal';

interface PricingConfigCardProps {
  config: PricingConfig;
  onConfigChange: (config: PricingConfig) => void;
  readOnly?: boolean;
}

export function PricingConfigCard({ config, onConfigChange, readOnly = false }: PricingConfigCardProps) {
  const handleChange = (field: keyof PricingConfig, value: string) => {
    const numValue = parseFloat(value) || 0;
    onConfigChange({ ...config, [field]: numValue });
  };

  return (
    <Card className="animate-fade-in">
      <CardHeader className="pb-4">
        <CardTitle className="text-lg font-semibold flex items-center gap-2">
          <DollarSign className="h-5 w-5 text-primary" />
          Pricing Configuration
        </CardTitle>
      </CardHeader>
      <CardContent>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="space-y-2">
            <Label htmlFor="licenseCost">License Cost per Object ($)</Label>
            <Input
              id="licenseCost"
              type="number"
              step="0.01"
              value={config.productLicenseCostPerObject}
              onChange={(e) => handleChange('productLicenseCostPerObject', e.target.value)}
              disabled={readOnly}
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="serviceRate">Professional Service Rate ($/hr)</Label>
            <Input
              id="serviceRate"
              type="number"
              step="0.01"
              value={config.professionalServiceRatePerHour}
              onChange={(e) => handleChange('professionalServiceRatePerHour', e.target.value)}
              disabled={readOnly}
            />
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
