import { GLTFLoader } from "./vendor/GLTFLoader.min.js";
import {
  AmbientLight,
  DirectionalLight,
  MathUtils,
  PerspectiveCamera,
  Scene,
  WebGLRenderer,
} from "./vendor/Three.min.js";

const MODEL_URL = new URL("../src/dna.gltf", import.meta.url);

const IDLE_SPIN = 0.45;
const MAX_SPIN_BOOST = 3;
const VELOCITY_TO_SPIN = 0.04;
const BOOST_DECAY = 3;
const EASE = 4;

// Frame-rate independent exponential smoothing.
const damp = (current, target, dt) => MathUtils.damp(current, target, EASE, dt);

// Create the 3D DNA background.
export function createBackground({
  parent = document.body,
  intro = true,
} = {}) {
  const scene = new Scene();
  const camera = new PerspectiveCamera(75, innerWidth / innerHeight, 0.1, 100);
  const renderer = new WebGLRenderer({ alpha: true, antialias: true });

  renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
  renderer.domElement.classList.add("background");
  renderer.domElement.setAttribute("aria-hidden", "true");
  parent.append(renderer.domElement);

  scene.add(new AmbientLight(0xffffff, 1.2));
  const sun = new DirectionalLight(0xffffff, 1.5);
  sun.position.set(1, 1, 1);
  scene.add(sun);

  const resize = () => {
    camera.aspect = innerWidth / innerHeight;
    camera.updateProjectionMatrix();
    renderer.setSize(innerWidth, innerHeight, false);
  };
  addEventListener("resize", resize);
  resize();

  const target = { distance: 3.5, roll: 0.2 * Math.PI, twist: 0 };

  // Intro pose: far away and rolled; the loop eases it towards the targets.
  camera.position.z = intro ? 8 : target.distance;
  camera.rotation.z = intro ? -0.25 * Math.PI : target.roll;
  let spin = 0;
  let twist = 0;
  let boost = 0;

  function setScroll({ progress = 0, velocity = 0 }) {
    target.distance = 3.5 + progress * 2.5;
    target.roll = (0.2 + progress * 0.25) * Math.PI;
    target.twist = progress * Math.PI;
    boost = Math.max(
      boost,
      Math.min(Math.abs(velocity) * VELOCITY_TO_SPIN, MAX_SPIN_BOOST),
    );
  }

  const ready = new GLTFLoader()
    .loadAsync(MODEL_URL.href)
    .then(({ scene: model }) => {
      const mesh = model.children[0];
      scene.add(mesh);

      let last = performance.now();
      renderer.setAnimationLoop((now) => {
        const dt = Math.min((now - last) / 1000, 0.1);
        last = now;

        boost *= Math.exp(-BOOST_DECAY * dt);
        spin += (IDLE_SPIN + boost) * dt;
        twist = damp(twist, target.twist, dt);
        mesh.rotation.y = spin + twist;

        camera.position.z = damp(camera.position.z, target.distance, dt);
        camera.rotation.z = damp(camera.rotation.z, target.roll, dt);

        renderer.render(scene, camera);
      });

      renderer.domElement.classList.add("is-loaded");
    });

  return { canvas: renderer.domElement, ready, setScroll };
}
