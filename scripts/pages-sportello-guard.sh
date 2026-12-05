set -euo pipefail
repo="repos/$GITHUB_REPOSITORY"
test "$(gh api "$repo" --jq .default_branch)" = main
test "$(gh api "$repo/branches/main" --jq .commit.sha)" = "$GITHUB_SHA"
test "$(git rev-parse "$GITHUB_SHA^")" = 7aa76991188eb74a712d605a64f38bc31b264b64
# Prima della base è ammesso soltanto il deploy in corso di questa run.
found=false
for id in $(gh api "$repo/deployments?environment=github-pages&per_page=20" --jq '.[].id'); do
  statuses=$(gh api --paginate "$repo/deployments/$id/statuses?per_page=100" | jq -s .)
  state=$(jq -er '.[0][0].state' <<< "$statuses")
  log=$(jq -er '.[0][0].log_url' <<< "$statuses")
  case "$id" in
    8313722312)
      test "$state" = success
      test "$log" = "https://github.com/$GITHUB_REPOSITORY/actions/runs/47553599984/job/145779342267"
      found=true
      break ;;
    *)
      test "$state" = in_progress
      [[ "$log" == "https://github.com/$GITHUB_REPOSITORY/actions/runs/$GITHUB_RUN_ID/job/"* ]] ;;
  esac
done
test "$found" = true
for file in anteprima-sportello/index.html anteprima-sportello/bisogni-vi.html anteprima-sportello/app/esplora.js; do
  expected=$(git show "$GITHUB_SHA^:$file" | sha256sum | cut -d' ' -f1)
  actual=$(curl -fsS -H 'Cache-Control: no-cache' "https://www.coinsieme.it/$file?check=$GITHUB_RUN_ID-$GITHUB_JOB" | sha256sum | cut -d' ' -f1)
  test "$actual" = "$expected"
done
home=7933752bd07b42354b825d01d348afecbad6011606806d8328519b5ca6c8aa7a
test "$(curl -fsS -H 'Cache-Control: no-cache' "https://www.coinsieme.it/?verify=$GITHUB_RUN_ID-$GITHUB_JOB" | sha256sum | cut -d' ' -f1)" = "$home"
echo "home=$home" >> "$GITHUB_OUTPUT"
