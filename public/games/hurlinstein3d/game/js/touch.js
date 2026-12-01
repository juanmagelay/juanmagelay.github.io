// D-67 / TDD 2.2 and 6.5: phones and tablets. A touch screen always shows the
// game in landscape and gets on-screen controls: the stick on the left, fire
// and reload on the right. A desktop keeps its view and shows none of them.

// D-67a: a touch screen is one whose main pointer is a finger. main.js reads it
// on every resize and when the answer changes, so Chrome's device toolbar or a
// tablet that gets a trackpad switch the mode without a reload.
const touchScreenQuery = "(pointer: coarse)";

function isTouchScreen(view) {
  return typeof view.matchMedia === "function" && view.matchMedia(touchScreenQuery).matches;
}

// D-67a: a touch screen held upright turns the game frame 90 degrees, so the
// game is always landscape and never asks to turn the device. A desktop window
// keeps its 4:3 frame with bands, as before.
function shouldRotateFrame(touchScreen, windowWidth, windowHeight) {
  return touchScreen && windowHeight > windowWidth;
}

// The window as the game sees it. With the frame turned, the window height is
// the width of the game and the window width its height.
function getViewLayout(view) {
  const touch = isTouchScreen(view);
  const rotated = shouldRotateFrame(touch, view.innerWidth, view.innerHeight);
  return {
    touch,
    rotated,
    width: rotated ? view.innerHeight : view.innerWidth,
    height: rotated ? view.innerWidth : view.innerHeight,
  };
}

// D-67a: CSS rotate(90deg) turns the frame clockwise, so its right (+x) points
// down the window and its down (+y) points to the left. The inverse rotation
// takes an offset in the window, measured from the frame center, to (dy, -dx)
// inside the turned frame.
function toFrameOffset(dx, dy, rotated) {
  return rotated ? { x: dy, y: -dx } : { x: dx, y: dy };
}

// D-67a: Start game on a touch screen asks for full screen and, where the
// browser allows it (Chrome on Android), locks the landscape orientation. A
// browser that refuses (Safari on iPhone, an iframe without permission) keeps
// the turned frame. Called from a button click, since both need a user gesture.
function requestLandscapeFullscreen(page) {
  const root = page.documentElement;
  if (page.fullscreenElement || typeof root.requestFullscreen !== "function") {
    return;
  }
  root.requestFullscreen({ navigationUI: "hide" })
    .then(() => lockLandscape(page.defaultView.screen))
    .catch(() => {});
}

function lockLandscape(screen) {
  if (screen && screen.orientation && typeof screen.orientation.lock === "function") {
    return screen.orientation.lock("landscape");
  }
  return undefined;
}

// D-67b / TDD 2.2: pushed up the stick walks forward, down backward, and to the
// sides it turns, like the arrows. A small dead zone in the middle keeps a
// resting thumb from drifting.
const touchStickDeadZone = 0.15;
// D-67b: touches that start on the left half of the view move the stick; the
// rest of the view, outside the buttons, is the swipe that turns and looks
const touchStickZoneShare = 0.5;
// D-67b: a swipe turns and looks like the mouse, with the same sensitivity,
// times this factor: a thumb travels fewer pixels than a mouse for the same turn
const touchLookScale = 1.5;

// The knob offset, kept inside the base: past the rim it stays on the rim
function getKnobOffset(offsetX, offsetY, radius) {
  const length = Math.hypot(offsetX, offsetY);
  if (length <= radius) {
    return { x: offsetX, y: offsetY };
  }
  return { x: offsetX / length * radius, y: offsetY / length * radius };
}

// From -1 to 1: inside the dead zone 0, and the rest stretched back to 1
function applyDeadZone(value) {
  const size = Math.abs(value);
  if (size <= touchStickDeadZone) {
    return 0;
  }
  return Math.sign(value) * (size - touchStickDeadZone) / (1 - touchStickDeadZone);
}

// The two axes updatePlayer reads: forward is up (y grows down in the frame)
// and turn is to the right, each from -1 to 1
function getStickAxes(offsetX, offsetY, radius) {
  const knob = getKnobOffset(offsetX, offsetY, radius);
  return {
    forward: applyDeadZone(-knob.y / radius),
    turn: applyDeadZone(knob.x / radius),
  };
}

// D-67b / TDD 6.4: the controls are HTML inside #game-frame, so they turn and
// scale with it, and their listeners are registered once. The stick writes
// its axes, which updatePlayer reads every frame; the buttons press the same
// fire and reload inputs as Space and R; a swipe adds to the same movement as
// the mouse. Every touch on the layer cancels its default action, so the
// browser neither scrolls, zooms nor sends the mouse events of a tap (which
// would fire twice).
function createTouchControls(page, gameFrame, fireInput, reloadInput, mouseTurnInput) {
  const layer = page.getElementById("touch-controls");
  const stick = page.getElementById("touch-stick");
  const knob = page.getElementById("touch-stick-knob");
  const axes = { forward: 0, turn: 0 };
  const buttonTouches = new Map();
  let stickTouch = null;
  let lookTouch = null;
  let shown = !layer.hidden;

  // A touch in frame pixels, from the top-left corner of the frame, turned or not.
  // offsetWidth and offsetHeight are the frame size before the CSS rotation.
  function getFramePoint(touch) {
    const rect = gameFrame.getBoundingClientRect();
    const offset = toFrameOffset(
      touch.clientX - (rect.left + rect.width / 2),
      touch.clientY - (rect.top + rect.height / 2),
      page.body.dataset.rotated === "true",
    );
    return { x: offset.x + gameFrame.offsetWidth / 2, y: offset.y + gameFrame.offsetHeight / 2 };
  }

  // The base jumps under the thumb, so the stick starts centered wherever it lands
  function startStick(touch, point) {
    const radius = stick.offsetWidth / 2;
    stickTouch = { id: touch.identifier, centerX: point.x, centerY: point.y, radius };
    stick.style.left = `${point.x - radius}px`;
    stick.style.top = `${point.y - radius}px`;
    stick.style.bottom = "auto";
    stick.classList.add("active");
  }

  function moveStick(point) {
    const offsetX = point.x - stickTouch.centerX;
    const offsetY = point.y - stickTouch.centerY;
    const knobOffset = getKnobOffset(offsetX, offsetY, stickTouch.radius);
    knob.style.transform = `translate(calc(-50% + ${knobOffset.x}px), calc(-50% + ${knobOffset.y}px))`;
    const stickAxes = getStickAxes(offsetX, offsetY, stickTouch.radius);
    axes.forward = stickAxes.forward;
    axes.turn = stickAxes.turn;
  }

  function releaseStick() {
    stickTouch = null;
    axes.forward = 0;
    axes.turn = 0;
    stick.style.left = "";
    stick.style.top = "";
    stick.style.bottom = "";
    knob.style.transform = "";
    stick.classList.remove("active");
  }

  function pressButton(touch, button) {
    buttonTouches.set(touch.identifier, button);
    button.classList.add("pressed");
    if (button.dataset.touchAction === "fire") {
      fireInput.press();
    } else {
      reloadInput.press();
    }
  }

  function startTouch(touch) {
    const target = touch.target;
    const button = target && typeof target.closest === "function"
      ? target.closest("[data-touch-action]")
      : null;
    if (button !== null) {
      pressButton(touch, button);
      return;
    }
    const point = getFramePoint(touch);
    if (stickTouch === null && point.x < gameFrame.offsetWidth * touchStickZoneShare) {
      startStick(touch, point);
      moveStick(point);
    } else if (lookTouch === null) {
      lookTouch = { id: touch.identifier, x: point.x, y: point.y };
    }
  }

  function moveTouch(touch) {
    if (stickTouch !== null && touch.identifier === stickTouch.id) {
      moveStick(getFramePoint(touch));
    } else if (lookTouch !== null && touch.identifier === lookTouch.id) {
      const point = getFramePoint(touch);
      mouseTurnInput.addMovement(
        (point.x - lookTouch.x) * touchLookScale,
        (point.y - lookTouch.y) * touchLookScale,
      );
      lookTouch.x = point.x;
      lookTouch.y = point.y;
    }
  }

  function endTouch(touch) {
    if (stickTouch !== null && touch.identifier === stickTouch.id) {
      releaseStick();
    } else if (lookTouch !== null && touch.identifier === lookTouch.id) {
      lookTouch = null;
    }
    const button = buttonTouches.get(touch.identifier);
    if (button !== undefined) {
      buttonTouches.delete(touch.identifier);
      button.classList.remove("pressed");
    }
  }

  function releaseAll() {
    releaseStick();
    lookTouch = null;
    for (const button of buttonTouches.values()) {
      button.classList.remove("pressed");
    }
    buttonTouches.clear();
  }

  function forEachChangedTouch(handler) {
    return (event) => {
      event.preventDefault();
      for (const touch of Array.from(event.changedTouches)) {
        handler(touch);
      }
    };
  }

  // passive: false, so preventDefault is allowed to stop the scroll and the zoom
  const options = { passive: false };
  layer.addEventListener("touchstart", forEachChangedTouch(startTouch), options);
  layer.addEventListener("touchmove", forEachChangedTouch(moveTouch), options);
  layer.addEventListener("touchend", forEachChangedTouch(endTouch), options);
  layer.addEventListener("touchcancel", forEachChangedTouch(endTouch), options);

  return {
    axes,
    // Called every frame (TDD 6.4); the element is written only when the answer
    // changes. Hiding the controls lets go of every touch, so a game that ends
    // with the stick pushed does not start the next one walking.
    update(show) {
      if (show !== shown) {
        shown = show;
        layer.hidden = !show;
        if (!show) {
          releaseAll();
        }
      }
    },
  };
}
