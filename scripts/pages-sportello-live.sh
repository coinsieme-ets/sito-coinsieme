set -euo pipefail
verify() {
  local route=$1 expected=$2 body="$RUNNER_TEMP/sportello-live"
  for attempt in {1..12}; do
    if curl -fsS --max-time 15 -H 'Cache-Control: no-cache' "https://www.coinsieme.it$route?verifica=$GITHUB_RUN_ID-$attempt" -o "$body" && [[ "$(sha256sum "$body" | cut -d' ' -f1)" == "$expected" ]]; then
      echo "HTTP GET $route SHA-256 $expected"
      return
    fi
    sleep 5
  done
  return 1
}
verify /anteprima-sportello/ b807fe93b3749b7465bd3c62ae70cb589073575f9751cd29cd5a506b094b309d
for anchor in da-queste-parti dp-ufficio municipio-v municipio-vi municipio-vii vi-altrove esplora-servizi vi-buoni-lazio-2027; do
  grep -Fq "id=\"$anchor\"" "$RUNNER_TEMP/sportello-live"
done
verify /anteprima-sportello/bisogni-vi.html 89a8c30fe97f2d1401b45db63301dbfc81495b37faa92b022b5e276143ba336b
verify / "$HOME_DIGEST"
verify /anteprima-sportello/app/esplora.js 8fffb12db0032081e0d269bc19035606ec23ce474be0273675b5f1c697206376
