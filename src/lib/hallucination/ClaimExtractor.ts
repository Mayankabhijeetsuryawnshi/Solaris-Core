// src/lib/hallucination/ClaimExtractor.ts

import { Claim, ClaimCategory, ClaimType } from './types';

export class ClaimExtractor {
  async extract(response: string, contextPrompt?: string): Promise<Claim[]> {
    const claims: Claim[] = [];
    if (!response || typeof response !== 'string') return claims;

    const lines = response.split(/\n+/);
    let idCounter = 1;

    // Pattern 1: Specification claims (numbers with units)
    const specPattern = /(\b[A-Za-z0-9_\-]+\b)?\s*.*?\b(\d+(?:\.\d+)?)\s*(MHz|GHz|V|A|mA|uA|Ω|kΩ|MΩ|F|uF|nF|pF|H|mH|uH|W|mW|dB|dBm|ns|ps|ms|°C|%|channels|bits|KB|MB|GB)\b/gi;
    
    // Pattern 2: Citation claims
    const citationPattern = /(?:according to|as stated in|per|from|cited in|published in)\s+([^,.\n]+(?:\d{4})?)/gi;
    
    // Pattern 3: Absolute statements
    const absolutePattern = /(?:always|never|all|none|every|only)\s+([^\n.!?]{10,120})/gi;
    
    // Pattern 4: Register/memory address claims
    const registerPattern = /(0x[0-9A-Fa-f]+|[A-Z0-9_]+->[A-Z0-9_]+)\s*(?:is|maps to|corresponds to|configures|sets)\s*([^\n.!?]+)/gi;
    
    // Pattern 5: Historical/Date claims
    const datePattern = /(?:released|published|introduced|developed|invented|created)\s+(?:in\s+)?(\d{4})/gi;

    // Pattern 6: Math claims
    const mathPattern = /(?:transform|derivative|integral|equation|formula|matrix|eigenvalue|k-map)\s+([^\n.!?]+)/gi;

    // Pattern 7: Code blocks
    const codeBlockPattern = /```(?:c|cpp|verilog|vhdl|python|rust|javascript|typescript)?\n([\s\S]*?)```/g;

    // 1. Extract Code snippets as code claims
    let codeMatch;
    while ((codeMatch = codeBlockPattern.exec(response)) !== null) {
      const codeText = codeMatch[1].trim();
      if (codeText.length > 5) {
        claims.push({
          id: `claim-code-${idCounter++}`,
          text: codeText.length > 200 ? codeText.substring(0, 200) + "..." : codeText,
          type: 'code',
          category: 'programming',
          confidence: 0.9,
          entities: this.extractEntities(codeText),
          numbers: this.extractNumbers(codeText),
          units: [],
          sourceHint: 'Code Block'
        });
      }
    }

    // Process line by line for textual claims
    for (const line of lines) {
      const trimmed = line.trim();
      if (!trimmed || trimmed.startsWith('```')) continue;

      // Check Specifications
      let match;
      specPattern.lastIndex = 0;
      while ((match = specPattern.exec(trimmed)) !== null) {
        const fullMatch = match[0];
        const num = parseFloat(match[2]);
        const unit = match[3];
        const category = this.categorizeText(trimmed);

        claims.push({
          id: `claim-spec-${idCounter++}`,
          text: trimmed,
          type: 'specification',
          category,
          confidence: 0.85,
          entities: this.extractEntities(trimmed),
          numbers: [num],
          units: [unit],
          sourceHint: 'Datasheet Specification'
        });
        break; // Max 1 spec claim per line
      }

      // Check Citations
      citationPattern.lastIndex = 0;
      while ((match = citationPattern.exec(trimmed)) !== null) {
        claims.push({
          id: `claim-cite-${idCounter++}`,
          text: trimmed,
          type: 'citation',
          category: 'general',
          confidence: 0.75,
          entities: this.extractEntities(match[1]),
          numbers: this.extractNumbers(trimmed),
          units: [],
          sourceHint: match[0]
        });
        break;
      }

      // Check Registers
      registerPattern.lastIndex = 0;
      while ((match = registerPattern.exec(trimmed)) !== null) {
        claims.push({
          id: `claim-reg-${idCounter++}`,
          text: trimmed,
          type: 'code',
          category: 'electronics',
          confidence: 0.9,
          entities: [match[1]],
          numbers: this.extractNumbers(trimmed),
          units: [],
          sourceHint: 'Microcontroller Register Map'
        });
        break;
      }

      // Check Dates
      datePattern.lastIndex = 0;
      while ((match = datePattern.exec(trimmed)) !== null) {
        claims.push({
          id: `claim-date-${idCounter++}`,
          text: trimmed,
          type: 'historical',
          category: 'general',
          confidence: 0.8,
          entities: this.extractEntities(trimmed),
          numbers: [parseInt(match[1], 10)],
          units: ['year'],
          sourceHint: 'Historical Event'
        });
        break;
      }

      // Check Math
      if (trimmed.includes('∫') || trimmed.includes('∑') || trimmed.includes('d/dx') || trimmed.includes('Fourier') || trimmed.includes('Laplace') || trimmed.includes('sin(') || trimmed.includes('cos(') || trimmed.includes('matrix')) {
        mathPattern.lastIndex = 0;
        if (!claims.some(c => c.text === trimmed)) {
          claims.push({
            id: `claim-math-${idCounter++}`,
            text: trimmed,
            type: 'math',
            category: 'mathematics',
            confidence: 0.85,
            entities: this.extractEntities(trimmed),
            numbers: this.extractNumbers(trimmed),
            units: [],
            sourceHint: 'Mathematical Derivation'
          });
        }
      }
    }

    // Fallback: If no structured claims matched but text exists, add top key statements as fact claims
    if (claims.length === 0 && response.trim().length > 20) {
      const topSentences = response.split(/[.!?]+/).filter(s => s.trim().length > 15).slice(0, 3);
      for (const sentence of topSentences) {
        claims.push({
          id: `claim-fact-${idCounter++}`,
          text: sentence.trim(),
          type: 'fact',
          category: this.categorizeText(sentence),
          confidence: 0.7,
          entities: this.extractEntities(sentence),
          numbers: this.extractNumbers(sentence),
          units: [],
          sourceHint: 'Factual Statement'
        });
      }
    }

    return claims;
  }

  private extractEntities(text: string): string[] {
    const matches = text.match(/\b([A-Z][A-Za-z0-9_\-]+|STM32[A-Z0-9]+|ATmega\d+|ESP32|LM\d+|78\d+|8085|8086|Verilog|VHDL|FPGA|ARM)\b/g);
    return matches ? Array.from(new Set(matches)) : [];
  }

  private extractNumbers(text: string): number[] {
    const matches = text.match(/\b\d+(?:\.\d+)?\b/g);
    return matches ? matches.map(n => parseFloat(n)) : [];
  }

  private categorizeText(text: string): ClaimCategory {
    const lower = text.toLowerCase();
    if (lower.includes('volt') || lower.includes('circuit') || lower.includes('adc') || lower.includes('stm32') || lower.includes('register') || lower.includes('datasheet') || lower.includes('pin')) return 'electronics';
    if (lower.includes('code') || lower.includes('function') || lower.includes('class') || lower.includes('api') || lower.includes('syntax') || lower.includes('verilog') || lower.includes('c++')) return 'programming';
    if (lower.includes('fourier') || lower.includes('laplace') || lower.includes('matrix') || lower.includes('integral') || lower.includes('derivative') || lower.includes('equation')) return 'mathematics';
    if (lower.includes('quantum') || lower.includes('force') || lower.includes('energy') || lower.includes('velocity') || lower.includes('wave')) return 'physics';
    return 'general';
  }
}
