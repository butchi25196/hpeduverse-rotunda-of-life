// Lưu ý: mã GLSL chỉ được chứa ký tự ASCII (kể cả chú thích) — ANGLE từ chối shader có ký tự tiếng Việt.
// Chùm sáng nhìn thấy được (mục 6.3) — rẻ: MỘT InstancedMesh hình nón cộng sáng (additive), không depth write,
// không thêm nguồn sáng, không post-process. Độ đậm giảm dần theo chiều dài chùm và mờ ở mép (theo góc nhìn),
// nên chỗ chùm chạm vật thể không có vệt cứng. Dùng chung cho đèn rọi ray (xuống), đèn hắt sàn (lên) và đèn phòng.
import * as THREE from 'three';

const vert = /* glsl */`
  varying float vT; varying vec3 vN; varying vec3 vV; varying vec3 vC;
  attribute vec3 beamColor;
  void main() {
    vT = clamp(-position.y, 0.0, 1.0); // apex at origin, beam runs along -y (0 = lamp, 1 = beam end)
    vC = beamColor;
    vec4 wp = modelMatrix * instanceMatrix * vec4(position, 1.0);
    mat3 im = mat3(instanceMatrix);
    vec3 n = normal / vec3(dot(im[0], im[0]), dot(im[1], im[1]), dot(im[2], im[2])); // inverse-transpose for non-uniform scale
    vN = normalize(mat3(modelMatrix) * (im * n));
    vV = normalize(cameraPosition - wp.xyz);
    gl_Position = projectionMatrix * viewMatrix * wp;
  }`;
const frag = /* glsl */`
  uniform float strength;
  varying float vT; varying vec3 vN; varying vec3 vV; varying vec3 vC;
  void main() {
    float edge = pow(abs(dot(normalize(vN), normalize(vV))), 1.6);       // dense core, soft rim
    float along = smoothstep(0.0, 0.08, vT) * pow(1.0 - vT, 1.4);        // fade at lamp and towards the end
    gl_FragColor = vec4(vC * edge * along * strength, 1.0);
  }`;

/**
 * @param {{from:THREE.Vector3|number[], to:THREE.Vector3|number[], radius:number, color?:THREE.Color|number, gain?:number}[]} beams
 *   radius = bán kính chùm tại điểm cuối `to`.
 * @param {{strength?:number, name?:string}} [o]
 */
export function createBeams(beams, o = {}) {
  const geo = new THREE.ConeGeometry(1, 1, 24, 1, true).translate(0, -0.5, 0); // đỉnh ở gốc, đáy ở y = −1
  const mat = new THREE.ShaderMaterial({
    name: 'light-beams', vertexShader: vert, fragmentShader: frag,
    uniforms: { strength: { value: o.strength ?? 0.05 } },
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.FrontSide, toneMapped: false,
  });
  const mesh = new THREE.InstancedMesh(geo, mat, Math.max(1, beams.length));
  mesh.name = o.name || 'light-beams';
  mesh.count = beams.length;
  mesh.renderOrder = 5; mesh.frustumCulled = false; // nón dài, bounding của instance gốc không đại diện
  const col = new Float32Array(Math.max(1, beams.length) * 3);
  const up = new THREE.Vector3(0, -1, 0), q = new THREE.Quaternion(), m = new THREE.Matrix4();
  beams.forEach((b, i) => {
    const A = new THREE.Vector3(...(b.from.isVector3 ? b.from.toArray() : b.from)), B = new THREE.Vector3(...(b.to.isVector3 ? b.to.toArray() : b.to));
    const d = B.clone().sub(A), L = d.length();
    q.setFromUnitVectors(up, d.normalize());
    m.compose(A, q, new THREE.Vector3(b.radius, L, b.radius));
    mesh.setMatrixAt(i, m);
    const c = new THREE.Color(b.color ?? 0xfff0d8).multiplyScalar(b.gain ?? 1);
    col.set([c.r, c.g, c.b], i * 3);
  });
  geo.setAttribute('beamColor', new THREE.InstancedBufferAttribute(col, 3));
  mesh.instanceMatrix.needsUpdate = true;
  mesh.userData.beams = beams.length;
  mesh.raycast = () => {}; // không chặn click/raycast
  return mesh;
}

/** Bán kính chùm tại khoảng cách L của SpotLight góc `angle` (lấy lõi ≈ 80 % góc để chùm không phình hơn vệt sáng thật). */
export function beamRadius(angle, L, core = 0.8) { return Math.tan(angle * core) * L; }
