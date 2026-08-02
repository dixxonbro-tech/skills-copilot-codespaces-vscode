import os

EXTENSIONS = {'.ts', '.tsx', '.json', '.md', '.txt', '.js', '.jsx'}

def process_file(filepath):
    try:
        with open(filepath, 'r', encoding='utf-8') as f:
            content = f.read()
    except Exception as e:
        return
        
    original = content
    
    # Fix the weird "unique" bug
    content = content.replace("unIQueAI", "unique")
    
    # Replace AI variants
    content = content.replace("IQueAI", "IQue")
    content = content.replace("iQueAI", "iQue")
    content = content.replace("iQue AI", "iQue")
    
    if content != original:
        with open(filepath, 'w', encoding='utf-8') as f:
            f.write(content)
        print(f"Updated: {filepath}")

for root, dirs, files in os.walk('/Users/ig/upQue'):
    if 'node_modules' in root or '.next' in root or '.git' in root or '.vercel' in root:
        continue
    for file in files:
        if any(file.endswith(ext) for ext in EXTENSIONS):
            process_file(os.path.join(root, file))

print("Rename to iQue complete.")
