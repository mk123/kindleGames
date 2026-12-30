(function () {
  'use strict';

  var SIZE = 5;
  var COUNT = SIZE * SIZE;
  var WORD = 'BINGO';            /* one letter for each finished line */
  var LINES = makeLines();

  var board = KG.byId('board');
  var cells = KG.makeCells(board, COUNT, tap);
  var letters = KG.byId('letters').children;
  var players = KG.load('bingo.players') === 3 ? 3 : 2;
  var starter = -1;
  var cards;                     /* for each player, the number in each cell */
  var called;                    /* called[number] is true once it is called */
  var calls;                     /* the called numbers, in order */
  var phase;                     /* 'pass' (card covered), 'play' or 'over' */
  var turn, chosen, winners, viewing;

  function makeLines() {
    var out = [];
    var falling = [];
    var rising = [];
    var a, b, row, col;
    for (a = 0; a < SIZE; a++) {
      row = [];
      col = [];
      for (b = 0; b < SIZE; b++) {
        row.push(a * SIZE + b);
        col.push(b * SIZE + a);
      }
      out.push(row, col);
      falling.push(a * SIZE + a);
      rising.push(a * SIZE + SIZE - 1 - a);
    }
    out.push(falling, rising);
    return out;
  }

  function makeCard() {
    var card = [];
    for (var n = 1; n <= COUNT; n++) { card.push(n); }
    return KG.shuffle(card);
  }

  function name(player) { return 'Player ' + (player + 1); }

  function isFull(card, line) {
    for (var k = 0; k < line.length; k++) {
      if (!called[card[line[k]]]) { return false; }
    }
    return true;
  }

  function fullLines(player) {
    return LINES.filter(function (line) { return isFull(cards[player], line); });
  }

  /* Players take turns to start. */
  function newGame() {
    cards = [];
    for (var p = 0; p < players; p++) { cards.push(makeCard()); }
    called = [];
    calls = [];
    winners = [];
    chosen = 0;
    starter = (starter + 1) % players;
    turn = starter;
    phase = 'pass';
    render();
  }

  function tap(i) {
    var number = cards[turn][i];
    if (phase !== 'play' || called[number]) { return; }
    chosen = number;
    render();
  }

  /* The next player's card stays covered until they ask for it. */
  function call() {
    if (phase !== 'play' || !chosen) { return; }
    called[chosen] = true;
    calls.push(chosen);
    chosen = 0;
    for (var p = 0; p < players; p++) {
      if (fullLines(p).length >= WORD.length) { winners.push(p); }
    }
    if (winners.length) {
      phase = 'over';
      viewing = winners.indexOf(turn) >= 0 ? turn : winners[0];
    } else {
      phase = 'pass';
      turn = (turn + 1) % players;
    }
    render();
  }

  function show() {
    if (phase === 'pass') {
      phase = 'play';
    } else if (phase === 'over') {
      viewing = (viewing + 1) % players;
    }
    render();
  }

  function canShuffle() {
    return phase === 'play' && calls.length < players;
  }

  /* Called numbers stay in place, so that shuffling cannot improve them. */
  function shuffleCard() {
    var card = cards[turn];
    var open = [];
    var numbers = [];
    var i;
    if (!canShuffle()) { return; }
    for (i = 0; i < COUNT; i++) {
      if (!called[card[i]]) {
        open.push(i);
        numbers.push(card[i]);
      }
    }
    KG.shuffle(numbers);
    for (i = 0; i < open.length; i++) { card[open[i]] = numbers[i]; }
    chosen = 0;
    render();
  }

  /* Solid black, with nothing of the last card left on the page. */
  function paintCovered() {
    var i;
    for (i = 0; i < COUNT; i++) { KG.paint(cells[i], 'cell covered-card', ''); }
    for (i = 0; i < WORD.length; i++) { KG.paint(letters[i], 'letter', WORD.charAt(i)); }
  }

  function paintCard(player) {
    var card = cards[player];
    var lines = fullLines(player);
    var inLine = [];
    var i, k, look;
    for (i = 0; i < lines.length; i++) {
      for (k = 0; k < SIZE; k++) { inLine[lines[i][k]] = true; }
    }
    for (i = 0; i < COUNT; i++) {
      look = 'cell';
      if (inLine[i]) {
        look += ' lined';
      } else if (called[card[i]]) {
        look += ' called';
      } else if (card[i] === chosen) {
        look += ' chosen';
      }
      KG.paint(cells[i], look, card[i]);
    }
    for (i = 0; i < WORD.length; i++) {
      KG.paint(letters[i], 'letter' + (i < lines.length ? ' won' : ''), WORD.charAt(i));
    }
  }

  function resultText() {
    if (winners.length === 1) { return name(winners[0]) + ' wins!'; }
    if (winners.length === players) { return 'Everyone wins together!'; }
    return winners.map(name).join(' and ') + ' win together!';
  }

  /* Hidden buttons keep their place, so that the board never changes size. */
  function button(id, text, visible) {
    var node = KG.byId(id);
    if (visible) { KG.paint(node, 'btn', text); }
    node.style.visibility = visible ? 'visible' : 'hidden';
  }

  function render() {
    var last = calls[calls.length - 1];
    var recent = calls.slice(1 - players);
    var text, note;
    if (phase === 'pass') {
      paintCovered();
      text = 'Pass to ' + name(turn);
      if (last) {
        text = name((turn + players - 1) % players) + ' called ' + last + '. ' + text;
      }
      note = 'The card is covered';
    } else if (phase === 'play') {
      paintCard(turn);
      text = name(turn) + (chosen ? ': tap Call to confirm' : ': tap a number to call');
      note = recent.length ? 'Latest calls: ' + recent.join(', ') : 'You call first';
    } else {
      paintCard(viewing);
      text = resultText();
      note = name(viewing) + '\'s card. Last call: ' + last;
    }
    KG.status(text);
    KG.paint(KG.byId('note'), 'note', note);
    /* Show and Call are apart, so that a double tap on Call cannot uncover
       the next player's card. */
    button('show', phase === 'over' ?
      'Show ' + name((viewing + 1) % players) : 'Show my card', phase !== 'play');
    button('call', 'Call ' + chosen, phase === 'play' && chosen > 0);
    button('mode', 'Playing: ' + players + ' players', !calls.length || phase === 'over');
    button('shuffle', 'Shuffle my card', canShuffle());
  }

  KG.onTap(KG.byId('show'), show);
  KG.onTap(KG.byId('call'), call);
  KG.onTap(KG.byId('shuffle'), shuffleCard);
  KG.onTap(KG.byId('mode'), function () {
    if (calls.length && phase !== 'over') { return; }
    players = players === 2 ? 3 : 2;
    KG.save('bingo.players', players);
    starter = -1;
    newGame();
  });
  KG.onTap(KG.byId('new'), newGame);

  newGame();
  KG.onResize(function () { KG.layout(board, cells, SIZE, SIZE); });
}());
