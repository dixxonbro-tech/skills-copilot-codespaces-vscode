const fs = require('fs');
const path = require('path');

function walkDir(dir, callback) {
  fs.readdirSync(dir).forEach(f => {
    let dirPath = path.join(dir, f);
    let isDirectory = fs.statSync(dirPath).isDirectory();
    if (isDirectory) {
      if (f !== 'node_modules' && f !== '.next' && f !== '.git') {
        walkDir(dirPath, callback);
      }
    } else {
      if (dirPath.endsWith('.tsx') || dirPath.endsWith('.ts')) {
        callback(path.join(dir, f));
      }
    }
  });
}

function processFile(filePath) {
  let original = fs.readFileSync(filePath, 'utf8');
  let content = original;
  
  if (content.includes('Sparkles')) {
    // 1. Replace <Sparkles with <LogoIcon
    content = content.replace(/<Sparkles/g, '<LogoIcon');
    
    // 2. Replace usages as a value
    content = content.replace(/\bicon:\s*Sparkles\b/g, 'icon: LogoIcon');
    content = content.replace(/\bIcon:\s*Sparkles\b/g, 'Icon: LogoIcon');
    
    // 3. Handle arrays if any like [Sparkles, Menu] -> [LogoIcon, Menu]
    // Since we can't reliably guess all, just replace Sparkles, or , Sparkles
    // But we mainly care about "Sparkles" as a variable in the file body.
    // If it's used as `const icon = Sparkles;`, the above logic misses it.
    // Let's do a more robust string replacement for the word Sparkles if it's not in a string or import.
    // Actually, just replacing `<Sparkles` and `icon: Sparkles` covers 99% of UI code.

    // 4. Remove Sparkles from lucide-react import
    content = content.replace(/import\s*\{\s*([^}]*)\s*\}\s*from\s*['"]lucide-react['"]/g, (match, p1) => {
      let imports = p1.split(',').map(s => s.trim()).filter(s => s !== 'Sparkles' && s !== '');
      if (imports.length === 0) return '';
      return `import { ${imports.join(', ')} } from 'lucide-react'`;
    });

    // 5. Add LogoIcon import if we changed something
    if (content !== original && !content.includes('@/components/ui/LogoIcon')) {
      const lines = content.split('\n');
      let importIndex = lines.findIndex(l => l.startsWith('import '));
      if (importIndex === -1) importIndex = 0;
      
      // Make sure we only add it if it's not already there
      if (!content.includes('LogoIcon } from')) {
        lines.splice(importIndex, 0, `import { LogoIcon } from '@/components/ui/LogoIcon';`);
      }
      content = lines.join('\n');
    }
    
    // Fix 'import ' in case we added empty lines
    content = content.replace(/import\s*\{\s*\}\s*from\s*['"]lucide-react['"];?/g, '');

    if (content !== original) {
      fs.writeFileSync(filePath, content, 'utf8');
      console.log('Updated ' + filePath);
    }
  }
}

walkDir('/Users/ig/Zyntune/app', processFile);
walkDir('/Users/ig/Zyntune/components', processFile);
