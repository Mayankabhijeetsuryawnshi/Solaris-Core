// src/lib/hallucination/CodeValidator.ts

import { Claim, CodeIssue, CodeValidationResult } from './types';

export class CodeValidator {
  private knownHALFunctions = new Set([
    'HAL_Init', 'HAL_Delay', 'HAL_GetTick', 'HAL_GPIO_Init', 'HAL_GPIO_WritePin',
    'HAL_GPIO_ReadPin', 'HAL_GPIO_TogglePin', 'HAL_UART_Transmit', 'HAL_UART_Receive',
    'HAL_UART_IRQHandler', 'HAL_ADC_Start', 'HAL_ADC_PollForConversion', 'HAL_ADC_GetValue',
    'HAL_TIM_Base_Start', 'HAL_TIM_PWM_Start', 'HAL_SPI_Transmit', 'HAL_I2C_Master_Transmit',
    'digitalWrite', 'digitalRead', 'pinMode', 'analogRead', 'analogWrite', 'Serial.begin', 'Serial.println'
  ]);

  private knownRegisters = new Set([
    'MODER', 'OTYPER', 'OSPEEDR', 'PUPDR', 'IDR', 'ODR', 'BSRR', 'LCKR',
    'AFR', 'CR', 'SR', 'DR', 'ARR', 'CCR', 'CNT', 'PSC', 'CR1', 'CR2', 'EGR'
  ]);

  async validate(code: string, language: string = 'c', context?: string): Promise<CodeValidationResult> {
    const issues: CodeIssue[] = [];
    const lines = code.split('\n');

    // 1. Basic Syntax & Balanced Brackets Check
    const bracketStack: string[] = [];
    for (let i = 0; i < lines.length; i++) {
      const line = lines[i];
      for (let j = 0; j < line.length; j++) {
        const char = line[j];
        if (char === '{' || char === '(' || char === '[') {
          bracketStack.push(char);
        } else if (char === '}' || char === ')' || char === ']') {
          const last = bracketStack.pop();
          if (
            (char === '}' && last !== '{') ||
            (char === ')' && last !== '(') ||
            (char === ']' && last !== '[')
          ) {
            issues.push({
              severity: 'error',
              line: i + 1,
              column: j + 1,
              message: `Mismatched bracket '${char}'`,
              suggestion: `Check enclosing block matching`
            });
          }
        }
      }
    }

    if (bracketStack.length > 0) {
      issues.push({
        severity: 'error',
        line: lines.length,
        column: 1,
        message: `Unclosed bracket '${bracketStack[bracketStack.length - 1]}'`,
        suggestion: `Add missing closing bracket`
      });
    }

    // 2. Embedded Systems Register & API Check
    for (let i = 0; i < lines.length; i++) {
      const line = lines[i];

      // Check register assignment like GPIOA->MODER |= 0xFF;
      const regMatch = line.match(/([A-Z0-9_]+)->([A-Z0-9_]+)/);
      if (regMatch) {
        const port = regMatch[1];
        const reg = regMatch[2];

        if (!this.knownRegisters.has(reg)) {
          issues.push({
            severity: 'error',
            line: i + 1,
            column: line.indexOf(reg) + 1,
            message: `Non-existent microcontroller register: '${reg}' on ${port}`,
            suggestion: `Check datasheet RM0090/reference manual for correct register name (e.g. MODER, ODR, BSRR)`
          });
        }

        // Check suspicious direct assignment bitmask on MODER
        if (reg === 'MODER' && line.includes('0xFF') && !line.includes('0x55') && !line.includes('(')) {
          issues.push({
            severity: 'warning',
            line: i + 1,
            column: line.indexOf('0xFF') + 1,
            message: `Overwriting entire MODER register with 0xFF sets pins to reserved/analog mode indiscriminately.`,
            suggestion: `Use bitwise shifts like (1 << (PIN * 2)) or clear bits before setting.`
          });
        }
      }

      // Check unknown HAL function calls
      const halMatch = line.match(/\b(HAL_[A-Za-z0-9_]+)\b/);
      if (halMatch) {
        const func = halMatch[1];
        if (!this.knownHALFunctions.has(func) && !func.endsWith('_Init')) {
          issues.push({
            severity: 'error',
            line: i + 1,
            column: line.indexOf(func) + 1,
            message: `Unknown or hallucinated STM32 HAL function: '${func}'`,
            suggestion: `Verify function name in stm32f4xx_hal.h or official HAL driver documentation`
          });
        }
      }
    }

    const hasErrors = issues.some(i => i.severity === 'error');
    const hasWarnings = issues.some(i => i.severity === 'warning');

    const dummyClaim: Claim = {
      id: `code-val-${Date.now()}`,
      text: code.length > 100 ? code.substring(0, 100) + '...' : code,
      type: 'code',
      category: 'programming',
      confidence: hasErrors ? 0.2 : 0.95,
      entities: [],
      numbers: [],
      units: []
    };

    return {
      claim: dummyClaim,
      status: hasErrors ? 'invalid_semantics' : hasWarnings ? 'deprecated' : 'valid',
      issues,
      correctedCode: hasErrors ? this.attemptFix(code, issues) : undefined,
      documentation: 'STM32 HAL & C Compiler AST Validator'
    };
  }

  private attemptFix(code: string, issues: CodeIssue[]): string {
    let fixed = code;
    for (const issue of issues) {
      if (issue.message.includes('Mismatched bracket') || issue.message.includes('Unclosed bracket')) {
        fixed += '\n}';
      }
    }
    return fixed;
  }
}
