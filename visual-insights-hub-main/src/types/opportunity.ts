export type DealType = 'Cold' | 'Warm' | 'Active' | 'Prospect';

export type ProductType = 'DS Migrate' | 'DS DataMaps' | 'DS DataCitizen';

export type Platform = 'AWS' | 'GCP' | 'OnPrem';

export type Stage = 
  | 'Qualification'
  | 'Needs Analysis'
  | 'Value Proposition'
  | 'Identify Decision Makers'
  | 'Platform Demo'
  | 'Proof Of Concept (POC)'
  | 'Pilot'
  | 'Proposal/Price Quote'
  | 'Negotiation/Review'
  | 'Hold'
  | 'Closed Won'
  | 'Closed Lost'
  | 'Closed-Lost to Competition';

export type DbScriptType = 
  | 'DDLs' 
  | 'DMLs' 
  | 'Stored Procedures' 
  | 'Functions' 
  | 'Views'
  | 'BTEQ'
  | 'Macro'
  | 'TPMP'
  | 'Calculated Views';

export type EtlScriptType = 'Parallel Jobs' | 'Sequence Jobs' | 'Dataflow' | 'Control Flow' | 'Mapping';

export interface ScriptEntry {
  type: DbScriptType | EtlScriptType;
  count: number;
}

export interface Opportunity {
  id: number;
  dealName: string;
  partner: string;
  partnerRelationsEmail?: string;
  dealType: DealType;
  productType: ProductType;
  sourceDbTech?: string;
  sourceDbScripts?: ScriptEntry[];
  sourceEtlTech?: string;
  sourceEtlScripts?: ScriptEntry[];
  targetDbTech?: string;
  targetDbScripts?: ScriptEntry[];
  targetEtlTech?: string;
  targetEtlScripts?: ScriptEntry[];
  totalScriptCount?: number;
  platform: Platform;
  contactName: string;
  amount?: number;
  openingDate: string;
  closingDate?: string;
  stage: Stage;
  comments?: string;
  customFieldsData?: Record<string, any>;
  createdAt: string;
  updatedAt: string;
}

export const DB_SCRIPT_TYPES: DbScriptType[] = ['DDLs', 'DMLs', 'Stored Procedures', 'Functions', 'Views'];

export const ETL_SCRIPT_TYPES: EtlScriptType[] = ['Parallel Jobs', 'Sequence Jobs', 'Dataflow', 'Control Flow', 'Mapping'];

// Mapping of Source DB technologies to their available script types
export const SOURCE_DB_SCRIPT_TYPES: Record<string, DbScriptType[]> = {
  'Teradata': ['BTEQ', 'DDLs', 'DMLs', 'Stored Procedures', 'Macro', 'TPMP'],
  'Netezza': ['DDLs', 'DMLs', 'Stored Procedures'],
  'Oracle': ['DDLs', 'DMLs', 'Stored Procedures'],
  'MySQL': ['DDLs', 'DMLs'],
  'SQL Server': ['DDLs', 'Stored Procedures'],
  'DB2': ['DDLs', 'DMLs'],
  'Greenplum': ['DDLs', 'DMLs', 'Stored Procedures'],
  'Hive': ['DDLs', 'DMLs', 'Stored Procedures'],
  'Snowflake': ['DDLs', 'DMLs', 'Stored Procedures'],
  'SAP HANA': ['DDLs', 'DMLs', 'Calculated Views'],
  'Sybase IQ': ['DDLs', 'DMLs', 'Stored Procedures'],
  'Azure Synapse Analytics': ['DDLs', 'DMLs', 'Stored Procedures'],
};

// Get script types for a given source DB technology, with fallback to default
export const getSourceDbScriptTypes = (sourceDbTech: string): DbScriptType[] => {
  return SOURCE_DB_SCRIPT_TYPES[sourceDbTech] || DB_SCRIPT_TYPES;
};
