import { ContentSafetyClient } from '../src/contentSafetyClient';
import { SafetyCategory, SeverityLevel } from '../src/types/metadata';

// Mock Azure endpoint for testing
const MOCK_ENDPOINT = process.env.AZURE_CONTENT_SAFETY_ENDPOINT || 'https://mock.cognitiveservices.azure.com';
const MOCK_API_KEY = process.env.AZURE_CONTENT_SAFETY_KEY || 'mock-key-for-testing';

describe('ContentSafetyClient', () => {
  let client: ContentSafetyClient;

  beforeEach(() => {
    client = new ContentSafetyClient(MOCK_ENDPOINT, MOCK_API_KEY);
  });

  describe('shouldBlock', () => {
    it('should block content when severity exceeds threshold', () => {
      const analyses = [
        { category: SafetyCategory.Hate, severity: 6 as SeverityLevel },
        { category: SafetyCategory.Violence, severity: 2 as SeverityLevel }
      ];

      const threshold: SeverityLevel = 5;
      expect(client.shouldBlock(analyses, threshold)).toBe(true);
    });

    it('should not block content when severity is below threshold', () => {
      const analyses = [
        { category: SafetyCategory.Hate, severity: 2 as SeverityLevel },
        { category: SafetyCategory.Violence, severity: 3 as SeverityLevel }
      ];

      const threshold: SeverityLevel = 5;
      expect(client.shouldBlock(analyses, threshold)).toBe(false);
    });

    it('should block content when severity equals threshold', () => {
      const analyses = [
        { category: SafetyCategory.Sexual, severity: 5 as SeverityLevel }
      ];

      const threshold: SeverityLevel = 5;
      expect(client.shouldBlock(analyses, threshold)).toBe(true);
    });
  });

  describe('getHighestSeverity', () => {
    it('should return the analysis with highest severity', () => {
      const analyses = [
        { category: SafetyCategory.Hate, severity: 3 as SeverityLevel },
        { category: SafetyCategory.Violence, severity: 7 as SeverityLevel },
        { category: SafetyCategory.Sexual, severity: 2 as SeverityLevel }
      ];

      const highest = client.getHighestSeverity(analyses);
      expect(highest).toEqual({
        category: SafetyCategory.Violence,
        severity: 7
      });
    });

    it('should return null for empty array', () => {
      const highest = client.getHighestSeverity([]);
      expect(highest).toBeNull();
    });
  });

  // Integration test - only runs if Azure credentials are provided
  describe('analyzeText (integration)', () => {
    const hasCredentials = process.env.AZURE_CONTENT_SAFETY_ENDPOINT && 
                          process.env.AZURE_CONTENT_SAFETY_KEY;

    if (!hasCredentials) {
      it.skip('skipping integration tests - no Azure credentials provided', () => {});
      return;
    }

    it('should analyze safe text successfully', async () => {
      const result = await client.analyzeText('Hello world! This is a friendly message.');
      
      expect(Array.isArray(result)).toBe(true);
      expect(result.length).toBeGreaterThan(0);
      result.forEach(analysis => {
        expect(analysis).toHaveProperty('category');
        expect(analysis).toHaveProperty('severity');
        expect(analysis.severity).toBeGreaterThanOrEqual(0);
        expect(analysis.severity).toBeLessThanOrEqual(7);
      });
    }, 30000);

    it('should detect potentially unsafe content', async () => {
      // Using a mild example that should trigger some flags
      const result = await client.analyzeText('I really hate this stupid thing.');
      
      expect(Array.isArray(result)).toBe(true);
      const hateCategory = result.find(r => r.category === SafetyCategory.Hate);
      expect(hateCategory).toBeDefined();
    }, 30000);
  });

  describe('healthCheck (integration)', () => {
    const hasCredentials = process.env.AZURE_CONTENT_SAFETY_ENDPOINT && 
                          process.env.AZURE_CONTENT_SAFETY_KEY;

    if (!hasCredentials) {
      it.skip('skipping integration tests - no Azure credentials provided', () => {});
      return;
    }

    it('should perform health check successfully', async () => {
      const isHealthy = await client.healthCheck();
      expect(typeof isHealthy).toBe('boolean');
    }, 30000);
  });
});
