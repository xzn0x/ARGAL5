/* ==========================================================================
   ARGAL - Interactive 3D Planetary Globe Engine
   Restored and preserved original Three.js planetary globe from LAK
   with zero-blank planet switching, preloaded NASA textures,
   and full interactive telemetry, raycasting, and marker systems.
   ========================================================================== */

(function(root) {
  'use strict';

  function createGlobeEngine() {
    let cv = null;
    let renderer = null;
    let scene = null;
    let camera = null;
    let globeStandGroup = null; // Tilts for latitude inclination (X axis)
    let planetSpinGroup = null; // Spins around polar axis (Y axis)
    let planetGroup = null;
    let planetMesh = null;
    let planetMaterial = null;
    let planetGeometry = null;
    let atmosphere = null;
    let starsGroup = null;

    let CW = 600;
    let rot = { lon: -90, lat: 0 };
    let target = null;
    let drag = null;
    let lastTime = performance.now();
    let autoRotate = true;
    let showLandmarks = false;
    let currentBody = 'mars';
    let currentLayer = 'visible';
    let selectedSite = null;
    let activeMatches = [];
    let activeFilterTier = 'all';

    const texCache = {};
    const textureReady = {};
    const raycaster = new THREE.Raycaster();
    const pointer = new THREE.Vector2();
    let markerMeshes = [];
    let markerSignature = '';

    const PLANET_RADIUS = 1.0;

    const PLANET_BASE_COLORS = {
      moon: 0x22252a,
      mars: 0x9e482b,
      earth: 0x1b446a
    };

    // Determine texture base path relative to current HTML location
    const isSubdir = typeof window !== 'undefined' && (
      window.location.pathname.includes('/mars/') ||
      window.location.pathname.includes('/moon/') ||
      window.location.pathname.includes('/earth/')
    );
    const TEXTURE_BASE = isSubdir ? '../globe/' : './globe/';

    const TEXTURE_SETS = {
      moon: {
        visible: TEXTURE_BASE + 'moon_visible.jpg',
        topo: TEXTURE_BASE + 'moon_topo.jpg',
        fallback: TEXTURE_BASE + 'moon.jpg',
        bump: TEXTURE_BASE + 'moon_bump.jpg',
        bumpScale: 0.03,
        roughness: 0.85,
        metalness: 0.02,
        layerNameVisible: 'NASA LRO WAC Global Photographic Mosaic (100m)',
        layerNameTopo: 'NASA LRO LOLA Topography Elevation (ClrShade DEM)'
      },
      mars: {
        visible: TEXTURE_BASE + 'mars_visible.jpg',
        topo: TEXTURE_BASE + 'mars_topo.jpg',
        fallback: TEXTURE_BASE + 'mars.jpg',
        bump: TEXTURE_BASE + 'mars_bump.jpg',
        bumpScale: 0.04,
        roughness: 0.82,
        metalness: 0.02,
        layerNameVisible: 'NASA Viking MDIM 2.1 Color Mosaic (232m)',
        layerNameTopo: 'NASA MGS MOLA Topography Elevation (463m)'
      },
      earth: {
        visible: TEXTURE_BASE + 'earth.png',
        topo: TEXTURE_BASE + 'earth.png',
        fallback: TEXTURE_BASE + 'earth.png',
        bump: null,
        bumpScale: 0,
        roughness: 0.65,
        metalness: 0.08,
        layerNameVisible: 'NASA Blue Marble NextGen (500m)',
        layerNameTopo: 'NASA Blue Marble Topographic Elevation & Relief'
      }
    };

    const textureLoader = new THREE.TextureLoader();

    function loadTexture(body, layer) {
      const cacheKey = `${body}_${layer}`;
      if (texCache[cacheKey]) return texCache[cacheKey];

      const cfg = TEXTURE_SETS[body] || TEXTURE_SETS.mars;
      const primaryPath = (layer === 'topo' && cfg.topo) ? cfg.topo : cfg.visible;

      const texture = textureLoader.load(
        primaryPath,
        (t) => {
          textureReady[cacheKey] = true;
          if (t && THREE.sRGBEncoding) t.encoding = THREE.sRGBEncoding;
          if (t && THREE.SRGBColorSpace) t.colorSpace = THREE.SRGBColorSpace;
          if (planetMesh && planetMesh.userData.body === body && planetMesh.userData.layer === layer && planetMaterial) {
            planetMaterial.map = t;
            planetMaterial.color.setHex(0xffffff);
            planetMaterial.needsUpdate = true;
          }
        },
        undefined,
        () => {
          // Fallback to single planet map if visible/topo specific file fails
          if (cfg.fallback && cfg.fallback !== primaryPath) {
            textureLoader.load(cfg.fallback, (fbTex) => {
              textureReady[cacheKey] = true;
              if (fbTex && THREE.sRGBEncoding) fbTex.encoding = THREE.sRGBEncoding;
              if (planetMesh && planetMesh.userData.body === body && planetMaterial) {
                planetMaterial.map = fbTex;
                planetMaterial.color.setHex(0xffffff);
                planetMaterial.needsUpdate = true;
              }
            });
          }
        }
      );

      if (texture && THREE.sRGBEncoding) texture.encoding = THREE.sRGBEncoding;
      if (texture && THREE.SRGBColorSpace) texture.colorSpace = THREE.SRGBColorSpace;
      texCache[cacheKey] = texture;
      return texture;
    }

    function loadBumpTexture(body) {
      const cfg = TEXTURE_SETS[body] || TEXTURE_SETS.mars;
      if (!cfg.bump) return null;

      const cacheKey = `bump_${body}`;
      if (texCache[cacheKey]) return texCache[cacheKey];

      const texture = textureLoader.load(cfg.bump, (t) => {
        textureReady[cacheKey] = true;
        if (planetMesh && planetMesh.userData.body === body && planetMaterial) {
          planetMaterial.bumpMap = t;
          planetMaterial.bumpScale = cfg.bumpScale;
          planetMaterial.needsUpdate = true;
        }
      });

      texCache[cacheKey] = texture;
      return texture;
    }

    function preloadAllTextures() {
      const bodies = ['mars', 'moon', 'earth'];
      bodies.forEach(b => {
        loadTexture(b, 'visible');
        loadTexture(b, 'topo');
        loadBumpTexture(b);
      });
    }

    function sitePosition(lat, lon, radius = 1.015) {
      const p = THREE.MathUtils.degToRad(lat);
      const l = THREE.MathUtils.degToRad(lon);

      return new THREE.Vector3(
        radius * Math.cos(p) * Math.cos(l),
        radius * Math.sin(p),
        -radius * Math.cos(p) * Math.sin(l)
      );
    }

    function createCelestialSurroundings() {
      starsGroup = new THREE.Group();
      scene.add(starsGroup);

      const starCount = 2400;
      const starGeo = new THREE.BufferGeometry();
      const starPositions = new Float32Array(starCount * 3);
      const starColors = new Float32Array(starCount * 3);

      const starPalettes = [
        new THREE.Color(0xa5c4d4), // Distant blue-white
        new THREE.Color(0xffffff), // Radiant white
        new THREE.Color(0xffe4cc), // Warm solar star
        new THREE.Color(0xd97757)  // Terracotta / red giant star
      ];

      for (let i = 0; i < starCount; i++) {
        const u = Math.random();
        const v = Math.random();
        const theta = u * 2.0 * Math.PI;
        const phi = Math.acos(2.0 * v - 1.0);
        const r = 36.0 + Math.random() * 12.0;

        starPositions[i * 3] = r * Math.sin(phi) * Math.cos(theta);
        starPositions[i * 3 + 1] = r * Math.sin(phi) * Math.sin(theta);
        starPositions[i * 3 + 2] = r * Math.cos(phi);

        const c = starPalettes[Math.floor(Math.random() * starPalettes.length)];
        starColors[i * 3] = c.r;
        starColors[i * 3 + 1] = c.g;
        starColors[i * 3 + 2] = c.b;
      }

      starGeo.setAttribute('position', new THREE.BufferAttribute(starPositions, 3));
      starGeo.setAttribute('color', new THREE.BufferAttribute(starColors, 3));

      const starMat = new THREE.PointsMaterial({
        size: 0.09,
        vertexColors: true,
        transparent: true,
        opacity: 0.88
      });

      const starField = new THREE.Points(starGeo, starMat);
      starsGroup.add(starField);
    }

    function updateAtmosphere(body) {
      if (atmosphere) {
        planetGroup.remove(atmosphere);
        atmosphere.geometry?.dispose();
        atmosphere.material?.dispose();
        atmosphere = null;
      }

      if (body === 'earth') {
        const atmosphereGeometry = new THREE.SphereGeometry(PLANET_RADIUS * 1.025, 64, 64);
        const atmosphereMaterial = new THREE.MeshBasicMaterial({
          color: 0x4c9fff,
          transparent: true,
          opacity: 0.14,
          side: THREE.FrontSide,
          depthWrite: false
        });
        atmosphere = new THREE.Mesh(atmosphereGeometry, atmosphereMaterial);
        planetGroup.add(atmosphere);
      } else if (body === 'mars') {
        const atmosphereGeometry = new THREE.SphereGeometry(PLANET_RADIUS * 1.018, 64, 64);
        const atmosphereMaterial = new THREE.MeshBasicMaterial({
          color: 0xcc7744,
          transparent: true,
          opacity: 0.10,
          side: THREE.FrontSide,
          depthWrite: false
        });
        atmosphere = new THREE.Mesh(atmosphereGeometry, atmosphereMaterial);
        planetGroup.add(atmosphere);
      }
    }

    function createOrUpdatePlanet(body, layer) {
      currentBody = body;
      currentLayer = layer || currentLayer || (body === 'earth' ? 'topo' : 'visible');

      const cfg = TEXTURE_SETS[body] || TEXTURE_SETS.mars;
      const texture = loadTexture(body, currentLayer);
      const bumpTexture = loadBumpTexture(body);
      const isReady = textureReady[`${body}_${currentLayer}`];
      const isThermal = currentLayer === 'thermal';
      const isEarthTopo = body === 'earth' && currentLayer === 'topo';

      if (!planetMesh) {
        const material = new THREE.MeshStandardMaterial({
          map: texture,
          bumpMap: bumpTexture,
          bumpScale: bumpTexture ? cfg.bumpScale : 0,
          roughness: cfg.roughness,
          metalness: cfg.metalness,
          color: isReady ? 0xffffff : (PLANET_BASE_COLORS[body] || 0xffffff)
        });

        material.userData = { thermal: isThermal, earthTopo: isEarthTopo };
        material.onBeforeCompile = (shader) => {
          shader.uniforms.uThermal = { get value() { return material.userData.thermal ? 1.0 : 0.0; } };
          shader.uniforms.uEarthTopo = { get value() { return material.userData.earthTopo ? 1.0 : 0.0; } };
          shader.fragmentShader = 'uniform float uThermal;\nuniform float uEarthTopo;\n' + shader.fragmentShader;
          shader.fragmentShader = shader.fragmentShader.replace(
            '#include <dithering_fragment>',
            `#include <dithering_fragment>
            if (uThermal > 0.5) {
              float v = clamp(dot(gl_FragColor.rgb, vec3(0.299, 0.587, 0.114)), 0.0, 1.0);
              vec3 c;
              if (v < 0.25) {
                c = mix(vec3(0.04, 0.0, 0.2), vec3(0.1, 0.1, 0.7), v / 0.25);
              } else if (v < 0.5) {
                c = mix(vec3(0.1, 0.1, 0.7), vec3(0.85, 0.1, 0.2), (v - 0.25) / 0.25);
              } else if (v < 0.75) {
                c = mix(vec3(0.85, 0.1, 0.2), vec3(1.0, 0.65, 0.0), (v - 0.5) / 0.25);
              } else {
                c = mix(vec3(1.0, 0.65, 0.0), vec3(1.0, 1.0, 0.95), (v - 0.75) / 0.25);
              }
              gl_FragColor = vec4(c, 1.0);
            } else if (uEarthTopo > 0.5) {
              float lum = dot(gl_FragColor.rgb, vec3(0.299, 0.587, 0.114));
              if (gl_FragColor.b > gl_FragColor.r && gl_FragColor.b > gl_FragColor.g) {
                gl_FragColor.rgb = mix(vec3(0.02, 0.08, 0.22), vec3(0.08, 0.30, 0.55), lum * 1.5);
              } else {
                gl_FragColor.rgb = mix(vec3(0.22, 0.40, 0.20), vec3(0.70, 0.55, 0.35), lum * 1.2);
              }
            }`
          );
        };

        planetMaterial = material;
        planetMesh = new THREE.Mesh(planetGeometry, material);
        planetMesh.userData.body = body;
        planetMesh.userData.layer = currentLayer;
        planetGroup.add(planetMesh);
      } else {
        planetMaterial.userData.thermal = isThermal;
        planetMaterial.userData.earthTopo = isEarthTopo;
        planetMaterial.map = texture;
        planetMaterial.color.setHex(isReady ? 0xffffff : (PLANET_BASE_COLORS[body] || 0xffffff));
        planetMaterial.bumpMap = bumpTexture;
        planetMaterial.bumpScale = bumpTexture ? cfg.bumpScale : 0;
        planetMaterial.roughness = cfg.roughness;
        planetMaterial.metalness = cfg.metalness;
        planetMaterial.needsUpdate = true;

        planetMesh.userData.body = body;
        planetMesh.userData.layer = currentLayer;
      }

      updateAtmosphere(body);
      markerSignature = ''; // trigger marker re-render
    }

    function clearMarkers() {
      markerMeshes.forEach(marker => {
        planetGroup.remove(marker);
        marker.geometry?.dispose();
        if (marker.material) {
          marker.material.map?.dispose();
          marker.material.dispose();
        }
      });
      markerMeshes = [];
    }

    function createLabel(text, bg = 'rgba(11, 15, 23, 0.88)', border = 'rgba(207, 125, 92, 0.65)') {
      const canvas = document.createElement('canvas');
      canvas.width = 512;
      canvas.height = 128;
      const ctx = canvas.getContext('2d');

      ctx.fillStyle = bg;
      ctx.beginPath();
      if (ctx.roundRect) {
        ctx.roundRect(8, 16, 496, 96, 16);
      } else {
        ctx.rect(8, 16, 496, 96);
      }
      ctx.fill();

      ctx.strokeStyle = border;
      ctx.lineWidth = 4;
      ctx.stroke();

      ctx.fillStyle = '#ffffff';
      ctx.font = 'bold 28px "Roboto", sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(text, 256, 64, 460);

      const texture = new THREE.CanvasTexture(canvas);
      if (THREE.sRGBEncoding) texture.encoding = THREE.sRGBEncoding;

      const material = new THREE.SpriteMaterial({
        map: texture,
        transparent: true,
        depthTest: true
      });

      const sprite = new THREE.Sprite(material);
      sprite.scale.set(0.65, 0.16, 1);
      return sprite;
    }

    function addMarkerPin(site, color = 0xdf8464) {
      if (!site) return;

      const groundPos = sitePosition(site.lat, site.lon, 1.006);
      const headPos = sitePosition(site.lat, site.lon, 1.050);
      const stemPos = sitePosition(site.lat, site.lon, 1.025);

      // 1. Inner ground beacon ring
      const ringGeo = new THREE.RingGeometry(0.026, 0.040, 32);
      const ringMat = new THREE.MeshBasicMaterial({
        color: 0xfbbf24,
        side: THREE.DoubleSide,
        transparent: true,
        opacity: 0.9
      });
      const ringMesh = new THREE.Mesh(ringGeo, ringMat);
      ringMesh.position.copy(groundPos);
      ringMesh.lookAt(new THREE.Vector3(0, 0, 0));
      ringMesh.userData.site = site;
      planetGroup.add(ringMesh);
      markerMeshes.push(ringMesh);

      // 2. Outer pulsing beacon ring
      const outerRingGeo = new THREE.RingGeometry(0.046, 0.056, 32);
      const outerRingMat = new THREE.MeshBasicMaterial({
        color: color,
        side: THREE.DoubleSide,
        transparent: true,
        opacity: 0.55
      });
      const outerRingMesh = new THREE.Mesh(outerRingGeo, outerRingMat);
      outerRingMesh.position.copy(sitePosition(site.lat, site.lon, 1.005));
      outerRingMesh.lookAt(new THREE.Vector3(0, 0, 0));
      outerRingMesh.userData.site = site;
      planetGroup.add(outerRingMesh);
      markerMeshes.push(outerRingMesh);

      // 3. Ground contact anchor dot
      const dotGeo = new THREE.SphereGeometry(0.010, 16, 16);
      const dotMat = new THREE.MeshBasicMaterial({ color: 0xffffff });
      const dotMesh = new THREE.Mesh(dotGeo, dotMat);
      dotMesh.position.copy(groundPos);
      dotMesh.userData.site = site;
      planetGroup.add(dotMesh);
      markerMeshes.push(dotMesh);

      // 4. Pin stem: cylinder connecting ground anchor to pin head
      const stemGeo = new THREE.CylinderGeometry(0.0035, 0.0015, 0.042, 8);
      const stemMat = new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.85 });
      const stemMesh = new THREE.Mesh(stemGeo, stemMat);
      stemMesh.position.copy(stemPos);
      stemMesh.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), stemPos.clone().normalize());
      stemMesh.userData.site = site;
      planetGroup.add(stemMesh);
      markerMeshes.push(stemMesh);

      // 5. Elevated Pin head
      const headGeo = new THREE.SphereGeometry(0.024, 20, 20);
      const headMat = new THREE.MeshBasicMaterial({
        color: color,
        transparent: true,
        opacity: 0.98
      });
      const headMesh = new THREE.Mesh(headGeo, headMat);
      headMesh.position.copy(headPos);
      headMesh.userData.site = site;
      planetGroup.add(headMesh);
      markerMeshes.push(headMesh);

      // 6. Pin head core highlight
      const coreGeo = new THREE.SphereGeometry(0.010, 12, 12);
      const coreMat = new THREE.MeshBasicMaterial({ color: 0xfff5ee });
      const coreMesh = new THREE.Mesh(coreGeo, coreMat);
      coreMesh.position.copy(sitePosition(site.lat, site.lon, 1.054));
      coreMesh.userData.site = site;
      planetGroup.add(coreMesh);
      markerMeshes.push(coreMesh);

      // 7. Hit proxy
      const hitGeo = new THREE.SphereGeometry(0.055, 8, 8);
      const hitMat = new THREE.MeshBasicMaterial({ visible: false });
      const hitMesh = new THREE.Mesh(hitGeo, hitMat);
      hitMesh.position.copy(stemPos);
      hitMesh.userData.site = site;
      planetGroup.add(hitMesh);
      markerMeshes.push(hitMesh);
    }

    function add3DYellowDot(site, isSelected = false) {
      if (!site) return;

      if (isSelected) {
        addMarkerPin(site, 0xdf8464);
        return;
      }

      const targetPos = sitePosition(site.lat, site.lon, 1.012);

      // Unselected landmark dot
      const sphereGeo = new THREE.SphereGeometry(0.014, 16, 16);
      const sphereMat = new THREE.MeshBasicMaterial({
        color: 0xd97706,
        transparent: true,
        opacity: 0.75
      });
      const sphereMesh = new THREE.Mesh(sphereGeo, sphereMat);
      sphereMesh.position.copy(targetPos);
      sphereMesh.userData.site = site;
      planetGroup.add(sphereMesh);
      markerMeshes.push(sphereMesh);

      // Invisible hit proxy with radius 0.045 for easy and accurate clicking
      const hitGeo = new THREE.SphereGeometry(0.045, 8, 8);
      const hitMat = new THREE.MeshBasicMaterial({ visible: false });
      const hitMesh = new THREE.Mesh(hitGeo, hitMat);
      hitMesh.position.copy(targetPos);
      hitMesh.userData.site = site;
      planetGroup.add(hitMesh);
      markerMeshes.push(hitMesh);
    }

    function updateMarkers() {
      const sig = [
        currentBody,
        selectedSite ? `${selectedSite.body}:${selectedSite.name}:${selectedSite.lat.toFixed(2)}:${selectedSite.lon.toFixed(2)}` : 'none',
        showLandmarks ? 'marks-on' : 'marks-off',
        activeMatches.length,
        activeFilterTier
      ].join('|');

      if (sig === markerSignature) return;
      markerSignature = sig;
      clearMarkers();

      const sitesData = window.ARGAL_SITES || {};

      // 1. Planetary Target (Moon / Mars)
      if (currentBody === 'moon' || currentBody === 'mars') {
        if (!showLandmarks) {
          if (selectedSite) {
            add3DYellowDot(selectedSite, true);
          }
          return;
        }

        const sites = sitesData[currentBody] || [];
        sites.forEach(site => {
          const isSelected = selectedSite && selectedSite.name === site.name;
          add3DYellowDot(site, isSelected);
        });

        if (selectedSite && !sites.some(s => s.name === selectedSite.name)) {
          add3DYellowDot(selectedSite, true);
        }
        return;
      }

      // 2. Earth: Points generated and colored according to matching score
      if (currentBody === 'earth') {
        const matches = activeMatches.length > 0 ? activeMatches : (sitesData.earth || []);

        matches.forEach((item, idx) => {
          const score = item.score !== undefined ? item.score : 75;

          // Score tier filtering
          if (activeFilterTier === 'high' && score < 80) return;
          if (activeFilterTier === 'good' && (score < 70 || score >= 80)) return;
          if (activeFilterTier === 'med' && (score < 60 || score >= 70)) return;

          const isPicked = selectedSite && selectedSite.name === item.name;

          let colorHex = 0x94a3b8;
          let radius = 0.020;
          if (score >= 80) {
            colorHex = 0x10b981; // Emerald
            radius = 0.028;
          } else if (score >= 70) {
            colorHex = 0x06b6d4; // Cyan
            radius = 0.024;
          } else if (score >= 60) {
            colorHex = 0xf59e0b; // Amber
            radius = 0.022;
          }

          if (isPicked) radius *= 1.4;

          const geo = new THREE.SphereGeometry(radius, 16, 16);
          const mat = new THREE.MeshBasicMaterial({
            color: new THREE.Color(colorHex),
            transparent: true,
            opacity: isPicked ? 1.0 : 0.88
          });

          const marker = new THREE.Mesh(geo, mat);
          marker.position.copy(sitePosition(item.lat, item.lon));
          marker.userData.site = item;
          marker.userData.index = idx;
          planetGroup.add(marker);
          markerMeshes.push(marker);

          // Hit proxy
          const hitGeo = new THREE.SphereGeometry(0.045, 8, 8);
          const hitMat = new THREE.MeshBasicMaterial({ visible: false });
          const hitMesh = new THREE.Mesh(hitGeo, hitMat);
          hitMesh.position.copy(sitePosition(item.lat, item.lon));
          hitMesh.userData.site = item;
          hitMesh.userData.index = idx;
          planetGroup.add(hitMesh);
          markerMeshes.push(hitMesh);

          if (isPicked) {
            addMarkerPin(item, colorHex);
          }
        });
      }
    }

    let callbacks = {
      onSelectSite: null,
      onPickCoordinate: null,
      onUpdateCenterCoords: null
    };

    function updateRotation(dt) {
      if (target) {
        rot.lon += (((target.lon - rot.lon + 540) % 360) - 180) * 0.08;
        rot.lat += (target.lat - rot.lat) * 0.08;

        if (Math.abs(target.lat - rot.lat) < 0.2 && Math.abs((((target.lon - rot.lon + 540) % 360) - 180)) < 0.2) {
          rot.lon = target.lon;
          rot.lat = target.lat;
          target = null;
        }
      } else if (!drag && autoRotate) {
        rot.lon -= dt * 0.012; // Natural continuous East-to-West axial planetary rotation
      }

      // Pitch tilt of viewing orientation around X (latitude inclination)
      if (globeStandGroup) {
        globeStandGroup.rotation.x = THREE.MathUtils.degToRad(rot.lat);
      }
      // Pure planetary rotation around polar axis (local Y)
      if (planetSpinGroup) {
        planetSpinGroup.rotation.y = THREE.MathUtils.degToRad(rot.lon);
      }

      // Celestial surroundings providing natural depth
      if (starsGroup) {
        starsGroup.rotation.y = THREE.MathUtils.degToRad(rot.lon * 0.12);
        starsGroup.rotation.x = THREE.MathUtils.degToRad(rot.lat * 0.12);
      }

      // Compute exact latitude & longitude at dead center of the viewport
      const centerLat = rot.lat;
      const centerLon = ((-90 - rot.lon) % 360 + 540) % 360 - 180;

      if (typeof callbacks.onUpdateCenterCoords === 'function') {
        callbacks.onUpdateCenterCoords(centerLat, centerLon);
      }

      // Update compass needle if present
      const compassNeedle = document.getElementById('compassNeedle');
      if (compassNeedle) {
        const needleTilt = rot.lat * 0.35;
        compassNeedle.style.transform = `rotate(${needleTilt}deg)`;
      }
    }

    function frame(now) {
      if (!renderer) return;

      const dt = now - lastTime;
      lastTime = now;

      updateRotation(dt);
      updateMarkers();
      renderer.render(scene, camera);
      requestAnimationFrame(frame);
    }

    function fit() {
      if (!renderer || !cv) return;
      const rect = cv.getBoundingClientRect();
      const parent = cv.parentElement;
      const width = Math.round(rect.width || (parent ? parent.clientWidth : 0) || 600);
      const height = Math.round(rect.height || (parent ? parent.clientHeight : 0) || 600);

      if (width <= 0 || height <= 0) return;
      CW = width;
      const pr = Math.min(window.devicePixelRatio || 1, 2);
      renderer.setPixelRatio(pr);
      renderer.setSize(width, height, false);
      camera.aspect = width / height;
      camera.updateProjectionMatrix();
    }

    function init(options = {}) {
      const canvasId = options.canvasId || 'marsGlobe';
      cv = document.getElementById(canvasId);
      if (!cv || !window.THREE) {
        console.error('[ARGAL Globe] Canvas #' + canvasId + ' or Three.js missing.');
        return null;
      }

      callbacks.onSelectSite = options.onSelectSite || null;
      callbacks.onPickCoordinate = options.onPickCoordinate || null;
      callbacks.onUpdateCenterCoords = options.onUpdateCenterCoords || null;

      currentBody = options.body || 'mars';
      currentLayer = options.layer || 'visible';
      selectedSite = options.initialSite || null;
      showLandmarks = options.showLandmarks !== undefined ? options.showLandmarks : false;

      scene = new THREE.Scene();
      camera = new THREE.PerspectiveCamera(36, 1, 0.1, 100);
      camera.position.set(0, 0, 3.45);

      renderer = new THREE.WebGLRenderer({
        canvas: cv,
        antialias: true,
        alpha: true,
        powerPreference: 'high-performance'
      });

      renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
      if (THREE.sRGBEncoding && renderer.outputEncoding !== undefined) {
        renderer.outputEncoding = THREE.sRGBEncoding;
      }
      if (THREE.SRGBColorSpace && renderer.outputColorSpace !== undefined) {
        renderer.outputColorSpace = THREE.SRGBColorSpace;
      }

      // Authentic NASA Trek lighting
      const ambient = new THREE.AmbientLight(0xffffff, 0.90);
      scene.add(ambient);

      const sunlight = new THREE.DirectionalLight(0xffffff, 0.35);
      sunlight.position.set(1.5, 2.0, 3.5);
      scene.add(sunlight);

      const fillLight = new THREE.DirectionalLight(0x94a3b8, 0.25);
      fillLight.position.set(-2.0, -1.0, 2.0);
      scene.add(fillLight);

      globeStandGroup = new THREE.Group();
      scene.add(globeStandGroup);

      planetSpinGroup = new THREE.Group();
      globeStandGroup.add(planetSpinGroup);
      planetGroup = planetSpinGroup;

      planetGeometry = new THREE.SphereGeometry(PLANET_RADIUS, 144, 144);

      createCelestialSurroundings();
      preloadAllTextures();
      createOrUpdatePlanet(currentBody, currentLayer);

      if (selectedSite) {
        rot = { lon: -90 - selectedSite.lon, lat: selectedSite.lat };
      }

      fit();
      window.addEventListener('resize', fit);
      if (window.ResizeObserver && cv) {
        const ro = new ResizeObserver(() => fit());
        if (cv.parentElement) ro.observe(cv.parentElement);
        ro.observe(cv);
      }
      requestAnimationFrame(fit);
      setTimeout(fit, 80);

      // Pointer event listeners for dragging, inertia & raycasting
      cv.addEventListener('pointerdown', e => {
        cv.setPointerCapture(e.pointerId);
        drag = { x: e.clientX, y: e.clientY, m: 0 };
        target = null;
        cv.style.cursor = 'grabbing';
      });

      window.addEventListener('pointermove', e => {
        if (!drag) return;

        const dx = e.clientX - drag.x;
        const dy = e.clientY - drag.y;
        drag.m += Math.abs(dx) + Math.abs(dy);
        drag.x = e.clientX;
        drag.y = e.clientY;

        const k = 57 / (CW * 0.44);
        rot.lon += dx * k;
        rot.lat = Math.max(-85, Math.min(85, rot.lat + dy * k));
      });

      window.addEventListener('pointerup', e => {
        if (!drag) return;
        const movement = drag.m;
        drag = null;
        cv.style.cursor = 'grab';

        if (movement > 5) return; // Ignore drag release

        const rect = cv.getBoundingClientRect();
        pointer.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
        pointer.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;

        raycaster.setFromCamera(pointer, camera);

        // 1. Check if user clicked directly on an existing marker
        const markerHits = raycaster.intersectObjects(markerMeshes, false);
        const hit = markerHits.find(h => h.object.userData.site);

        if (hit) {
          const site = hit.object.userData.site;
          selectedSite = site;
          autoRotate = false;
          target = { lon: -90 - site.lon, lat: site.lat };
          markerSignature = '';
          if (typeof callbacks.onSelectSite === 'function') {
            callbacks.onSelectSite(site);
          }
          return;
        }

        // 2. Click anywhere on planet sphere
        if (planetMesh) {
          const sphereHits = raycaster.intersectObject(planetMesh, false);
          if (sphereHits.length > 0) {
            const localPt = planetMesh.worldToLocal(sphereHits[0].point.clone());
            const r = localPt.length();
            const lat = Math.max(-89.9, Math.min(89.9, +(Math.asin(localPt.y / r) * 180 / Math.PI).toFixed(2)));
            let lon = +(Math.atan2(-localPt.z, localPt.x) * 180 / Math.PI).toFixed(2);

            // Snap to canonical benchmark site if near (2.5 deg)
            const snappedSite = window.findNearestBenchmarkSite ? window.findNearestBenchmarkSite(currentBody, lat, lon, 2.5) : null;
            if (snappedSite) {
              selectedSite = snappedSite;
              autoRotate = false;
              target = { lon: -90 - snappedSite.lon, lat: snappedSite.lat };
              markerSignature = '';
              if (typeof callbacks.onSelectSite === 'function') {
                callbacks.onSelectSite(snappedSite);
              }
            } else {
              autoRotate = false;
              target = { lon: -90 - lon, lat: lat };
              if (typeof callbacks.onPickCoordinate === 'function') {
                callbacks.onPickCoordinate(currentBody, lat, lon);
              }
            }
          }
        }
      });

      // Mouse wheel zoom
      cv.addEventListener('wheel', e => {
        e.preventDefault();
        if (e.deltaY < 0) {
          camera.position.z = Math.max(1.30, camera.position.z - 0.25);
        } else {
          camera.position.z = Math.min(5.5, camera.position.z + 0.30);
        }
      }, { passive: false });

      requestAnimationFrame(frame);

      return {
        flyTo: (lat, lon) => {
          target = { lon: -90 - lon, lat: lat };
          autoRotate = false;
        },
        selectSite: (site) => {
          selectedSite = site;
          if (site) {
            target = { lon: -90 - site.lon, lat: site.lat };
            autoRotate = false;
          } else {
            target = null;
            autoRotate = true;
          }
          markerSignature = '';
          updateMarkers();
        },
        getSelectedSite: () => selectedSite,
        setBody: (body) => {
          createOrUpdatePlanet(body, currentLayer);
        },
        setLayer: (layer) => {
          createOrUpdatePlanet(currentBody, layer);
        },
        toggleLandmarks: (force) => {
          showLandmarks = force !== undefined ? force : !showLandmarks;
          markerSignature = '';
          return showLandmarks;
        },
        isLandmarksOn: () => showLandmarks,
        zoomIn: () => {
          if (camera) camera.position.z = Math.max(1.30, camera.position.z - 0.30);
        },
        zoomOut: () => {
          if (camera) camera.position.z = Math.min(5.5, camera.position.z + 0.35);
        },
        resetOrientation: () => {
          target = { lon: -90, lat: 0 };
          if (camera) camera.position.set(0, 0, 3.45);
        },
        toggleAutoRotate: () => {
          autoRotate = !autoRotate;
          if (autoRotate) target = null;
          return autoRotate;
        },
        isAutoRotateOn: () => autoRotate,
        updateMatches: (matches, filterTier = 'all') => {
          activeMatches = matches || [];
          activeFilterTier = filterTier;
          markerSignature = '';
        },
        resize: fit
      };
    }

    return { init };
  }

  root.ArgalGlobe = createGlobeEngine();
})(window);
