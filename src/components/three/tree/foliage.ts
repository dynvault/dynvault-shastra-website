import * as THREE from "three";

/**
 * The crown as one soft shape for shading the sprays: each card's normal
 * leans towards the crown's outward normal, so the canopy shades as a
 * whole (lit side, shaded side) instead of as hundreds of flat cards, and
 * a card's back face is lit like its front.
 *
 * Each card keeps much of its own normal too, so leaves stay distinct
 * from their neighbours. Leaves deeper inside the crown are darker (less
 * sky and sun reaches them), which separates the outer foliage from what
 * is behind it (as do the leaves on the crown's far side, seen through its
 * gaps), and each spray's green varies a little (lighter, yellower
 * or deeper), so the canopy is never one flat colour.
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
    shader.vertexShader = shader.vertexShader.replace(
      "#include <defaultnormal_vertex>",
      `
      vec4 crownPoint = instanceMatrix * vec4(position, 1.0);
      vec3 crownRadii = ${vec(radii)};
      vec3 crownNormal = normalize((crownPoint.xyz - ${vec(center)}) / (crownRadii * crownRadii));
      vec3 cardNormal = normalize(mat3(instanceMatrix) * objectNormal);
      cardNormal *= dot(cardNormal, crownNormal) < 0.0 ? -1.0 : 1.0;
      vec3 transformedNormal = normalMatrix * normalize(mix(cardNormal, crownNormal, 0.42));
      // How far out in the crown (0 at its centre, 1 at its surface).
      vec3 crownOffset = (crownPoint.xyz - ${vec(center)}) / crownRadii;
      float crownDepth = smoothstep(0.3, 1.0, length(crownOffset));
      // One value per spray, from where it hangs.
      vec3 sprayAt = instanceMatrix[3].xyz;
      float sprayHash = fract(sin(dot(sprayAt, vec3(12.9898, 78.233, 37.719))) * 43758.5453);
      // Shaded, inner foliage is a deeper green (red and blue fall off faster), not grey.
      vec3 inner = vec3(0.42, 0.6, 0.4);
      vTone = mix(inner, vec3(1.0), crownDepth) * mix(vec3(0.9, 0.96, 0.84), vec3(1.08, 1.06, 0.86), sprayHash);
      // The crown's far side, seen through its gaps, recedes: darker, so the
      // foliage in front stands clear of what is behind it.
      float facing = normalize(normalMatrix * crownNormal).z;
      vTone *= mix(vec3(1.0), vec3(0.5, 0.66, 0.5), 1.0 - smoothstep(-0.55, 0.25, facing));
      `,
    );
    shader.vertexShader = "varying vec3 vTone;\n" + shader.vertexShader;
    shader.fragmentShader = ("varying vec3 vTone;\n" + shader.fragmentShader)
      .replace("#include <map_fragment>", "#include <map_fragment>\n diffuseColor.rgb *= vTone;")
      // Leaves seen edge-on, or lit from behind, catch a Fresnel sheen even
      // when rough: it greys the crown's far side. Keep a little of it.
      .replace(
        "#include <lights_fragment_end>",
        "#include <lights_fragment_end>\n reflectedLight.directSpecular *= 0.2;\n reflectedLight.indirectSpecular *= 0.2;",
      )
      .replace("#include <normal_fragment_begin>", THREE.ShaderChunk.normal_fragment_begin.replace("normal *= faceDirection;", ""))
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
  material.customProgramCacheKey = () => "crown-shaded-spray";
}
