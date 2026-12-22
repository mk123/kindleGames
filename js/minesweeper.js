(function () {
  'use strict';

  var SIZE = 9;
  var MINES = 10;
  var COUNT = SIZE * SIZE;
  var FLAG = KG.svg('<path d="M30 10 V90 M15 90 H60" stroke="#000" stroke-width="10" fill="none"/>' +
    '<path d="M30 10 L85 32 L30 55 Z"/>');
  var MINE = KG.svg('<circle cx="50" cy="50" r="28" fill="currentColor"/>' +
    '<path d="M50 5 V95 M5 50 H95 M18 18 L82 82 M82 18 L18 82" stroke="currentColor" stroke-width="8"/>');

  var board = KG.byId('board');
  var cells = KG.makeCells(board, COUNT, tap);
  var mines, open, flags, hit, over, placed, flagging;

  function newGame() {
    mines = [];
    open = [];
    flags = [];
    for (var i = 0; i < COUNT; i++) {
      mines.push(false);
      open.push(false);
      flags.push(false);
    }
    hit = -1;
    over = false;
    placed = false;
    setFlagging(false);
    render();
  }

  function setFlagging(on) {
    flagging = on;
    KG.byId('dig').className = 'btn' + (on ? '' : ' active');
    KG.byId('flag').className = 'btn' + (on ? ' active' : '');
  }

  function neighbours(i) {
    var row = Math.floor(i / SIZE);
    var col = i % SIZE;
    var out = [];
    for (var r = Math.max(0, row - 1); r <= Math.min(SIZE - 1, row + 1); r++) {
      for (var c = Math.max(0, col - 1); c <= Math.min(SIZE - 1, col + 1); c++) {
        if (r !== row || c !== col) { out.push(r * SIZE + c); }
      }
    }
    return out;
  }

  /* Mines are placed after the first tap, away from it, so it is always safe. */
  function placeMines(first) {
    var near = neighbours(first);
    var free = [];
    var i;
    for (i = 0; i < COUNT; i++) {
      if (i !== first && near.indexOf(i) < 0) { free.push(i); }
    }
    KG.shuffle(free);
    for (i = 0; i < MINES; i++) { mines[free[i]] = true; }
    placed = true;
  }

  function minesNear(i) {
    var near = neighbours(i);
    var n = 0;
    for (var k = 0; k < near.length; k++) {
      if (mines[near[k]]) { n++; }
    }
    return n;
  }

  function reveal(start) {
    var queue = [start];
    var i;
    while (queue.length) {
      i = queue.pop();
      if (open[i] || flags[i]) { continue; }
      open[i] = true;
      if (minesNear(i) === 0) { queue = queue.concat(neighbours(i)); }
    }
  }

  function total(list) {
    var n = 0;
    for (var i = 0; i < list.length; i++) {
      if (list[i]) { n++; }
    }
    return n;
  }

  function tap(i) {
    if (over || open[i]) { return; }
    if (flagging) {
      flags[i] = !flags[i];
    } else if (!flags[i]) {
      if (!placed) { placeMines(i); }
      if (mines[i]) {
        hit = i;
        over = true;
      } else {
        reveal(i);
        over = total(open) === COUNT - MINES;
      }
    }
    render();
  }

  function render() {
    var i, near;
    for (i = 0; i < COUNT; i++) {
      if (i === hit) {
        KG.paint(cells[i], 'cell hit', MINE);
      } else if (open[i]) {
        near = minesNear(i);
        KG.paint(cells[i], 'cell', near || '');
      } else if (flags[i]) {
        KG.paint(cells[i], 'cell covered', FLAG);
      } else if (over && mines[i]) {
        KG.paint(cells[i], 'cell covered', MINE);
      } else {
        KG.paint(cells[i], 'cell covered', '');
      }
    }
    if (hit >= 0) {
      KG.status('Boom! You hit a mine');
    } else if (over) {
      KG.status('You win! Field cleared');
    } else {
      KG.status('Mines left: ' + (MINES - total(flags)));
    }
  }

  KG.onTap(KG.byId('dig'), function () { setFlagging(false); });
  KG.onTap(KG.byId('flag'), function () { setFlagging(true); });
  KG.onTap(KG.byId('new'), newGame);

  newGame();
  KG.onResize(function () { KG.layout(board, cells, SIZE, SIZE); });
}());
