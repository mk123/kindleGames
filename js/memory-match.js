(function () {
  'use strict';

  /* Drawn as shapes, because e-reader fonts lack many symbols. */
  var SHAPES = [
    '<circle cx="50" cy="50" r="42"/>',
    '<circle cx="50" cy="50" r="35" fill="none" stroke="#000" stroke-width="14"/>',
    '<rect x="12" y="12" width="76" height="76"/>',
    '<rect x="17" y="17" width="66" height="66" fill="none" stroke="#000" stroke-width="12"/>',
    '<path d="M50 8 L94 88 H6 Z"/>',
    '<path d="M50 4 L82 50 L50 96 L18 50 Z"/>',
    '<path d="M50 4 L61 37 H96 L68 58 L79 92 L50 71 L21 92 L32 58 L4 37 H39 Z"/>',
    '<path d="M50 90 C10 58 4 42 8 28 C14 8 40 8 50 28 C60 8 86 8 92 28 C96 42 90 58 50 90 Z"/>',
    '<path d="M37 8 H63 V37 H92 V63 H63 V92 H37 V63 H8 V37 H37 Z"/>',
    '<path d="M16 16 L84 84 M84 16 L16 84" stroke="#000" stroke-width="18"/>',
    '<path d="M65 8 A43 43 0 1 0 92 70 A36 36 0 0 1 65 8 Z"/>',
    '<path d="M50 5 L90 50 H64 V95 H36 V50 H10 Z"/>',
    '<path d="M60 4 L18 56 H46 L36 96 L82 40 H53 Z"/>',
    '<path d="M50 8 L94 48 H82 V92 H60 V62 H40 V92 H18 V48 H6 Z"/>',
    '<path d="M8 20 H92 M8 50 H92 M8 80 H92" stroke="#000" stroke-width="16"/>',
    '<circle cx="26" cy="26" r="17"/><circle cx="74" cy="26" r="17"/>' +
      '<circle cx="26" cy="74" r="17"/><circle cx="74" cy="74" r="17"/>',
    '<path d="M10 10 H50 V90 H90 V50 H10 Z"/>',
    '<path d="M8 12 H92 L58 52 V92 H42 V52 Z"/>'
  ];

  var board = KG.byId('board');
  var side = KG.load('memory.side') === 6 ? 6 : 4;
  var cells, cards, matched, open, moves, pairsLeft;

  function bestKey() {
    return 'memory.best' + side;
  }

  function newGame() {
    var count = side * side;
    var order = [];
    var i;
    for (i = 0; i < SHAPES.length; i++) { order.push(i); }
    KG.shuffle(order);
    cards = [];
    matched = [];
    for (i = 0; i < count / 2; i++) { cards.push(order[i], order[i]); }
    for (i = 0; i < count; i++) { matched.push(false); }
    KG.shuffle(cards);
    open = [];
    moves = 0;
    pairsLeft = count / 2;
    render();
  }

  function setSide(n) {
    side = n;
    KG.save('memory.side', side);
    KG.byId('small').className = 'btn' + (side === 4 ? ' active' : '');
    KG.byId('large').className = 'btn' + (side === 6 ? ' active' : '');
    cells = KG.makeCells(board, side * side, tap);
    newGame();
    KG.layout(board, cells, side, side);
  }

  function saveBest() {
    var best = KG.load(bestKey());
    if (!best || moves < best) { KG.save(bestKey(), moves); }
  }

  function tap(i) {
    var wasOpen;
    if (matched[i]) { return; }
    if (open.length === 2) {
      /* A pair that did not match stays visible until this tap. */
      wasOpen = open.indexOf(i) >= 0;
      open = [];
      if (wasOpen) {
        render();
        return;
      }
    }
    if (open.indexOf(i) >= 0) { return; }
    open.push(i);
    if (open.length === 2) {
      moves++;
      if (cards[open[0]] === cards[open[1]]) {
        matched[open[0]] = true;
        matched[open[1]] = true;
        open = [];
        pairsLeft--;
        if (!pairsLeft) { saveBest(); }
      }
    }
    render();
  }

  function render() {
    var best = KG.load(bestKey());
    var text = 'Moves ' + moves + (best ? ' - Best ' + best : '');
    var i;
    for (i = 0; i < cards.length; i++) {
      if (matched[i]) {
        KG.paint(cells[i], 'cell card', KG.svg(SHAPES[cards[i]]));
      } else if (open.indexOf(i) >= 0) {
        KG.paint(cells[i], 'cell card open', KG.svg(SHAPES[cards[i]]));
      } else {
        KG.paint(cells[i], 'cell card down', '');
      }
    }
    if (!pairsLeft) {
      text = 'All pairs found! ' + text;
    } else if (open.length === 2) {
      text += '. No match, tap to go on';
    }
    KG.status(text);
  }

  KG.onTap(KG.byId('small'), function () { if (side !== 4) { setSide(4); } });
  KG.onTap(KG.byId('large'), function () { if (side !== 6) { setSide(6); } });
  KG.onTap(KG.byId('new'), newGame);

  setSide(side);
  KG.onResize(function () { KG.layout(board, cells, side, side); });
}());
