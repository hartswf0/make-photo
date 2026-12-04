// Render one still per selection. The shared theater shader never runs in the index's rain loop.
const cache = new Map();
let gpuPromise;

function script(src) {
  return new Promise((resolve, reject) => {
    const tag = document.createElement('script');
    tag.src = src;
    tag.onload = resolve;
    tag.onerror = reject;
    document.head.append(tag);
  });
}

async function makeGPU() {
  const canvas = document.createElement('canvas');
  const options = { antialias: false, preserveDrawingBuffer: true, powerPreference: 'low-power' };
  const context = canvas.getContext('webgl2', options) || canvas.getContext('webgl', options);
  if (!context) return null;
  await Promise.all([script('./field-plates/three.js'), script('./study/look-audition-mv.js')]);
  const T = window.THREE;
  const renderer = new T.WebGLRenderer({ ...options, canvas, context });
  renderer.setPixelRatio(1);
  renderer.toneMapping = T.NoToneMapping;
  const rack = window.LookAuditionMV.createPostProcessor(T, renderer);
  const scene = new T.Scene();
  const camera = new T.OrthographicCamera(-1, 1, 1, -1, .1, 10);
  camera.position.z = 2;
  // Our still already contains display RGB, which is the input expected by the theater's print pass.
  const material = new T.ShaderMaterial({
    uniforms: { tPrint: { value: null } },
    vertexShader: 'varying vec2 plateUV; void main(){ plateUV=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0); }',
    fragmentShader: 'varying vec2 plateUV; uniform sampler2D tPrint; void main(){ gl_FragColor=texture2D(tPrint,plateUV); }',
    toneMapped: false
  });
  scene.add(new T.Mesh(new T.PlaneGeometry(2, 2), material));
  return (image, look, width, height) => {
    if (renderer.getContext().isContextLost()) throw Error('Lost print context');
    renderer.setSize(width, height, false);
    const texture = new T.Texture(image);
    if ('colorSpace' in texture) texture.colorSpace = T.NoColorSpace;
    else texture.encoding = T.LinearEncoding;
    texture.generateMipmaps = false;
    texture.minFilter = T.LinearFilter;
    texture.needsUpdate = true;
    material.uniforms.tPrint.value = texture;
    try {
      rack.setLook(look);
      rack.render(scene, camera, 0, 0);
      if (rack.checkGlError()) throw Error('Print render unavailable');
      return renderer.domElement;
    } finally {
      material.uniforms.tPrint.value = null;
      texture.dispose();
    }
  };
}

const palettes = {
  silver: [[13,17,24],[67,68,69],[130,128,124],[196,191,183],[250,245,233]],
  cyanotype: [[7,19,48],[21,51,102],[49,102,155],[133,178,199],[237,237,215]],
  risograph: [[37,31,63],[95,72,129],[176,110,100],[232,176,119],[255,237,196]],
  cave: [[22,15,52],[89,40,111],[197,61,76],[250,155,58],[255,239,174]]
};

// Source-based ink palettes also work on devices without a renderable WebGL target.
function makePaperPrint(image, look, width, height) {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d', { willReadFrequently: true });
  ctx.drawImage(image, 0, 0, width, height);
  const pixels = ctx.getImageData(0, 0, width, height);
  const inks = palettes[look] || palettes.silver;
  const table = Array.from({ length: 256 }, (_, value) => {
    const v = value / 255 * 4;
    const stop = Math.min(3, Math.floor(v));
    return inks[stop].map((a, i) => a + (inks[stop + 1][i] - a) * (v - stop));
  });
  const data = pixels.data;
  for (let i = 0; i < data.length; i += 4) {
    const r = data[i], g = data[i + 1], b = data[i + 2];
    const tone = Math.round(.2126 * r + .7152 * g + .0722 * b);
    const ink = table[tone];
    const cyan = look === 'jerikan' ? Math.min(1, Math.max(0, (.48 * g + .52 * b - r - 12) / 55)) : 0;
    data[i] = ink[0] * (1 - cyan) + r * cyan;
    data[i + 1] = ink[1] * (1 - cyan) + g * cyan;
    data[i + 2] = ink[2] * (1 - cyan) + b * cyan;
  }
  ctx.putImageData(pixels, 0, 0);
  return canvas;
}

async function render(image, look) {
  const scale = Math.min(1, 1280 / image.naturalWidth, 800 / image.naturalHeight);
  const width = Math.max(1, Math.round(image.naturalWidth * scale));
  const height = Math.max(1, Math.round(image.naturalHeight * scale));
  gpuPromise ||= makeGPU().catch(() => null);
  const gpu = await gpuPromise;
  let canvas;
  if (gpu) {
    try { canvas = gpu(image, look, width, height); } catch { /* Use the paper print below. */ }
  }
  const renderer = canvas ? 'audition' : 'paper';
  canvas ||= makePaperPrint(image, look, width, height);
  const blob = await new Promise(resolve => canvas.toBlob(resolve, 'image/jpeg', .94));
  if (!blob) throw Error('Unable to expose print');
  return { blob, renderer };
}

export function printPlate(image, look) {
  const src = image.currentSrc || image.src;
  const key = src + ':' + look;
  if (cache.has(key)) return cache.get(key);
  if (cache.size >= 8) cache.delete(cache.keys().next().value);
  const source = new Image();
  source.src = src;
  const result = source.decode().then(() => render(source, look)).catch(error => { cache.delete(key); throw error; });
  cache.set(key, result);
  return result;
}
