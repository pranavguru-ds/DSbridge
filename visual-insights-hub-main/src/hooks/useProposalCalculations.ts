import { useMemo } from 'react';
import {
  ScopeItem,
  PricingConfig,
  PricingLineItem,
  TechnologySummary,
  ConversionType,
  ComplexityEffort,
  DEFAULT_EFFORT_CONFIG,
  DEFAULT_PRICING_CONFIG,
} from '@/types/proposal';

interface CalculationSummary {
  lines: PricingLineItem[];
  technologySummaries: TechnologySummary[];
  totalObjectCount: number;
  totalManualEffortHours: number;
  personMonths: number;
  personDays: number;
  avgPerObjectEffort: number;
  fteRequired: number;
  totalLicenseCost: number;
  totalProfessionalServiceCost: number;
  grandTotal: number;
  grandTotalEur: number;
  totalPerObjectCost: number;
}

function getEffortConfig(
  conversionType: ConversionType,
  complexity: string,
  effortOverride?: ComplexityEffort
) {
  const efforts = effortOverride || DEFAULT_EFFORT_CONFIG[conversionType] || DEFAULT_EFFORT_CONFIG['DB Tables'];

  switch (complexity) {
    case 'Simple':
      return efforts.simple;
    case 'Medium':
      return efforts.medium;
    case 'Complex':
      return efforts.complex;
    case 'Very Complex':
      return efforts.veryComplex;
    default:
      return efforts.simple;
  }
}

export function useProposalCalculations(
  scopeItems: ScopeItem[],
  pricingConfig: PricingConfig = DEFAULT_PRICING_CONFIG,
  projectMonths: number = 6
): CalculationSummary {
  return useMemo(() => {
    const lines: PricingLineItem[] = [];
    const techSummaryMap = new Map<string, TechnologySummary>();

    scopeItems.forEach((item) => {
      const complexities: { name: 'Simple' | 'Medium' | 'Complex' | 'Very Complex'; percent: number }[] = [
        { name: 'Simple', percent: item.simplePercent },
        { name: 'Medium', percent: item.mediumPercent },
        { name: 'Complex', percent: item.complexPercent },
        { name: 'Very Complex', percent: item.veryComplexPercent },
      ];

      const techKey = `${item.source}→${item.target}`;
      
      // Initialize technology summary if not exists
      if (!techSummaryMap.has(techKey)) {
        techSummaryMap.set(techKey, {
          source: item.source,
          target: item.target,
          conversionType: item.conversionType,
          totalObjects: item.count,
          totalEffortHours: 0,
          totalLicenseCost: 0,
          totalProfessionalServiceCost: 0,
          totalCost: 0,
          ratePerJob: 0,
        });
      }

      complexities.forEach(({ name, percent }) => {
        const objectCount = Math.round((item.count * percent) / 100);
        if (objectCount === 0) return;

        const effortConfig = getEffortConfig(item.conversionType, name, item.effortOverride);
        const totalEffortPerUnit =
          effortConfig.lastMileConversion +
          effortConfig.syntaxValidation +
          effortConfig.bugFixSupport;

        const inventoryEffort = {
          lastMile: objectCount * effortConfig.lastMileConversion,
          syntaxValidation: objectCount * effortConfig.syntaxValidation,
          bugFix: objectCount * effortConfig.bugFixSupport,
          total: objectCount * totalEffortPerUnit,
        };

        const licenseCost = objectCount * pricingConfig.productLicenseCostPerObject;
        const professionalServiceCost = inventoryEffort.total * pricingConfig.professionalServiceRatePerHour;

        const lineItem: PricingLineItem = {
          id: `${item.id}-${name}`,
          source: item.source,
          target: item.target,
          complexity: name,
          objectCount,
          technologyWiseCount: item.count,
          effortPerUnit: {
            lastMileConversion: effortConfig.lastMileConversion,
            syntaxValidation: effortConfig.syntaxValidation,
            bugFixSupport: effortConfig.bugFixSupport,
            total: totalEffortPerUnit,
          },
          inventoryEffort,
          pricing: {
            licenseCost,
            professionalServiceCost,
            totalCost: licenseCost + professionalServiceCost,
          },
        };

        lines.push(lineItem);

        // Update technology summary
        const summary = techSummaryMap.get(techKey)!;
        summary.totalEffortHours += inventoryEffort.total;
        summary.totalLicenseCost += licenseCost;
        summary.totalProfessionalServiceCost += professionalServiceCost;
        summary.totalCost += licenseCost + professionalServiceCost;
      });
    });

    // Calculate rate per job for each technology
    techSummaryMap.forEach((summary) => {
      if (summary.totalObjects > 0) {
        summary.ratePerJob = summary.totalCost / summary.totalObjects;
      }
    });

    const technologySummaries = Array.from(techSummaryMap.values());

    const totalObjectCount = scopeItems.reduce((sum, item) => sum + item.count, 0);
    const totalManualEffortHours = lines.reduce((sum, l) => sum + l.inventoryEffort.total, 0);
    const personDays = totalManualEffortHours / 8;
    const personMonths = personDays / 21;
    const avgPerObjectEffort = totalObjectCount > 0 ? totalManualEffortHours / totalObjectCount : 0;
    const fteRequired = projectMonths > 0 ? personMonths / projectMonths : 0;

    const totalLicenseCost = lines.reduce((sum, l) => sum + l.pricing.licenseCost, 0);
    const totalProfessionalServiceCost = lines.reduce((sum, l) => sum + l.pricing.professionalServiceCost, 0);
    const grandTotal = totalLicenseCost + totalProfessionalServiceCost;
    const grandTotalEur = grandTotal * pricingConfig.currencyRate;
    const totalPerObjectCost = totalObjectCount > 0 ? grandTotal / totalObjectCount : 0;

    return {
      lines,
      technologySummaries,
      totalObjectCount,
      totalManualEffortHours,
      personMonths,
      personDays,
      avgPerObjectEffort,
      fteRequired,
      totalLicenseCost,
      totalProfessionalServiceCost,
      grandTotal,
      grandTotalEur,
      totalPerObjectCost,
    };
  }, [scopeItems, pricingConfig, projectMonths]);
}
