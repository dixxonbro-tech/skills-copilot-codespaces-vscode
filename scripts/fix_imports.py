import os
import re

EXTENSIONS = {'.ts', '.tsx'}

def process_file(filepath):
    try:
        with open(filepath, 'r', encoding='utf-8') as f:
            content = f.read()
    except:
        return
        
    original = content
    
    # Fix import paths
    content = content.replace("@/components/dashboard/iQueAIChat", "@/components/dashboard/QueoChat")
    content = content.replace("@/components/onboarding/iQueAIIntro", "@/components/onboarding/QueoIntro")
    
    # Fix React component casing (must start with uppercase)
    content = content.replace("iQueAIChat", "IQueAIChat")
    content = content.replace("iQueAIIntro", "IQueAIIntro")
    
    if content != original:
        with open(filepath, 'w', encoding='utf-8') as f:
            f.write(content)
        print(f"Fixed {filepath}")

for root, dirs, files in os.walk('/Users/ig/upQue'):
    if 'node_modules' in root or '.next' in root or '.git' in root:
        continue
    for file in files:
        if any(file.endswith(ext) for ext in EXTENSIONS):
            process_file(os.path.join(root, file))

print("Imports fix complete.")
