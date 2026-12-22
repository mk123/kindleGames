(function () {
  'use strict';

  var SIZE = 8;
  var COUNT = SIZE * SIZE;
  var SHIPS = [4, 3, 3, 2];
  var MISS = KG.svg('<circle cx="50" cy="50" r="15" fill="currentColor"/>');
  var HIT = KG.svg('<path d="M12 12 L88 88 M88 12 L12 88" stroke="currentColor" stroke-width="20"/>');

  var board = KG.byId('board');
  var cells = KG.makeCells(board, COUNT, tap);
  var ownCells = KG.makeCells(KG.byId('own'), COUNT, function () {});
  var enemy, own, started, over;

  /* The cell and the cells around it, diagonals included. */
  function around(i) {
    var row = Math.floor(i / SIZE);
    var col = i % SIZE;
    var out = [];
    for (var r = Math.max(0, row - 1); r <= Math.min(SIZE - 1, row + 1); r++) {
      for (var c = Math.max(0, col - 1); c <= Math.min(SIZE - 1, col + 1); c++) {
        out.push(r * SIZE + c);
      }
    }
    return out;
  }

  /* Ships may not touch each other, not even diagonally. */
  function isClear(fleet, ship) {
    for (var k = 0; k < ship.length; k++) {
      var near = around(ship[k]);
      for (var n = 0; n < near.length; n++) {
        if (fleet.shipAt[near[n]] >= 0) { return false; }
      }
    }
    return true;
  }

  /* Every free position for a ship of this length. */
  function positions(fleet, length) {
    var out = [];
    var a, b, k, flat, tall;
    for (a = 0; a < SIZE; a++) {
      for (b = 0; b + length <= SIZE; b++) {
        flat = [];
        tall = [];
        for (k = 0; k < length; k++) {
          flat.push(a * SIZE + b + k);
          tall.push((b + k) * SIZE + a);
        }
        if (isClear(fleet, flat)) { out.push(flat); }
        if (isClear(fleet, tall)) { out.push(tall); }
      }
    }
    return out;
  }

  /* Returns null in the rare case that the last ships do not fit. */
  function tryFleet() {
    var fleet = { ships: [], shipAt: [], shots: [] };
    var i, k, options, ship;
    for (i = 0; i < COUNT; i++) {
      fleet.shipAt.push(-1);
      fleet.shots.push(false);
    }
    for (i = 0; i < SHIPS.length; i++) {
      options = positions(fleet, SHIPS[i]);
      if (!options.length) { return null; }
      ship = KG.pick(options);
      fleet.ships.push(ship);
      for (k = 0; k < ship.length; k++) { fleet.shipAt[ship[k]] = i; }
    }
    return fleet;
  }

  function makeFleet() {
    var fleet = null;
    while (!fleet) { fleet = tryFleet(); }
    return fleet;
  }

  function isSunk(fleet, s) {
    var ship = fleet.ships[s];
    for (var k = 0; k < ship.length; k++) {
      if (!fleet.shots[ship[k]]) { return false; }
    }
    return true;
  }

  function afloat(fleet) {
    var out = [];
    for (var s = 0; s < SHIPS.length; s++) {
      if (!isSunk(fleet, s)) { out.push(SHIPS[s]); }
    }
    return out;
  }

  function fire(fleet, i) {
    fleet.shots[i] = true;
    if (fleet.shipAt[i] < 0) { return 'missed'; }
    return isSunk(fleet, fleet.shipAt[i]) ? 'sank a ship' : 'hit a ship';
  }

  /* No ship can be next to a sunk one, so shooting there is a waste. */
  function worthTrying(i) {
    var near = around(i);
    var s;
    if (own.shots[i]) { return false; }
    for (var n = 0; n < near.length; n++) {
      s = own.shipAt[near[n]];
      if (s >= 0 && isSunk(own, s)) { return false; }
    }
    return true;
  }

  function sameRow(a, b) {
    return Math.floor(a / SIZE) === Math.floor(b / SIZE);
  }

  function sameCol(a, b) {
    return a % SIZE === b % SIZE;
  }

  /* Follow up a hit along the ship; otherwise shoot at random. It only uses
     what a player would know: its own shots, and which ships have sunk. */
  function computerShot() {
    var hits = [];
    var options = [];
    var i, h, n, near, line;
    for (i = 0; i < COUNT; i++) {
      if (own.shots[i] && own.shipAt[i] >= 0 && !isSunk(own, own.shipAt[i])) {
        hits.push(i);
      }
    }
    if (!hits.length) {
      for (i = 0; i < COUNT; i++) {
        if (worthTrying(i)) { options.push(i); }
      }
      return KG.pick(options);
    }
    for (h = 0; h < hits.length; h++) {
      near = around(hits[h]);
      for (n = 0; n < near.length; n++) {
        if (hits.length === 1) {
          line = sameRow(near[n], hits[0]) || sameCol(near[n], hits[0]);
        } else if (sameRow(hits[0], hits[1])) {
          line = sameRow(near[n], hits[0]);
        } else {
          line = sameCol(near[n], hits[0]);
        }
        if (line && worthTrying(near[n])) { options.push(near[n]); }
      }
    }
    return KG.pick(options);
  }

  function tap(i) {
    var text;
    if (over || enemy.shots[i]) { return; }
    started = true;
    text = 'You ' + fire(enemy, i);
    if (!afloat(enemy).length) {
      over = true;
      text = 'You win! All ships sunk';
    } else {
      text += '. Computer ' + fire(own, computerShot());
      if (!afloat(own).length) {
        over = true;
        text = 'The computer wins this time';
      }
    }
    render(text);
  }

  function paintFleet(nodes, fleet, showShips) {
    for (var i = 0; i < COUNT; i++) {
      var s = fleet.shipAt[i];
      if (s >= 0 && fleet.shots[i]) {
        KG.paint(nodes[i], isSunk(fleet, s) ? 'cell hit' : 'cell', HIT);
      } else if (fleet.shots[i]) {
        KG.paint(nodes[i], 'cell', MISS);
      } else {
        KG.paint(nodes[i], s >= 0 && showShips ? 'cell ship' : 'cell', '');
      }
    }
  }

  function render(text) {
    paintFleet(cells, enemy, over);
    paintFleet(ownCells, own, true);
    KG.byId('left').textContent = afloat(enemy).join(', ') || 'none';
    KG.byId('move').style.visibility = started ? 'hidden' : 'visible';
    KG.status(text);
  }

  function newGame() {
    enemy = makeFleet();
    own = makeFleet();
    started = false;
    over = false;
    render('Tap the big grid to fire');
  }

  KG.onTap(KG.byId('move'), function () {
    if (started) { return; }
    own = makeFleet();
    render('Tap the big grid to fire');
  });
  KG.onTap(KG.byId('new'), newGame);

  newGame();
  KG.onResize(function () { KG.layout(board, cells, SIZE, SIZE); });
}());
