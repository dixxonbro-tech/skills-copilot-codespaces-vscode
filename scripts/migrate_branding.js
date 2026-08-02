const fs = require('fs');
const path = require('path');

const REPLACEMENTS = [
  // URLs and Domains
  { regex: /https?:\/\/upque\.app/g, replacement: 'https://zyntune.site' },
  { regex: /@upque\.app/g, replacement: '@zyntune.site' },
  { regex: /upque\.app/gi, replacement: 'zyntune.site' },
  
  // Emails
  { regex: /queo@zyntune\.site/gi, replacement: 'derva@zyntune.site' },
  { regex: /queo@/gi, replacement: 'derva@' },

  // AI Assistant Names
  { regex: /iQue/gi, replacement: 'Derva' },
  { regex: /iQue/gi, replacement: 'Derva' },
  { regex: /Queo/gi, replacement: 'Derva' },
  { regex: /Zynn/gi, replacement: 'Derva' },

  // Main Brand Names
  { regex: /upQue/g, replacement: 'Derv' },
  { regex: /UpQue/g, replacement: 'Derv' },
  { regex: /upque/g, replacement: 'derv' },
  
  // Previous names from rules (just in case they exist)
  { regex: /OnQ/gi, replacement: 'Derv' }
];

let filesModified = 0;

function replaceInFile(filePath) {
  let originalContent = fs.readFileSync(filePath, 'utf8');
  let content = originalContent;

  for (const { regex, replacement } of REPLACEMENTS) {
    content = content.replace(regex, replacement);
  }

  if (content !== originalContent) {
    fs.writeFileSync(filePath, content, 'utf8');
    console.log(`Updated: ${filePath}`);
    filesModified++;
  }
}

function walk(dir) {
  const files = fs.readdirSync(dir);
  for (const file of files) {
    // Ignore node_modules, .next, .git, etc.
    if (file === 'node_modules' || file === '.next' || file === '.git' || file === 'dist' || file === 'brain' || file === '.vscode') continue;
    
    const fullPath = path.join(dir, file);
    if (fs.statSync(fullPath).isDirectory()) {
      walk(fullPath);
    } else {
      // Process specific extensions
      if (
        fullPath.endsWith('.ts') ||
        fullPath.endsWith('.tsx') ||
        fullPath.endsWith('.js') ||
        fullPath.endsWith('.jsx') ||
        fullPath.endsWith('.md') ||
        fullPath.endsWith('.json')
      ) {
        // Skip this script itself
        if (file === 'migrate_branding.js' || file === 'replace_queo.js') continue;
        replaceInFile(fullPath);
      }
    }
  }
}

console.log('Starting branding migration...');
walk('/Users/ig/upQue');
console.log(`Migration complete. Modified ${filesModified} files.`);
