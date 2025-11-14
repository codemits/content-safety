/**
 * Azure Content Safety Validator
 * Handles both text and image content validation
 */

import axios, { AxiosInstance } from 'axios';

export interface SafetyAnalysis {
  category: 'Hate' | 'Sexual' | 'Violence' | 'SelfHarm';
  severity: number; // 0-7
}

export interface ValidationResult {
  contentId: string;
  contentType: 'text' | 'image';
  passed: boolean;
  analyses: SafetyAnalysis[];
  reason?: string;
  timestamp: string;
}

export interface ValidatorConfig {
  endpoint: string;
  apiKey: string;
  severityThreshold: number; // Default: 5
}

export class ContentSafetyValidator {
  private client: AxiosInstance;
  private threshold: number;

  constructor(config: ValidatorConfig) {
    this.threshold = config.severityThreshold;
    this.client = axios.create({
      baseURL: config.endpoint,
      headers: {
        'Ocp-Apim-Subscription-Key': config.apiKey,
        'Content-Type': 'application/json'
      },
      timeout: 30000
    });
  }

  /**
   * Get the severity threshold
   */
  getThreshold(): number {
    return this.threshold;
  }

  /**
   * Validate text content
   */
  async validateText(contentId: string, text: string): Promise<ValidationResult> {
    try {
      const response = await this.client.post(
        '/contentsafety/text:analyze?api-version=2023-10-01',
        {
          text: text,
          categories: ['Hate', 'Sexual', 'Violence', 'SelfHarm'],
          outputType: 'FourSeverityLevels'
        }
      );

      const analyses: SafetyAnalysis[] = response.data.categoriesAnalysis.map(
        (item: any) => ({
          category: item.category,
          severity: item.severity
        })
      );

      const maxSeverity = Math.max(...analyses.map(a => a.severity));
      const passed = maxSeverity < this.threshold;

      return {
        contentId,
        contentType: 'text',
        passed,
        analyses,
        reason: passed ? undefined : `Failed: Max severity ${maxSeverity} >= threshold ${this.threshold}`,
        timestamp: new Date().toISOString()
      };
    } catch (error: any) {
      throw new Error(`Text validation failed for ${contentId}: ${error.message}`);
    }
  }

  /**
   * Validate image content from buffer
   */
  async validateImage(contentId: string, imageBuffer: Buffer): Promise<ValidationResult> {
    try {
      // Azure Content Safety has a 4MB limit for images
      const maxSize = 4 * 1024 * 1024; // 4MB
      if (imageBuffer.length > maxSize) {
        throw new Error(`Image size ${(imageBuffer.length / 1024 / 1024).toFixed(2)}MB exceeds 4MB limit`);
      }

      const response = await this.client.post(
        '/contentsafety/image:analyze?api-version=2023-10-01',
        {
          image: {
            content: imageBuffer.toString('base64')
          },
          categories: ['Hate', 'Sexual', 'Violence', 'SelfHarm'],
          outputType: 'FourSeverityLevels'
        }
      );

      const analyses: SafetyAnalysis[] = response.data.categoriesAnalysis.map(
        (item: any) => ({
          category: item.category,
          severity: item.severity
        })
      );

      const maxSeverity = Math.max(...analyses.map(a => a.severity));
      const passed = maxSeverity < this.threshold;

      return {
        contentId,
        contentType: 'image',
        passed,
        analyses,
        reason: passed ? undefined : `Failed: Max severity ${maxSeverity} >= threshold ${this.threshold}`,
        timestamp: new Date().toISOString()
      };
    } catch (error: any) {
      const message = error.response?.data?.error?.message || error.message;
      throw new Error(`Image validation failed for ${contentId}: ${message}`);
    }
  }

  /**
   * Validate image content from URL
   */
  async validateImageUrl(contentId: string, imageUrl: string): Promise<ValidationResult> {
    try {
      // Download image and convert to base64
      const imageResponse = await axios.get(imageUrl, { responseType: 'arraybuffer' });
      const imageBase64 = Buffer.from(imageResponse.data as ArrayBuffer).toString('base64');

      const response = await this.client.post(
        '/contentsafety/image:analyze?api-version=2023-10-01',
        {
          image: {
            content: imageBase64
          },
          categories: ['Hate', 'Sexual', 'Violence', 'SelfHarm'],
          outputType: 'FourSeverityLevels'
        }
      );

      const analyses: SafetyAnalysis[] = response.data.categoriesAnalysis.map(
        (item: any) => ({
          category: item.category,
          severity: item.severity
        })
      );

      const maxSeverity = Math.max(...analyses.map(a => a.severity));
      const passed = maxSeverity < this.threshold;

      return {
        contentId,
        contentType: 'image',
        passed,
        analyses,
        reason: passed ? undefined : `Failed: Max severity ${maxSeverity} >= threshold ${this.threshold}`,
        timestamp: new Date().toISOString()
      };
    } catch (error: any) {
      const message = error.response?.data?.error?.message || error.message;
      throw new Error(`Image validation failed for ${contentId}: ${message}`);
    }
  }

  /**
   * Health check
   */
  async healthCheck(): Promise<boolean> {
    try {
      await this.validateText('health-check', 'Hello world');
      return true;
    } catch {
      return false;
    }
  }
}
