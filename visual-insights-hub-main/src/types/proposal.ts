// Proposal types based on Excel template structure

export interface EffortConfig {
  lastMileConversion: number;
  syntaxValidation: number;
  bugFixSupport: number;
}

export interface ComplexityEffort {
  simple: EffortConfig;
  medium: EffortConfig;
  complex: EffortConfig;
  veryComplex: EffortConfig;
}

export interface ScopeItem {
  id: string;
  source: string;
  target: string;
  count: number;
  simplePercent: number;
  mediumPercent: number;
  complexPercent: number;
  veryComplexPercent: number;
  // Custom effort override per scope item
  effortOverride?: ComplexityEffort;
  conversionType: ConversionType;
}

export type ConversionType = 
  | 'DB Tables'
  | 'DB Views'
  | 'DB Scripts/SPs'
  | 'ETL Jobs'
  | 'Workflow/Sequence'
  | 'IDMC';

export interface PricingConfig {
  productLicenseCostPerObject: number;
  professionalServiceRatePerHour: number;
  currencyRate: number; // USD to EUR
}

export interface PricingLineItem {
  id: string;
  source: string;
  target: string;
  complexity: 'Simple' | 'Medium' | 'Complex' | 'Very Complex';
  objectCount: number;
  technologyWiseCount: number;
  effortPerUnit: EffortConfig & { total: number };
  inventoryEffort: {
    lastMile: number;
    syntaxValidation: number;
    bugFix: number;
    total: number;
  };
  pricing: {
    licenseCost: number;
    professionalServiceCost: number;
    totalCost: number;
  };
}

export interface TechnologySummary {
  source: string;
  target: string;
  conversionType: ConversionType;
  totalObjects: number;
  totalEffortHours: number;
  totalLicenseCost: number;
  totalProfessionalServiceCost: number;
  totalCost: number;
  ratePerJob: number;
}

export interface ProposalData {
  id?: string;
  opportunityId: string;
  partner: string;
  customer: string;
  scope: string;
  scopeDate: string;
  scopeItems: ScopeItem[];
  pricingConfig: PricingConfig;
  totalJobs: number;
  totalManualEffortHours: number;
  personMonths: number;
  personDays: number;
  fteRequired: number;
  totalLicenseCost: number;
  totalProfessionalServiceCost: number;
  grandTotal: number;
  grandTotalEur: number;
  createdAt?: string;
  updatedAt?: string;
}

// Default effort configurations by conversion type - EDITABLE
export const DEFAULT_EFFORT_CONFIG: Record<ConversionType, ComplexityEffort> = {
  'DB Tables': {
    simple: { lastMileConversion: 0.08, syntaxValidation: 0.08, bugFixSupport: 0.02 },
    medium: { lastMileConversion: 0.08, syntaxValidation: 0.08, bugFixSupport: 0.02 },
    complex: { lastMileConversion: 0.08, syntaxValidation: 0.08, bugFixSupport: 0.02 },
    veryComplex: { lastMileConversion: 0.08, syntaxValidation: 0.08, bugFixSupport: 0.02 },
  },
  'DB Views': {
    simple: { lastMileConversion: 0.81, syntaxValidation: 0.50, bugFixSupport: 0.50 },
    medium: { lastMileConversion: 1.22, syntaxValidation: 1.25, bugFixSupport: 1.25 },
    complex: { lastMileConversion: 2.44, syntaxValidation: 1.50, bugFixSupport: 1.50 },
    veryComplex: { lastMileConversion: 3.25, syntaxValidation: 2.00, bugFixSupport: 2.00 },
  },
  'DB Scripts/SPs': {
    simple: { lastMileConversion: 0.81, syntaxValidation: 0.50, bugFixSupport: 0.50 },
    medium: { lastMileConversion: 1.22, syntaxValidation: 1.00, bugFixSupport: 1.50 },
    complex: { lastMileConversion: 2.44, syntaxValidation: 1.00, bugFixSupport: 2.00 },
    veryComplex: { lastMileConversion: 3.25, syntaxValidation: 2.00, bugFixSupport: 2.00 },
  },
  'ETL Jobs': {
    simple: { lastMileConversion: 1.00, syntaxValidation: 0.50, bugFixSupport: 0.50 },
    medium: { lastMileConversion: 1.50, syntaxValidation: 1.25, bugFixSupport: 1.25 },
    complex: { lastMileConversion: 3.00, syntaxValidation: 1.50, bugFixSupport: 1.50 },
    veryComplex: { lastMileConversion: 4.00, syntaxValidation: 2.00, bugFixSupport: 2.00 },
  },
  'Workflow/Sequence': {
    simple: { lastMileConversion: 0.50, syntaxValidation: 0.25, bugFixSupport: 0.25 },
    medium: { lastMileConversion: 1.00, syntaxValidation: 0.50, bugFixSupport: 0.50 },
    complex: { lastMileConversion: 2.00, syntaxValidation: 1.00, bugFixSupport: 1.00 },
    veryComplex: { lastMileConversion: 3.00, syntaxValidation: 1.25, bugFixSupport: 1.25 },
  },
  'IDMC': {
    simple: { lastMileConversion: 1.25, syntaxValidation: 0.50, bugFixSupport: 0.50 },
    medium: { lastMileConversion: 1.88, syntaxValidation: 1.25, bugFixSupport: 1.25 },
    complex: { lastMileConversion: 3.75, syntaxValidation: 1.50, bugFixSupport: 1.50 },
    veryComplex: { lastMileConversion: 5.00, syntaxValidation: 2.00, bugFixSupport: 2.00 },
  },
};

export const DEFAULT_PRICING_CONFIG: PricingConfig = {
  productLicenseCostPerObject: 40.00,
  professionalServiceRatePerHour: 23.00,
  currencyRate: 0.852, // USD to EUR
};

export const DEFAULT_COMPLEXITY_DISTRIBUTION = {
  simplePercent: 40,
  mediumPercent: 30,
  complexPercent: 15,
  veryComplexPercent: 15,
};

export const ETL_COMPLEXITY_DISTRIBUTION = {
  simplePercent: 20,
  mediumPercent: 30,
  complexPercent: 30,
  veryComplexPercent: 20,
};

export const CONVERSION_TYPE_OPTIONS: { value: ConversionType; label: string }[] = [
  { value: 'DB Tables', label: 'DB Tables' },
  { value: 'DB Views', label: 'DB Views' },
  { value: 'DB Scripts/SPs', label: 'DB Scripts/SPs' },
  { value: 'ETL Jobs', label: 'ETL Jobs' },
  { value: 'Workflow/Sequence', label: 'Workflow/Sequence' },
  { value: 'IDMC', label: 'IDMC' },
];
