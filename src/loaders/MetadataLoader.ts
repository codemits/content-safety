/**
 * Metadata Loader
 * Loads metadata from JSON files containing text and image references
 */

import * as fs from 'fs/promises';
import * as path from 'path';
import axios from 'axios';

export interface MetadataEntry {
  contentId: string;
  type: 'text' | 'image';
  content?: string; // For text
  imagePath?: string; // For image (can be URL or local path)
  metadata?: {
    authorId?: string;
    language?: string;
    region?: string;
    timestamp?: string;
    [key: string]: any;
  };
}

export class MetadataLoader {
  /**
   * Load metadata from JSON file
   */
  async loadFromFile(filePath: string): Promise<MetadataEntry[]> {
    try {
      const absolutePath = path.resolve(filePath);
      const content = await fs.readFile(absolutePath, 'utf-8');
      const data = JSON.parse(content);

      // Handle both array and single object
      const entries = Array.isArray(data) ? data : [data];

      return entries.map((entry, index) => this.normalizeEntry(entry, index));
    } catch (error: any) {
      throw new Error(`Failed to load metadata from ${filePath}: ${error.message}`);
    }
  }

  /**
   * Normalize entry to standard format
   */
  private normalizeEntry(entry: any, index: number): MetadataEntry {
    // Detect type
    if (entry.textSnippet || entry.text || entry.content) {
      return {
        contentId: entry.contentId || `text-${index}`,
        type: 'text',
        content: entry.textSnippet || entry.text || entry.content,
        metadata: {
          authorId: entry.authorId,
          language: entry.language,
          region: entry.region,
          timestamp: entry.timestamp
        }
      };
    } else if (entry.imagePath || entry.imageUrl || entry.image) {
      return {
        contentId: entry.contentId || `image-${index}`,
        type: 'image',
        imagePath: entry.imagePath || entry.imageUrl || entry.image,
        metadata: {
          authorId: entry.authorId,
          timestamp: entry.timestamp
        }
      };
    }

    // Default to text
    return {
      contentId: entry.contentId || `entry-${index}`,
      type: 'text',
      content: JSON.stringify(entry),
      metadata: {}
    };
  }

  /**
   * Load image file or download from URL
   */
  async loadImage(imagePath: string): Promise<Buffer> {
    // Check if it's a URL
    if (imagePath.startsWith('http://') || imagePath.startsWith('https://')) {
      try {
        const response = await axios.get(imagePath, { responseType: 'arraybuffer' });
        return Buffer.from(response.data);
      } catch (error: any) {
        throw new Error(`Failed to download image from ${imagePath}: ${error.message}`);
      }
    }

    // Local file
    const absolutePath = path.resolve(imagePath);
    return await fs.readFile(absolutePath);
  }
}
