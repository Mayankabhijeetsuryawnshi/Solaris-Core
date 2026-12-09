// src/lib/hallucination/ConfidenceScorer.ts

import { Claim, ClaimConfidence, CodeValidationResult, ConfidenceReport, MathVerificationResult, VerificationResult } from './types';

export class ConfidenceScorer {
  private weights: Record<string, number> = {
    factual: 0.3,
    citation: 0.25,
    specification: 0.2,
    code: 0.15,
    math: 0.1
  };

  async score(
    claims: Claim[],
    verifications: VerificationResult[],
    codeValidations: CodeValidationResult[] = [],
    mathVerifications: MathVerificationResult[] = []
  ): Promise<ConfidenceReport> {
    const claimScores: ClaimConfidence[] = [];
    let weightedSum = 0;
    let weightTotal = 0;
    let hasContradiction = false;
    let criticalErrorsCount = 0;

    for (let i = 0; i < claims.length; i++) {
      const claim = claims[i];
      const verification = verifications[i] || {
        claim,
        status: 'unverifiable',
        confidence: 0.5
      };

      let confidence = verification.confidence;
      const typeWeight = this.weights[claim.type] || 0.1;

      // Penalize contradictions heavily
      if (verification.status === 'contradicted') {
        confidence = 0.0;
        hasContradiction = true;
        criticalErrorsCount++;
      } else if (verification.status === 'unverifiable') {
        if (claim.category === 'electronics' || claim.type === 'specification') {
          confidence *= 0.6; // High stakes domains penalize unverifiable claims
        }
      }

      // Incorporate code validation results
      const codeVal = codeValidations.find(cv => cv.claim.id === claim.id);
      if (codeVal && codeVal.status === 'invalid_semantics') {
        confidence = Math.min(confidence, 0.2);
        criticalErrorsCount++;
      }

      // Incorporate math verification results
      const mathVal = mathVerifications.find(mv => mv.claim.id === claim.id);
      if (mathVal && mathVal.status === 'contradicted') {
        confidence = Math.min(confidence, 0.1);
        criticalErrorsCount++;
      }

      let risk: 'low' | 'medium' | 'high' = 'low';
      if (confidence < 0.4) risk = 'high';
      else if (confidence < 0.75) risk = 'medium';

      weightedSum += confidence * typeWeight;
      weightTotal += typeWeight;

      claimScores.push({
        claim,
        verification,
        confidence,
        risk
      });
    }

    const overallScore = weightTotal > 0 ? parseFloat((weightedSum / weightTotal).toFixed(2)) : 0.95;

    let riskLevel: 'low' | 'medium' | 'high' | 'critical';
    if (criticalErrorsCount > 0 || overallScore < 0.4) {
      riskLevel = 'critical';
    } else if (overallScore < 0.7) {
      riskLevel = 'high';
    } else if (overallScore < 0.9) {
      riskLevel = 'medium';
    } else {
      riskLevel = 'low';
    }

    let actionRequired: 'none' | 'flag' | 'warn' | 'block';
    if (riskLevel === 'critical') actionRequired = 'block';
    else if (riskLevel === 'high') actionRequired = 'warn';
    else if (riskLevel === 'medium') actionRequired = 'flag';
    else actionRequired = 'none';

    return {
      overallScore,
      claimScores,
      riskLevel,
      actionRequired,
      summary: this.generateSummary(claimScores, overallScore, criticalErrorsCount),
      codeValidations,
      mathVerifications
    };
  }

  private generateSummary(scores: ClaimConfidence[], overall: number, criticalErrors: number): string {
    const highRisk = scores.filter(s => s.risk === 'high');
    const contradictions = scores.filter(s => s.verification.status === 'contradicted');

    if (criticalErrors > 0 || contradictions.length > 0) {
      return `⚠️ ${contradictions.length || criticalErrors} factual error(s) or hallucinated specification(s) detected.`;
    }
    if (highRisk.length > 0) {
      return `⚡ ${highRisk.length} claim(s) require verification against hardware datasheets.`;
    }
    if (overall >= 0.9) {
      return `✓ All ${scores.length} extracted claims verified against knowledge base and datasheets.`;
    }
    return `ℹ ${scores.length} claims checked. Overall verification score: ${(overall * 100).toFixed(0)}%.`;
  }
}
