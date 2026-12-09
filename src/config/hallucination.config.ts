// src/config/hallucination.config.ts

export const HALLUCINATION_CONFIG = {
  // Which claim types to check
  enabledChecks: {
    factual: true,
    citation: true,
    specification: true,
    code: true,
    math: true,
    historical: true
  },
  
  // Thresholds
  thresholds: {
    blockBelow: 0.3,      // Block response if overall confidence < 30%
    warnBelow: 0.7,         // Warn if confidence < 70%
    flagUnverifiable: true  // Flag claims we can't verify
  },
  
  // Domain-specific strictness
  domainStrictness: {
    electronics: 'high',    // Always verify specs, datasheets
    programming: 'medium',  // Check syntax, flag unknown APIs
    mathematics: 'high',    // Verify derivations numerically
    general: 'low'          // Allow more leeway
  },
  
  // External APIs
  apis: {
    wolframAlpha: 'DEMO_APP_ID',
    datasheetDB: 'https://datasheet.octopart.com',
    arxiv: 'https://export.arxiv.org/api/query'
  },
  
  // Local models / extractors
  localModels: {
    claimExtractor: 'Xenova/all-MiniLM-L6-v2',
    semanticCompare: 'Xenova/all-MiniLM-L6-v2'
  }
};
