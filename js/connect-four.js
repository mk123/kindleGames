(function () {
  'use strict';

  var COLS = 7;
  var ROWS = 6;
  var DEPTH = 4;
  var ORDER = [3, 2, 4, 1, 5, 0, 6];
  var WEIGHT = [0, 1, 4, 16];

  var board = KG.byId('board');
  var cells = KG.makeCells(board, COLS * ROWS, tap);
  var linesAt = [];
  var lines = findLines();
  var solo = true;
  var starter = 2;
  var grid, turn, line, last, over;

  /* Every run of four cells; linesAt[i] holds the runs through cell i. */
  function findLines() {
    var steps = [[1, 0], [0, 1], [1, 1], [-1, 1]];
    var out = [];
    var i, r, c, s, k, endCol, endRow, run;
    for (i = 0; i < COLS * ROWS; i++) { linesAt.push([]); }
    for (r = 0; r < ROWS; r++) {
      for (c = 0; c < COLS; c++) {
        for (s = 0; s < steps.length; s++) {
          endCol = c + steps[s][0] * 3;
          endRow = r + steps[s][1] * 3;
          if (endCol < 0 || endCol >= COLS || endRow >= ROWS) { continue; }
          run = [];
          for (k = 0; k < 4; k++) {
            run.push((r + steps[s][1] * k) * COLS + c + steps[s][0] * k);
          }
          out.push(run);
          for (k = 0; k < 4; k++) { linesAt[run[k]].push(run); }
        }
      }
    }
    return out;
  }

  /* The cell a disc dropped in this column lands on, or -1 if it is full. */
  function landing(col) {
    for (var r = ROWS - 1; r >= 0; r--) {
      if (!grid[r * COLS + col]) { return r * COLS + col; }
    }
    return -1;
  }

  function winThrough(i) {
    var player = grid[i];
    for (var k = 0; k < linesAt[i].length; k++) {
      var l = linesAt[i][k];
      if (grid[l[0]] === player && grid[l[1]] === player &&
          grid[l[2]] === player && grid[l[3]] === player) {
        return l;
      }
    }
    return null;
  }

  function evaluate(player) {
    var score = 0;
    var i, k, mine, theirs;
    for (i = 0; i < lines.length; i++) {
      mine = 0;
      theirs = 0;
      for (k = 0; k < 4; k++) {
        if (grid[lines[i][k]] === player) {
          mine++;
        } else if (grid[lines[i][k]]) {
          theirs++;
        }
      }
      if (!theirs) {
        score += WEIGHT[mine];
      } else if (!mine) {
        score -= WEIGHT[theirs];
      }
    }
    return score;
  }

  /* Value for player of dropping a disc on cell i, looking depth moves on. */
  function valueOf(i, player, depth, alpha, beta) {
    var value;
    grid[i] = player;
    if (winThrough(i)) {
      value = 10000 + depth;
    } else if (depth === 0) {
      value = evaluate(player);
    } else {
      value = -bestValue(3 - player, depth - 1, -beta, -alpha);
    }
    grid[i] = 0;
    return value;
  }

  function bestValue(player, depth, alpha, beta) {
    var best = -Infinity;
    for (var k = 0; k < COLS; k++) {
      var i = landing(ORDER[k]);
      if (i < 0) { continue; }
      best = Math.max(best, valueOf(i, player, depth, alpha, beta));
      alpha = Math.max(alpha, best);
      if (alpha >= beta) { break; }
    }
    return best === -Infinity ? 0 : best; /* full board: draw */
  }

  function computerMove() {
    var best = -Infinity;
    var moves = [];
    for (var c = 0; c < COLS; c++) {
      var i = landing(c);
      if (i < 0) { continue; }
      var value = valueOf(i, 2, DEPTH, -Infinity, Infinity);
      if (value > best) {
        best = value;
        moves = [];
      }
      if (value === best) { moves.push(i); }
    }
    return KG.pick(moves);
  }

  function play(i) {
    grid[i] = turn;
    last = i;
    line = winThrough(i);
    over = !!line || grid.indexOf(0) < 0;
    if (!over) { turn = 3 - turn; }
  }

  function tap(cell) {
    var i;
    if (over) { return; }
    i = landing(cell % COLS);
    if (i < 0) { return; }
    play(i);
    if (solo && !over) { play(computerMove()); }
    render();
  }

  /* The players take turns to start. In solo games the computer is 2. */
  function newGame() {
    grid = [];
    for (var i = 0; i < COLS * ROWS; i++) { grid.push(0); }
    starter = 3 - starter;
    turn = starter;
    line = null;
    last = -1;
    over = false;
    if (solo && turn === 2) { play(computerMove()); }
    render();
  }

  /* Player 1 is a solid disc, player 2 a ring. A dot marks the last move. */
  function disc(player, isLast) {
    var html;
    if (!player) { return ''; }
    html = player === 1 ?
      '<circle cx="50" cy="50" r="46"/>' :
      '<circle cx="50" cy="50" r="40" fill="#fff" stroke="#000" stroke-width="12"/>';
    if (isLast) {
      html += '<circle cx="50" cy="50" r="12" fill="' + (player === 1 ? '#fff' : '#000') + '"/>';
    }
    return KG.svg(html);
  }

  function render() {
    var name = turn === 1 ? 'Solid' : 'Ring';
    for (var i = 0; i < cells.length; i++) {
      KG.paint(cells[i], 'cell' + (line && line.indexOf(i) >= 0 ? ' win' : ''),
        disc(grid[i], i === last));
    }
    if (line) {
      KG.status(solo ? (turn === 1 ? 'You win!' : 'Computer wins') : name + ' wins!');
    } else if (over) {
      KG.status('Draw');
    } else {
      KG.status(solo ? 'Your turn (solid)' : name + ' to play');
    }
  }

  KG.onTap(KG.byId('mode'), function () {
    solo = !solo;
    KG.byId('mode').textContent = solo ? 'Playing: vs computer' : 'Playing: 2 players';
    starter = 2;
    newGame();
  });
  KG.onTap(KG.byId('new'), newGame);

  newGame();
  KG.onResize(function () { KG.layout(board, cells, COLS, ROWS); });
}());
