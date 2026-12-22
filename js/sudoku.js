(function () {
  'use strict';

  /* Each puzzle has exactly one solution. 0 is an empty cell. */
  var PUZZLES = {
    easy: [
      '070004008865701300240008906608940200592130400000080009006409020000625090920003604',
      '068327450400100608000004030685000073000235000340786095000690000100400586206500309',
      '082003905000570638005009402208000090000085004030260080896307200070026850501408700',
      '032519740700004520001000000204870630316090000070643150400000960105032004980000203',
      '028003794970028500004670020493010608150867300706030050200300005000290400809000060',
      '030091080005703649020600301080200005164050920090104006079010500000006003608935170'
    ],
    medium: [
      '500090307000020800040005029000710080010208400080509060035400708069000004400000016',
      '000502300597083610300960700008210900004390207000000001200050000600000800800000163',
      '000004050048000900026930010090400508800000600407086200200000005100090083035060029',
      '000409701000006504409200836060000000200801400548300602020000087100003060000108000',
      '095000073000008000600093400506000940001009008209850016907600000400987020000300500',
      '098010004600035789305980100000056908070003000861000000000020013030001007007000500'
    ],
    hard: [
      '002003010400075600000008009000081000006020700030067204000006905500000027090050000',
      '700503000402000090000000800000300100300002009801004000040018903080027601020000007',
      '900000207020030190500900003000750000000009036000010900004605000300280650800000009',
      '060000270039004000000023000904080500005006709000500001008060900100008402000400008',
      '030094000090000500006080002048000120700051000000940360309000410000009000050730000',
      '030040087792080003600000020000304070000000009908070000805120030000030008000050700'
    ]
  };
  var LEVELS = ['easy', 'medium', 'hard'];

  var board = KG.byId('board');
  var cells = KG.makeCells(board, 81, select);
  var state = KG.load('sudoku.game');
  var selected = -1;

  /* Reorder rows (or columns): shuffle the three bands, and lines in each. */
  function shuffledLines() {
    var bands = KG.shuffle([0, 1, 2]);
    var out = [];
    for (var i = 0; i < 3; i++) {
      var lines = KG.shuffle([0, 1, 2]);
      for (var j = 0; j < 3; j++) { out.push(bands[i] * 3 + lines[j]); }
    }
    return out;
  }

  /* These changes keep the puzzle valid, with a single solution. */
  function vary(puzzle) {
    var digits = [0].concat(KG.shuffle([1, 2, 3, 4, 5, 6, 7, 8, 9]));
    var rows = shuffledLines();
    var cols = shuffledLines();
    var flip = Math.random() < 0.5;
    var out = [];
    var r, c, from;
    for (r = 0; r < 9; r++) {
      for (c = 0; c < 9; c++) {
        from = flip ? cols[c] * 9 + rows[r] : rows[r] * 9 + cols[c];
        out.push(digits[Number(puzzle.charAt(from))]);
      }
    }
    return out;
  }

  function newGame(level) {
    var given = vary(KG.pick(PUZZLES[level]));
    state = { level: level, given: given, values: given.slice() };
    selected = -1;
    KG.save('sudoku.game', state);
    render();
  }

  function select(i) {
    selected = i;
    render();
  }

  function enter(digit) {
    if (selected < 0 || state.given[selected]) { return; }
    state.values[selected] = digit;
    KG.save('sudoku.game', state);
    render();
  }

  function related(a, b) {
    var ra = Math.floor(a / 9);
    var rb = Math.floor(b / 9);
    var ca = a % 9;
    var cb = b % 9;
    return ra === rb || ca === cb ||
      (Math.floor(ra / 3) === Math.floor(rb / 3) &&
       Math.floor(ca / 3) === Math.floor(cb / 3));
  }

  function hasConflict(i) {
    for (var j = 0; j < 81; j++) {
      if (j !== i && state.values[j] === state.values[i] && related(i, j)) {
        return true;
      }
    }
    return false;
  }

  function render() {
    var empty = 0;
    var conflicts = 0;
    var i, value, name;
    for (i = 0; i < 81; i++) {
      value = state.values[i];
      name = 'cell';
      if (i % 9 === 3 || i % 9 === 6) { name += ' edge-left'; }
      if (Math.floor(i / 9) === 3 || Math.floor(i / 9) === 6) { name += ' edge-top'; }
      if (state.given[i]) { name += ' given'; }
      if (!value) {
        empty++;
      } else if (hasConflict(i)) {
        conflicts++;
        name += ' bad';
      }
      if (i === selected) { name += ' selected'; }
      KG.paint(cells[i], name, value || '');
    }
    for (i = 0; i < LEVELS.length; i++) {
      KG.byId(LEVELS[i]).className = 'btn' + (LEVELS[i] === state.level ? ' active' : '');
    }
    if (conflicts) {
      KG.status('Some numbers clash');
    } else if (empty) {
      KG.status(empty + ' cells left');
    } else {
      KG.status('Solved! Well done');
    }
  }

  function bindDigit(digit) {
    KG.onTap(KG.byId('n' + digit), function () { enter(digit); });
  }

  function bindLevel(level) {
    KG.onTap(KG.byId(level), function () {
      /* The current level does nothing, so a stray tap cannot lose the game. */
      if (level !== state.level) { newGame(level); }
    });
  }

  for (var d = 0; d <= 9; d++) { bindDigit(d); }
  for (var l = 0; l < LEVELS.length; l++) { bindLevel(LEVELS[l]); }
  KG.onTap(KG.byId('new'), function () { newGame(state.level); });

  if (state && PUZZLES[state.level] && state.given && state.given.length === 81 &&
      state.values && state.values.length === 81) {
    render();
  } else {
    newGame('easy');
  }
  KG.onResize(function () { KG.layout(board, cells, 9, 9); });
}());
