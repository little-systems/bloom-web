#!/usr/bin/env bash
# Vercel Ignored Build Step for the Windows site.
# Runs with the working directory set to the project's Root Directory (windows/).
# Exit 0 skips the build; a non-zero exit (normally 1) builds it.
#
# The site lives in windows/ of a monorepo with linux/ and mac/, so builds are
# skipped only when nothing in this folder changed since the last successful
# deployment of this project and branch. Anything uncertain builds.

set -u

head_sha="$(git rev-parse HEAD 2>/dev/null || true)"
previous_sha="${VERCEL_GIT_PREVIOUS_SHA:-}"

# First deployment of a branch/project: there is no previous deployment to
# compare against, so always build.
if [ -z "$head_sha" ] || [ -z "$previous_sha" ]; then
  echo "No previous successful deployment for this branch; building."
  exit 1
fi

# Vercel creates no new Git deployment for a commit it has already deployed,
# so an identical SHA here means a deliberate dashboard redeploy. Never
# cancel those.
if ! git cat-file -e "${previous_sha}^{commit}" 2>/dev/null; then
  echo "Previous deployment $previous_sha is not in this shallow clone; building."
  exit 1
fi

previous_sha="$(git rev-parse "${previous_sha}^{commit}")"

if [ "$previous_sha" = "$head_sha" ]; then
  echo "Same-commit redeploy of $head_sha; building."
  exit 1
fi

# A manual deployment of another commit, or a history rewrite, is not a
# normal forward move from the last successful deployment. Build rather than
# guess what changed.
if ! git merge-base --is-ancestor "$previous_sha" "$head_sha" 2>/dev/null; then
  echo "Previous deployment $previous_sha is not an ancestor of $head_sha; building."
  exit 1
fi

if git diff --quiet "$previous_sha" "$head_sha" -- .; then
  echo "No changes in this site since $previous_sha; skipping the build."
  exit 0
fi

echo "Changes in this site since $previous_sha; building."
exit 1
