set -euo pipefail
repo="repos/$GITHUB_REPOSITORY"
test "$(gh api "$repo" --jq .default_branch)" = main
test "$(gh api "$repo/branches/main" --jq .commit.sha)" = "$GITHUB_SHA"
test "$(git rev-parse "$GITHUB_SHA^")" = c7323cd6ac688f90ed93a43f41a8bbab79161b9d
test "$(gh api "$repo/actions/artifacts/15846162750" --jq '[.expired,.workflow_run.id,.digest]|@tsv')" = $'false\t47343158695\tsha256:ccedee6d871f072a4f7768d688be36c580d854a894d8b6d3fcb35325a91ec72b'
bash scripts/pages-current-deployment.sh 8286715390 47343158695 145076103970
for file in anteprima-sportello/index.html anteprima-sportello/bisogni-vi.html; do
  expected=$(git show "$GITHUB_SHA^:$file" | sha256sum | cut -d' ' -f1)
  actual=$(curl -fsS -H 'Cache-Control: no-cache' "https://www.coinsieme.it/$file?check=$GITHUB_RUN_ID-$GITHUB_JOB" | sha256sum | cut -d' ' -f1)
  test "$actual" = "$expected"
done
