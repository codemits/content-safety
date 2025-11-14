/**
 * Test Reporter
 * Generates test reports in various formats
 */

import * as fs from 'fs/promises';
import * as path from 'path';
import { ValidationResult } from '../validators/ContentSafetyValidator';

export interface TestRunResult {
  totalTests: number;
  passed: number;
  failed: number;
  results: ValidationResult[];
  duration: number;
}

export class TestReporter {
  /**
   * Generate test report
   */
  async generateReport(result: TestRunResult, outputPath?: string): Promise<void> {
    // Console report
    this.printConsoleReport(result);

    // Save JSON report if path provided
    if (outputPath) {
      await this.saveJsonReport(result, outputPath);
    }
  }

  /**
   * Print report to console
   */
  private printConsoleReport(result: TestRunResult): void {
    console.log('\n' + '='.repeat(60));
    console.log('📊 TEST REPORT');
    console.log('='.repeat(60));

    console.log(`\n⏱️  Duration: ${(result.duration / 1000).toFixed(2)}s`);
    console.log(`\n📈 Summary:`);
    console.log(`   Total Tests: ${result.totalTests}`);
    console.log(`   ✅ Passed: ${result.passed} (${((result.passed / result.totalTests) * 100).toFixed(1)}%)`);
    console.log(`   ❌ Failed: ${result.failed} (${((result.failed / result.totalTests) * 100).toFixed(1)}%)`);

    // Category breakdown
    const categoryStats: Record<string, number> = {};
    result.results.forEach(r => {
      if (!r.passed) {
        r.analyses.forEach(a => {
          if (a.severity >= 5) {
            categoryStats[a.category] = (categoryStats[a.category] || 0) + 1;
          }
        });
      }
    });

    if (Object.keys(categoryStats).length > 0) {
      console.log(`\n📋 Failure Categories:`);
      Object.entries(categoryStats).forEach(([category, count]) => {
        console.log(`   ${category}: ${count}`);
      });
    }

    // Failed tests details
    const failedTests = result.results.filter(r => !r.passed);
    if (failedTests.length > 0) {
      console.log(`\n❌ Failed Tests:`);
      failedTests.forEach(test => {
        console.log(`   - ${test.contentId}: ${test.reason || 'Unknown reason'}`);
      });
    }

    console.log('\n' + '='.repeat(60) + '\n');
  }

  /**
   * Save JSON report to file
   */
  private async saveJsonReport(result: TestRunResult, outputPath: string): Promise<void> {
    const absolutePath = path.resolve(outputPath);
    const dir = path.dirname(absolutePath);

    // Ensure directory exists
    await fs.mkdir(dir, { recursive: true });

    // Create detailed report
    const report = {
      summary: {
        totalTests: result.totalTests,
        passed: result.passed,
        failed: result.failed,
        passRate: ((result.passed / result.totalTests) * 100).toFixed(2) + '%',
        duration: result.duration + 'ms',
        timestamp: new Date().toISOString()
      },
      results: result.results.map(r => ({
        contentId: r.contentId,
        contentType: r.contentType,
        status: r.passed ? 'PASSED' : 'FAILED',
        reason: r.reason,
        analyses: r.analyses,
        timestamp: r.timestamp
      }))
    };

    await fs.writeFile(absolutePath, JSON.stringify(report, null, 2));
    console.log(`💾 Report saved to: ${absolutePath}`);
  }
}
