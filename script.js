/************************************************************
 * 
 * This is a basic HTML-in-Canvas test, i wanted to test the API
 * so i wrote this code based (copied, basically xD) from HTML-in-Canvas.dev website,
 * the test is: https://html-in-canvas.dev/demos/hello-world/ by En Dash Consulting. Check them out,
 * they have very cool demos, like this one !!! :).
 * 
 * So basically i wrote this code very quickly, because i only wanted to do a
 * very quick test of the API, that i think it is very interesting and cool!
 * a very interesting addition to the web development and environment...
 * 
 * On this demo basically, you can play with the hero text content element and its rotating copies, 
 * that will follow the user's mouse in the canvas space.
 * It is possible to change the text content by changing it in the input in the control bar div.
 * also, its possible to change the label copies amount, and also the speed of the copies rotation
 * by changing it in the input range in the control bar div on the bottom.
 * 
 * And also, i think for now, only works on Chrome.
 * 
 * Anyways, check this code and also check HTML-in-Canvas.dev (https://html-in-canvas.dev) and the 
 * official Google documentation (https://developer.chrome.com/docs/web-platform/html-in-canvas)
 * for more info.
 * 
 * Thanks, and Happy New Year !! :)
 * 
 *************************************/

const canvas = document.getElementById("canvas");
const ctx = canvas.getContext("2d");
const content = document.getElementById("content");
const drawElementInto = ctx.drawElementImage?.bind(ctx) ?? ctx.drawElement?.bind(ctx);

const textInput = document.getElementById("text-input");
const copiesInput = document.getElementById("copies-input");
const speedInput = document.getElementById("speed-input");
const copyCountEl = document.getElementById("copy-count");

// Animation state
let copies = 12;
let speed = 1;
let mouseX = 0.5;
let mouseY = 0.5;
let targetX = 0.5;
let targetY = 0.5;
let phase = 0;
let lastFrame = performance.now();

// Inputs
textInput.addEventListener("input", () => {
    content.textContent = textInput.value || " ";
    canvas.requestPaint?.();
});

copiesInput.addEventListener("input", () => {
    copies = Number(copiesInput.value);
    copyCountEl.textContent = String(copies);
    canvas.requestPaint?.();
});

speedInput.addEventListener("input", () => {
    const s = 100;
    speed = Number(speedInput.value) / s;
});

// Content
const hello = "Hello World!";
content.innerHTML = hello;
textInput.value = hello;

// Point parallax - the ring tilts towards cursor.
// Listeing on window means parallax tracks even when the pointer
// is over chrome outside the stage (body)...
window.addEventListener("pointermove", (e) => {
    const rect = document.body.getBoundingClientRect();
    targetX = (e.clientX - rect.left) / rect.width;
    targetY = (e.clientY - rect.top) / rect.height;
});

// Paint callback
// Draws the same DOM element many times in a rotating ring.
// The hero copy at the center is the canonical painting whose
// returned DOMMatrix is applied back to the source element so 
// that DOM hit testing and text selection line up with pixels
canvas.onpaint = () => {
    // Chrome's <canvas layoutsubtree> uses the canvas's bitmap
    // dimensions as the layout viewport for children, so size
    // the bitmap 1:1 with CSS pixels -- see project_layoutsubtree_bitmap_layout memory.
    const cssW = canvas.width;
    const cssH = canvas.height;

    // chase the cursor target
    mouseX += (targetX-mouseX);
    mouseY += (targetY-mouseY);

    ctx.reset();

    // Soft motion-trail wash. FIlling with translucent black 
    // each frame produces ghostly trails behind moving copies.
    ctx.fillStyle = "rgba(7, 7, 13, 0.22)";
    ctx.fillRect(0, 0, cssW, cssH);

    // Measure the source element so painting center on its origin
    const rect = content.getBoundingClientRect();
    const halfW = rect.width / 2;
    const halfH = rect.height / 2;

    const cx = cssW / 2;
    const cy = cssH / 2;
    // Tilt the ring center toward the pointer for parallax
    const o1 = 0.5;
    const o2 = 0.18;
    const offsetX = (mouseX-o1) * cssW*o2;
    const offsetY = (mouseY-o2) * cssH*o2;

    // Ring radius scales with stage size
    const r = 0.32;
    const radius = Math.min(cssW, cssH) * r;

    // Decorate ring copies -- no DOM sync, pure painting
    for(let i = 0; i < copies; i++) {
        const t = i / copies;
        const angle = phase + t * Math.PI * 2;

        const p = 0.55;
        const px = cx + offsetX + Math.cos(angle) * radius;
        const py = cy + offsetY + Math.sin(angle) * radius * p;

        const depth = (Math.sin(angle)+1) / 2; // 0..1, 1 = front
        const d1 = 0.35;
        const d2 = 0.65;
        const scale = d1 * depth * d2;

        ctx.save();
        ctx.translate(px, py);
        ctx.rotate(angle + Math.PI/2);
        ctx.scale(scale, scale);
        const a1 = 0.25;
        const a2 = 0.75;
        ctx.globalAlpha = a1 + depth * a2;
        drawElementInto(content, -halfW, -halfH);
        ctx.restore();
    }

    // Hero copy at the center -- draw last of it's on top, and the
    // returned transform is synced back to the DOM element so that
    // selection / focus / hit testing line up with the pixels.
    ctx.save();
    const t = 0.4;  ctx.translate(cx+offsetX*t, cy+offsetY*t);
    const sc = 1.2; ctx.scale(sc, sc);
    ctx.globalAlpha = 1;
    const heroTransform = drawElementInto(content, -halfW, -halfH);
    ctx.restore();

    if(heroTransform) content.style.transform = heroTransform.toString();
};

// Drive continuous animation
// Using requestPaint() so the browser's paint pipeline runs each
// frame and generates the cached paint records drawElementImage depends on.
function loop(now) {
    const f = 1000;
    const p = 0.6;
    const dt = (now - lastFrame) / f;
    lastFrame = now;
    phase += dt * speed * p;
    canvas.requestPaint?.();
    requestAnimationFrame(loop);
}
requestAnimationFrame((t) => {
    lastFrame = t;
    loop(t);
});

// ResizeObserver: keep the bitmap sized 1:1 with CSS pixels.
// Not using scale with devicePixelRatio because Chrome's
// layoutsubtree uses canvas.width as the layout viewport for children.
new ResizeObserver(([entry]) => {
    const { width, height } = entry.contentRect;
    canvas.width = Math.round(width);
    canvas.height = Math.round(height);
    canvas.requestPaint?.();
}).observe(canvas);