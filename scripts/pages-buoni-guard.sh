set -euo pipefail

fail() { printf '%s\n' "$*" >&2; exit 1; }
test "$GITHUB_REPOSITORY" = coinsieme-ets/sito-coinsieme
repo="repos/$GITHUB_REPOSITORY"
test "$(gh api "$repo" --jq .default_branch)" = main
test "$(gh api "$repo/branches/main" --jq .commit.sha)" = "$GITHUB_SHA"
test "$(git rev-parse "$GITHUB_SHA^")" = 87cb2b4b790f6f50d31ae5213c037494397bea41
test "$(git rev-parse HEAD)" = "$GITHUB_SHA"

if [[ "${1:-}" = load-candidate ]]; then
  # Il candidato non entra in main prima del rilascio mirato: una
  # sincronizzazione editoriale già pianificata non può anticiparlo.
  [[ "$CANDIDATE_SHA" =~ ^[0-9a-f]{40}$ ]]
  git fetch --no-tags origin refs/heads/release/familylazio-dicembre
  test "$(git rev-parse FETCH_HEAD)" = "$CANDIDATE_SHA"
  test "$(git rev-parse "$CANDIDATE_SHA^")" = "$(git rev-parse "$GITHUB_SHA^")"
  test "$(git rev-list --parents -n1 "$CANDIDATE_SHA" | wc -w)" -eq 2
  expected_paths=(anteprima-sportello/bisogni-vi.html anteprima-sportello/index.html)
  test "$(git diff --name-only "$CANDIDATE_SHA^" "$CANDIDATE_SHA")" = "$(printf '%s\n' "${expected_paths[@]}")"
  while read -r expected file; do
    actual=$(git cat-file blob "$CANDIDATE_SHA:$file" | sha256sum | cut -d' ' -f1)
    [[ "$actual" == "$expected" ]] || fail "Hash non autorizzato: $file"
  done <<'HASHES'
4f5d403ac52a90aabb64cde4d2339a89010575c9b8fb370d88370f5021cd1bc5 anteprima-sportello/bisogni-vi.html
882f7f426f09cc99a01ac39e0afd8dc08d14e15c87c4dac036e0ce14e7544ccb anteprima-sportello/index.html
HASHES
  for file in "${expected_paths[@]}"; do git cat-file blob "$CANDIDATE_SHA:$file" > "$file"; done
  echo "Candidato fissato (2 versioni della sola sezione FamilyLazio): $CANDIDATE_SHA"
  exit 0
fi
[[ "$#" -eq 0 || ( "$#" -eq 1 && "$1" == check-baseline ) ]]

if [[ "$GITHUB_JOB" = deploy ]]; then
  [[ "${DRY_RUN_ID:-}" =~ ^[0-9]+$ ]]
  test "$DRY_RUN_ID" != "$GITHUB_RUN_ID"
  gh api "$repo/actions/runs/$DRY_RUN_ID" | jq -e --arg sha "$GITHUB_SHA" '
    .path == ".github/workflows/pages-buoni.yml" and .event == "workflow_dispatch"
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
base=8343092510
before_job=146516081532
before_run=47785832585
bash scripts/pages-current-deployment.sh "$base" "$before_run" "$before_job"
gh api "$repo/actions/jobs/$before_job" | jq -e --argjson run "$before_run" '
  .run_id == $run and .conclusion == "success" and
  ([.steps[] | select(.name == "Run actions/deploy-pages@v4")] | length == 1 and .[0].conclusion == "success")
' >/dev/null
artifact=$(gh api "$repo/actions/artifacts/16043967847")
jq -e --argjson run "$before_run" '
  .name == "github-pages" and .expired == false and .workflow_run.id == $run and
  .digest == "sha256:409d7fc083d70974db7d5ebd363f73a4c1d2ae7bcdcd473684acf33354ce6b34"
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
verify /anteprima-sportello/app/farmacie-data.js c651148177ac5ab6cd43393a42cc36f793293275898390e44b418ee4ba98d2d3
verify /anteprima-sportello/app/farmacie.js 7b23719208404ad1e1e430957ef42488de8a7554c1af4409206c2296dc4d1da9
echo "home=$home" >> "$GITHUB_OUTPUT"
echo "Deployment reale $base, run $before_run, baseline online verificata e nessun rilascio concorrente."
