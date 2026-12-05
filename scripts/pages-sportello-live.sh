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
verify /anteprima-sportello/ b63e53d2d53d03e4b9e286af9ef31772aa7984c9fc04b761dcac454950b1a0a6
for anchor in da-queste-parti dp-ufficio municipio-v municipio-vi municipio-vii vi-altrove esplora-servizi vi-buoni-lazio-2027; do
  grep -Fq "id=\"$anchor\"" "$RUNNER_TEMP/sportello-live"
done
verify /anteprima-sportello/bisogni-vi.html 89a8c30fe97f2d1401b45db63301dbfc81495b37faa92b022b5e276143ba336b
verify / "$HOME_DIGEST"
verify /anteprima-sportello/app/esplora.js 76603ff138b7f5aa90b93b77f775e2c309d0748f8ffcaf961f4c88ed6a835f83
