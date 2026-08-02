#!/bin/bash

# A simple script to clear local caches (Next.js, npm, Vercel)
# Run this from the root of the project to ensure a clean slate.

echo "Starting project cleanup..."

# Delete Next.js build cache
if [ -d ".next" ]; then
    echo "Deleting .next cache..."
    rm -rf .next
fi

# Delete node_modules cache
if [ -d "node_modules/.cache" ]; then
    echo "Deleting node_modules/.cache..."
    rm -rf node_modules/.cache
fi

# Delete local vercel cache if any
if [ -d ".vercel/cache" ]; then
    echo "Deleting .vercel/cache..."
    rm -rf .vercel/cache
fi

echo "Cleanup complete! Run 'npm run dev' to rebuild caches."
