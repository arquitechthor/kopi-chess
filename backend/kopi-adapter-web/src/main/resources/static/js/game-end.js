/**
 * The little show over the board when a game against a bot ends while it
 * is on screen: confetti and a trophy for a win, two kings meeting for a
 * draw, the person's king toppling over for a loss.
 *
 * board.js calls it once, when #board-state goes from "in progress" to
 * "finished" after a move; never when a finished game is opened again,
 * nor after resigning (that reloads the page). The result (win, draw,
 * loss) and its sentence come from the server; this only draws.
 *
 * Decoration only: the status line above the move list already says how
 * the game ended (aria-live), so the overlay is hidden from screen readers.
 * A click, a key or a few seconds take it away. With "reduce motion" on,
 * nothing moves: the sentence and its symbol just appear and fade.
 */

const CONFETTI = 90;
const COLOURS = ['#22d3ee', '#67e8f9', '#a855f7', '#c084fc', '#fb7185', '#facc15', '#f1f5f9'];
const STAYS_MS = { win: 6500, draw: 5000, loss: 5000 };

const still = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;

/** The confetti: pieces of paper with their own colour, drift, turn and delay. */
function confetti() {
  const layer = document.createElement('div');
  layer.className = 'game-end-confetti';
  for (let i = 0; i < CONFETTI; i++) {
    const piece = document.createElement('span');
    piece.style.setProperty('--x', `${Math.random() * 100}%`);
    piece.style.setProperty('--drift', `${(Math.random() - 0.5) * 160}px`);
    piece.style.setProperty('--turn', `${(Math.random() < 0.5 ? -1 : 1) * (360 + Math.random() * 720)}deg`);
    piece.style.setProperty('--delay', `${Math.random() * 0.9}s`);
    piece.style.setProperty('--fall', `${2.2 + Math.random() * 1.6}s`);
    piece.style.setProperty('--c', COLOURS[i % COLOURS.length]);
    if (i % 3 === 0) piece.classList.add('round');
    layer.append(piece);
  }
  return layer;
}

/** The symbol in the middle of the card, for each result. */
function symbol(result, side) {
  const figure = document.createElement('div');
  figure.className = 'game-end-figure';
  const king = side === 'black' ? '♚' : '♔';
  if (result === 'win') {
    figure.textContent = '🏆';
  } else if (result === 'draw') {
    figure.innerHTML = '<span class="king king-white">♔</span><span class="half">½</span><span class="king king-black">♚</span>';
  } else {
    figure.innerHTML = `<span class="king king-falling">${king}</span>`;
  }
  return figure;
}

/**
 * Plays the ending `result` ("win", "draw" or "loss") over `board`;
 * `side` is the person's colour ("white" or "black"), for the king that
 * falls. The sentence is read from the board's data-end-* attributes.
 */
export function playGameEnd(board, result, side) {
  const sentence = board.dataset[`end${result.charAt(0).toUpperCase()}${result.slice(1)}`];
  if (!sentence || !['win', 'draw', 'loss'].includes(result)) return;
  board.parentElement.querySelector('.game-end')?.remove();

  const overlay = document.createElement('div');
  overlay.className = `game-end game-end-${result}${still() ? ' is-still' : ''}`;
  overlay.setAttribute('aria-hidden', 'true');
  // Over the board exactly, wherever it is inside its column.
  Object.assign(overlay.style, {
    top: `${board.offsetTop}px`,
    left: `${board.offsetLeft}px`,
    width: `${board.offsetWidth}px`,
    height: `${board.offsetHeight}px`,
  });

  const card = document.createElement('div');
  card.className = 'game-end-card';
  const text = document.createElement('p');
  text.className = 'game-end-text';
  text.textContent = sentence;
  card.append(symbol(result, side), text);
  if (result === 'win' && !still()) overlay.append(confetti());
  overlay.append(card);
  board.parentElement.append(overlay);
  board.classList.add(`board-end-${result}`);

  let gone = false;
  const close = () => {
    if (gone) return;
    gone = true;
    document.removeEventListener('keydown', close);
    overlay.classList.add('is-leaving');
    board.classList.remove(`board-end-${result}`);
    setTimeout(() => overlay.remove(), 400);
  };
  overlay.addEventListener('click', close);
  document.addEventListener('keydown', close);
  setTimeout(close, STAYS_MS[result]);
}
