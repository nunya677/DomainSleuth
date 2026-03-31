export interface ADNode {
  id: string;
  label: string;
  type: 'User' | 'Group' | 'Computer' | 'Domain' | 'GPO' | 'OU';
  properties: Record<string, any>;
}

export interface ADEdge {
  source: string;
  target: string;
  type: string;
}

export interface AnalysisResult {
  summary: {
    users: number;
    groups: number;
    computers: number;
    criticalRisks: number;
  };
  findings: Finding[];
  attackPaths: AttackPath[];
}

export interface Finding {
  id: string;
  title: string;
  severity: 'Critical' | 'High' | 'Medium' | 'Low';
  description: string;
  remediation: string;
}

export interface AttackPath {
  source: string;
  target: string;
  steps: string[];
}
