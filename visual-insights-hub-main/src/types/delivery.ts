export type DeliveryStatus = 'Active' | 'On Hold' | 'Completed';

export type ScriptStatus = 'Pending' | 'In Progress' | 'Completed';

export const SCRIPT_TYPES = [
  'DDLs',
  'DMLs',
  'Stored Procedures',
  'Functions',
  'Views',
  'Parallel Jobs',
  'Sequence Jobs',
  'Dataflow',
  'Control Flow',
  'Mapping',
  'Others',
] as const;

export type ScriptType = typeof SCRIPT_TYPES[number];
