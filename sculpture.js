(() => {
    const vertexSource = `
        attribute vec3 position;
        attribute vec3 normal;
        uniform vec2 rotation;
        varying vec3 surfaceNormal;
        varying vec3 surfacePoint;

        vec3 orient(vec3 point) {
            float pitchSin = sin(rotation.x);
            float pitchCos = cos(rotation.x);
            float yawSin = sin(rotation.y);
            float yawCos = cos(rotation.y);
            vec3 pitched = vec3(point.x, pitchCos * point.y - pitchSin * point.z, pitchSin * point.y + pitchCos * point.z);
            return vec3(yawCos * pitched.x + yawSin * pitched.z, pitched.y, -yawSin * pitched.x + yawCos * pitched.z);
        }

        void main() {
            surfacePoint = orient(position) - vec3(0.0, 0.0, 4.6);
            surfaceNormal = orient(normal);
            float depth = -surfacePoint.z;
            gl_Position = vec4(surfacePoint.xy * 2.48, 1.04 * depth - 0.41, depth);
        }
    `;

    const fragmentSource = `
        precision mediump float;
        varying vec3 surfaceNormal;
        varying vec3 surfacePoint;

        void main() {
            vec3 normalDirection = normalize(surfaceNormal);
            vec3 viewDirection = normalize(-surfacePoint);
            vec3 reflected = reflect(-viewDirection, normalDirection);
            float rim = pow(1.0 - max(dot(viewDirection, normalDirection), 0.0), 3.0);
            float horizon = smoothstep(-0.16, -0.03, reflected.y);
            vec3 floorColor = mix(vec3(0.055, 0.032, 0.058), vec3(0.23, 0.29, 0.24), 0.5 + 0.5 * reflected.x);
            vec3 skyColor = mix(vec3(0.36, 0.24, 0.12), vec3(0.85, 0.72, 0.56), smoothstep(0.02, 0.93, reflected.y));
            vec3 chrome = mix(floorColor, skyColor, horizon);

            float strip = 1.0 - smoothstep(0.035, 0.13, abs(reflected.y + 0.10 - reflected.x * 0.29));
            float key = pow(max(dot(reflected, normalize(vec3(-0.52, 0.58, 0.66))), 0.0), 20.0);
            float fill = pow(max(dot(reflected, normalize(vec3(0.76, 0.06, 0.65))), 0.0), 10.0);
            chrome += strip * vec3(0.86, 0.68, 0.43);
            chrome += key * vec3(1.0, 0.86, 0.69) + fill * vec3(0.48, 0.39, 0.22);
            chrome += rim * mix(vec3(0.34, 0.42, 0.30), vec3(0.61, 0.36, 0.20), smoothstep(-0.9, 0.9, reflected.x));

            gl_FragColor = vec4(min(chrome, vec3(1.0)), 1.0);
        }
    `;

    function normalize(vector) {
        const length = Math.hypot(...vector);
        return vector.map((value) => value / length);
    }

    function cross([x1, y1, z1], [x2, y2, z2]) {
        return [y1 * z2 - z1 * y2, z1 * x2 - x1 * z2, x1 * y2 - y1 * x2];
    }

    function difference(left, right) {
        return left.map((value, index) => value - right[index]);
    }

    function tubePoint(step, ring) {
        // Sweep a twisted elliptical cross-section around a closed trefoil.
        const sweep = 2 * step;
        const lobe = 3 * step;
        const radius = .96 + .32 * Math.cos(lobe);
        const radiusChange = -.96 * Math.sin(lobe);
        const center = [radius * Math.cos(sweep), radius * Math.sin(sweep), .42 * Math.sin(lobe)];
        const tangent = normalize([
            radiusChange * Math.cos(sweep) - 2 * radius * Math.sin(sweep),
            radiusChange * Math.sin(sweep) + 2 * radius * Math.cos(sweep),
            1.26 * Math.cos(lobe),
        ]);
        const across = normalize([tangent[1], -tangent[0], 0]);
        const binormal = cross(tangent, across);
        const twist = ring + step + .28 * Math.sin(lobe);
        const wide = (.26 + .045 * Math.cos(lobe)) * Math.cos(twist);
        const narrow = .15 * Math.sin(twist);
        return center.map((value, axis) => value + wide * across[axis] + narrow * binormal[axis]);
    }

    function buildMesh() {
        const steps = 144;
        const sides = 28;
        const turn = Math.PI * 2;
        const vertices = new Float32Array(steps * sides * 6);
        const faces = new Uint16Array(steps * sides * 6);

        for (let row = 0; row < steps; row++) {
            const step = row * turn / steps;
            for (let column = 0; column < sides; column++) {
                const ring = column * turn / sides;
                const index = row * sides + column;
                const around = difference(tubePoint(step, ring + .002), tubePoint(step, ring - .002));
                const along = difference(tubePoint(step + .002, ring), tubePoint(step - .002, ring));
                vertices.set([...tubePoint(step, ring), ...normalize(cross(around, along))], index * 6);

                const nextRow = (row + 1) % steps * sides;
                const nextColumn = (column + 1) % sides;
                const across = row * sides + nextColumn;
                faces.set([index, across, nextRow + column, across, nextRow + nextColumn, nextRow + column], index * 6);
            }
        }

        return { vertices, faces };
    }

    function compileShader(gl, type, source) {
        const shader = gl.createShader(type);
        gl.shaderSource(shader, source);
        gl.compileShader(shader);
        if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
            throw new Error(gl.getShaderInfoLog(shader) || "The sculpture shader could not compile.");
        }
        return shader;
    }

    function createRenderer(canvas) {
        const gl = canvas.getContext("webgl", { antialias: true, powerPreference: "low-power" });
        if (!gl) return null;

        const vertex = compileShader(gl, gl.VERTEX_SHADER, vertexSource);
        const fragment = compileShader(gl, gl.FRAGMENT_SHADER, fragmentSource);
        const program = gl.createProgram();
        gl.attachShader(program, vertex);
        gl.attachShader(program, fragment);
        gl.linkProgram(program);
        gl.deleteShader(vertex);
        gl.deleteShader(fragment);
        if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
            throw new Error(gl.getProgramInfoLog(program) || "The sculpture shaders could not link.");
        }

        const { vertices, faces } = buildMesh();
        gl.useProgram(program);
        gl.enable(gl.DEPTH_TEST);
        gl.enable(gl.CULL_FACE);
        gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
        gl.bufferData(gl.ARRAY_BUFFER, vertices, gl.STATIC_DRAW);
        gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, gl.createBuffer());
        gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, faces, gl.STATIC_DRAW);

        for (const [name, offset] of [["position", 0], ["normal", 3]]) {
            const attribute = gl.getAttribLocation(program, name);
            gl.enableVertexAttribArray(attribute);
            gl.vertexAttribPointer(attribute, 3, gl.FLOAT, false, 6 * Float32Array.BYTES_PER_ELEMENT,
                offset * Float32Array.BYTES_PER_ELEMENT);
        }
        const rotation = gl.getUniformLocation(program, "rotation");

        return (pitch, yaw) => {
            const resolution = Math.max(1, Math.round(canvas.clientWidth * Math.min(devicePixelRatio, 1.75)));
            if (canvas.width !== resolution || canvas.height !== resolution) {
                canvas.width = resolution;
                canvas.height = resolution;
            }
            gl.viewport(0, 0, resolution, resolution);
            gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
            gl.uniform2f(rotation, pitch, yaw);
            gl.drawElements(gl.TRIANGLES, faces.length, gl.UNSIGNED_SHORT, 0);
        };
    }

    const sculpture = document.querySelector(".hero-sculpture");
    const surface = sculpture.querySelector(".sculpture-view");
    const canvas = sculpture.querySelector("canvas");
    const hero = sculpture.closest(".hero");
    const tools = sculpture.querySelector(".sculpture-tools");
    const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
    const initial = { pitch: .42, yaw: -.26 };
    const current = { ...initial };
    const target = { ...initial };
    let draw = null;
    let frame = 0;
    let drag = null;

    function refresh() {
        if (!draw || frame) return;
        frame = requestAnimationFrame(function render() {
            frame = 0;
            const steady = Math.abs(target.pitch - current.pitch) + Math.abs(target.yaw - current.yaw) < .002;
            const amount = steady || reducedMotion.matches ? 1 : .23;
            current.pitch += (target.pitch - current.pitch) * amount;
            current.yaw += (target.yaw - current.yaw) * amount;
            const progress = reducedMotion.matches ? 0 : Math.min(1, Math.max(0, scrollY / hero.offsetHeight));
            draw(current.pitch - progress * .35, current.yaw + progress * 1.45);
            if (amount !== 1) refresh();
        });
    }

    function rotate(pitch, yaw) {
        target.pitch = Math.max(-1.27, Math.min(1.27, target.pitch + pitch));
        target.yaw += yaw;
        refresh();
    }

    function reset() {
        current.yaw %= 2 * Math.PI;
        if (current.yaw > Math.PI) current.yaw -= 2 * Math.PI;
        if (current.yaw < -Math.PI) current.yaw += 2 * Math.PI;
        Object.assign(target, initial);
        refresh();
    }

    function initialize() {
        try {
            draw = createRenderer(canvas);
        } catch (error) {
            console.warn("Interactive sculpture could not start.", error);
            draw = null;
        }
        if (!draw) return;
        sculpture.setAttribute("data-live", "");
        surface.setAttribute("tabindex", "0");
        surface.setAttribute("role", "group");
        surface.setAttribute("aria-label", "3D chrome sculpture. Use the arrow keys to rotate and Home to reset.");
        tools.hidden = false;
        refresh();
    }

    initialize();
    if (!draw) return;

    for (const button of tools.querySelectorAll("[data-rotation]")) {
        button.addEventListener("click", () => rotate(0, Number(button.dataset.rotation) * .55));
    }
    tools.querySelector("[data-reset]").addEventListener("click", reset);

    surface.addEventListener("keydown", (event) => {
        const step = .23;
        const arrows = {
            ArrowLeft: [0, -step],
            ArrowRight: [0, step],
            ArrowUp: [-step, 0],
            ArrowDown: [step, 0],
        };
        if (Object.hasOwn(arrows, event.key)) rotate(...arrows[event.key]);
        else if (event.key === "Home") reset();
        else return;
        event.preventDefault();
    });

    surface.addEventListener("pointerdown", (event) => {
        if (!draw || drag || !event.isPrimary || event.button !== 0) return;
        drag = { id: event.pointerId, x: event.clientX, y: event.clientY };
        surface.setPointerCapture(event.pointerId);
        surface.setAttribute("data-dragging", "");
    });
    surface.addEventListener("pointermove", (event) => {
        if (event.pointerId !== drag?.id) return;
        rotate((event.clientY - drag.y) * .012, (event.clientX - drag.x) * .012);
        drag.x = event.clientX;
        drag.y = event.clientY;
    });
    surface.addEventListener("lostpointercapture", (event) => {
        if (event.pointerId !== drag?.id) return;
        drag = null;
        surface.removeAttribute("data-dragging");
    });

    new ResizeObserver(refresh).observe(canvas);
    window.addEventListener("scroll", () => {
        if (!reducedMotion.matches && scrollY < hero.offsetHeight + hero.offsetTop) refresh();
    }, { passive: true });
    reducedMotion.addEventListener("change", refresh);
    canvas.addEventListener("webglcontextlost", (event) => {
        event.preventDefault();
        cancelAnimationFrame(frame);
        frame = 0;
        draw = null;
        drag = null;
        sculpture.removeAttribute("data-live");
        surface.removeAttribute("data-dragging");
        surface.removeAttribute("tabindex");
        surface.removeAttribute("role");
        surface.removeAttribute("aria-label");
        tools.hidden = true;
    });
    canvas.addEventListener("webglcontextrestored", initialize);
})();
