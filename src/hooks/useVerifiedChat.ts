// src/hooks/useVerifiedChat.ts

import { useState, useCallback } from 'react';
import { HallucinationGuard } from '../lib/hallucination/HallucinationGuard';
import { ConfidenceReport } from '../lib/hallucination/types';

export function useVerifiedChat() {
  const [isVerifying, setIsVerifying] = useState(false);
  const [reports, setReports] = useState<Record<string, ConfidenceReport>>({});

  const guard = new HallucinationGuard();

  const auditContent = useCallback(async (contentId: string, text: string, contextPrompt?: string) => {
    if (!text || text.trim().length === 0) return null;

    setIsVerifying(true);
    try {
      const report = await guard.check(text, contextPrompt);
      setReports(prev => ({
        ...prev,
        [contentId]: report
      }));
      return report;
    } catch (err) {
      console.error('Error in HallucinationGuard:', err);
      return null;
    } finally {
      setIsVerifying(false);
    }
  }, []);

  return {
    isVerifying,
    reports,
    auditContent
  };
}
