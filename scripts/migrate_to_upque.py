import os
import re

REPLACEMENTS = [
    (re.compile(r'zyntune\.site', re.IGNORECASE), 'upque.app'),
    (re.compile(r'Derva@', re.IGNORECASE), 'queo@'),
    (re.compile(r'Derva', re.IGNORECASE), 'iQue AI'),
    (re.compile(r'Zynn', re.IGNORECASE), 'iQue AI'),
    (re.compile(r'Queo', re.IGNORECASE), 'iQue AI'),
    (re.compile(r'Derv(?![a-zA-Z])'), 'upQue'),
    (re.compile(r'derv(?![a-zA-Z])'), 'upque'),
    (re.compile(r'OnQ', re.IGNORECASE), 'upQue'),
    (re.compile(r'Zyntune', re.IGNORECASE), 'upQue'),
]

IGNORE_DIRS = {'node_modules', '.next', '.git', 'dist', 'brain', '.vscode', '.vercel'}
EXTENSIONS = {'.ts', '.tsx', '.js', '.jsx', '.md', '.json', '.sql'}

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

print("Starting migration to upQue...")
for root, dirs, files in os.walk('/Users/ig/upQue'):
    dirs[:] = [d for d in dirs if d not in IGNORE_DIRS]
    for file in files:
        # Ignore our migration scripts
        if file in ['migrate.py', 'migrate_branding.js', 'replace_queo.js', 'migrate_to_upque.py']:
            continue
        ext = os.path.splitext(file)[1]
        if ext in EXTENSIONS:
            process_file(os.path.join(root, file))

print(f"Migration complete. Modified {files_modified} files.")
