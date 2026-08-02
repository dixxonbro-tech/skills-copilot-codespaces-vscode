import os
import re

REPLACEMENTS = [
    (re.compile(r'https?://upque\.app'), 'https://zyntune.site'),
    (re.compile(r'@upque\.app'), '@zyntune.site'),
    (re.compile(r'upque\.app', re.IGNORECASE), 'zyntune.site'),
    (re.compile(r'queo@zyntune\.site', re.IGNORECASE), 'derva@zyntune.site'),
    (re.compile(r'queo@', re.IGNORECASE), 'derva@'),
    (re.compile(r'iQue AI', re.IGNORECASE), 'Derva'),
    (re.compile(r'iQue', re.IGNORECASE), 'Derva'),
    (re.compile(r'Queo', re.IGNORECASE), 'Derva'),
    (re.compile(r'Zynn', re.IGNORECASE), 'Derva'),
    (re.compile(r'upQue'), 'Derv'),
    (re.compile(r'UpQue'), 'Derv'),
    (re.compile(r'upque'), 'derv'),
    (re.compile(r'OnQ', re.IGNORECASE), 'Derv'),
]

IGNORE_DIRS = {'node_modules', '.next', '.git', 'dist', 'brain', '.vscode', '.vercel'}
EXTENSIONS = {'.ts', '.tsx', '.js', '.jsx', '.md', '.json'}

files_modified = 0

def process_file(filepath):
    global files_modified
    try:
        with open(filepath, 'r', encoding='utf-8') as f:
            content = f.read()
    except Exception as e:
        return
        
    original = content
    for pattern, repl in REPLACEMENTS:
        content = pattern.sub(repl, content)
        
    if content != original:
        with open(filepath, 'w', encoding='utf-8') as f:
            f.write(content)
        print(f"Updated: {filepath}")
        files_modified += 1

print("Starting migration...")
for root, dirs, files in os.walk('/Users/ig/upQue'):
    dirs[:] = [d for d in dirs if d not in IGNORE_DIRS]
    for file in files:
        if file == 'migrate_branding.js' or file == 'replace_queo.js' or file == 'migrate.py':
            continue
        ext = os.path.splitext(file)[1]
        if ext in EXTENSIONS:
            process_file(os.path.join(root, file))

print(f"Migration complete. Modified {files_modified} files.")
