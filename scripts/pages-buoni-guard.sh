set -euo pipefail
repo="repos/$GITHUB_REPOSITORY"
test "$(gh api "$repo" --jq .default_branch)" = main
test "$(gh api "$repo/branches/main" --jq .commit.sha)" = "$GITHUB_SHA"
test "$(gh api "$repo/actions/artifacts/15821049990" --jq '[.expired,.workflow_run.id,.digest]|@tsv')" = $'false\t47295942987\tsha256:f7047946d3d02c96f342b6abd9d8a96cdf90242c005441608781be4bd4ff59e6'
ids=$(gh api "$repo/deployments?environment=github-pages&per_page=10" --jq '.[].id')
found=false
for id in $ids; do
  state=$(gh api "$repo/deployments/$id/statuses" --jq '.[0]|[.state,.log_url]|@tsv')
  if [[ "$id" = 8280406937 ]]; then
    [[ "$state" = $'success\t'"https://github.com/$GITHUB_REPOSITORY/actions/runs/47295942987/job/144915461019" ]]
    found=true
    break
  fi
  [[ "$state" = $'in_progress\t'"https://github.com/$GITHUB_REPOSITORY/actions/runs/$GITHUB_RUN_ID/"* ]]
done
test "$found" = true
for file in anteprima-sportello/index.html anteprima-sportello/bisogni-vi.html; do
  expected=$(git show "0a8b464f81bb5414d2ba321e1bc4bc30bb0f7ec7:$file" | sha256sum | cut -d' ' -f1)
  actual=$(curl --fail --silent --show-error -H 'Cache-Control: no-cache' "https://www.coinsieme.it/$file?baseline=$GITHUB_RUN_ID-$GITHUB_JOB" | sha256sum | cut -d' ' -f1)
  test "$expected" = "$actual"
done
