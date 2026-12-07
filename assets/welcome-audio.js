(() => {
  for (const welcome of document.querySelectorAll('.coinsieme-welcome-audio')) {
    const button = welcome.querySelector('button');
    const label = button.querySelector('span');
    const audio = welcome.querySelector('audio');
    const error = welcome.querySelector('.welcome-audio-error');
    const sync = () => {
      label.textContent = audio.paused || audio.ended
        ? 'Ascolta il benvenuto' : 'Metti in pausa il benvenuto';
    };
    const reportError = () => {
      sync();
      error.textContent = 'Non è stato possibile riprodurre il benvenuto. Puoi leggere la trascrizione qui sotto.';
    };
    button.addEventListener('click', async () => {
      if (!audio.paused && !audio.ended) {
        audio.pause();
        return;
      }
      error.textContent = '';
      try {
        await audio.play();
      } catch (reason) {
        if (reason?.name !== 'AbortError') reportError();
      }
    });
    for (const event of ['play', 'pause', 'ended', 'emptied']) {
      audio.addEventListener(event, sync);
    }
    audio.addEventListener('error', reportError);
    sync();
    button.hidden = false;
  }
})();
