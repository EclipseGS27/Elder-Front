/** One model loader for everything. */
import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/examples/jsm/libs/meshopt_decoder.module.js';
export const loader = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder);
/** Some hosts refuse to fetch a blob: address, which is how three.js reads the pictures packed inside a model. There, plain image elements do it. Wait for this before loading. */
export const blobs = (() => { const u = URL.createObjectURL(new Blob(['x'])); return fetch(u).then(() => true, () => false).finally(() => URL.revokeObjectURL(u)); })();
let plainPictures = false; void blobs.then((ok) => { plainPictures = !ok; });
loader.register((parser) => { if (plainPictures) (parser as unknown as { textureLoader: THREE.Loader }).textureLoader = new THREE.TextureLoader(parser.options.manager); return { name: 'pictures' }; });
