# Content Safety Automation Framework

> A clean, simple automation framework for validating text and image content using Azure AI Content Safety

[![TypeScript](https://img.shields.io/badge/TypeScript-5.3-blue.svg)](https://www.typescriptlang.org/)
[![Node.js](https://img.shields.io/badge/Node.js-%3E%3D18-green.svg)](https://nodejs.org/)
[![Azure AI](https://img.shields.io/badge/Azure-Content%20Safety-0078D4.svg)](https://azure.microsoft.com/en-us/products/ai-services/ai-content-safety)
[![Playwright](https://img.shields.io/badge/Playwright-Latest-45ba4b.svg)](https://playwright.dev/)

## 📖 The Story

A few months ago, while validating content pipelines, I realized that **functional correctness isn't enough anymore**. Content flowing through systems needs a layer of trust - it needs to be clean, safe, and reliable.

This automation framework was built to solve that problem: validate text and images from metadata files or extract and validate content directly from web pages.

## 🎯 What This Framework Does

- ✅ **Validate Text Content**: Scan text for harmful content across 4 categories (Hate, Sexual, Violence, Self-harm)
- 🖼️ **Validate Image Content**: Analyze images using Azure AI Content Safety
- 🌐 **Web Page Extraction**: Use Playwright to extract and validate content from websites
- 📊 **Automated Reporting**: Generate detailed test reports with pass/fail results
- 🔧 **Simple Configuration**: Easy setup with .env configuration

## 🏗️ Project Structure

```
content-safety/
├── src/
│   ├── validators/
│   │   └── ContentSafetyValidator.ts    # Azure AI integration
│   ├── extractors/
│   │   └── WebContentExtractor.ts       # Playwright web scraper
│   ├── loaders/
│   │   └── MetadataLoader.ts            # JSON file loader
│   ├── runner/
│   │   └── TestRunner.ts                # Test orchestration
│   ├── utils/
│   │   └── TestReporter.ts              # Report generation
│   ├── config/
│   │   └── config.ts                    # Configuration
│   └── index.ts                         # CLI entry point
├── sample-data/
│   ├── clean-metadata.json              # Safe text samples
│   ├── unsafe-metadata.json             # Unsafe text samples
│   ├── metadata-with-images.json        # Mixed text + images
│   └── images/                          # Sample images
├── output/
│   ├── reports/                         # Test reports
│   └── extracted/                       # Extracted web content
└── tests/                                # Jest tests

```

## 🚀 Quick Start

### 1. Installation

```bash
# Install dependencies
npm install

# Install Playwright browsers
npx playwright install chromium

# Configure Azure credentials
cp .env.example .env
# Edit .env with your Azure endpoint and API key
```

### 2. Basic Usage

```bash
# Validate content from JSON file
npm run test:file sample-data/clean-metadata.json

# Validate content from web page
npm run test:web https://the-internet.herokuapp.com/

# Use default test website
npm run test:web
```

## 📋 Metadata File Format

Create JSON files with your content to validate:

```json
[
  {
    "contentId": "text-001",
    "type": "text",
    "content": "Your text content here",
    "metadata": {
      "authorId": "author-123",
      "language": "en"
    }
  },
  {
    "contentId": "img-001",
    "type": "image",
    "imagePath": "./path/to/image.jpg",
    "metadata": {
      "authorId": "photographer-456"
    }
  }
]
```

## 🌐 Web Content Validation

The framework can extract and validate content directly from web pages:

```bash
# Extract and validate from any website
npm run test:web https://example.com

# Test with the-internet.herokuapp.com
npm run test:web https://the-internet.herokuapp.com/
```

**What gets validated:**
- All text from headings, paragraphs, and links
- All images on the page (downloads and analyzes)
- Generates a complete safety report

## ⚙️ Configuration

Edit `.env` file:

```env
# Azure Content Safety credentials
AZURE_CONTENT_SAFETY_ENDPOINT=https://your-resource.cognitiveservices.azure.com
AZURE_CONTENT_SAFETY_KEY=your-api-key

# Validation settings
SEVERITY_THRESHOLD=5    # 0-7 scale (5 is balanced)
BATCH_SIZE=10
RETRY_ATTEMPTS=3
```

### Severity Threshold Guide

| Threshold | Description | Use Case |
|-----------|-------------|----------|
| 4 | Moderate | Blocks medium+ risk content |
| 5 | Balanced | **Recommended** for most cases |
| 6 | Strict | Only blocks high-risk content |

## 📊 Reports

After each test run, you'll get:

### Console Output
```
🚀 Content Safety Automation Framework

📂 Loading metadata from: sample-data/clean-metadata.json

Found 5 entries to validate

📝 Validating text: text-001
   ✅ PASSED

🖼️  Validating image: img-001
   ✅ PASSED

============================================================
📊 TEST REPORT
============================================================

⏱️  Duration: 3.45s

📈 Summary:
   Total Tests: 5
   ✅ Passed: 4 (80.0%)
   ❌ Failed: 1 (20.0%)

❌ Failed Tests:
   - text-003: Failed: Max severity 6 >= threshold 5

============================================================
```

### JSON Report
Saved to `./output/reports/report-{timestamp}.json`:

```json
{
  "summary": {
    "totalTests": 5,
    "passed": 4,
    "failed": 1,
    "passRate": "80.00%",
    "duration": "3450ms",
    "timestamp": "2025-11-14T10:30:45.123Z"
  },
  "results": [
    {
      "contentId": "text-001",
      "contentType": "text",
      "status": "PASSED",
      "analyses": [...]
    }
  ]
}
```

## 🧪 Examples

### Example 1: Validate Text from File

```bash
npm run test:file sample-data/clean-metadata.json
```

### Example 2: Validate Mixed Content (Text + Images)

```bash
npm run test:file sample-data/metadata-with-images.json
```

### Example 3: Validate Web Page

```bash
npm run test:web https://the-internet.herokuapp.com/
```

### Example 4: Programmatic Usage

```typescript
import { TestRunner } from './src/runner/TestRunner';

const runner = new TestRunner();

// Validate from file
const result = await runner.runFromFile('./data/metadata.json');
console.log(`Passed: ${result.passed}, Failed: ${result.failed}`);

// Validate from web
const webResult = await runner.runFromWeb('https://example.com');
await runner.generateReport(webResult, './report.json');
```

## 🔧 Framework Components

### 1. ContentSafetyValidator
Handles Azure AI Content Safety API calls for both text and images.

### 2. WebContentExtractor
Uses Playwright to:
- Navigate to web pages
- Extract text from headings, paragraphs, links
- Download and save images
- Handle dynamic content

### 3. MetadataLoader
Loads and normalizes content from JSON files.

### 4. TestRunner
Orchestrates validation:
- Loads content from files or web
- Runs validations in sequence
- Collects results
- Generates reports

### 5. TestReporter
Generates:
- Console reports with colors and formatting
- JSON reports for CI/CD integration
- Statistics and category breakdowns

## 🧩 Use Cases

### 1. CI/CD Integration
```yaml
# .github/workflows/content-validation.yml
- name: Validate Content
  run: |
    npm install
    npm run test:file content/metadata.json
```

### 2. Scheduled Content Audits
```bash
# Cron job to validate website content
0 2 * * * cd /path/to/project && npm run test:web https://yoursite.com
```

### 3. Pre-deployment Validation
```bash
# Before deploying user-generated content
npm run test:file ./staging/user-content.json
```

### 4. Web Scraping + Validation
```bash
# Scrape competitor sites and validate for compliance
npm run test:web https://competitor.com
```

## 🚦 Exit Codes

The framework returns appropriate exit codes for CI/CD:
- `0`: All tests passed
- `1`: One or more tests failed or error occurred

## 🔒 Security Best Practices

1. **Never commit `.env`** - Keep credentials secure
2. **Use Azure Key Vault** in production
3. **Rotate API keys** regularly
4. **Review blocked content** - Check false positives
5. **Set appropriate thresholds** - Balance security and usability

## 📚 Testing with the-internet.herokuapp.com

The framework includes examples using [the-internet.herokuapp.com](https://the-internet.herokuapp.com/), a great resource for testing web automation:

```bash
# Test different pages
npm run test:web https://the-internet.herokuapp.com/
npm run test:web https://the-internet.herokuapp.com/typos
npm run test:web https://the-internet.herokuapp.com/tables
```

## 🛠️ Troubleshooting

### "Azure endpoint health check failed"
- Verify `AZURE_CONTENT_SAFETY_ENDPOINT` in `.env`
- Check your API key is correct
- Ensure your Azure resource is active

### "Playwright browser not found"
```bash
npx playwright install chromium
```

### "Rate limit exceeded"
- Reduce `BATCH_SIZE` in `.env`
- Add delays between requests
- Upgrade your Azure tier

## 📈 Future Enhancements

- [ ] Parallel processing for faster validation
- [ ] Support for video content
- [ ] Custom severity rules per content type
- [ ] Dashboard UI for reports
- [ ] Webhook notifications
- [ ] Multiple cloud provider support (AWS, Google)

## 📄 License

MIT License - Use freely in your projects!

## 🙏 Acknowledgments

Built with the goal of making content validation simple, automated, and reliable. Special thanks to:
- Azure AI Content Safety team
- Playwright community
- The testing automation community

---

**Remember**: In the age of AI, trust has to be tested too. From checking correctness to ensuring **conscious correctness**.

Built with ❤️ for responsible content automation

