/**
 * Advanced Formula Engine for Dynamic Reports
 * Supports mathematical operations, aggregations, comparisons, and custom functions
 */

export type DataSource = 'sales' | 'items' | 'inventory' | 'customers' | 'purchase' | 'custom';
export type ChartType = 'line' | 'bar' | 'pie' | 'area' | 'scatter' | 'table' | 'metric';
export type AggregationType = 'sum' | 'avg' | 'count' | 'min' | 'max';
export type FormulaOperator = '+' | '-' | '*' | '/' | '%' | '^' | '==' | '!=' | '>' | '<' | '>=' | '<=' | 'AND' | 'OR';
export type DateRangeType = 'today' | 'yesterday' | 'last7days' | 'last30days' | 'thisMonth' | 'lastMonth' | 'thisYear' | 'custom';
export type AggregateFunction = 'SUM' | 'AVG' | 'COUNT' | 'MIN' | 'MAX' | 'MEDIAN' | 'STDDEV' | 'VARIANCE';
export type DateFunction = 'DATE' | 'TODAY' | 'MONTH' | 'YEAR' | 'DAY' | 'WEEK' | 'QUARTER';

export interface ReportParameter {
  name: string;
  label: string;
  type: 'text' | 'number' | 'date' | 'select' | 'multiselect' | 'daterange';
  required?: boolean;
  defaultValue?: unknown;
  options?: Array<{ label: string; value: unknown }>;
}

export interface FormulaContext {
  data: Record<string, unknown>;
  variables: Record<string, unknown>;
  functions: Record<string, (...args: unknown[]) => unknown>;
}

export interface ReportColumn {
  field: string;
  label: string;
  formula?: string;
  aggregation?: AggregationType;
  format?: 'currency' | 'number' | 'percentage' | 'date' | 'text';
  sortable?: boolean;
  filterable?: boolean;
}

export interface ReportFilter {
  field: string;
  operator: string;
  value: unknown;
  type?: 'text' | 'number' | 'date' | 'boolean';
}

export interface ReportGrouping {
  field: string;
  label?: string;
  aggregations?: Array<{
    field: string;
    type: AggregationType;
  }>;
}

export interface ReportConfig {
  id?: string;
  name: string;
  description?: string;
  dataSource: DataSource;
  parameters?: ReportParameter[];
  columns: ReportColumn[];
  filters?: ReportFilter[];
  groupBy?: ReportGrouping;
  orderBy?: Array<{ field: string; direction: 'asc' | 'desc' }>;
  limit?: number;
  chartType?: ChartType;
  chartConfig?: {
    xAxis?: string;
    yAxis?: string | string[];
    title?: string;
    legend?: boolean;
  };
  refreshInterval?: number;
  createdBy?: string;
  isPublic?: boolean;
}

export interface ReportResult {
  data: Record<string, unknown>[];
  summary?: Record<string, unknown>;
  metadata: {
    totalRows: number;
    executionTime: number;
    generatedAt: Date;
  };
}

export class FormulaEngine {
  private context: FormulaContext;

  constructor(context: Partial<FormulaContext> = {}) {
    this.context = {
      data: context.data || {},
      variables: context.variables || {},
      functions: {
        ...this.getBuiltInFunctions(),
        ...(context.functions || {})
      }
    };
  }

  /**
   * Evaluate a formula string and return the result
   */
  evaluate(formula: string): unknown {
    try {
      const cleanFormula = formula.trim();
      
      // Handle function calls
      if (cleanFormula.includes('(')) {
        return this.evaluateFunction(cleanFormula);
      }
      
      // Handle expressions with operators
      if (this.hasOperator(cleanFormula)) {
        return this.evaluateExpression(cleanFormula);
      }
      
      // Handle variable references
      if (cleanFormula.startsWith('$')) {
        const varName = cleanFormula.substring(1);
        return this.context.variables[varName];
      }
      
      // Handle field references
      if (this.context.data && typeof this.context.data === 'object') {
        return this.getFieldValue(this.context.data, cleanFormula);
      }
      
      // Try to parse as number
      const numValue = parseFloat(cleanFormula);
      if (!isNaN(numValue)) {
        return numValue;
      }
      
      // Return as string
      return cleanFormula;
      
    } catch (error) {
      console.error('Formula evaluation error:', error);
      throw new Error(`Invalid formula: ${formula}`);
    }
  }

  /**
   * Evaluate a function call like SUM(field), AVG(field), etc.
   */
  private evaluateFunction(formula: string): unknown {
    const funcMatch = formula.match(/^(\w+)\((.*)\)$/);
    if (!funcMatch) {
      throw new Error(`Invalid function syntax: ${formula}`);
    }

    const [, funcName, argsString] = funcMatch;
    const args = this.parseArguments(argsString);

    // Check if it's a built-in aggregate function
    if (this.isAggregateFunction(funcName)) {
      return this.evaluateAggregate(funcName as AggregateFunction, args);
    }

    // Check if it's a built-in date function
    if (this.isDateFunction(funcName)) {
      return this.evaluateDate(funcName as DateFunction, args);
    }

    // Check custom functions
    if (this.context.functions[funcName]) {
      const evaluatedArgs = args.map(arg => this.evaluate(arg));
      return this.context.functions[funcName](...evaluatedArgs);
    }

    throw new Error(`Unknown function: ${funcName}`);
  }

  /**
   * Evaluate mathematical expressions
   */
  private evaluateExpression(formula: string): unknown {
    // Simple expression evaluation (can be enhanced with a proper parser)
    try {
      // Replace field references with actual values
      let processedFormula = formula;
      
      // Find field references (assuming they don't contain operators)
      const fieldMatches = formula.match(/[a-zA-Z_][a-zA-Z0-9_.]*(?!\()/g) || [];
      for (const field of fieldMatches) {
        const value = this.getFieldValue(this.context.data, field);
        if (typeof value === 'number') {
          processedFormula = processedFormula.replace(new RegExp(`\\b${field}\\b`, 'g'), String(value));
        }
      }
      
      // Basic arithmetic evaluation (in production, use a proper expression parser)
      return this.evaluateArithmetic(processedFormula);
    } catch (error) {
      throw new Error(`Expression evaluation failed: ${formula}`);
    }
  }

  /**
   * Simple arithmetic evaluator (should be replaced with proper parser in production)
   */
  private evaluateArithmetic(expression: string): number {
    // This is a simplified implementation
    // In production, use a proper math expression parser like mathjs
    try {
      // Remove whitespace
      const clean = expression.replace(/\s/g, '');
      
      // Basic safety check
      if (!/^[0-9+\-*/.()]+$/.test(clean)) {
        throw new Error('Invalid arithmetic expression');
      }
      
      // Evaluate using Function constructor (be careful in production!)
      return Function(`"use strict"; return (${clean})`)() as number;
    } catch (error) {
      throw new Error(`Arithmetic evaluation failed: ${expression}`);
    }
  }

  /**
   * Get built-in functions
   */
  private getBuiltInFunctions(): Record<string, (...args: unknown[]) => unknown> {
    return {
      IF: (...args: unknown[]) => (args[0] as boolean) ? args[1] : args[2],
      ROUND: (...args: unknown[]) => Math.round((args[0] as number) * Math.pow(10, (args[1] as number) || 0)) / Math.pow(10, (args[1] as number) || 0),
      FLOOR: (...args: unknown[]) => Math.floor(args[0] as number),
      CEIL: (...args: unknown[]) => Math.ceil(args[0] as number),
      ABS: (...args: unknown[]) => Math.abs(args[0] as number),
      PERCENTAGE: (...args: unknown[]) => (args[1] as number) !== 0 ? ((args[0] as number) / (args[1] as number)) * 100 : 0,
      GROWTH: (...args: unknown[]) => (args[1] as number) !== 0 ? (((args[0] as number) - (args[1] as number)) / (args[1] as number)) * 100 : 0,
      CONCAT: (...args: unknown[]) => args.join(''),
      UPPER: (...args: unknown[]) => String(args[0]).toUpperCase(),
      LOWER: (...args: unknown[]) => String(args[0]).toLowerCase(),
    };
  }

  /**
   * Parse function arguments
   */
  private parseArguments(argsString: string): string[] {
    if (!argsString.trim()) return [];
    
    const args: string[] = [];
    let current = '';
    let depth = 0;

    for (let i = 0; i < argsString.length; i++) {
      const char = argsString[i];
      
      if (char === '(' ) depth++;
      if (char === ')') depth--;
      
      if (char === ',' && depth === 0) {
        args.push(current.trim());
        current = '';
      } else {
        current += char;
      }
    }
    
    if (current.trim()) {
      args.push(current.trim());
    }
    
    return args;
  }

  /**
   * Check if formula contains operators
   */
  private hasOperator(formula: string): boolean {
    const operators = ['+', '-', '*', '/', '%', '^', '==', '!=', '>', '<', '>=', '<='];
    return operators.some(op => formula.includes(op));
  }

  /**
   * Check if function is an aggregate function
   */
  private isAggregateFunction(funcName: string): boolean {
    const aggregateFunctions = ['SUM', 'AVG', 'COUNT', 'MIN', 'MAX', 'MEDIAN', 'STDDEV', 'VARIANCE'];
    return aggregateFunctions.includes(funcName.toUpperCase());
  }

  /**
   * Check if function is a date function
   */
  private isDateFunction(funcName: string): boolean {
    const dateFunctions = ['DATE', 'TODAY', 'MONTH', 'YEAR', 'DAY', 'WEEK', 'QUARTER'];
    return dateFunctions.includes(funcName.toUpperCase());
  }

  /**
   * Evaluate aggregate functions
   */
  private evaluateAggregate(funcName: AggregateFunction, args: string[]): number {
    if (args.length === 0) return 0;
    
    const fieldName = args[0];
    const values = this.getFieldValues(fieldName);
    const numbers = values.filter(v => typeof v === 'number') as number[];
    
    switch (funcName.toUpperCase()) {
      case 'SUM':
        return numbers.reduce((sum, val) => sum + val, 0);
      case 'AVG':
        return numbers.length > 0 ? numbers.reduce((sum, val) => sum + val, 0) / numbers.length : 0;
      case 'COUNT':
        return values.length;
      case 'MIN':
        return numbers.length > 0 ? Math.min(...numbers) : 0;
      case 'MAX':
        return numbers.length > 0 ? Math.max(...numbers) : 0;
      case 'MEDIAN':
        const sorted = [...numbers].sort((a, b) => a - b);
        const mid = Math.floor(sorted.length / 2);
        return sorted.length % 2 === 0 ? (sorted[mid - 1] + sorted[mid]) / 2 : sorted[mid];
      case 'STDDEV':
        if (numbers.length < 2) return 0;
        const mean = numbers.reduce((sum, val) => sum + val, 0) / numbers.length;
        const variance = numbers.reduce((sum, val) => sum + Math.pow(val - mean, 2), 0) / numbers.length;
        return Math.sqrt(variance);
      case 'VARIANCE':
        if (numbers.length < 2) return 0;
        const avg = numbers.reduce((sum, val) => sum + val, 0) / numbers.length;
        return numbers.reduce((sum, val) => sum + Math.pow(val - avg, 2), 0) / numbers.length;
      default:
        throw new Error(`Unknown aggregate function: ${funcName}`);
    }
  }

  /**
   * Evaluate date functions
   */
  private evaluateDate(funcName: DateFunction, args: string[]): unknown {
    const now = new Date();
    
    switch (funcName.toUpperCase()) {
      case 'TODAY':
        return now;
      case 'DATE':
        if (args.length > 0) {
          return new Date(args[0]);
        }
        return now;
      case 'YEAR':
        const yearDate = args.length > 0 ? new Date(args[0]) : now;
        return yearDate.getFullYear();
      case 'MONTH':
        const monthDate = args.length > 0 ? new Date(args[0]) : now;
        return monthDate.getMonth() + 1;
      case 'DAY':
        const dayDate = args.length > 0 ? new Date(args[0]) : now;
        return dayDate.getDate();
      case 'WEEK':
        const weekDate = args.length > 0 ? new Date(args[0]) : now;
        const startOfYear = new Date(weekDate.getFullYear(), 0, 1);
        const days = Math.floor((weekDate.getTime() - startOfYear.getTime()) / (24 * 60 * 60 * 1000));
        return Math.ceil((days + startOfYear.getDay() + 1) / 7);
      case 'QUARTER':
        const quarterDate = args.length > 0 ? new Date(args[0]) : now;
        return Math.ceil((quarterDate.getMonth() + 1) / 3);
      default:
        throw new Error(`Unknown date function: ${funcName}`);
    }
  }

  /**
   * Get field value from data object
   */
  private getFieldValue(data: Record<string, unknown>, fieldPath: string): unknown {
    const keys = fieldPath.split('.');
    let value: unknown = data;
    
    for (const key of keys) {
      if (value && typeof value === 'object' && key in value) {
        value = (value as Record<string, unknown>)[key];
      } else {
        return undefined;
      }
    }
    
    return value;
  }

  /**
   * Get field values from array data
   */
  private getFieldValues(fieldName: string): unknown[] {
    if (Array.isArray(this.context.data)) {
      return this.context.data.map(item => this.getFieldValue(item as Record<string, unknown>, fieldName));
    }
    
    const value = this.getFieldValue(this.context.data, fieldName);
    return value !== undefined ? [value] : [];
  }

  /**
   * Set context data
   */
  setData(data: Record<string, unknown>): void {
    this.context.data = data;
  }

  /**
   * Set context variables
   */
  setVariables(variables: Record<string, unknown>): void {
    this.context.variables = { ...this.context.variables, ...variables };
  }

  /**
   * Add custom function
   */
  addFunction(name: string, func: (...args: unknown[]) => unknown): void {
    this.context.functions[name] = func;
  }
}

// Export default instance
export const formulaEngine = new FormulaEngine();