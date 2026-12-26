// @ts-check
// Film-grain texture over the page: random grey noise on a half-resolution canvas, redrawn every 4th frame.

export function initGrainOverlay() {
  const canvas = /** @type {HTMLCanvasElement | null} */ (document.getElementById('grain-overlay'));
  if (!canvas) return;

  const ctx = /** @type {CanvasRenderingContext2D} */ (canvas.getContext('2d'));
  let frame = 0;

  const render = () => {
    if (frame++ % 4 !== 0) {
      requestAnimationFrame(render);
      return;
    }

    // Window can be 0×0 (hidden tab/pane); createImageData throws on zero size.
    const width = Math.floor(window.innerWidth / 2);
    const height = Math.floor(window.innerHeight / 2);
    if (width < 1 || height < 1) {
      requestAnimationFrame(render);
      return;
    }
    if (canvas.width !== width || canvas.height !== height) {
      canvas.width = width;
      canvas.height = height;
    }

    const imageData = ctx.createImageData(canvas.width, canvas.height);
    const data = imageData.data;

    for (let i = 0; i < data.length; i += 4) {
      const val = Math.random() * 255;
      data[i] = val;
      data[i + 1] = val;
      data[i + 2] = val;
      data[i + 3] = 20; // Very subtle
    }

    ctx.putImageData(imageData, 0, 0);
    requestAnimationFrame(render);
  };

  render();
}
