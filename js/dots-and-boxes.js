(function () {
  'use strict';

  var N = 5;                     /* boxes per side */
  var ACROSS = (N + 1) * N;      /* horizontal lines come first, then vertical */
  var LINE_COUNT = ACROSS * 2;
  var PAD = 0.3;                 /* space around the grid, in box widths */

  var board = KG.byId('board');
  var lineNodes = [];
  var dotNodes = [];
  var boxNodes = [];
  var boxLines = [];             /* the four lines of each box */
  var lineBoxes = [];            /* the one or two boxes beside each line */
  var solo = true;
  var starter = 'O';
  var size = 0;
  var drawn, owner, turn, score, recent, recentBy, over;

  function across(row, col) { return row * N + col; }
  function down(row, col) { return ACROSS + row * (N + 1) + col; }
  function other(player) { return player === 'X' ? 'O' : 'X'; }

  function addNode(list, className) {
    var node = document.createElement('div');
    KG.paint(node, className, '');
    board.appendChild(node);
    list.push(node);
  }

  function build() {
    var i, r, c, k, box;
    for (i = 0; i < LINE_COUNT; i++) { lineBoxes.push([]); }
    for (r = 0; r < N; r++) {
      for (c = 0; c < N; c++) {
        box = [across(r, c), across(r + 1, c), down(r, c), down(r, c + 1)];
        for (k = 0; k < 4; k++) { lineBoxes[box[k]].push(boxLines.length); }
        boxLines.push(box);
        addNode(boxNodes, 'box');
      }
    }
    for (i = 0; i < LINE_COUNT; i++) { addNode(lineNodes, 'line'); }
    for (i = 0; i < (N + 1) * (N + 1); i++) { addNode(dotNodes, 'dot'); }
  }

  function place(node, x, y, width, height) {
    node.style.left = Math.round(x) + 'px';
    node.style.top = Math.round(y) + 'px';
    node.style.width = Math.round(width) + 'px';
    node.style.height = Math.round(height) + 'px';
  }

  function layout() {
    var thick, dot, pad, r, c;
    size = KG.cellSize(board, N + 2 * PAD, N + 2 * PAD);
    thick = Math.max(8, Math.round(size * 0.12));
    dot = Math.round(thick * 1.8);
    pad = size * PAD;
    board.style.width = Math.round(size * (N + 2 * PAD)) + 'px';
    board.style.height = board.style.width;
    board.style.fontSize = Math.floor(size * 0.55) + 'px';
    for (r = 0; r <= N; r++) {
      for (c = 0; c <= N; c++) {
        place(dotNodes[r * (N + 1) + c],
          pad + c * size - dot / 2, pad + r * size - dot / 2, dot, dot);
        if (c < N) {
          place(lineNodes[across(r, c)],
            pad + c * size, pad + r * size - thick / 2, size, thick);
        }
        if (r < N) {
          place(lineNodes[down(r, c)],
            pad + c * size - thick / 2, pad + r * size, thick, size);
        }
        if (r < N && c < N) {
          place(boxNodes[r * N + c], pad + c * size, pad + r * size, size, size);
        }
      }
    }
  }

  function sides(box) {
    var n = 0;
    for (var k = 0; k < 4; k++) {
      if (drawn[boxLines[box][k]]) { n++; }
    }
    return n;
  }

  /* How many boxes beside this line already have this many sides. */
  function besideWith(line, count) {
    var n = 0;
    for (var k = 0; k < lineBoxes[line].length; k++) {
      if (sides(lineBoxes[line][k]) === count) { n++; }
    }
    return n;
  }

  function freeLines() {
    var out = [];
    for (var i = 0; i < LINE_COUNT; i++) {
      if (!drawn[i]) { out.push(i); }
    }
    return out;
  }

  /* Boxes the opponent could take in a row if this line were drawn. */
  function giveaway(line) {
    var before = drawn.slice();
    var taken = 0;
    var found = true;
    var free, k;
    drawn[line] = true;
    while (found) {
      found = false;
      free = freeLines();
      for (k = 0; k < free.length; k++) {
        if (besideWith(free[k], 3)) {
          taken += besideWith(free[k], 3);
          drawn[free[k]] = true;
          found = true;
        }
      }
    }
    drawn = before;
    return taken;
  }

  /* Take a box; else draw a safe line; else give away as little as possible. */
  function computerMove() {
    var free = KG.shuffle(freeLines());
    var best = -1;
    var least = Infinity;
    var i, cost;
    for (i = 0; i < free.length; i++) {
      if (besideWith(free[i], 3)) { return free[i]; }
    }
    for (i = 0; i < free.length; i++) {
      if (!besideWith(free[i], 2)) { return free[i]; }
    }
    for (i = 0; i < free.length; i++) {
      cost = giveaway(free[i]);
      if (cost < least) {
        least = cost;
        best = free[i];
      }
    }
    return best;
  }

  function play(line) {
    var closed = false;
    var k, box;
    drawn[line] = true;
    if (recentBy !== turn) {
      recent = [];
      recentBy = turn;
    }
    recent.push(line);
    for (k = 0; k < lineBoxes[line].length; k++) {
      box = lineBoxes[line][k];
      if (sides(box) === 4) {
        owner[box] = turn;
        score[turn]++;
        closed = true;
      }
    }
    over = score.X + score.O === N * N;
    if (!closed) { turn = other(turn); }
  }

  function computerTurn() {
    while (solo && !over && turn === 'O') { play(computerMove()); }
  }

  /* X and O take turns to start. In solo games the computer is O. */
  function newGame() {
    var i;
    drawn = [];
    owner = [];
    for (i = 0; i < LINE_COUNT; i++) { drawn.push(false); }
    for (i = 0; i < N * N; i++) { owner.push(''); }
    score = { X: 0, O: 0 };
    recent = [];
    recentBy = '';
    over = false;
    starter = other(starter);
    turn = starter;
    computerTurn();
    render();
  }

  function clamp(value, max) {
    return Math.max(0, Math.min(max, value));
  }

  /* A tap anywhere on the board counts for the line nearest to it. */
  function lineAt(x, y) {
    var col = x / size - PAD;
    var row = y / size - PAD;
    var nearCol = clamp(Math.round(col), N);
    var nearRow = clamp(Math.round(row), N);
    if (Math.abs(row - nearRow) < Math.abs(col - nearCol)) {
      return across(nearRow, clamp(Math.floor(col), N - 1));
    }
    return down(clamp(Math.floor(row), N - 1), nearCol);
  }

  function tap(e) {
    var rect = board.getBoundingClientRect();
    var line = lineAt(e.clientX - rect.left - board.clientLeft,
      e.clientY - rect.top - board.clientTop);
    if (over || drawn[line]) { return; }
    play(line);
    computerTurn();
    render();
  }

  function render() {
    var names = solo ? { X: 'You', O: 'Computer' } : { X: 'X', O: 'O' };
    var text = names.X + ' ' + score.X + ' - ' + names.O + ' ' + score.O;
    var i, name;
    for (i = 0; i < LINE_COUNT; i++) {
      name = 'line';
      if (drawn[i]) { name += recent.indexOf(i) >= 0 ? ' recent' : ' drawn'; }
      KG.paint(lineNodes[i], name, '');
    }
    for (i = 0; i < N * N; i++) { KG.paint(boxNodes[i], 'box', owner[i]); }
    if (!over) {
      text += solo ? '. Your turn (X)' : '. ' + turn + ' to play';
    } else if (solo) {
      text += score.X > score.O ? '. You win!' : '. Computer wins';
    } else {
      text += score.X > score.O ? '. X wins!' : '. O wins!';
    }
    KG.status(text);
  }

  KG.onTap(board, tap);
  KG.onTap(KG.byId('mode'), function () {
    solo = !solo;
    KG.byId('mode').textContent = solo ? 'Playing: vs computer' : 'Playing: 2 players';
    starter = 'O';
    newGame();
  });
  KG.onTap(KG.byId('new'), newGame);

  build();
  newGame();
  KG.onResize(layout);
}());
