set -euo pipefail

fail() { printf '%s\n' "$*" >&2; exit 1; }
test "$GITHUB_REPOSITORY" = coinsieme-ets/sito-coinsieme
repo="repos/$GITHUB_REPOSITORY"
test "$(gh api "$repo" --jq .default_branch)" = main
test "$(gh api "$repo/branches/main" --jq .commit.sha)" = "$GITHUB_SHA"
test "$(git rev-parse "$GITHUB_SHA^")" = 37945b96dc9012cf557d58649c5b07641a0a8d7a
test "$(git rev-parse HEAD)" = "$GITHUB_SHA"

if [[ "${1:-}" = load-candidate ]]; then
  # Il candidato non entra in main prima del rilascio mirato: una
  # sincronizzazione editoriale già pianificata non può anticiparlo.
  [[ "$CANDIDATE_SHA" =~ ^[0-9a-f]{40}$ ]]
  git fetch --no-tags origin refs/heads/release/farmacie-h24
  test "$(git rev-parse FETCH_HEAD)" = "$CANDIDATE_SHA"
  test "$(git rev-parse "$CANDIDATE_SHA^")" = "$(git rev-parse "$GITHUB_SHA^")"
  test "$(git rev-list --parents -n1 "$CANDIDATE_SHA" | wc -w)" -eq 2
  mapfile -t expected_paths < <(cat <<'PATHS'
anteprima-sportello/app/farmacie-data.js
anteprima-sportello/app/farmacie.js
scripts/farmacap.test.js
scripts/farmacie.test.js
scripts/site-search.test.js
PATHS
)
  test "$(git diff --name-only "$CANDIDATE_SHA^" "$CANDIDATE_SHA")" = "$(printf '%s\n' "${expected_paths[@]}")"
  while read -r expected file; do
    actual=$(git cat-file blob "$CANDIDATE_SHA:$file" | sha256sum | cut -d' ' -f1)
    [[ "$actual" == "$expected" ]] || fail "Hash non autorizzato: $file"
  done <<'HASHES'
c651148177ac5ab6cd43393a42cc36f793293275898390e44b418ee4ba98d2d3 anteprima-sportello/app/farmacie-data.js
7b23719208404ad1e1e430957ef42488de8a7554c1af4409206c2296dc4d1da9 anteprima-sportello/app/farmacie.js
d76f5156d35b79a52c4ea90b2a76500305ec5ffb8cab8f5885539a8b6685e6f5 scripts/farmacap.test.js
83ed9bb7c5ef313c66a88001444962d9a04ed682c14abe61537fdb4c5dc25a34 scripts/farmacie.test.js
537a853b72929cc8ba71c2eb72a1e5037d78085c0ffac2c1acd20c002a9cf299 scripts/site-search.test.js
HASHES
  for file in "${expected_paths[@]}"; do git cat-file blob "$CANDIDATE_SHA:$file" > "$file"; done
  echo "Candidato fissato (2 file pubblici e 3 test): $CANDIDATE_SHA"
  exit 0
fi
[[ "$#" -eq 0 || ( "$#" -eq 1 && "$1" == check-baseline ) ]]

if [[ "$GITHUB_JOB" = deploy ]]; then
  [[ "${DRY_RUN_ID:-}" =~ ^[0-9]+$ ]]
  test "$DRY_RUN_ID" != "$GITHUB_RUN_ID"
  gh api "$repo/actions/runs/$DRY_RUN_ID" | jq -e --arg sha "$GITHUB_SHA" '
    .path == ".github/workflows/pages-sportello.yml" and .event == "workflow_dispatch"
    and .head_branch == "main" and .head_sha == $sha and .conclusion == "success"
  ' >/dev/null
  gh api "$repo/actions/runs/$DRY_RUN_ID/jobs" | jq -e '
    ([.jobs[] | select(.name == "prepare" and .conclusion == "success")] | length == 1) and
    ([.jobs[] | select(.name == "deploy" and .conclusion == "skipped")] | length == 1)
  ' >/dev/null
  gh api "$repo/actions/runs/$DRY_RUN_ID/artifacts?name=github-pages" | jq -e '
    [.artifacts[] | select(.name == "github-pages" and .expired == false)] | length == 1
  ' >/dev/null
  echo "Dry run senza deploy verificato: $DRY_RUN_ID"
fi

# Nessun altro workflow in corso o in coda, anche prima che abbia creato un deployment.
[[ "$GITHUB_RUN_ID" =~ ^[0-9]+$ ]]
for status in requested pending queued waiting in_progress; do
  others=$(gh api --paginate "$repo/actions/runs?status=$status&per_page=100" --jq ".workflow_runs[] | select(.id != $GITHUB_RUN_ID) | .id")
  test -z "$others" || fail "Workflow concorrente ($status): $others"
done

# La base è il deploy realmente servito, non il commit di main.
base=8332393988
before_job=146241255712
before_run=47699879175
found=false
for id in $(gh api "$repo/deployments?environment=github-pages&per_page=20" --jq '.[].id'); do
  status=$(gh api "$repo/deployments/$id/statuses?per_page=1")
  state=$(jq -er '.[0].state' <<< "$status")
  log=$(jq -er '.[0].log_url' <<< "$status")
  case "$id" in
    "$base")
      test "$state" = success
      test "$log" = "https://github.com/$GITHUB_REPOSITORY/actions/runs/$before_run/job/$before_job"
      gh api "$repo/actions/jobs/$before_job" | jq -e --argjson run "$before_run" '
        .run_id == $run and .conclusion == "success" and
        ([.steps[] | select(.name == "Pubblica su GitHub Pages")] | length == 1 and .[0].conclusion == "success")
      ' >/dev/null
      found=true
      break ;;
    8336727982)
      # Record successivo, fissato e verificato: quel job ha saltato la distribuzione.
      test "$state" = success
      test "$log" = "https://github.com/$GITHUB_REPOSITORY/actions/runs/47734379151/job/146350874698"
      gh api "$repo/actions/jobs/146350874698" | jq -e '
        .run_id == 47734379151 and .conclusion == "success" and
        ([.steps[] | select(.name == "Pubblica su GitHub Pages")] | length == 1 and .[0].conclusion == "skipped")
      ' >/dev/null ;;
    *)
      test "$state" = in_progress || fail "Deployment più recente non previsto: $id ($state)"
      [[ "$log" == "https://github.com/$GITHUB_REPOSITORY/actions/runs/$GITHUB_RUN_ID/job/"* ]] ||
        fail "Deployment concorrente: $id" ;;
  esac
done
test "$found" = true || fail 'Deployment effettivo fissato non trovato'

artifact=$(gh api "$repo/actions/artifacts/16008703750")
jq -e --argjson run "$before_run" '
  .name == "github-pages" and .expired == false and .workflow_run.id == $run and
  .digest == "sha256:b97e125bc206f117b3c66f6acce00370dc5496d17532aeee2a4b91b434ff4512"
' <<< "$artifact" >/dev/null

verify() {
  local route=$1 expected=$2 actual
  actual=$(curl -fsS --max-time 25 -H 'Cache-Control: no-cache' -H 'Accept-Encoding: identity' \
    "https://www.coinsieme.it$route?check=$GITHUB_RUN_ID-$GITHUB_JOB" | sha256sum | cut -d' ' -f1)
  [[ "$actual" == "$expected" ]] || fail "Baseline online divergente: $route"
}
home=a079cd295e55449c82825b3ea86dddead3bb14d42ee5f3068d30471b6846e3da
verify / "$home"
verify /anteprima-sportello/ b807fe93b3749b7465bd3c62ae70cb589073575f9751cd29cd5a506b094b309d
verify /anteprima-sportello/bisogni-vi.html 89a8c30fe97f2d1401b45db63301dbfc81495b37faa92b022b5e276143ba336b
verify /anteprima-sportello/app/esplora.js 8fffb12db0032081e0d269bc19035606ec23ce474be0273675b5f1c697206376
verify /js/search-target.js 3ddffdd17961e8688d6bdceb58e6e45f1a2308de337e6074dbbd44bcfd9bdadf
verify /anteprima-sportello/app/farmacie-data.js 2bb2036f44683106593148855b492c745c91643ae3d562907ee611baebc476c4
verify /anteprima-sportello/app/farmacie.js 0dec0998076f607e5ed453f7a214dee57ca218217604ab63dbcdb651354c3970
echo "home=$home" >> "$GITHUB_OUTPUT"
echo "Deployment reale $base, run $before_run, baseline online verificata e nessun rilascio concorrente."
