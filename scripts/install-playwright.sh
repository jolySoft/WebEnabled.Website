#!/usr/bin/env bash
# Installs Playwright's Chromium and its system packages, for CI.
# Normally about 30 s, but the apt mirror sometimes stalls, so: three tries of
# 150 s each. A timed-out try can leave apt holding its lock, so clear it first.
set -u
for attempt in 1 2 3; do
  timeout --kill-after=10 150 npx playwright install --with-deps chromium && exit 0
  echo "::warning::Playwright install attempt $attempt failed or timed out"
  sudo pkill -9 -x apt-get || true
  sudo pkill -9 -x dpkg || true
  sudo dpkg --configure -a || true
done
exit 1
