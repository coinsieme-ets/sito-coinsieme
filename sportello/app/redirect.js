(() => {
 'use strict';
 const tail=window.location.pathname?.startsWith('/anteprima-sportello/')?window.location.pathname.slice('/anteprima-sportello/'.length).replace(/^index\.html$/,''):'';
 const destination='/sportello/'+tail+window.location.search+window.location.hash;
 window.location.replace(destination);
})();
