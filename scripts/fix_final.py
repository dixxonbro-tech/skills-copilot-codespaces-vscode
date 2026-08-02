import os
import re

EXTENSIONS = {'.ts', '.tsx', '.json'}

def process_file(filepath):
    try:
        with open(filepath, 'r', encoding='utf-8') as f:
            content = f.read()
    except:
        return
        
    original = content
    
    # Fix the folder path error
    content = content.replace("iQue AI-ai", "queo-ai")
    
    if filepath.endswith("FloatingIcon.tsx"):
        content = content.replace("@/hooks/useIQueAIChat", "@/hooks/useQueoChat")
        content = content.replace("messages.map(msg =>", "messages.map((msg: any) =>")
        
    if filepath.endswith("MobileBottomNav.tsx"):
        content = content.replace("iQueAIQuickSheet", "IQueAIQuickSheet")
    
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

print("Final fix complete.")
