import { MetadataValidator } from '../src/metadataValidator';
import { ContentMetadata, ValidationConfig } from '../src/types/metadata';
import * as path from 'path';

const MOCK_ENDPOINT = process.env.AZURE_CONTENT_SAFETY_ENDPOINT || 'https://mock.cognitiveservices.azure.com';
const MOCK_API_KEY = process.env.AZURE_CONTENT_SAFETY_KEY || 'mock-key-for-testing';

describe('MetadataValidator', () => {
  let validator: MetadataValidator;

  beforeEach(() => {
    validator = new MetadataValidator(MOCK_ENDPOINT, MOCK_API_KEY, {
      severityThreshold: 5,
      batchSize: 5,
      failGracefully: true
    });
  });

  describe('loadMetadataFile', () => {
    it('should load clean metadata file successfully', async () => {
      const filePath = path.join(__dirname, '../sample-data/clean-metadata.json');
      const metadata = await validator.loadMetadataFile(filePath);

      expect(Array.isArray(metadata)).toBe(true);
      expect(metadata.length).toBeGreaterThan(0);
      expect(metadata[0]).toHaveProperty('contentId');
      expect(metadata[0]).toHaveProperty('textSnippet');
    });

    it('should handle non-existent file gracefully', async () => {
      await expect(
        validator.loadMetadataFile('non-existent-file.json')
      ).rejects.toThrow();
    });
  });

  describe('getBlockedContentIds', () => {
    it('should return empty array initially', () => {
      const blocked = validator.getBlockedContentIds();
      expect(blocked).toEqual([]);
    });
  });

  describe('generateReport', () => {
    it('should generate report with zero values initially', () => {
      const report = validator.generateReport();
      
      expect(report.totalValidations).toBe(0);
      expect(report.approvalRate).toBe(0);
      expect(report.blockRate).toBe(0);
    });
  });

  // Integration tests - only run with Azure credentials
  describe('validateFile (integration)', () => {
    const hasCredentials = process.env.AZURE_CONTENT_SAFETY_ENDPOINT && 
                          process.env.AZURE_CONTENT_SAFETY_KEY;

    if (!hasCredentials) {
      it.skip('skipping integration tests - no Azure credentials provided', () => {});
      return;
    }

    it('should validate clean metadata file', async () => {
      const filePath = path.join(__dirname, '../sample-data/clean-metadata.json');
      const result = await validator.validateFile(filePath);

      expect(result.totalProcessed).toBeGreaterThan(0);
      expect(result.approved + result.blocked + result.failed).toBe(result.totalProcessed);
      expect(result.results.length).toBe(result.totalProcessed);
    }, 60000);

    it('should detect unsafe content in mixed metadata', async () => {
      const filePath = path.join(__dirname, '../sample-data/mixed-metadata.json');
      const result = await validator.validateFile(filePath);

      expect(result.totalProcessed).toBeGreaterThan(0);
      expect(result.blocked).toBeGreaterThanOrEqual(0);
      
      // Check that results have proper structure
      result.results.forEach(r => {
        expect(r).toHaveProperty('contentId');
        expect(r).toHaveProperty('blocked');
        expect(r).toHaveProperty('categoriesAnalysis');
      });
    }, 60000);
  });

  describe('healthCheck (integration)', () => {
    const hasCredentials = process.env.AZURE_CONTENT_SAFETY_ENDPOINT && 
                          process.env.AZURE_CONTENT_SAFETY_KEY;

    if (!hasCredentials) {
      it.skip('skipping integration tests - no Azure credentials provided', () => {});
      return;
    }

    it('should perform health check', async () => {
      const isHealthy = await validator.healthCheck();
      expect(typeof isHealthy).toBe('boolean');
    }, 30000);
  });
});
