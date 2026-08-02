import os
import re

REPLACEMENTS = [
    (re.compile(r'AboutDervPage'), 'AboutUpQuePage'),
    (re.compile(r'DervErrorBoundary'), 'UpQueErrorBoundary'),
    (re.compile(r'DervDB'), 'UpQueDB'),
    (re.compile(r'DervEvent'), 'UpQueEvent'),
    (re.compile(r'dervevents\.com', re.IGNORECASE), 'upque.app'),
    (re.compile(r'DervDev2026!'), 'UpQueDev2026!'),
    (re.compile(r'DervClient2026!'), 'UpQueClient2026!'),
    (re.compile(r'__startDervTour'), '__startUpQueTour'),
    (re.compile(r'DERV'), 'UPQUE'),
    (re.compile(r'planner-dev@zyntune\.site', re.IGNORECASE), 'planner-dev@upque.app'),
    (re.compile(r'client-dev@zyntune\.site', re.IGNORECASE), 'client-dev@upque.app'),
    (re.compile(r'OnQ — core schema migration'), 'upQue — core schema migration'),
    (re.compile(r'the OnQ core schema'), 'the upQue core schema'),
]

IGNORE_DIRS = {'node_modules', '.next', '.git', 'dist', 'brain', '.vscode', '.vercel'}
EXTENSIONS = {'.ts', '.tsx', '.js', '.jsx', '.md', '.json', '.sql', '.mjs'}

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

print("Starting fix leftovers...")
for root, dirs, files in os.walk('/Users/ig/upQue'):
    dirs[:] = [d for d in dirs if d not in IGNORE_DIRS]
    for file in files:
        if file in ['migrate.py', 'migrate_branding.js', 'replace_queo.js', 'migrate_to_upque.py', 'fix_leftovers.py']:
            continue
        ext = os.path.splitext(file)[1]
        if ext in EXTENSIONS:
            process_file(os.path.join(root, file))

print(f"Fix leftovers complete. Modified {files_modified} files.")
