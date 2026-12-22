#!/usr/bin/env bash
# Raises the patch version and adds the changelog entry of a Dependabot pull request, which
# cannot do either by itself. Edits package.json, package-lock.json and CHANGELOG.md.
#
# Usage: raise-dependency-version.sh <base version> <Dependabot commit message file>
set -euo pipefail

base_version="$1"
message_file="$2"

IFS=. read -r major minor patch <<<"$base_version"
version="${major}.${minor}.$((patch + 1))"

# Dependabot ends its commit message with YAML that lists each dependency and, almost always,
# its new version.
entries="$(awk '
  function flush() {
    if (name != "") print "- Update `" name "`" (version != "" ? " to " version : "") "."
    name = version = ""
  }
  /^- dependency-name:/ { flush(); name = $3; gsub(/["\047]/, "", name) }
  /^  dependency-version:/ { version = $2; gsub(/["\047]/, "", version) }
  END { flush() }
' "$message_file")"
if [ -z "$entries" ]; then
  echo "::error::The commit message lists no updated dependencies."
  exit 1
fi

# npm would run the scripts of the package and refuse an unchanged version; neither is wanted.
npm version "$version" --no-git-tag-version --allow-same-version --ignore-scripts >/dev/null

{
  echo "## [${version}] - $(TZ=America/Santiago date +%F)"
  printf '\n### Changed\n\n%s\n\n' "$entries"
} >"${message_file}.entry"
first_release="$(grep -n -m 1 '^## \[' CHANGELOG.md | cut -d: -f1)"
sed -i "$((first_release - 1))r ${message_file}.entry" CHANGELOG.md

echo "Version ${base_version} -> ${version}"
