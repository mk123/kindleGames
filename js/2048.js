(function () {
  'use strict';

  var board = KG.byId('board');
  var cells = KG.makeCells(board, 16, function () {});
  var best = KG.load('2048.best') || 0;
  var state = KG.load('2048.game');
  var fresh = -1;
  var touch = null;

  function addTile() {
    var empty = [];
    for (var i = 0; i < 16; i++) {
      if (!state.grid[i]) { empty.push(i); }
    }
    fresh = KG.pick(empty);
    state.grid[fresh] = Math.random() < 0.9 ? 2 : 4;
  }

  function newGame() {
    state = { grid: [], score: 0, won: false };
    for (var i = 0; i < 16; i++) { state.grid.push(0); }
    addTile();
    addTile();
    fresh = -1;
    finish();
  }

  function canMove() {
    var g = state.grid;
    for (var i = 0; i < 16; i++) {
      if (!g[i]) { return true; }
      if (i % 4 < 3 && g[i] === g[i + 1]) { return true; }
      if (i < 12 && g[i] === g[i + 4]) { return true; }
    }
    return false;
  }

  /* Grid index of step j along line i, counted from the edge moved towards. */
  function indexAt(dir, i, j) {
    if (dir === 'left') { return i * 4 + j; }
    if (dir === 'right') { return i * 4 + 3 - j; }
    if (dir === 'up') { return j * 4 + i; }
    return (3 - j) * 4 + i;
  }

  function slide(values) {
    var out = [];
    var i = 0;
    while (i < values.length) {
      if (i + 1 < values.length && values[i] === values[i + 1]) {
        out.push(values[i] * 2);
        state.score += values[i] * 2;
        if (values[i] === 1024) { state.won = true; }
        i += 2;
      } else {
        out.push(values[i]);
        i += 1;
      }
    }
    while (out.length < 4) { out.push(0); }
    return out;
  }

  function move(dir) {
    var changed = false;
    var i, j, k, values, out;
    for (i = 0; i < 4; i++) {
      values = [];
      for (j = 0; j < 4; j++) {
        k = indexAt(dir, i, j);
        if (state.grid[k]) { values.push(state.grid[k]); }
      }
      out = slide(values);
      for (j = 0; j < 4; j++) {
        k = indexAt(dir, i, j);
        if (state.grid[k] !== out[j]) {
          state.grid[k] = out[j];
          changed = true;
        }
      }
    }
    if (!changed) { return; }
    addTile();
    finish();
  }

  function finish() {
    if (state.score > best) {
      best = state.score;
      KG.save('2048.best', best);
    }
    KG.save('2048.game', state);
    render();
  }

  function render() {
    var text = 'Score ' + state.score + ' - Best ' + best;
    var i, value, name;
    for (i = 0; i < 16; i++) {
      value = state.grid[i];
      name = 'cell';
      if (value) {
        name += ' tile len' + String(value).length;
        if (value >= 128) { name += ' big'; }
        if (i === fresh) { name += ' fresh'; }
      }
      KG.paint(cells[i], name, value || '');
    }
    if (!canMove()) {
      text = 'Game over! ' + text;
    } else if (state.won) {
      text = '2048 reached! ' + text;
    }
    KG.status(text);
  }

  function bindMove(dir) {
    KG.onTap(KG.byId(dir), function () { move(dir); });
  }

  bindMove('left');
  bindMove('right');
  bindMove('up');
  bindMove('down');
  KG.onTap(KG.byId('new'), newGame);

  board.addEventListener('touchstart', function (e) {
    var t = e.changedTouches[0];
    touch = { x: t.clientX, y: t.clientY };
  }, false);

  /* Without this, browsers lacking touch-action would scroll the page. */
  board.addEventListener('touchmove', function (e) {
    e.preventDefault();
  }, { passive: false });

  board.addEventListener('touchend', function (e) {
    var t = e.changedTouches[0];
    var dx, dy;
    if (!touch) { return; }
    dx = t.clientX - touch.x;
    dy = t.clientY - touch.y;
    touch = null;
    if (Math.max(Math.abs(dx), Math.abs(dy)) < 30) { return; }
    if (Math.abs(dx) > Math.abs(dy)) {
      move(dx > 0 ? 'right' : 'left');
    } else {
      move(dy > 0 ? 'down' : 'up');
    }
  }, false);

  if (state && state.grid && state.grid.length === 16) {
    render();
  } else {
    newGame();
  }
  KG.onResize(function () { KG.layout(board, cells, 4, 4); });
}());
