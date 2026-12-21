(function () {
    // ------------------------------------------------------------------
    // Tournament -> arena asset + accent theme mapping (Matches page only)
    // ------------------------------------------------------------------
    const ARENA_TOURS = {
        "OPEN FIXTURE": { img: "assets/tournaments/bg-open-fixture.jpg", hex: "#EF233C" },
        "VCT AMERICAS KICKOFF": { img: "assets/tournaments/bg-americas-kickoff.jpg", hex: "#F59E0B" },
        "VCT PACIFIC VS CHINA": { img: "assets/tournaments/bg-pacific-china.jpg", hex: "#38BDF8" },
        "VCT MASTERS CLASH": { img: "assets/tournaments/bg-masters-clash.jpg", hex: "#8B5CF6" },
        "VCT UPPER SEMIFINAL": { img: "assets/tournaments/bg-upper-semifinal.jpg", hex: "#10B981" },
    };

    function getArenaAsset(tourKey) {
        const key = String(tourKey || "").trim();
        const upper = key.toUpperCase();
        if (ARENA_TOURS[upper]) return ARENA_TOURS[upper];

        const lower = key.toLowerCase();
        if (lower.includes("open")) return ARENA_TOURS["OPEN FIXTURE"];
        if (lower.includes("americas") || lower.includes("kickoff")) return ARENA_TOURS["VCT AMERICAS KICKOFF"];
        if (lower.includes("pacific") || lower.includes("china")) return ARENA_TOURS["VCT PACIFIC VS CHINA"];
        if (lower.includes("masters") || lower.includes("clash")) return ARENA_TOURS["VCT MASTERS CLASH"];
        if (lower.includes("semifinal") || lower.includes("upper")) return ARENA_TOURS["VCT UPPER SEMIFINAL"];
        return ARENA_TOURS["OPEN FIXTURE"];
    }

    let pendingTourKey = null;
    if (typeof window !== "undefined") {
        window.setArenaBackground = function (tourKey) {
            pendingTourKey = tourKey;
        };
    }

    function initBg3D() {
        const canvas = document.getElementById('bg-canvas');
        if (!canvas || typeof THREE === 'undefined' || canvas.dataset.bg3dInit === '1') return;
        canvas.dataset.bg3dInit = '1';

        const isMatches = document.body.classList.contains('page-matches');
        const FOG_COLOR = 0x090811;
        const FOG_DENSITY = 0.034;

        let invWidth = 1 / Math.max(1, window.innerWidth);
        let invHeight = 1 / Math.max(1, window.innerHeight);

        const scene = new THREE.Scene();
        if (!isMatches) {
            scene.fog = new THREE.FogExp2(FOG_COLOR, FOG_DENSITY);
        }

        const camera = new THREE.PerspectiveCamera(46, window.innerWidth / Math.max(1, window.innerHeight), 0.1, 130);

        let renderer;
        try {
            renderer = new THREE.WebGLRenderer({
                canvas: canvas,
                antialias: false,
                alpha: !isMatches,
                powerPreference: 'high-performance'
            });
        } catch (err) {
            return;
        }
        const pixelRatio = Math.min(window.devicePixelRatio || 1, 1.25);
        renderer.setPixelRatio(pixelRatio);
        renderer.setSize(window.innerWidth, window.innerHeight);

        let targetMouseX = 0;
        let targetMouseY = 0;
        let currentMouseX = 0;
        let currentMouseY = 0;

        if (!isMatches) {
            window.addEventListener('mousemove', (e) => {
                targetMouseX = e.clientX * invWidth * 2 - 1;
                targetMouseY = -(e.clientY * invHeight) * 2 + 1;
            }, { passive: true });

            window.addEventListener('touchmove', (e) => {
                if (e.touches.length > 0) {
                    targetMouseX = e.touches[0].clientX * invWidth * 2 - 1;
                    targetMouseY = -(e.touches[0].clientY * invHeight) * 2 + 1;
                }
            }, { passive: true });
        }

        // Terrain state (non-matches pages)
        let solidTerrainMesh = null;
        let wireTerrainMesh = null;
        let slantedBars = [];
        let leftBracketOuter = null;
        let leftBracketInner = null;
        let rightBracketOuter = null;
        let rightBracketInner = null;
        const sharedUniforms = {
            uElapsed: { value: 0.0 },
            uTerrainWidth: { value: 62 },
            uFogColor: { value: new THREE.Color(FOG_COLOR) },
            uFogDensity: { value: FOG_DENSITY },
            uColorValley: { value: new THREE.Color(0x131024) },
            uColorViolet: { value: new THREE.Color(0x8B5CF6) },
            uColorCrimson: { value: new THREE.Color(0xEF233C) },
            uColorIsoline: { value: new THREE.Color(0xC4B5FD) },
            uColorScanHighlight: { value: new THREE.Color(0xFF4D6D) },
            uWireOpacity: { value: 0.68 },
            uSolidColor: { value: new THREE.Color(0x0B0914) },
            uAmbientColor: { value: new THREE.Color(0x161229).multiplyScalar(1.4) },
            uCrimsonLightColor: { value: new THREE.Color(0xEF233C).multiplyScalar(1.45) },
            uVioletLightColor: { value: new THREE.Color(0x8B5CF6).multiplyScalar(1.55) },
            uCrimsonLightDir: { value: new THREE.Vector3(-18, 12, -10).normalize() },
            uVioletLightDir: { value: new THREE.Vector3(18, 12, -10).normalize() }
        };

        // Arena state (Matches page only)
        let arenaPlane = null;
        let particleMat = null;
        let currentTexture = null;
        let nextTexture = null;
        let activeImageUrl = "";
        let crossfading = false;
        let crossfadeStart = 0;
        let loadToken = 0;
        const CROSSFADE_DURATION = 0.8;

        const placeholderPx = new Uint8Array([9, 8, 17, 255]);
        const placeholderTex = new THREE.DataTexture(placeholderPx, 1, 1, THREE.RGBAFormat);
        placeholderTex.needsUpdate = true;

        const arenaUniforms = {
            uTime: { value: 0.0 },
            uMouseX: { value: 0.0 },
            uMouseY: { value: 0.0 },
            uImage: { value: placeholderTex },
            uCrossfadeTex: { value: placeholderTex },
            uCrossfade: { value: 0.0 },
            uScanPos: { value: 0.0 },
            uUvScale: { value: new THREE.Vector2(1.0, 1.0) },
            uUvOffset: { value: new THREE.Vector2(0.0, 0.0) },
            uAccentColor: { value: new THREE.Color(0xEF233C) },
        };

        function updateArenaLayout() {
            if (!isMatches || !arenaPlane) return;
            const w = window.innerWidth;
            const h = Math.max(1, window.innerHeight);
            const viewAspect = w / h;
            const distance = 10;
            const fovRad = camera.fov * Math.PI / 180;
            const frustumHeight = 2 * Math.tan(fovRad / 2) * distance;
            const frustumWidth = frustumHeight * viewAspect;

            // Tight 1.09x overscan preserves full crisp 16:9 panorama during slow 3D rotation
            arenaPlane.scale.set(frustumWidth * 1.09, frustumHeight * 1.09, 1);

            const tex = currentTexture || nextTexture;
            const imgW = tex && tex.image && tex.image.width ? tex.image.width : 1;
            const imgH = tex && tex.image && tex.image.height ? tex.image.height : 1;
            const imgAspect = imgW / Math.max(1, imgH);

            if (viewAspect > imgAspect) {
                const sy = imgAspect / viewAspect;
                arenaUniforms.uUvScale.value.set(1.0, sy);
                arenaUniforms.uUvOffset.value.set(0.0, (1.0 - sy) * 0.45);
            } else {
                const sx = viewAspect / imgAspect;
                arenaUniforms.uUvScale.value.set(sx, 1.0);
                arenaUniforms.uUvOffset.value.set((1.0 - sx) * 0.5, 0.0);
            }
        }

        window.addEventListener('resize', () => {
            const w = window.innerWidth;
            const h = Math.max(1, window.innerHeight);
            const pr = Math.min(window.devicePixelRatio || 1, 1.25);
            invWidth = 1 / Math.max(1, w);
            invHeight = 1 / h;
            camera.aspect = w / h;
            camera.updateProjectionMatrix();
            renderer.setPixelRatio(pr);
            renderer.setSize(w, h);
            if (particleMat && particleMat.uniforms.uPixelRatio) {
                particleMat.uniforms.uPixelRatio.value = pr;
            }
            updateArenaLayout();
        }, { passive: true });

        const clock = new THREE.Clock();
        let elapsed = 0;
        let rafId = null;

        // ==================================================================
        // Matches page: exclusive 3D depth-displaced animated esports arena
        // ==================================================================
        if (isMatches) {
            camera.position.set(0, 0, 10);
            camera.lookAt(0, 0, 0);

            const arenaGeo = new THREE.PlaneGeometry(1, 1, 32, 24);
            const arenaMat = new THREE.ShaderMaterial({
                uniforms: arenaUniforms,
                vertexShader: `
                    uniform float uTime;
                    uniform sampler2D uImage;
                    uniform sampler2D uCrossfadeTex;
                    uniform float uCrossfade;
                    uniform vec2 uUvScale;
                    uniform vec2 uUvOffset;
                    varying vec2 vUv;
                    varying vec2 vScreenUv;
                    varying float vLum;

                    void main() {
                        vec2 covUv = uv * uUvScale + uUvOffset;
                        vUv = covUv;
                        vScreenUv = uv;

                        vec3 tex = texture2D(uImage, covUv).rgb;
                        if (uCrossfade > 0.001) {
                            vec3 c2 = texture2D(uCrossfadeTex, covUv).rgb;
                            tex = mix(tex, c2, uCrossfade);
                        }
                        float lum = dot(tex, vec3(0.299, 0.587, 0.114));
                        vLum = lum;

                        // Smooth 3D relief anchored softly near edges so 3D rotation stays seamless
                        float edgeFade =
                            smoothstep(0.0, 0.12, uv.x) * smoothstep(1.0, 0.88, uv.x) *
                            smoothstep(0.0, 0.12, uv.y) * smoothstep(1.0, 0.88, uv.y);

                        float depth = (lum - 0.42) * 0.90 * edgeFade;
                        vec3 pos = position;
                        pos.z += depth;

                        gl_Position = projectionMatrix * modelViewMatrix * vec4(pos, 1.0);
                    }
                `,
                fragmentShader: `
                    uniform sampler2D uImage;
                    uniform sampler2D uCrossfadeTex;
                    uniform float uCrossfade;
                    uniform float uScanPos;
                    uniform vec3 uAccentColor;
                    uniform float uTime;
                    varying vec2 vUv;
                    varying vec2 vScreenUv;
                    varying float vLum;

                    void main() {
                        vec3 col = texture2D(uImage, vUv).rgb;
                        if (uCrossfade > 0.001) {
                            vec3 texNext = texture2D(uCrossfadeTex, vUv).rgb;
                            float mixAmt = smoothstep(0.0, 1.0, uCrossfade);
                            col = mix(col, texNext, mixAmt);
                        }

                        // Crisp full-frame stadium presence with balanced HUD legibility
                        col *= 0.68;

                        // Subtle animated volumetric spotlight breathing
                        vec2 spot1 = vec2(0.5 + sin(uTime * 0.38) * 0.12, 0.66 + cos(uTime * 0.28) * 0.06);
                        float d1 = distance(vScreenUv, spot1);
                        float breath1 = 0.60 + 0.40 * sin(uTime * 1.7);
                        float beam1 = (1.0 - smoothstep(0.0, 0.50, d1)) * 0.22 * breath1;

                        col += beam1 * uAccentColor;

                        // Tactical scanline sweep during 0.8s tournament crossfade
                        if (uCrossfade > 0.002 && uCrossfade < 0.998) {
                            float scanDist = abs((1.0 - vScreenUv.y) - uScanPos);
                            float scanLine = exp(-scanDist * 38.0);
                            col += scanLine * uAccentColor * 0.68;
                        }

                        // Soft dark obsidian perimeter vignette (#090811) preserving clear center
                        vec2 centered = vScreenUv - 0.5;
                        float distSq = dot(centered * vec2(1.0, 1.08), centered * vec2(1.0, 1.08));
                        float vignette = smoothstep(0.62, 0.14, distSq);
                        vec3 obsidian = vec3(0.0353, 0.0314, 0.0667);
                        col = mix(obsidian, col, 0.48 + 0.52 * vignette);

                        gl_FragColor = vec4(col, 1.0);
                    }
                `,
                depthWrite: false,
            });

            const arenaPlaneMesh = new THREE.Mesh(arenaGeo, arenaMat);
            arenaPlaneMesh.renderOrder = 1;
            scene.add(arenaPlaneMesh);
            arenaPlane = arenaPlaneMesh;
            updateArenaLayout();

            // ---- 120 GPU floating ember/dust particles tinted by accent ----
            const PARTICLE_COUNT = 120;
            const particlePos = new Float32Array(PARTICLE_COUNT * 3);
            const particleSize = new Float32Array(PARTICLE_COUNT);
            const particleDelay = new Float32Array(PARTICLE_COUNT);
            for (let i = 0; i < PARTICLE_COUNT; i++) {
                particlePos[i * 3 + 0] = (Math.random() - 0.5) * 22;
                particlePos[i * 3 + 1] = (Math.random() - 0.5) * 14;
                particlePos[i * 3 + 2] = 1.4 + Math.random() * 3.2;
                particleSize[i] = Math.random() * 14 + 6;
                particleDelay[i] = Math.random() * 60;
            }
            const particleGeo = new THREE.BufferGeometry();
            particleGeo.setAttribute('position', new THREE.BufferAttribute(particlePos, 3));
            particleGeo.setAttribute('aSize', new THREE.BufferAttribute(particleSize, 1));
            particleGeo.setAttribute('aDelay', new THREE.BufferAttribute(particleDelay, 1));

            particleMat = new THREE.ShaderMaterial({
                uniforms: {
                    uTime: { value: 0.0 },
                    uPixelRatio: { value: pixelRatio },
                    uAccentColor: { value: new THREE.Color(0xEF233C) },
                },
                vertexShader: `
                    attribute float aSize;
                    attribute float aDelay;
                    uniform float uTime;
                    uniform float uPixelRatio;
                    varying float vAlpha;

                    void main() {
                        float t = uTime * 0.42 + aDelay;
                        vec3 p = position;
                        p.y = mod(position.y + uTime * 0.48 + sin(t + position.x * 0.4) * 0.9 + 7.0, 14.0) - 7.0;
                        p.x += cos(t * 0.65 + position.y * 0.35) * 0.85;
                        p.z += sin(t * 0.5 + position.x * 0.25) * 0.5;

                        vAlpha = 0.28 + 0.62 * (0.5 + 0.5 * sin(uTime * 1.4 + aDelay * 1.7));
                        gl_PointSize = aSize * uPixelRatio * (0.78 + 0.22 * sin(uTime * 2.1 + aDelay));
                        gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0);
                    }
                `,
                fragmentShader: `
                    uniform vec3 uAccentColor;
                    varying float vAlpha;

                    void main() {
                        float d = length(gl_PointCoord - vec2(0.5));
                        if (d > 0.5) discard;
                        float glow = smoothstep(0.5, 0.05, d);
                        vec3 ember = mix(uAccentColor, vec3(1.0, 0.95, 0.9), glow * 0.45);
                        gl_FragColor = vec4(ember, glow * glow * vAlpha * 0.85);
                    }
                `,
                transparent: true,
                depthWrite: false,
                depthTest: false,
                blending: THREE.AdditiveBlending,
            });
            const particles = new THREE.Points(particleGeo, particleMat);
            particles.renderOrder = 2;
            scene.add(particles);

            // ---- Cached texture loader + race-free 0.8s GPU crossfade ----
            const loader = new THREE.TextureLoader();
            const textureCache = new Map();

            const maxAniso = Math.min(8, (renderer.capabilities && renderer.capabilities.getMaxAnisotropy) ? renderer.capabilities.getMaxAnisotropy() : 1);

            function loadTexture(url) {
                if (textureCache.has(url)) {
                    return textureCache.get(url);
                }
                const promise = new Promise((resolve) => {
                    loader.load(
                        url,
                        (tex) => {
                            tex.minFilter = THREE.LinearMipmapLinearFilter;
                            tex.magFilter = THREE.LinearFilter;
                            tex.generateMipmaps = true;
                            tex.anisotropy = maxAniso;
                            tex.needsUpdate = true;
                            resolve(tex);
                        },
                        undefined,
                        () => resolve(placeholderTex)
                    );
                });
                textureCache.set(url, promise);
                return promise;
            }

            // Preload all tournament arena assets smoothly in background
            Object.values(ARENA_TOURS).forEach((entry) => loadTexture(entry.img));

            function finishSwap(tex) {
                currentTexture = tex;
                arenaUniforms.uImage.value = tex;
                arenaUniforms.uCrossfadeTex.value = tex;
                arenaUniforms.uCrossfade.value = 0.0;
                crossfading = false;
                updateArenaLayout();
            }

            window.setArenaBackground = function (tourKey) {
                if (!isMatches) return;
                const asset = getArenaAsset(tourKey);
                if (!asset) return;

                if (asset.hex) {
                    arenaUniforms.uAccentColor.value.set(asset.hex);
                    particleMat.uniforms.uAccentColor.value.set(asset.hex);
                }

                if (activeImageUrl === asset.img && currentTexture) {
                    return;
                }
                activeImageUrl = asset.img;
                const token = ++loadToken;

                loadTexture(asset.img).then((tex) => {
                    if (token !== loadToken) return;
                    if (!currentTexture) {
                        finishSwap(tex);
                    } else {
                        if (crossfading && nextTexture) {
                            currentTexture = nextTexture;
                            arenaUniforms.uImage.value = nextTexture;
                        }
                        nextTexture = tex;
                        arenaUniforms.uCrossfadeTex.value = tex;
                        arenaUniforms.uCrossfade.value = 0.0;
                        arenaUniforms.uScanPos.value = 0.0;
                        crossfading = true;
                        crossfadeStart = elapsed;
                        updateArenaLayout();
                    }
                });
            };

            window.setArenaBackground(pendingTourKey || "OPEN FIXTURE");
        }
        // ==================================================================
        // Other pages: original topographic wireframe terrain (untouched)
        // ==================================================================
        else {
            camera.position.set(0, 5.8, 16.0);
            camera.lookAt(0, -1.65, -6.5);

            const TERRAIN_WIDTH = 62;
            const TERRAIN_DEPTH = 46;
            const SEGMENTS_X = 68;
            const SEGMENTS_Z = 50;

            sharedUniforms.uTerrainWidth.value = TERRAIN_WIDTH;

            const terrainGeo = new THREE.PlaneGeometry(TERRAIN_WIDTH, TERRAIN_DEPTH, SEGMENTS_X, SEGMENTS_Z);
            terrainGeo.rotateX(-Math.PI / 2);

            const TERRAIN_VERT_COMMON = `
                uniform float uElapsed;
                varying float vElev;
                varying float vBaseX;
                varying float vBaseZ;
                varying vec3 vWorldPos;
                varying float vFogDepth;

                float computeElevation(float x, float z, float t) {
                    float centerDist = min(1.0, abs(x) / 13.5);
                    float ridgeEnvelope = 0.34 + 0.88 * pow(max(centerDist, 1e-5), 1.85);
                    float wave1 = sin(x * 0.24 + t * 0.36) * cos(z * 0.25 - t * 0.28);
                    float wave2 = sin((x * 0.48 - z * 0.42) + t * 0.48) * 0.42;
                    float wave3 = cos(x * 0.15 + z * 0.21 - t * 0.20) * 0.72;
                    return (wave1 * 1.7 + wave2 + wave3) * ridgeEnvelope;
                }

                void main() {
                    float x = position.x;
                    float z = position.z;
                    float elev = computeElevation(x, z, uElapsed);

                    vElev = elev;
                    vBaseX = x;
                    vBaseZ = z;

                    vec3 displaced = vec3(x, elev, z);
                    vec4 worldPos = modelMatrix * vec4(displaced, 1.0);
                    vWorldPos = worldPos.xyz;

                    vec4 mvPos = viewMatrix * worldPos;
                    vFogDepth = -mvPos.z;
                    gl_Position = projectionMatrix * mvPos;
                }
            `;

            const solidTerrainMat = new THREE.ShaderMaterial({
                uniforms: sharedUniforms,
                vertexShader: TERRAIN_VERT_COMMON,
                fragmentShader: `
                    uniform vec3 uFogColor;
                    uniform float uFogDensity;
                    uniform vec3 uSolidColor;
                    uniform vec3 uAmbientColor;
                    uniform vec3 uCrimsonLightColor;
                    uniform vec3 uVioletLightColor;
                    uniform vec3 uCrimsonLightDir;
                    uniform vec3 uVioletLightDir;
                    varying vec3 vWorldPos;
                    varying float vFogDepth;

                    void main() {
                        vec3 n = normalize(cross(dFdx(vWorldPos), dFdy(vWorldPos)));
                        if (dot(n, normalize(cameraPosition - vWorldPos)) < 0.0) {
                            n = -n;
                        }

                        float diffC = max(dot(n, uCrimsonLightDir), 0.0);
                        float diffV = max(dot(n, uVioletLightDir), 0.0);

                        vec3 diffuse = uAmbientColor + uCrimsonLightColor * diffC + uVioletLightColor * diffV;
                        vec3 col = uSolidColor * diffuse;

                        float fogFactor = 1.0 - exp(-uFogDensity * uFogDensity * vFogDepth * vFogDepth);
                        fogFactor = clamp(fogFactor, 0.0, 1.0);
                        col = mix(col, uFogColor, fogFactor);

                        gl_FragColor = vec4(col, 1.0);
                    }
                `,
                extensions: { derivatives: true },
                polygonOffset: true,
                polygonOffsetFactor: 1,
                polygonOffsetUnits: 1
            });

            solidTerrainMesh = new THREE.Mesh(terrainGeo, solidTerrainMat);
            solidTerrainMesh.position.set(0, -2.35, -4.5);
            scene.add(solidTerrainMesh);

            const wireTerrainMat = new THREE.ShaderMaterial({
                uniforms: sharedUniforms,
                vertexShader: TERRAIN_VERT_COMMON,
                fragmentShader: `
                    uniform float uElapsed;
                    uniform float uTerrainWidth;
                    uniform vec3 uFogColor;
                    uniform float uFogDensity;
                    uniform vec3 uColorValley;
                    uniform vec3 uColorViolet;
                    uniform vec3 uColorCrimson;
                    uniform vec3 uColorIsoline;
                    uniform vec3 uColorScanHighlight;
                    uniform float uWireOpacity;
                    varying float vElev;
                    varying float vBaseX;
                    varying float vBaseZ;
                    varying float vFogDepth;

                    void main() {
                        float normH = clamp((vElev + 1.85) / 3.9, 0.0, 1.0);
                        float sideMix = clamp((vBaseX + uTerrainWidth * 0.38) / (uTerrainWidth * 0.76), 0.0, 1.0);

                        vec3 sideCol = mix(uColorCrimson, uColorViolet, sideMix);
                        float ridgeIntensity = pow(max(normH, 1e-5), 1.25);
                        vec3 finalCol = mix(uColorValley, sideCol, ridgeIntensity);

                        float contourFreq = (vElev + 3.0) * 2.6;
                        float contourFrac = abs(contourFreq - floor(contourFreq + 0.5));
                        if (contourFrac < 0.085 && normH > 0.22) {
                            float isoStrength = (1.0 - contourFrac / 0.085) * 0.55 * normH;
                            finalCol = mix(finalCol, uColorIsoline, isoStrength);
                        }

                        float scanCycle = -24.0 + mod(uElapsed * 5.8, 52.0);
                        float distToScan = abs(vBaseZ - scanCycle);
                        if (distToScan < 2.6) {
                            float pulse = pow(max(1.0 - distToScan / 2.6, 1e-5), 2.2) * 0.68;
                            vec3 scanTone = sideMix < 0.5 ? uColorScanHighlight : uColorIsoline;
                            finalCol = mix(finalCol, scanTone, pulse);
                        }

                        float fogFactor = 1.0 - exp(-uFogDensity * uFogDensity * vFogDepth * vFogDepth);
                        fogFactor = clamp(fogFactor, 0.0, 1.0);
                        finalCol = mix(finalCol, uFogColor, fogFactor);

                        gl_FragColor = vec4(finalCol, uWireOpacity);
                    }
                `,
                wireframe: true,
                transparent: true
            });

            wireTerrainMesh = new THREE.Mesh(terrainGeo, wireTerrainMat);
            wireTerrainMesh.position.set(0, -2.335, -4.5);
            scene.add(wireTerrainMesh);

            const horizonAccents = new THREE.Group();
            scene.add(horizonAccents);

            function createSlantedBar(width, height, skew, colorHex, opacity, x, y, z) {
                const hw = width / 2;
                const hh = height / 2;
                const shape = new THREE.Shape();
                shape.moveTo(-hw + skew, hh);
                shape.lineTo(hw + skew, hh);
                shape.lineTo(hw - skew, -hh);
                shape.lineTo(-hw - skew, -hh);
                shape.closePath();

                const geo = new THREE.ShapeGeometry(shape);
                const mat = new THREE.MeshBasicMaterial({
                    color: colorHex,
                    transparent: true,
                    opacity: opacity,
                    side: THREE.DoubleSide
                });
                const mesh = new THREE.Mesh(geo, mat);
                mesh.position.set(x, y, z);
                horizonAccents.add(mesh);
                return mesh;
            }

            function createAngularBracket(pointsArray, colorHex, opacity, zPos) {
                const pts = pointsArray.map(p => new THREE.Vector3(p[0], p[1], zPos));
                const geo = new THREE.BufferGeometry().setFromPoints(pts);
                const mat = new THREE.LineBasicMaterial({
                    color: colorHex,
                    transparent: true,
                    opacity: opacity
                });
                const line = new THREE.Line(geo, mat);
                horizonAccents.add(line);
                return line;
            }

            for (let i = 0; i < 5; i++) {
                slantedBars.push({
                    mesh: createSlantedBar(0.36, 4.8, 1.35, 0xEF233C, 0.085 - i * 0.012, -15.5 - i * 1.15, 4.4, -19 - i * 0.8),
                    baseY: 4.4,
                    phase: i * 0.65
                });
            }
            for (let i = 0; i < 5; i++) {
                slantedBars.push({
                    mesh: createSlantedBar(0.36, 4.8, 1.35, 0x8B5CF6, 0.09 - i * 0.012, 15.5 + i * 1.15, 4.4, -19 - i * 0.8),
                    baseY: 4.4,
                    phase: i * 0.65 + 2.2
                });
            }

            leftBracketOuter = createAngularBracket([[-24, 2.2], [-18.5, 6.8], [-7.5, 6.8]], 0xEF233C, 0.20, -21);
            leftBracketInner = createAngularBracket([[-22.2, 1.8], [-17.6, 5.7], [-9.2, 5.7]], 0xEF233C, 0.10, -21.5);
            rightBracketOuter = createAngularBracket([[24, 2.2], [18.5, 6.8], [7.5, 6.8]], 0x8B5CF6, 0.22, -21);
            rightBracketInner = createAngularBracket([[22.2, 1.8], [17.6, 5.7], [9.2, 5.7]], 0x8B5CF6, 0.11, -21.5);

            createAngularBracket([[-6.0, 6.8], [-4.8, 6.2], [4.8, 6.2], [6.0, 6.8]], 0x8B5CF6, 0.12, -21);
        }

        let introRenderedOnce = false;

        function animate() {
            if (document.hidden) {
                rafId = null;
                return;
            }

            rafId = requestAnimationFrame(animate);
            // Pause heavy WebGL rendering while fullscreen intro covers the screen
            if (
                document.documentElement.classList.contains('intro-active') &&
                !window.__emsIntroOpening &&
                introRenderedOnce
            ) {
                clock.getDelta();
                return;
            }
            introRenderedOnce = true;
            const dt = Math.min(clock.getDelta(), 0.05);
            elapsed += dt;

            const lerpAlphaRaw = 1 - Math.exp(-8.5 * dt);
            currentMouseX += (targetMouseX - currentMouseX) * lerpAlphaRaw;
            currentMouseY += (targetMouseY - currentMouseY) * lerpAlphaRaw;

            if (isMatches) {
                // Slow autonomous 3D tilt/rotation over full-frame 16:9 arena without magnifying
                if (arenaPlane) {
                    arenaPlane.rotation.y = Math.sin(elapsed * 0.30) * 0.065;
                    arenaPlane.rotation.x = Math.cos(elapsed * 0.24) * 0.032;
                    arenaPlane.rotation.z = Math.sin(elapsed * 0.18) * 0.012;
                }
                camera.position.x = Math.sin(elapsed * 0.24) * 0.18;
                camera.position.y = Math.cos(elapsed * 0.20) * 0.09;
                camera.position.z = 10.0;
                camera.lookAt(0, 0, 0);

                arenaUniforms.uTime.value = elapsed;
                if (particleMat) particleMat.uniforms.uTime.value = elapsed;

                if (crossfading) {
                    const t = Math.min((elapsed - crossfadeStart) / CROSSFADE_DURATION, 1.0);
                    arenaUniforms.uCrossfade.value = t;
                    arenaUniforms.uScanPos.value = t;
                    if (t >= 1.0 && nextTexture) {
                        currentTexture = nextTexture;
                        arenaUniforms.uImage.value = nextTexture;
                        arenaUniforms.uCrossfadeTex.value = nextTexture;
                        arenaUniforms.uCrossfade.value = 0.0;
                        crossfading = false;
                        updateArenaLayout();
                    }
                }

                renderer.render(scene, camera);
            } else {
                camera.position.x = currentMouseX * 1.15;
                camera.position.y = 5.8 + currentMouseY * 0.6;
                camera.lookAt(currentMouseX * 0.35, -1.65, -6.5);

                sharedUniforms.uElapsed.value = elapsed;

                const barTime = elapsed * 0.65;
                for (let i = 0; i < slantedBars.length; i++) {
                    const bar = slantedBars[i];
                    bar.mesh.position.y = bar.baseY + Math.sin(barTime + bar.phase) * 0.22;
                }

                const bracketShift = Math.sin(elapsed * 0.25);
                if (leftBracketOuter) leftBracketOuter.position.x = bracketShift * 0.12;
                if (leftBracketInner) leftBracketInner.position.x = bracketShift * 0.08;
                if (rightBracketOuter) rightBracketOuter.position.x = -bracketShift * 0.12;
                if (rightBracketInner) rightBracketInner.position.x = -bracketShift * 0.08;

                renderer.render(scene, camera);
            }
        }

        document.addEventListener('visibilitychange', () => {
            if (document.hidden) {
                if (rafId !== null) {
                    cancelAnimationFrame(rafId);
                    rafId = null;
                }
            } else if (rafId === null) {
                clock.getDelta();
                animate();
            }
        });

        if (!document.hidden) {
            animate();
        } else {
            renderer.render(scene, camera);
        }
    }

    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', initBg3D);
    } else {
        initBg3D();
    }
})();
