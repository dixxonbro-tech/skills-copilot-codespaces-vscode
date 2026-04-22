#!/usr/bin/env bash
# ================================================================
# Zyntune — Vercel Environment Variable Setup Script
# Run this from /Users/ig/Zyntune after `vercel login`
# Usage: bash scripts/setup-env.sh
# ================================================================

set -e

PROJECT="zyntune"
ENV="production"

echo ""
echo "╔══════════════════════════════════════════════╗"
echo "║   Zyntune · Vercel Environment Setup         ║"
echo "╚══════════════════════════════════════════════╝"
echo ""
echo "You'll be prompted for each secret. Press Enter to skip any you don't have yet."
echo ""

prompt_and_add() {
  local KEY=$1
  local LABEL=$2
  local HINT=$3

  echo "──────────────────────────────────────────────"
  echo "  $LABEL"
  [ -n "$HINT" ] && echo "  ℹ  $HINT"
  printf "  Value: "
  read -r VALUE
  if [ -n "$VALUE" ]; then
    echo "$VALUE" | vercel env add "$KEY" "$ENV" --force 2>&1 | grep -E "(✅|Error|WARNING)" || true
    echo "  ✅  $KEY set"
  else
    echo "  ⏭   Skipped $KEY"
  fi
  echo ""
}

# ── Supabase ────────────────────────────────────────
echo "📦 SUPABASE  (https://supabase.com/dashboard → your project → Settings → API)"
echo ""
prompt_and_add "NEXT_PUBLIC_SUPABASE_URL" "Supabase Project URL" "Looks like: https://xxxx.supabase.co"
prompt_and_add "NEXT_PUBLIC_SUPABASE_ANON_KEY" "Supabase Anon Key" "Public anon key from the API settings"
prompt_and_add "SUPABASE_SERVICE_ROLE_KEY" "Supabase Service Role Key" "Secret — never expose this to the client"

# ── Stripe ──────────────────────────────────────────
echo "💳 STRIPE  (https://dashboard.stripe.com/apikeys)"
echo ""
prompt_and_add "NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY" "Stripe Publishable Key" "Starts with pk_live_ or pk_test_"
prompt_and_add "STRIPE_SECRET_KEY" "Stripe Secret Key" "Starts with sk_live_ or sk_test_"
prompt_and_add "STRIPE_WEBHOOK_SECRET" "Stripe Webhook Secret" "Starts with whsec_ — from dashboard.stripe.com/webhooks"
prompt_and_add "STRIPE_PRICE_ID_Z1" "Stripe Price ID — Z.1 Plan" "From Stripe Products → your Z.1 price → copy price ID"
prompt_and_add "STRIPE_PRICE_ID_Z3" "Stripe Price ID — Z.3 Plan" "From Stripe Products → your Z.3 price → copy price ID"

# ── Resend ──────────────────────────────────────────
echo "✉️  RESEND  (https://resend.com/api-keys)"
echo ""
prompt_and_add "RESEND_API_KEY" "Resend API Key" "Starts with re_ — create one at resend.com/api-keys"

echo "══════════════════════════════════════════════"
echo "  All done! Run this to redeploy with new vars:"
echo "  vercel --prod"
echo ""
echo "  Then verify your env vars with:"
echo "  vercel env ls"
echo "══════════════════════════════════════════════"
