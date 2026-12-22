# kindleGames

Simple games for the Kindle's built-in web browser. Plain HTML, CSS and
JavaScript, with no build step, made for slow black and white e-ink screens.

**Play:** https://mk123.github.io/kindleGames/ (once GitHub Pages is enabled)

## Games

- 2048
- Sudoku
- Minesweeper
- Tic-tac-toe
- Connect Four
- Dots and Boxes
- Memory Match
- Battleship
- Word Guess
- Math Target

Tap the i button next to a game on the menu to see how to play it.

2048 and Sudoku save the game in progress, and 2048 and Memory Match save the
best score. Clearing the browser's data erases these.

## Publish

On GitHub: Settings > Pages > Deploy from a branch > `main`, `/ (root)`.

## Play on the Kindle

Open the menu (three dots) > Web Browser, enter the address above and bookmark
it. JavaScript must be turned on in the browser's settings.

## Try it on a computer

    python3 -m http.server 8000

Then open http://localhost:8000.

## Add a game

Copy a page in `games/`, add its script to `js/`, and link it from
`index.html`. Describe how to play it in `info/`. `js/common.js` has the shared
helpers. Keep the code to ES5, and avoid animation and timers.

After changing `css/style.css`, raise the number in `style.css?v=2` on every
page, so that the Kindle does not keep using its old copy.
