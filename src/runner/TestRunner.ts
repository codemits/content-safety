/**
 * Test Runner
 * Orchestrates content validation tests
 */

import { ContentSafetyValidator, ValidationResult } from '../validators/ContentSafetyValidator';
import { WebContentExtractor } from '../extractors/WebContentExtractor';
import { MetadataLoader, MetadataEntry } from '../loaders/MetadataLoader';
import { TestReporter } from '../utils/TestReporter';
import { loadConfig } from '../config/config';

export interface TestRunResult {
  totalTests: number;
  passed: number;
  failed: number;
  results: ValidationResult[];
  duration: number;
}

export class TestRunner {
  private validator: ContentSafetyValidator;
  private extractor: WebContentExtractor;
  private loader: MetadataLoader;
  private reporter: TestReporter;

  constructor() {
    const config = loadConfig();

    this.validator = new ContentSafetyValidator({
      endpoint: config.azure.endpoint,
      apiKey: config.azure.apiKey,
      severityThreshold: config.severityThreshold
    });

    this.extractor = new WebContentExtractor({
      downloadImages: true,
      outputDir: './output/extracted'
    });

    this.loader = new MetadataLoader();
    this.reporter = new TestReporter();
  }

  /**
   * Run validation tests from metadata file
   */
  async runFromFile(filePath: string): Promise<TestRunResult> {
    console.log(`\n📂 Loading metadata from: ${filePath}\n`);

    const startTime = Date.now();
    const entries = await this.loader.loadFromFile(filePath);

    console.log(`Found ${entries.length} entries to validate\n`);

    const results: ValidationResult[] = [];

    for (const entry of entries) {
      try {
        let result: ValidationResult;

        if (entry.type === 'text' && entry.content) {
          console.log(`📝 Validating text: ${entry.contentId}`);
          result = await this.validator.validateText(entry.contentId, entry.content);
        } else if (entry.type === 'image' && entry.imagePath) {
          console.log(`🖼️  Validating image: ${entry.contentId}`);
          
          // Check if it's a URL or local file
          if (entry.imagePath.startsWith('http://') || entry.imagePath.startsWith('https://')) {
            result = await this.validator.validateImageUrl(entry.contentId, entry.imagePath);
          } else {
            const imageBuffer = await this.loader.loadImage(entry.imagePath);
            result = await this.validator.validateImage(entry.contentId, imageBuffer);
          }
        } else {
          throw new Error(`Invalid entry type or missing content: ${entry.contentId}`);
        }

        results.push(result);
        
        // Show detailed category analysis
        if (result.passed) {
          console.log(`   ✅ PASSED\n`);
        } else {
          console.log(`   ❌ FAILED - ${result.reason}`);
          console.log(`   📊 Category Analysis:`);
          const threshold = this.validator.getThreshold();
          for (const analysis of result.analyses) {
            const status = analysis.severity >= threshold ? '❌ Failed' : '✅ Passed';
            console.log(`      ${status} - ${analysis.category}: Severity ${analysis.severity}`);
          }
          console.log('');
        }
      } catch (error: any) {
        console.error(`   ❌ ERROR: ${error.message}\n`);
        results.push({
          contentId: entry.contentId,
          contentType: entry.type,
          passed: false,
          analyses: [],
          reason: `Error: ${error.message}`,
          timestamp: new Date().toISOString()
        });
      }
    }

    const duration = Date.now() - startTime;
    return this.compileResults(results, duration);
  }

  /**
   * Run validation tests from web page
   */
  async runFromWeb(url: string): Promise<TestRunResult> {
    console.log(`\n🌐 Extracting content from: ${url}\n`);

    const startTime = Date.now();
    const extracted = await this.extractor.extractFromUrl(url);

    console.log(`\nValidating extracted content:\n`);

    const results: ValidationResult[] = [];

    // Validate text elements
    for (const textElem of extracted.textElements) {
      console.log(`📝 Validating ${textElem.selector}: ${textElem.id}`);
      try {
        const result = await this.validator.validateText(textElem.id, textElem.text);
        results.push(result);
        
        if (result.passed) {
          console.log(`   ✅ PASSED\n`);
        } else {
          console.log(`   ❌ FAILED - ${result.reason}`);
          console.log(`   📊 Category Analysis:`);
          const threshold = this.validator.getThreshold();
          for (const analysis of result.analyses) {
            const status = analysis.severity >= threshold ? '❌ Failed' : '✅ Passed';
            console.log(`      ${status} - ${analysis.category}: Severity ${analysis.severity}`);
          }
          console.log('');
        }
      } catch (error: any) {
        console.error(`   ❌ ERROR: ${error.message}\n`);
      }
    }

    // Validate images
    for (const image of extracted.images) {
      console.log(`🖼️  Validating image: ${image.id}`);
      try {
        const imageBuffer = await this.loader.loadImage(image.localPath);
        const result = await this.validator.validateImage(image.id, imageBuffer);
        results.push(result);
        
        if (result.passed) {
          console.log(`   ✅ PASSED\n`);
        } else {
          console.log(`   ❌ FAILED - ${result.reason}`);
          console.log(`   📊 Category Analysis:`);
          const threshold = this.validator.getThreshold();
          for (const analysis of result.analyses) {
            const status = analysis.severity >= threshold ? '❌ Failed' : '✅ Passed';
            console.log(`      ${status} - ${analysis.category}: Severity ${analysis.severity}`);
          }
          console.log('');
        }
      } catch (error: any) {
        console.error(`   ❌ ERROR: ${error.message}\n`);
      }
    }

    await this.extractor.close();

    const duration = Date.now() - startTime;
    return this.compileResults(results, duration);
  }

  /**
   * Compile test results
   */
  private compileResults(results: ValidationResult[], duration: number): TestRunResult {
    const passed = results.filter(r => r.passed).length;
    const failed = results.filter(r => !r.passed).length;

    return {
      totalTests: results.length,
      passed,
      failed,
      results,
      duration
    };
  }

  /**
   * Generate and display test report
   */
  async generateReport(result: TestRunResult, outputPath?: string): Promise<void> {
    await this.reporter.generateReport(result, outputPath);
  }
}
