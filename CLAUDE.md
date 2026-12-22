# TMD: notes for anyone (or any Claude session) updating this repository

Live site: https://tomnetutc.github.io/tmd/, served from the `gh-pages` branch. Source is on `main`.

## Before deploying

1. Ask Irfan Batur for confirmation before pushing to GitHub or changing the live site.
2. Fetch `main` first. Others also commit here, and a deployment publishes everything on `main`, including changes that have not been released yet. Tell Irfan what else would go live.
3. The six CSV files in `public/` are stored in Git LFS. Run `git lfs install && git lfs pull`. Without this they are 133-byte pointer files.
4. Deploy only with `npm run deploy`. It checks the data files in `public/`, builds, checks `build/`, and then publishes. Do not run `gh-pages` directly or copy a build to `gh-pages` by hand, because that skips the check.
5. If the check fails, fix the data files. Do not lower the minimum sizes in `scripts/check-data.js` to get past it unless a file was made smaller on purpose.

## After deploying

- Open the live site in a fresh browser window and confirm that charts appear on Trip Purpose, Travel Mode, Zero-Trip Making, Day Pattern and Survey Sample. A page that stays at 0% means the data did not load. Reload fully, because an open tab keeps the old data.
- Confirm that the live CSV files are full size (13 to 94 MB each).

## What went wrong before

On 15 December 2026 a headshot update was built from a copy without the LFS data. All six live data files were replaced by pointers, and the dashboard showed no data until 22 December 2026. It was repaired by restoring the CSV files from the previous `gh-pages` commit (`afd7190`). Earlier `gh-pages` commits hold the full data files, so they are the place to recover from.
