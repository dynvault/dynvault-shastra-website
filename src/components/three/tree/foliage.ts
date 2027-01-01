import * as THREE from "three";

/** The breeze's clock (seconds), shared by every foliage material. It stands still unless a scene advances it. */
export const breeze = { value: 0 };

/** A leaf's underside is lit as its top is (light passes through), not as a surface facing the other way. */
const LIT_BOTH_SIDES = THREE.ShaderChunk.normal_fragment_begin.replace("normal *= faceDirection;", "");

/** The sky's light, without its mirror image: leaves are too dull to show one, and it is the costliest sample of all. */
const SKY_WITHOUT_REFLECTION = THREE.ShaderChunk.lights_fragment_maps.replace(/radiance \+= getIBLRadiance\([^;]*;/g, "");

/** What lies and grows on the soil: low plants, grass, and fallen leaves. */
export type GroundPlant = "groundcover" | "grass" | "litter";

/** The finishing touch of each, after the leaf texture (or the plain colour). */
const GROUND_SHADE: Record<GroundPlant, string> = {
  groundcover: "",
  // Dark at the foot, where the blades crowd; fresher at the tips.
  grass: "diffuseColor.rgb *= mix(0.35, 0.95, vUv.y);",
  // The same leaves, dried: their light and dark kept, their green gone.
  litter: "diffuseColor.rgb = vec3(0.62, 0.36, 0.17) * (0.25 + 2.6 * dot(diffuseColor.rgb, vec3(0.3, 0.59, 0.11)));",
};

/** Small blades and leaves on the ground take the light as the ground does, whichever way each one faces. */
const LIT_AS_GROUND = `${LIT_BOTH_SIDES}
 normal = normalize(mix(normal, normalize((viewMatrix * vec4(0.0, 1.0, 0.0, 0.0)).xyz), 0.7));`;

/** For the plants on the soil: without the crown's shading. */
export function shadeAsGroundPlant(material: THREE.MeshStandardMaterial, kind: GroundPlant) {
  if (kind === "grass") material.defines = { ...material.defines, USE_UV: "" };
  material.onBeforeCompile = (shader) => {
    shader.fragmentShader = shader.fragmentShader
      .replace("#include <normal_fragment_begin>", LIT_AS_GROUND)
      .replace("#include <map_fragment>", `#include <map_fragment>\n ${GROUND_SHADE[kind]}`);
  };
  material.customProgramCacheKey = () => `ground-${kind}`;
}

/**
 * Shades the leaf sprays as living foliage.
 *
 * Each leaf is a folded blade with its own tone (the model's second UV set,
 * scripts/tree/build_tree.py: x = tone, 0 on the stems; y = 1 − how freely
 * the point moves). On top of the scans' own colours:
 *  - every leaf has its own green, from deep mature to fresh yellow-green
 *    shoots, and every spray a slight cast;
 *  - light passes through: a leaf lit from behind glows warm green instead
 *    of turning black (sun and shadow included);
 *  - each spray carries how much light reaches it through the foliage above
 *    (baked per instance, scripts/tree/optimize-tree.mjs): bright tops on
 *    each mass of leaves, deep green hollows between and beneath them;
 *  - the crown's far side is darker, which separates it from the front;
 *  - normals lean towards the crown's outward normal, so the canopy also
 *    reads as one rounded mass with a lit and a shaded side;
 *  - a light breeze moves the sprays, their tips most (`breeze`).
 *
 * It also keeps the leaves' coverage at a distance: in the texture's small
 * mip levels a leaf's alpha averages down below the alpha test and the
 * crown would thin out as the camera pulls back, so alpha is raised gently
 * with the mip level being sampled (beyond the first). The material must
 * use alphaTest with alphaToCoverage.
 */
export function shadeAsCrown(material: THREE.MeshStandardMaterial, center: THREE.Vector3, radii: THREE.Vector3) {
  const mapSize = (material.map?.image as { width?: number } | undefined)?.width ?? 1024;
  const vec = (v: THREE.Vector3) => `vec3(${v.x.toFixed(3)}, ${v.y.toFixed(3)}, ${v.z.toFixed(3)})`;
  material.onBeforeCompile = (shader) => {
    shader.uniforms.uBreeze = breeze;
    shader.vertexShader = shader.vertexShader
      .replace(
        "#include <common>",
        `#include <common>
        // three declares uv1 itself only for materials with a map on it.
        #ifndef USE_UV1
          attribute vec2 uv1;
        #endif
        uniform float uBreeze;
        varying vec3 vTone;
        varying float vLeaf;`,
      )
      .replace(
        "#include <defaultnormal_vertex>",
        `
        vec4 crownPoint = instanceMatrix * vec4(position, 1.0);
        vec3 crownRadii = ${vec(radii)};
        vec3 crownOffset = (crownPoint.xyz - ${vec(center)}) / crownRadii;
        vec3 crownNormal = normalize(crownOffset / crownRadii);
        vec3 leafNormal = normalize(mat3(instanceMatrix) * objectNormal);
        leafNormal *= dot(leafNormal, crownNormal) < 0.0 ? -1.0 : 1.0;
        vec3 transformedNormal = normalMatrix * normalize(mix(leafNormal, crownNormal, 0.3));

        vLeaf = step(0.06, uv1.x);
        // One value per spray, from where it hangs; one per leaf, from both.
        #ifdef USE_INSTANCING_COLOR
          float openness = instanceColor.r;
          float sprayHash = instanceColor.g;
        #else
          float openness = 1.0;
          float sprayHash = 0.5;
        #endif
        float leafHash = fract(uv1.x * 17.31 + sprayHash * 5.17);
        vec3 tone = mix(vec3(0.46, 0.64, 0.47), vec3(0.76, 0.87, 0.6), leafHash);
        // Young leaves at the shoots' ends are lighter and yellower.
        tone = mix(tone, vec3(1.0, 1.08, 0.58), smoothstep(0.8, 0.95, uv1.x) * 0.55);
        tone *= mix(vec3(0.9, 0.95, 0.94), vec3(1.08, 1.04, 0.9), sprayHash);
        tone = mix(vec3(1.0), tone, vLeaf);
        // Shaded, inner foliage is a deeper green (red and blue fall off faster), not grey.
        tone *= mix(vec3(0.32, 0.5, 0.32), vec3(1.06), smoothstep(0.05, 0.8, openness));
        float facing = normalize(normalMatrix * crownNormal).z;
        vTone = tone * mix(vec3(1.0), vec3(0.48, 0.62, 0.44), 1.0 - smoothstep(-0.55, 0.25, facing));
        `,
      )
      .replace(
        "#include <begin_vertex>",
        `#include <begin_vertex>
        {
          // Two slow waves cross the crown and lift the sprays; each leaf flutters a little on its own.
          float give = 1.0 - uv1.y;
          vec3 at = instanceMatrix[3].xyz;
          float sway = sin(uBreeze * 0.9 + at.x * 0.035 + at.y * 0.02) + 0.6 * sin(uBreeze * 1.47 + at.z * 0.05 - at.x * 0.02);
          float flutter = sin(uBreeze * 3.1 + uv1.x * 40.0 + at.x) * vLeaf;
          transformed += vec3(0.22, 0.34, 0.12) * sway * give * give + vec3(0.0, 0.1, 0.05) * flutter * give;
        }`,
      );

    shader.fragmentShader = shader.fragmentShader
      .replace("#include <common>", "#include <common>\nvarying vec3 vTone;\nvarying float vLeaf;")
      .replace("#include <map_fragment>", "#include <map_fragment>\n diffuseColor.rgb *= vTone;")
      // The instances' colours are data here (above), not a tint.
      .replace("#include <color_fragment>", "")
      .replace("#include <normal_fragment_begin>", LIT_BOTH_SIDES)
      // Each light also shines through the blade from behind. Its colour
      // already carries the shadow cast on the leaf.
      .replace(
        "#include <lights_physical_pars_fragment>",
        `#include <lights_physical_pars_fragment>
        void RE_Direct_Leaf( const in IncidentLight directLight, const in vec3 geometryPosition, const in vec3 geometryNormal, const in vec3 geometryViewDir, const in vec3 geometryClearcoatNormal, const in PhysicalMaterial material, inout ReflectedLight reflectedLight ) {
          RE_Direct_Physical( directLight, geometryPosition, geometryNormal, geometryViewDir, geometryClearcoatNormal, material, reflectedLight );
          float through = saturate( 0.25 - dot( geometryNormal, directLight.direction ) ) * vLeaf;
          reflectedLight.directDiffuse += directLight.color * through * vec3( 0.95, 1.1, 0.32 ) * BRDF_Lambert( material.diffuseContribution );
        }
        #undef RE_Direct
        #define RE_Direct RE_Direct_Leaf`,
      )
      .replace("#include <lights_fragment_maps>", SKY_WITHOUT_REFLECTION)
      // No mirror-like (Fresnel) sheen on leaves seen edge-on or lit from
      // behind: it greys the crown's far side.
      .replace("#include <lights_physical_fragment>", "#include <lights_physical_fragment>\n material.specularF90 = 0.12;")
      // A soft waxy sheen from the sun; the sky's reflection is kept low.
      .replace(
        "#include <lights_fragment_end>",
        "#include <lights_fragment_end>\n reflectedLight.directSpecular *= 0.55;\n reflectedLight.indirectSpecular *= 0.12;",
      )
      .replace(
        "#include <alphatest_fragment>",
        `
        #ifdef USE_MAP
          vec2 texel = vMapUv * ${mapSize.toFixed(1)};
          vec2 texelX = dFdx(texel);
          vec2 texelY = dFdy(texel);
          float mipLevel = max(0.0, 0.5 * log2(max(dot(texelX, texelX), dot(texelY, texelY))));
          diffuseColor.a *= 1.0 + max(0.0, mipLevel - 1.0) * 0.14;
        #endif
        // Alpha to coverage, antialiasing only the half pixel at a leaf's edge.
        // (three's default spreads it over fwidth(alpha), which for a small or
        // edge-on leaf is the whole leaf: every leaf turns half transparent,
        // and overlapping leaves, dithered alike, never add up to a solid
        // crown, so the page shows through as a pale haze.)
        float alphaWidth = max(fwidth(diffuseColor.a), 1e-4);
        diffuseColor.a = clamp((diffuseColor.a - alphaTest) / alphaWidth * 2.0 + 0.5, 0.0, 1.0);
        if (diffuseColor.a <= 0.0) discard;
        `,
      );
  };
  material.customProgramCacheKey = () => "crown-shaded-spray-4";
}

/** The soil's height in the scene (install.framing.ts TRUNK_BOTTOM). */
const SOIL_Y = -70;

/**
 * The trunk's foot, as in the owner's reference: the bark darkens towards
 * the damp earth, and moss takes hold on the roots and the lowest bark,
 * thickest where they face the sky and in the fissures.
 */
export function shadeBarkFoot(material: THREE.MeshStandardMaterial) {
  material.onBeforeCompile = (shader) => {
    shader.vertexShader = shader.vertexShader
      .replace("#include <common>", "#include <common>\nvarying vec3 vAt;")
      .replace("#include <begin_vertex>", "#include <begin_vertex>\n vAt = (modelMatrix * vec4(transformed, 1.0)).xyz;");
    shader.fragmentShader = shader.fragmentShader
      .replace("#include <common>", "#include <common>\nvarying vec3 vAt;")
      .replace(
        "#include <normal_fragment_maps>",
        `#include <normal_fragment_maps>
        float above = vAt.y - ${SOIL_Y.toFixed(1)};
        if (above < 46.0) {
          // Old, weathered bark: darker all down the foot, darkest in the damp at the soil.
          diffuseColor.rgb *= mix(vec3(0.5, 0.47, 0.45), vec3(1.0), smoothstep(20.0, 46.0, above)) * mix(0.62, 1.0, smoothstep(-1.0, 12.0, above));
          float skyward = dot(normal, normalize((viewMatrix * vec4(0.0, 1.0, 0.0, 0.0)).xyz));
          // Broken patches (three crossing waves), never a coat: the bark's own grain shows through.
          float patchy = 0.5 + 0.2 * sin(vAt.x * 0.9 + vAt.z * 0.6) + 0.17 * sin(vAt.x * 0.37 - vAt.y * 0.8 + vAt.z * 1.1) + 0.13 * sin(vAt.y * 1.9 + vAt.x * 1.7);
          float grain = dot(diffuseColor.rgb, vec3(0.3, 0.59, 0.11)) / 0.07;
          float moss = (1.0 - smoothstep(3.0, 15.0, above)) * smoothstep(0.4, 0.8, patchy + 0.34 * skyward - 0.12 * grain);
          diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.06, 0.085, 0.018) * clamp(grain * 1.8, 0.35, 1.7), 0.72 * moss);
        }`,
      );
  };
  material.customProgramCacheKey = () => "bark-foot";
}

/**
 * Makes everything drawn so far fully opaque. With alpha to coverage, a
 * leaf's edge writes its coverage into the canvas's alpha as well, even
 * over the leaves behind it; on a see-through canvas the white page then
 * shows as a pale dotted outline round every leaf. Three full-screen
 * passes, each doubling the alpha of every sample (colour untouched), put
 * it right: what was drawn becomes solid, what was not stays clear. Drawn
 * after the opaque objects and before the soil, whose edge is transparent.
 */
export function createAlphaSeal() {
  const geometry = new THREE.InstancedBufferGeometry();
  geometry.setAttribute("position", new THREE.Float32BufferAttribute([-1, -1, 0, 3, -1, 0, -1, 3, 0], 3));
  geometry.instanceCount = 3;
  const material = new THREE.ShaderMaterial({
    vertexShader: "void main() { gl_Position = vec4(position.xy, 0.0, 1.0); }",
    fragmentShader: "void main() { gl_FragColor = vec4(1.0); }",
    transparent: true,
    depthTest: false,
    depthWrite: false,
    blending: THREE.CustomBlending,
    blendSrc: THREE.ZeroFactor,
    blendDst: THREE.OneFactor,
    blendSrcAlpha: THREE.DstAlphaFactor,
    blendDstAlpha: THREE.OneFactor,
  });
  const seal = new THREE.Mesh(geometry, material);
  seal.frustumCulled = false;
  seal.renderOrder = -2;
  return seal;
}
