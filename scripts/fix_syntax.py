import os
import re

def process_file(filepath):
    try:
        with open(filepath, 'r', encoding='utf-8') as f:
            content = f.read()
    except:
        return
        
    original = content
    
    # 1. If preceded by a word character -> join with IQueAI (e.g. useiQue AI -> useIQueAI)
    content = re.sub(r'([a-zA-Z0-9_])iQue AI', r'\1IQueAI', content)
    
    # 2. If followed by a word character -> join with iQueAI (e.g. iQue AIConfidence -> iQueAIConfidence)
    content = re.sub(r'iQue AI([a-zA-Z0-9_])', r'iQueAI\1', content)
    
    if content != original:
        with open(filepath, 'w', encoding='utf-8') as f:
            f.write(content)
        print(f"Fixed syntax in {filepath}")

for root, dirs, files in os.walk('/Users/ig/upQue'):
    if 'node_modules' in root or '.next' in root or '.git' in root:
        continue
    for file in files:
        if file.endswith(('.ts', '.tsx', '.js', '.jsx')):
            process_file(os.path.join(root, file))

print("Syntax fix complete.")
