#!/usr/bin/env bash
# Installs Playwright's Chromium for CI.
#
# GitHub's Ubuntu runners already carry the system libraries Chromium needs (they
# ship Google Chrome), so normally only the browser is downloaded, from
# Playwright's CDN. The apt mirror behind `--with-deps` has stalled several
# times, so it is used only if the browser can't start without it: three tries
# of 150 s, clearing a stuck apt between them.
set -u

launches() {
  node -e "require('@playwright/test').chromium.launch().then((b) => b.close())" 2>/dev/null
}

if timeout --kill-after=10 150 npx playwright install chromium && launches; then
  echo "Chromium installed without system packages"
  exit 0
fi

echo "::warning::Chromium needs system packages; installing them with apt"
for attempt in 1 2 3; do
  timeout --kill-after=10 150 npx playwright install --with-deps chromium && launches && exit 0
  echo "::warning::Playwright install attempt $attempt failed or timed out"
  sudo pkill -9 -x apt-get || true
  sudo pkill -9 -x dpkg || true
  sudo dpkg --configure -a || true
done
exit 1
