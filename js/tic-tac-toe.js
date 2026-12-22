(function () {
  'use strict';

  var LINES = [
    [0, 1, 2], [3, 4, 5], [6, 7, 8],
    [0, 3, 6], [1, 4, 7], [2, 5, 8],
    [0, 4, 8], [2, 4, 6]
  ];

  var board = KG.byId('board');
  var cells = KG.makeCells(board, 9, tap);
  var solo = true;
  var starter = 'O';
  var grid, turn, line, over;

  function other(player) {
    return player === 'X' ? 'O' : 'X';
  }

  /* X and O take turns to start. In solo games the computer is O. */
  function newGame() {
    grid = ['', '', '', '', '', '', '', '', ''];
    starter = other(starter);
    turn = starter;
    line = null;
    over = false;
    if (solo && turn === 'O') { play(computerMove()); }
    render();
  }

  function emptyCells() {
    var out = [];
    for (var i = 0; i < 9; i++) {
      if (!grid[i]) { out.push(i); }
    }
    return out;
  }

  function findLine(player) {
    for (var i = 0; i < LINES.length; i++) {
      var l = LINES[i];
      if (grid[l[0]] === player && grid[l[1]] === player && grid[l[2]] === player) {
        return l;
      }
    }
    return null;
  }

  function winningMove(player) {
    var empty = emptyCells();
    var found = -1;
    for (var i = 0; i < empty.length && found < 0; i++) {
      grid[empty[i]] = player;
      if (findLine(player)) { found = empty[i]; }
      grid[empty[i]] = '';
    }
    return found;
  }

  /* Wins and blocks, but does not plan further, so it can be beaten. */
  function computerMove() {
    var move = winningMove('O');
    if (move < 0) { move = winningMove('X'); }
    return move < 0 ? KG.pick(emptyCells()) : move;
  }

  function play(i) {
    grid[i] = turn;
    line = findLine(turn);
    over = !!line || emptyCells().length === 0;
    if (!over) { turn = other(turn); }
  }

  function tap(i) {
    if (over || grid[i]) { return; }
    play(i);
    if (solo && !over) { play(computerMove()); }
    render();
  }

  function render() {
    for (var i = 0; i < 9; i++) {
      KG.paint(cells[i], 'cell' + (line && line.indexOf(i) >= 0 ? ' win' : ''), grid[i]);
    }
    if (line) {
      KG.status(solo ? (turn === 'X' ? 'You win!' : 'Computer wins') : turn + ' wins!');
    } else if (over) {
      KG.status('Draw');
    } else {
      KG.status(solo ? 'Your turn (X)' : turn + ' to play');
    }
  }

  KG.onTap(KG.byId('mode'), function () {
    solo = !solo;
    KG.byId('mode').textContent = solo ? 'Playing: vs computer' : 'Playing: 2 players';
    starter = 'O';
    newGame();
  });
  KG.onTap(KG.byId('new'), newGame);

  newGame();
  KG.onResize(function () { KG.layout(board, cells, 3, 3); });
}());
