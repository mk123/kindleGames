(function () {
  'use strict';

  /* need: at least one of these signs is in the answer. */
  var LEVELS = {
    easy: { signs: ['+', '-'], need: ['+', '-'], top: 9, min: 5, max: 30 },
    medium: { signs: ['+', '-', '*'], need: ['*'], top: 9, min: 10, max: 60 },
    hard: { signs: ['+', '-', '*', '/'], need: ['*', '/'], top: 12, min: 10, max: 100 }
  };
  var LEVEL_IDS = ['easy', 'medium', 'hard'];
  var SIGN_IDS = { '+': 'add', '-': 'subtract', '*': 'multiply', '/': 'divide' };
  var SHOWN = { '+': '+', '-': '\u2212', '*': '\u00d7', '/': '\u00f7' };

  var board = KG.byId('board');
  var cells = KG.makeCells(board, 4, tap);
  var level = LEVELS[KG.load('math.level')] ? KG.load('math.level') : 'easy';
  var start, target, answer, values, steps, history, first, sign, over;

  /* Returns null when the result is below zero or not a whole number. */
  function calculate(a, op, b) {
    if (op === '+') { return a + b; }
    if (op === '-') { return a >= b ? a - b : null; }
    if (op === '*') { return a * b; }
    return b !== 0 && a % b === 0 ? a / b : null;
  }

  function describe(a, op, b, result) {
    return a + ' ' + SHOWN[op] + ' ' + b + ' = ' + result;
  }

  /* Combine four random numbers with random signs. The result is the target,
     so every puzzle has an answer. Returns null if the result is unsuitable. */
  function tryPuzzle(rules) {
    var numbers = [];
    var found = [];
    var useful = false;
    var pool, i, a, b, op, result;
    for (i = 0; i < 4; i++) { numbers.push(1 + KG.randomInt(rules.top)); }
    pool = numbers.slice();
    while (pool.length > 1) {
      KG.shuffle(pool);
      a = pool.pop();
      b = pool.pop();
      op = KG.pick(rules.signs);
      result = calculate(a, op, b);
      if (!result) { return null; }
      if ((op === '*' || op === '/') && (a === 1 || b === 1)) { return null; }
      if (rules.need.indexOf(op) >= 0) { useful = true; }
      found.push(describe(a, op, b, result));
      pool.push(result);
    }
    if (!useful || pool[0] < rules.min || pool[0] > rules.max) { return null; }
    if (numbers.indexOf(pool[0]) >= 0) { return null; }
    return { numbers: numbers, target: pool[0], answer: found };
  }

  function newGame() {
    var puzzle = null;
    while (!puzzle) { puzzle = tryPuzzle(LEVELS[level]); }
    start = puzzle.numbers;
    target = puzzle.target;
    answer = puzzle.answer;
    restart();
  }

  function restart() {
    values = start.slice();
    steps = [];
    history = [];
    first = -1;
    sign = '';
    over = false;
    render('Use all four numbers');
  }

  function numbersLeft() {
    var n = 0;
    for (var i = 0; i < 4; i++) {
      if (values[i] !== null) { n++; }
    }
    return n;
  }

  function tap(i) {
    var result;
    if (over || values[i] === null) { return; }
    if (i === first) {
      first = -1;
      sign = '';
      render('Tap a number');
      return;
    }
    if (first < 0 || !sign) {
      first = i;
      render('Now tap a sign');
      return;
    }
    result = calculate(values[first], sign, values[i]);
    if (result === null) {
      render(sign === '-' ? 'That would go below zero' : 'That does not divide evenly');
      return;
    }
    history.push(values.slice());
    steps.push(describe(values[first], sign, values[i], result));
    values[i] = result;
    values[first] = null;
    first = i;
    sign = '';
    if (numbersLeft() > 1) {
      render('Now tap a sign');
    } else if (result === target) {
      over = true;
      render('Correct! Well done');
    } else {
      render('That makes ' + result + '. Undo and try again');
    }
  }

  function chooseSign(op) {
    if (over || numbersLeft() === 1) { return; }
    if (first < 0) {
      render('Tap a number first');
      return;
    }
    sign = op;
    render('Now tap another number');
  }

  function undo() {
    if (over || !history.length) { return; }
    values = history.pop();
    steps.pop();
    first = -1;
    sign = '';
    render('Tap a number');
  }

  function showAnswer() {
    if (over) { return; }
    over = true;
    values = start.slice();
    steps = answer;
    first = -1;
    sign = '';
    render('Here is one answer');
  }

  function render(text) {
    var i, value, op, id;
    for (i = 0; i < 4; i++) {
      value = values[i];
      KG.paint(cells[i],
        value === null ? 'cell used' :
          'cell len' + String(value).length + (i === first ? ' hit' : ''),
        value === null ? '' : value);
    }
    for (op in SIGN_IDS) {
      if (SIGN_IDS.hasOwnProperty(op)) {
        KG.byId(SIGN_IDS[op]).className = 'btn sign' + (op === sign ? ' active' : '');
      }
    }
    for (i = 0; i < 3; i++) { KG.paint(KG.byId('step' + i), 'step', steps[i] || ''); }
    for (i = 0; i < LEVEL_IDS.length; i++) {
      id = LEVEL_IDS[i];
      KG.byId(id).className = 'btn' + (id === level ? ' active' : '');
    }
    KG.paint(KG.byId('target'), 'target', 'Target: ' + target);
    KG.status(text);
  }

  function bindSign(op) {
    KG.onTap(KG.byId(SIGN_IDS[op]), function () { chooseSign(op); });
  }

  function bindLevel(id) {
    KG.onTap(KG.byId(id), function () {
      if (id === level) { return; }
      level = id;
      KG.save('math.level', level);
      newGame();
    });
  }

  bindSign('+');
  bindSign('-');
  bindSign('*');
  bindSign('/');
  for (var l = 0; l < LEVEL_IDS.length; l++) { bindLevel(LEVEL_IDS[l]); }
  KG.onTap(KG.byId('undo'), undo);
  KG.onTap(KG.byId('restart'), function () { if (!over) { restart(); } });
  KG.onTap(KG.byId('answer'), showAnswer);
  KG.onTap(KG.byId('new'), newGame);

  newGame();
  KG.onResize(function () { KG.layout(board, cells, 4, 1); });
}());
