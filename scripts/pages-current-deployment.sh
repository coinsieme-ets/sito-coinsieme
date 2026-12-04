set -euo pipefail
repo="repos/$GITHUB_REPOSITORY"
ids=$(gh api "$repo/deployments?environment=github-pages&per_page=10" --jq '.[].id')
found=false
for id in $ids; do
  state=$(gh api "$repo/deployments/$id/statuses" --jq '.[0]|[.state,.log_url]|@tsv')
  if [[ "$id"  = "$1" ]]; then
    [[ "$state" = $'success\t'"https://github.com/$GITHUB_REPOSITORY/actions/runs/$2/job/$3" ]]
    found=true
    break
  fi
  [[ "$state" = $'in_progress\t'"https://github.com/$GITHUB_REPOSITORY/actions/runs/$GITHUB_RUN_ID/"* ]]
done
test "$found" = true
