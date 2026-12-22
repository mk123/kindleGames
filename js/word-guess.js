(function () {
  'use strict';

  var WORDS = {
    4: ('BABY BACK BAKE BALL BAND BARK BATH BEAR BELL BIKE BIRD BLUE BOAT BONE BOOK ' +
      'BOWL BUSH CAKE CAMP CARD CAVE CITY CLAP CLAY COAT COIN COLD COOK CORN CRAB ' +
      'DARK DEER DESK DISH DOOR DRUM DUCK DUST FARM FAST FISH FLAG FOOD FOOT FORK ' +
      'FROG GAME GATE GIFT GOAL GOAT GOLD GRID HAND HILL HOME HOOK JUMP KING KITE ' +
      'LAKE LAMP LEAF LION MAZE MILK MOON NEST NOSE PARK PLAN PLAY POND RAIN RING ' +
      'ROAD ROCK ROPE SAIL SALT SAND SEED SHIP SHOE SNOW SOAP SOCK SONG SOUP STAR ' +
      'SWIM TALL TENT TIME TREE WALK WAVE WIND WING WOLF WOOD YEAR ZERO').split(' '),
    5: ('ALARM APPLE BEACH BERRY BLACK BOARD BRAIN BRAVE BREAD BRICK BRUSH CABIN CAMEL ' +
      'CANDY CHAIR CHALK CHEST CLIMB CLOCK CLOUD COACH CORAL CROWN DAISY DANCE DREAM ' +
      'DRESS DRINK EAGLE EARTH FIELD FLAME FLOOR FLUTE FRUIT GHOST GIANT GLASS GLOBE ' +
      'GRAPE GRASS GREEN HAPPY HEART HONEY HORSE HOTEL HOUSE IGLOO JELLY JUICE KOALA ' +
      'LAUGH LEMON LIGHT LUNCH MAGIC MANGO MAPLE METAL MONEY MOUSE MUSIC NIGHT NURSE ' +
      'OCEAN OLIVE PAINT PANDA PAPER PARTY PEACH PIANO PILOT PIZZA PLANE PLANT PLATE ' +
      'QUEEN QUICK QUIET RADIO RIVER ROBOT ROUND SALAD SCARF SHARK SHEEP SHELL SKATE ' +
      'SLEEP SMILE SNAKE SPACE SPOON SPORT STONE STORM STORY SUGAR SWING TABLE TIGER ' +
      'TOAST TOOTH TOWER TRAIN TRUCK WATCH WATER WHALE WHEEL WORLD ZEBRA').split(' ')
  };
  var TRIES = 6;
  var KEYS = 'QWERTYUIOPASDFGHJKLZXCVBNM';
  var RANK = { none: 1, near: 2, good: 3 };

  var board = KG.byId('board');
  var length = KG.load('word.length') === 4 ? 4 : 5;
  var cells, word, guesses, typed, over;

  function newGame() {
    var previous = word;
    do { word = KG.pick(WORDS[length]); } while (word === previous);
    guesses = [];
    typed = '';
    over = false;
    render();
  }

  function setLength(n) {
    length = n;
    KG.save('word.length', length);
    KG.byId('four').className = 'btn' + (length === 4 ? ' active' : '');
    KG.byId('five').className = 'btn' + (length === 5 ? ' active' : '');
    cells = KG.makeCells(board, length * TRIES, function () {});
    newGame();
    KG.layout(board, cells, length, TRIES);
  }

  /* Exact matches first; then each spare letter of the word counts once. */
  function marksFor(guess) {
    var marks = [];
    var spare = [];
    var i, at;
    for (i = 0; i < length; i++) {
      if (guess.charAt(i) === word.charAt(i)) {
        marks.push('good');
      } else {
        marks.push('none');
        spare.push(word.charAt(i));
      }
    }
    for (i = 0; i < length; i++) {
      at = marks[i] === 'good' ? -1 : spare.indexOf(guess.charAt(i));
      if (at >= 0) {
        marks[i] = 'near';
        spare.splice(at, 1);
      }
    }
    return marks;
  }

  function type(letter) {
    if (over || typed.length === length) { return; }
    typed += letter;
    render();
  }

  function erase() {
    if (over || !typed) { return; }
    typed = typed.slice(0, -1);
    render();
  }

  function enter() {
    if (over) { return; }
    if (typed.length < length) {
      KG.status('Type ' + length + ' letters first');
      return;
    }
    guesses.push(typed);
    over = typed === word || guesses.length === TRIES;
    typed = '';
    render();
  }

  function render() {
    var known = {};
    var row, col, i, marks, text, letter, mark;
    for (row = 0; row < TRIES; row++) {
      text = row < guesses.length ? guesses[row] : (row === guesses.length ? typed : '');
      marks = row < guesses.length ? marksFor(text) : [];
      for (col = 0; col < length; col++) {
        letter = text.charAt(col);
        mark = marks[col];
        KG.paint(cells[row * length + col], 'cell' + (mark ? ' mark-' + mark : ''), letter);
        if (mark && (!known[letter] || RANK[mark] > RANK[known[letter]])) {
          known[letter] = mark;
        }
      }
    }
    for (i = 0; i < KEYS.length; i++) {
      letter = KEYS.charAt(i);
      KG.paint(KG.byId('key' + letter),
        'btn' + (known[letter] ? ' mark-' + known[letter] : ''), letter);
    }
    if (!over) {
      KG.status('Guess ' + (guesses.length + 1) + ' of ' + TRIES);
    } else if (guesses[guesses.length - 1] === word) {
      KG.status('Correct! You got it in ' + guesses.length);
    } else {
      KG.status('The word was ' + word);
    }
  }

  function bindKey(letter) {
    KG.onTap(KG.byId('key' + letter), function () { type(letter); });
  }

  for (var k = 0; k < KEYS.length; k++) { bindKey(KEYS.charAt(k)); }
  KG.onTap(KG.byId('enter'), enter);
  KG.onTap(KG.byId('erase'), erase);
  KG.onTap(KG.byId('four'), function () { if (length !== 4) { setLength(4); } });
  KG.onTap(KG.byId('five'), function () { if (length !== 5) { setLength(5); } });
  KG.onTap(KG.byId('new'), newGame);

  setLength(length);
  KG.onResize(function () { KG.layout(board, cells, length, TRIES); });
}());
