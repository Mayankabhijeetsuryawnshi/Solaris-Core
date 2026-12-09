// src/lib/hallucination/types.ts

export type ClaimType = 'fact' | 'citation' | 'specification' | 'code' | 'math' | 'historical';
export type ClaimCategory = 'electronics' | 'programming' | 'mathematics' | 'physics' | 'general';

export interface Claim {
  id: string;
  text: string;
  type: ClaimType;
  category: ClaimCategory;
  confidence: number; // 0-1
  entities: string[];
  numbers: number[];
  units: string[];
  sourceHint?: string;
}

export interface KnowledgeSource {
  type: 'datasheet' | 'textbook' | 'paper' | 'manual' | 'wikipedia' | 'community';
  title: string;
  author?: string;
  url?: string;
  page?: number;
  section?: string;
  verifiedDate: string;
}

export interface VerifiedFact {
  value: any;
  tolerance?: number;
  sources: string[];
}

export interface VerificationResult {
  claim: Claim;
  status: 'verified' | 'contradicted' | 'unverifiable' | 'partial';
  source?: KnowledgeSource;
  correction?: string;
  confidence: number; // 0-1
}

export interface CodeIssue {
  severity: 'error' | 'warning' | 'info';
  line: number;
  column: number;
  message: string;
  suggestion?: string;
}

export interface CodeValidationResult {
  claim: Claim;
  status: 'valid' | 'invalid_syntax' | 'invalid_semantics' | 'nonexistent_api' | 'deprecated';
  issues: CodeIssue[];
  correctedCode?: string;
  documentation?: string;
}

export interface MathVerificationResult {
  claim: Claim;
  status: 'verified' | 'contradicted' | 'unverifiable';
  symbolicForm?: string;
  numericalCheck?: { input: number; expected: number; actual: number; match: boolean };
  steps?: string[];
}

export interface ClaimConfidence {
  claim: Claim;
  verification: VerificationResult;
  confidence: number;
  risk: 'low' | 'medium' | 'high';
}

export interface ConfidenceReport {
  overallScore: number; // 0-1
  claimScores: ClaimConfidence[];
  riskLevel: 'low' | 'medium' | 'high' | 'critical';
  actionRequired: 'none' | 'flag' | 'warn' | 'block';
  summary: string;
  codeValidations?: CodeValidationResult[];
  mathVerifications?: MathVerificationResult[];
}
