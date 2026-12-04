set -euo pipefail
repo="repos/$GITHUB_REPOSITORY"
test "$(gh api "$repo" --jq .default_branch)" = main
test "$(gh api "$repo/branches/main" --jq .commit.sha)" = "$GITHUB_SHA"
test "$(gh api "$repo/actions/artifacts/15821049990" --jq '[.expired,.workflow_run.id,.digest]|@tsv')" = $'false\t47295942987\tsha256:f7047946d3d02c96f342b6abd9d8a96cdf90242c005441608781be4bd4ff59e6'
bash scripts/pages-current-deployment.sh 8280406937 47295942987 144915461019
for file in anteprima-sportello/index.html anteprima-sportello/bisogni-vi.html; do
  expected=$(git show "0a8b464f81bb5414d2ba321e1bc4bc30bb0f7ec7:$file" | sha256sum | cut -d' ' -f1)
  actual=$(curl --fail --silent --show-error -H 'Cache-Control: no-cache' "https://www.coinsieme.it/$file?baseline=$GITHUB_RUN_ID-$GITHUB_JOB" | sha256sum | cut -d' ' -f1)
  test "$expected" = "$actual"
done
