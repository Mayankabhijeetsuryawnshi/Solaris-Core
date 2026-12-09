// src/lib/hallucination/HallucinationGuard.ts

import { ClaimExtractor } from './ClaimExtractor';
import { KnowledgeBase } from './KnowledgeBase';
import { CodeValidator } from './CodeValidator';
import { MathVerifier } from './MathVerifier';
import { ConfidenceScorer } from './ConfidenceScorer';
import { CodeValidationResult, ConfidenceReport, MathVerificationResult, VerificationResult } from './types';

export class HallucinationGuard {
  private claimExtractor = new ClaimExtractor();
  private knowledgeBase = new KnowledgeBase();
  private codeValidator = new CodeValidator();
  private mathVerifier = new MathVerifier();
  private confidenceScorer = new ConfidenceScorer();

  async check(response: string, contextPrompt?: string): Promise<ConfidenceReport> {
    // Step 1: Extract all claims
    const claims = await this.claimExtractor.extract(response, contextPrompt);

    // Step 2: Verify claims in parallel
    const verifications: VerificationResult[] = [];
    const codeValidations: CodeValidationResult[] = [];
    const mathVerifications: MathVerificationResult[] = [];

    for (const claim of claims) {
      // Knowledge base / Datasheet check
      const kbResult = await this.knowledgeBase.verify(claim);
      verifications.push(kbResult);

      // Code validation if applicable
      if (claim.type === 'code') {
        const codeVal = await this.codeValidator.validate(claim.text);
        codeValidations.push(codeVal);
      }

      // Math verification if applicable
      if (claim.type === 'math') {
        const mathVal = await this.mathVerifier.verify(claim);
        mathVerifications.push(mathVal);
      }
    }

    // Step 3: Compute Confidence Score & Risk Report
    const report = await this.confidenceScorer.score(
      claims,
      verifications,
      codeValidations,
      mathVerifications
    );

    return report;
  }
}
