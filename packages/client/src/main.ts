// One page, the server gives it at any address: the Deck gallery at /deck, the game at any other;
// each loads only its own code and styles
if (/^\/deck\/?$/.test(location.pathname)) import('./deck/main');
else import('./game');

export {};
