/**
 * Configuration loader
 */

import * as dotenv from 'dotenv';

dotenv.config();

export interface AppConfig {
  azure: {
    endpoint: string;
    apiKey: string;
  };
  severityThreshold: number;
  batchSize: number;
  retryAttempts: number;
}

export function loadConfig(): AppConfig {
  const endpoint = process.env.AZURE_CONTENT_SAFETY_ENDPOINT;
  const apiKey = process.env.AZURE_CONTENT_SAFETY_KEY;

  if (!endpoint || !apiKey) {
    throw new Error(
      'Missing Azure credentials. Set AZURE_CONTENT_SAFETY_ENDPOINT and AZURE_CONTENT_SAFETY_KEY in .env'
    );
  }

  return {
    azure: {
      endpoint,
      apiKey
    },
    severityThreshold: parseInt(process.env.SEVERITY_THRESHOLD || '5', 10),
    batchSize: parseInt(process.env.BATCH_SIZE || '10', 10),
    retryAttempts: parseInt(process.env.RETRY_ATTEMPTS || '3', 10)
  };
}
