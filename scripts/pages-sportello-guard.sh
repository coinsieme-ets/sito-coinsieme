set -euo pipefail
repo="repos/$GITHUB_REPOSITORY"
test "$(gh api "$repo" --jq .default_branch)" = main
test "$(gh api "$repo/branches/main" --jq .commit.sha)" = "$GITHUB_SHA"
test "$(git rev-parse "$GITHUB_SHA^")" = 8d6ea84d84d0cc1049cfb39477deed5c16599958
# Solo i quattro tentativi falliti già esaminati possono precedere la base.
found=false
for id in $(gh api "$repo/deployments?environment=github-pages&per_page=20" --jq '.[].id'); do
  statuses=$(gh api --paginate "$repo/deployments/$id/statuses?per_page=100" | jq -s .)
  state=$(jq -er '.[0][0].state' <<< "$statuses")
  log=$(jq -er '.[0][0].log_url' <<< "$statuses")
  case "$id" in
    8287393129)
      test "$state" = success
      test "$log" = "https://github.com/$GITHUB_REPOSITORY/actions/runs/47348128301/job/145093302971"
      found=true
      break ;;
    8311551130|8304976592|8300376777|8291953166)
      test "$state" = failure
      jq -e 'all(.[][]; .state != "success")' <<< "$statuses" >/dev/null ;;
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
