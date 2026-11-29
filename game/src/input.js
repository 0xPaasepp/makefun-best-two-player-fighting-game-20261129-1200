// Two-player keyboard input. Player 1 plays on WASD + F/G/H, player 2 on
// the arrow keys + comma / period / slash, so both hands fit on one keyboard
// with no overlap. Every key is read as held / just-pressed, and the game
// polls this once per frame — inputs come out the frame you mean them.

// Player 1: A/D walk, W jump, S block, F jab, G heavy, H special.
// Player 2: Left/Right walk, Up jump, Down block, Comma jab, Period heavy,
// Slash special. Enter starts the match; R restarts after it ends.
const P1_KEYS = {
  left: 'KeyA',
  right: 'KeyD',
  jump: 'KeyW',
  block: 'KeyS',
  jab: 'KeyF',
  heavy: 'KeyG',
  special: 'KeyH',
};

const P2_KEYS = {
  left: 'ArrowLeft',
  right: 'ArrowRight',
  jump: 'ArrowUp',
  block: 'ArrowDown',
  jab: 'Comma',
  heavy: 'Period',
  special: 'Slash',
};

function emptyPad() {
  return {
    left: false,
    right: false,
    jump: false,
    block: false,
    jab: false,
    heavy: false,
    special: false,
  };
}

class Keyboard {
  constructor() {
    this.down = new Set();
    this.pressed = new Set();
    this.p1 = emptyPad();
    this.p2 = emptyPad();
    this.startPressed = false;
    this.restartPressed = false;
    this.anyPressed = false;
  }

  attach(target) {
    target.addEventListener('keydown', (e) => {
      // Arrows and space scroll the page; the game owns them.
      if (e.code.startsWith('Arrow') || e.code === 'Space') e.preventDefault();
      if (!e.repeat) {
        this.down.add(e.code);
        this.pressed.add(e.code);
        this.anyPressed = true;
      }
    });
    target.addEventListener('keyup', (e) => {
      this.down.delete(e.code);
    });
    target.addEventListener('blur', () => {
      this.down.clear();
    });
  }

  // Copy the raw key sets into the two pads, once per frame, then forget
  // which keys were just pressed so a tap never fires twice. A key counts
  // as held when it is down OR was pressed since the last poll: a tap whose
  // keyup already arrived still reaches the fighter for exactly one frame,
  // so a fast press is never dropped between polls.
  poll() {
    const read = (map) => {
      const pad = emptyPad();
      for (const action of Object.keys(map)) {
        pad[action] = this.down.has(map[action]) || this.pressed.has(map[action]);
      }
      return pad;
    };
    const wasPressed = (code) => this.pressed.has(code);
    this.p1 = read(P1_KEYS);
    this.p2 = read(P2_KEYS);
    // Edge-triggered actions live on the pads as held state; the fighter
    // reads them with its own edge detection, so poll only clears here.
    this.startPressed = wasPressed('Enter') || wasPressed('Space');
    this.restartPressed = wasPressed('KeyR');
    this.pressed.clear();
  }
}

export const keyboard = new Keyboard();
export { P1_KEYS, P2_KEYS };
