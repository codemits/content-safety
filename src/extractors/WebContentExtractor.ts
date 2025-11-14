/**
 * Web Content Extractor using Playwright
 * Extracts text and images from web pages
 */

import { chromium, Browser, Page } from 'playwright';
import * as fs from 'fs/promises';
import * as path from 'path';

export interface ExtractedContent {
  url: string;
  textElements: Array<{
    id: string;
    text: string;
    selector: string;
  }>;
  images: Array<{
    id: string;
    url: string;
    localPath: string;
    alt?: string;
  }>;
  timestamp: string;
}

export interface ExtractorConfig {
  headless?: boolean;
  timeout?: number;
  downloadImages?: boolean;
  outputDir?: string;
}

export class WebContentExtractor {
  private browser: Browser | null = null;
  private config: ExtractorConfig;

  constructor(config: ExtractorConfig = {}) {
    this.config = {
      headless: config.headless ?? true,
      timeout: config.timeout ?? 30000,
      downloadImages: config.downloadImages ?? true,
      outputDir: config.outputDir ?? './output/extracted'
    };
  }

  /**
   * Extract content from a URL
   */
  async extractFromUrl(url: string): Promise<ExtractedContent> {
    const browser = await this.getBrowser();
    const page = await browser.newPage();

    try {
      console.log(`🌐 Navigating to: ${url}`);
      await page.goto(url, {
        timeout: this.config.timeout,
        waitUntil: 'networkidle'
      });

      const textElements = await this.extractText(page, url);
      const images = await this.extractImages(page, url);

      return {
        url,
        textElements,
        images,
        timestamp: new Date().toISOString()
      };
    } finally {
      await page.close();
    }
  }

  /**
   * Extract text elements from page
   */
  private async extractText(page: Page, baseUrl: string): Promise<Array<{
    id: string;
    text: string;
    selector: string;
  }>> {
    const textElements: Array<{ id: string; text: string; selector: string }> = [];

    // Extract headings
    const headings = await page.$$eval(
      'h1, h2, h3, h4, h5, h6',
      (elements: Element[]) =>
        elements.map((el, idx) => ({
          text: el.textContent?.trim() || '',
          selector: el.tagName.toLowerCase(),
          index: idx
        }))
    );

    headings.forEach((h: any, idx: number) => {
      if (h.text.length > 5) {
        textElements.push({
          id: `${baseUrl}-heading-${idx}`,
          text: h.text,
          selector: h.selector
        });
      }
    });

    // Extract paragraphs
    const paragraphs = await page.$$eval('p', (elements: Element[]) =>
      elements.map((el, idx) => ({
        text: el.textContent?.trim() || '',
        index: idx
      }))
    );

    paragraphs.forEach((p: any, idx: number) => {
      if (p.text.length > 20) {
        textElements.push({
          id: `${baseUrl}-paragraph-${idx}`,
          text: p.text,
          selector: 'p'
        });
      }
    });

    // Extract links with text
    const links = await page.$$eval('a', (elements: Element[]) =>
      elements.map((el, idx) => ({
        text: el.textContent?.trim() || '',
        index: idx
      }))
    );

    links.forEach((link: any, idx: number) => {
      if (link.text.length > 3) {
        textElements.push({
          id: `${baseUrl}-link-${idx}`,
          text: link.text,
          selector: 'a'
        });
      }
    });

    console.log(`   ✓ Extracted ${textElements.length} text elements`);
    return textElements;
  }

  /**
   * Extract and download images from page
   */
  private async extractImages(page: Page, baseUrl: string): Promise<Array<{
    id: string;
    url: string;
    localPath: string;
    alt?: string;
  }>> {
    const images: Array<{ id: string; url: string; localPath: string; alt?: string }> = [];

    if (!this.config.downloadImages) {
      return images;
    }

    const imageElements = await page.$$('img');
    console.log(`   Found ${imageElements.length} images`);

    // Create output directory
    const outputDir = path.resolve(this.config.outputDir!);
    await fs.mkdir(outputDir, { recursive: true });

    for (let i = 0; i < Math.min(imageElements.length, 10); i++) {
      try {
        const img = imageElements[i];
        const src = await img.getAttribute('src');
        const alt = await img.getAttribute('alt');

        if (src) {
          const absoluteUrl = new URL(src, baseUrl).href;
          const fileName = `image-${Date.now()}-${i}.jpg`;
          const localPath = path.join(outputDir, fileName);

          // Download image
          const response = await page.request.get(absoluteUrl);
          if (response.ok()) {
            const buffer = await response.body();
            await fs.writeFile(localPath, buffer);

            images.push({
              id: `${baseUrl}-image-${i}`,
              url: absoluteUrl,
              localPath,
              alt: alt || undefined
            });
          }
        }
      } catch (error) {
        console.warn(`   ⚠ Failed to extract image ${i}`);
      }
    }

    console.log(`   ✓ Downloaded ${images.length} images`);
    return images;
  }

  /**
   * Get or create browser instance
   */
  private async getBrowser(): Promise<Browser> {
    if (!this.browser) {
      this.browser = await chromium.launch({
        headless: this.config.headless
      });
    }
    return this.browser;
  }

  /**
   * Close browser
   */
  async close(): Promise<void> {
    if (this.browser) {
      await this.browser.close();
      this.browser = null;
    }
  }
}
