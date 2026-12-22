/* Shared helpers. ES5 only, so that old e-reader browsers can run it. */
var KG = (function () {
  'use strict';

  var PREFIX = 'kindleGames.';
  var MAX_BOARD = 700;

  function byId(id) {
    return document.getElementById(id);
  }

  function onTap(node, fn) {
    node.addEventListener('click', fn, false);
  }

  /* Storage can be missing or full; games must still work without it. */
  function load(key) {
    try {
      return JSON.parse(window.localStorage.getItem(PREFIX + key));
    } catch (e) {
      return null;
    }
  }

  function save(key, value) {
    try {
      window.localStorage.setItem(PREFIX + key, JSON.stringify(value));
    } catch (e) { /* progress is simply not saved */ }
  }

  function status(text) {
    var node = byId('status');
    if (node.textContent !== text) { node.textContent = text; }
  }

  function randomInt(n) {
    return Math.floor(Math.random() * n);
  }

  function pick(list) {
    return list[randomInt(list.length)];
  }

  function shuffle(list) {
    var i, j, t;
    for (i = list.length - 1; i > 0; i--) {
      j = randomInt(i + 1);
      t = list[i];
      list[i] = list[j];
      list[j] = t;
    }
    return list;
  }

  function svg(inner) {
    return '<svg viewBox="0 0 100 100">' + inner + '</svg>';
  }

  /* Touch the page only when something changed, to limit e-ink refreshes. */
  function paint(node, className, html) {
    html = String(html);
    if (node.kgClass !== className) {
      node.kgClass = className;
      node.className = className;
    }
    if (node.kgHtml !== html) {
      node.kgHtml = html;
      node.innerHTML = html;
    }
  }

  /* Fill the board with cells and call onCell(index) when one is tapped. */
  function makeCells(board, count, onCell) {
    var cells = [];
    function add(i) {
      var cell = document.createElement('div');
      paint(cell, 'cell', '');
      onTap(cell, function () { onCell(i); });
      board.appendChild(cell);
      cells.push(cell);
    }
    board.innerHTML = '';
    for (var i = 0; i < count; i++) { add(i); }
    return cells;
  }

  /* Largest whole-pixel cell that fits next to everything else on screen. */
  function cellSize(board, cols, rows) {
    var other, width, height;
    board.style.display = 'none';
    other = byId('page').offsetHeight;
    board.style.display = '';
    width = Math.min(document.documentElement.clientWidth - 24, MAX_BOARD);
    height = Math.min(window.innerHeight - other - 24, MAX_BOARD);
    return Math.max(28, Math.floor(Math.min(width / cols, height / rows)));
  }

  function layout(board, cells, cols, rows) {
    var size = cellSize(board, cols, rows);
    board.style.width = size * cols + 'px';
    board.style.height = size * rows + 'px';
    board.style.fontSize = Math.floor(size * 0.55) + 'px';
    for (var i = 0; i < cells.length; i++) {
      cells[i].style.width = size + 'px';
      cells[i].style.height = size + 'px';
    }
  }

  /* Run now, and again whenever the screen size changes. */
  function onResize(fn) {
    fn();
    window.addEventListener('resize', fn, false);
  }

  return {
    byId: byId,
    onTap: onTap,
    load: load,
    save: save,
    status: status,
    randomInt: randomInt,
    pick: pick,
    shuffle: shuffle,
    svg: svg,
    paint: paint,
    makeCells: makeCells,
    cellSize: cellSize,
    layout: layout,
    onResize: onResize
  };
}());
