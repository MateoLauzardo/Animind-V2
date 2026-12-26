// The moving background behind every page, in the look of Mateo's intro video: white dust, a thin looping
// line and a few glowing shapes. The shapes move out of the way of the mouse, and a click makes them spin
// and sets off sparks. It is one canvas behind the page, so it never gets a click itself. With reduced
// motion it is drawn once and stands still.
import { wantsLessMovement } from "./motion.js";

const REACH = 200; // pixels around the mouse where a shape is pushed away
const PUSH = 2600;
const PULL_BACK = 5; // how strongly a shape goes back to its own place
const SLOW_DOWN = 2.5;
const MOST_DUST = 110;
const SPARKS = 36;
const SHARPEST = 1.5; // canvas pixels for each pixel, because a very sharp screen would make it slow
const COLOURS = ["--neon-pink", "--neon-yellow", "--neon-green", "--neon-blue", "--neon-red"];

// x and y are parts of the window: 0.5 is the middle. They stay near the sides, away from the text
function makeShapes() {
  return [
    { kind: "plus", x: 0.93, y: 0.24, size: 84, spin: 0.25 },
    { kind: "frame", x: 0.05, y: 0.42, size: 92, spin: -0.08 },
    { kind: "ring", x: 0.955, y: 0.66, size: 60, spin: 0.1 },
    { kind: "plus", x: 0.045, y: 0.85, size: 48, spin: -0.35 },
    { kind: "frame", x: 0.88, y: 0.93, size: 58, spin: 0.12 },
  ].map((shape) => ({ ...shape, angle: shape.x * 6, moveX: 0, moveY: 0, speedX: 0, speedY: 0, extra: 0 }));
}

// Moves one shape a little further in time. mouse is null when there is none
export function moveShape(shape, mouse, width, height, seconds) {
  if (mouse) {
    const awayX = shape.x * width + shape.moveX - mouse.x;
    const awayY = shape.y * height + shape.moveY - mouse.y;
    const distance = Math.hypot(awayX, awayY) || 1;
    if (distance < REACH) {
      const push = PUSH * (1 - distance / REACH) * seconds;
      shape.speedX += (awayX / distance) * push;
      shape.speedY += (awayY / distance) * push;
    }
  }
  const slower = Math.max(0, 1 - SLOW_DOWN * seconds);
  shape.speedX = (shape.speedX - shape.moveX * PULL_BACK * seconds) * slower;
  shape.speedY = (shape.speedY - shape.moveY * PULL_BACK * seconds) * slower;
  shape.moveX += shape.speedX * seconds;
  shape.moveY += shape.speedY * seconds;
  shape.extra *= Math.max(0, 1 - 1.5 * seconds); // the extra turn after a click dies out
  shape.angle += (shape.spin + shape.extra) * seconds;
}

let addSparks = null; // only while the background moves

// Sparks from the edge of a box on the screen, or from one point
export function burst(x, y, width = 0, height = 0) {
  if (addSparks) {
    addSparks(x, y, width, height);
  }
}

// A shape with its glow is drawn once, and only that picture moves
function drawPicture(kind, size, colours) {
  const picture = document.createElement("canvas");
  const side = size * 2;
  picture.width = side * SHARPEST;
  picture.height = side * SHARPEST;
  const pen = picture.getContext("2d");
  pen.scale(SHARPEST, SHARPEST);
  pen.translate(size, size);

  const paint = pen.createLinearGradient(-size / 2, -size / 2, size / 2, size / 2);
  const wanted = kind === "frame" ? [colours[0], colours[0]] : colours;
  wanted.forEach((colour, i) => paint.addColorStop(i / (wanted.length - 1), colour));
  pen.fillStyle = paint;
  pen.strokeStyle = paint;
  pen.shadowColor = kind === "frame" ? colours[0] : colours[3];
  pen.shadowBlur = 24;

  const half = size / 2;
  pen.beginPath();
  if (kind === "plus") {
    const arm = size * 0.11;
    pen.rect(-arm, -half, 2 * arm, size);
    pen.rect(-half, -arm, size, 2 * arm);
    pen.fill();
  } else if (kind === "ring") {
    pen.lineWidth = 3;
    pen.arc(0, 0, half * 0.8, 0, 2 * Math.PI);
    pen.stroke();
  } else {
    pen.lineWidth = 3;
    pen.roundRect(-half, -half * 0.5625, size, size * 0.5625, 4); // 16:9, like a clip
    pen.stroke();
  }
  return picture;
}

export function startBackdrop() {
  const canvas = document.createElement("canvas");
  canvas.className = "backdrop";
  canvas.setAttribute("aria-hidden", "true");
  document.body.prepend(canvas);
  const pen = canvas.getContext("2d");

  const style = getComputedStyle(document.documentElement);
  const colours = COLOURS.map((name) => style.getPropertyValue(name).trim());
  const shapes = makeShapes();
  shapes.forEach((shape, i) => {
    const own = [...colours.slice(i), ...colours.slice(0, i)]; // every shape starts with another colour
    shape.picture = drawPicture(shape.kind, shape.size, own);
  });

  const dust = Array.from({ length: MOST_DUST }, () => {
    const near = Math.random();
    return { x: Math.random(), y: Math.random(), near: near, size: 0.5 + near * near * 2.2,
      speedX: (Math.random() - 0.5) * 0.012, speedY: -0.003 - near * 0.012, blink: Math.random() * 6 };
  });
  const sparks = [];
  const line = { x: 0.5, y: 0.5 }; // the line follows the mouse slowly
  let mouse = null;
  let width = 0;
  let height = 0;

  function fit() {
    const sharp = Math.min(window.devicePixelRatio, SHARPEST);
    width = window.innerWidth;
    height = window.innerHeight;
    canvas.width = width * sharp;
    canvas.height = height * sharp;
    pen.setTransform(sharp, 0, 0, sharp, 0, 0);
  }

  function draw(time) {
    pen.clearRect(0, 0, width, height);

    // the looping line
    const swing = Math.sin(time * 0.3) * 0.08;
    pen.globalAlpha = 0.22;
    pen.strokeStyle = colours.white;
    pen.lineWidth = 1.2;
    pen.beginPath();
    pen.moveTo(-20, height * (0.2 + swing));
    pen.bezierCurveTo(width * 0.5, height * (0.1 - swing), width * (line.x + 0.25), height * (line.y + 0.4),
      width * line.x, height * (line.y + 0.12));
    pen.bezierCurveTo(width * (line.x - 0.25), height * (line.y - 0.2), width * 0.7, height * (0.4 + swing),
      width + 20, height * (0.8 - swing));
    pen.stroke();

    // near dust moves more than far dust when the page scrolls
    pen.fillStyle = colours.white;
    const count = Math.min(MOST_DUST, Math.round((width * height) / 11000));
    for (const speck of dust.slice(0, count)) {
      const y = speck.y * height - window.scrollY * speck.near * 0.25;
      pen.globalAlpha = (0.25 + 0.55 * speck.near) * (0.75 + 0.25 * Math.sin(time * 1.5 + speck.blink));
      pen.beginPath();
      pen.arc(speck.x * width, ((y % height) + height) % height, speck.size, 0, 2 * Math.PI);
      pen.fill();
    }

    const small = Math.min(1, Math.max(0.55, width / 1440)); // smaller shapes on a phone
    for (const shape of shapes) {
      pen.save();
      pen.globalAlpha = 0.75;
      pen.translate(shape.x * width + shape.moveX, shape.y * height + shape.moveY);
      pen.rotate(shape.angle);
      pen.drawImage(shape.picture, -shape.size * small, -shape.size * small,
        2 * shape.size * small, 2 * shape.size * small);
      pen.restore();
    }

    for (const spark of sparks) {
      pen.globalAlpha = spark.left;
      pen.fillStyle = spark.colour;
      pen.beginPath();
      pen.arc(spark.x, spark.y, spark.size, 0, 2 * Math.PI);
      pen.fill();
    }
  }

  colours.white = style.getPropertyValue("--text").trim();
  fit();
  if (wantsLessMovement()) {
    draw(0);
    window.addEventListener("resize", () => { fit(); draw(0); });
    return;
  }

  addSparks = (x, y, boxWidth, boxHeight) => {
    for (let i = 0; i < SPARKS; i++) {
      const angle = Math.random() * 2 * Math.PI;
      const speed = 80 + Math.random() * 320;
      sparks.push({
        x: x + boxWidth * (0.5 + Math.cos(angle) / 2), y: y + boxHeight * (0.5 + Math.sin(angle) / 2),
        speedX: Math.cos(angle) * speed, speedY: Math.sin(angle) * speed,
        size: 1 + Math.random() * 2, left: 1, colour: colours[i % colours.length],
      });
    }
  };

  window.addEventListener("resize", fit);
  window.addEventListener("pointermove", (event) => {
    mouse = event.pointerType === "touch" ? null : { x: event.clientX, y: event.clientY };
  });
  document.documentElement.addEventListener("pointerleave", () => { mouse = null; });
  window.addEventListener("click", (event) => {
    // only on the empty background. A click on a card, a button or a text is for that
    if (event.target === document.documentElement || event.target === document.body
      || event.target.classList.contains("page")) {
      burst(event.clientX, event.clientY);
      for (const shape of shapes) {
        const distance = Math.hypot(shape.x * width + shape.moveX - event.clientX,
          shape.y * height + shape.moveY - event.clientY);
        shape.extra = distance < 2 * REACH ? 12 : shape.extra;
      }
    }
  });

  let last = null;
  function frame(now) {
    const seconds = last === null ? 0 : Math.min(0.05, (now - last) / 1000); // no jump after another tab
    last = now;
    for (const shape of shapes) {
      moveShape(shape, mouse, width, height, seconds);
    }
    for (const speck of dust) {
      speck.x = (speck.x + speck.speedX * seconds + 1) % 1;
      speck.y = (speck.y + speck.speedY * seconds + 1) % 1;
    }
    for (const spark of sparks) {
      spark.x += spark.speedX * seconds;
      spark.y += spark.speedY * seconds;
      spark.left -= seconds * 1.1;
    }
    sparks.splice(0, sparks.length, ...sparks.filter((spark) => spark.left > 0));
    const goal = mouse ? { x: mouse.x / width, y: mouse.y / height } : { x: 0.5, y: 0.5 };
    line.x += (goal.x - line.x) * seconds;
    line.y += (goal.y - line.y) * seconds;
    draw(now / 1000);
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
}
