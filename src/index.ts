#!/usr/bin/env node

/**
 * Content Safety Automation Framework
 * Main CLI Entry Point
 */

import { TestRunner } from './runner/TestRunner';

async function main() {
  const args = process.argv.slice(2);
  const command = args[0];
  const target = args[1];

  console.log('🚀 Content Safety Automation Framework\n');

  const runner = new TestRunner();

  try {
    let result;

    switch (command) {
      case 'file':
      case 'validate-file':
        if (!target) {
          console.error('❌ Please provide a file path');
          console.log('Usage: npm run test:file <path-to-metadata.json>');
          process.exit(1);
        }
        result = await runner.runFromFile(target);
        await runner.generateReport(result, `./output/reports/report-${Date.now()}.json`);
        break;

      case 'web':
      case 'validate-web':
        const url = target || 'https://the-internet.herokuapp.com/';
        result = await runner.runFromWeb(url);
        await runner.generateReport(result, `./output/reports/web-report-${Date.now()}.json`);
        break;

      case 'help':
      default:
        showHelp();
        process.exit(0);
    }

    // Exit with appropriate code
    process.exit(result!.failed > 0 ? 1 : 0);
  } catch (error: any) {
    console.error('\n❌ Error:', error.message);
    process.exit(1);
  }
}

function showHelp() {
  console.log(`
Content Safety Automation Framework

USAGE:
  npm run test:file <json-file>     Validate metadata from JSON file
  npm run test:web [url]            Extract and validate web page content

COMMANDS:
  file, validate-file <path>        Validate content from JSON metadata file
  web, validate-web [url]           Extract and validate content from web page
  help                              Show this help message

EXAMPLES:
  npm run test:file sample-data/clean-metadata.json
  npm run test:web https://the-internet.herokuapp.com/
`);
}

main();
