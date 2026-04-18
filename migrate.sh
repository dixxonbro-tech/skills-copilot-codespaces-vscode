#!/bin/bash
cp -R components zentune/
cp -R lib zentune/
cp -R app/api zentune/app/
cp -R app/onboarding zentune/app/
cp -R app/dashboard zentune/app/
cp -R app/dj-booth zentune/app/
cp app/page.tsx zentune/app/
cp app/layout.tsx zentune/app/
cp app/globals.css zentune/app/
cp .env.local zentune/ || true
echo "Migration complete!"
