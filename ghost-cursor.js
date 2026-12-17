(() => {
    const about = document.getElementById("about");
    const canvas = about.querySelector(".ghost-cursor");
    const context = canvas.getContext("2d");
    if (!context) return;

    const reducedMotion = matchMedia("(prefers-reduced-motion: reduce)");
    const color = "#B497CF";
    const size = 80;
    const trailLength = 50;
    const inertia = .5;
    const fadeDelay = 1000;
    const fadeDuration = 1500;
    const puffDuration = 640;
    const trail = [];
    const puffs = [];
    let pointer = null;
    let lastInput = 0;
    let lastFrame = 0;
    let frame = 0;

    const sprite = document.createElement("canvas");
    sprite.width = sprite.height = 96;
    const brush = sprite.getContext("2d");
    if (!brush) return;
    const glow = brush.createRadialGradient(48, 48, 0, 48, 48, 48);
    glow.addColorStop(0, color + "ad");
    glow.addColorStop(.28, color + "60");
    glow.addColorStop(.65, color + "18");
    glow.addColorStop(1, color + "00");
    brush.fillStyle = glow;
    brush.fillRect(0, 0, 96, 96);
    brush.globalCompositeOperation = "source-atop";
    brush.globalAlpha = .05;
    brush.fillStyle = "#fff";
    for (let index = 0; index < 96; index++) {
        brush.fillRect(index * 37 % 96, index * 53 % 96, 1, 1);
    }

    function drawGlow(x, y, diameter, opacity) {
        context.globalAlpha = opacity;
        context.drawImage(sprite, x - diameter / 2, y - diameter / 2, diameter, diameter);
    }

    function schedule() {
        if (!frame && !reducedMotion.matches) frame = requestAnimationFrame(render);
    }

    function render(now) {
        frame = 0;
        const width = canvas.clientWidth;
        const height = canvas.clientHeight;
        const density = Math.min(devicePixelRatio, 1.5);
        const pixelWidth = Math.round(width * density);
        const pixelHeight = Math.round(height * density);
        if (canvas.width !== pixelWidth || canvas.height !== pixelHeight) {
            canvas.width = pixelWidth;
            canvas.height = pixelHeight;
        }

        context.setTransform(density, 0, 0, density, 0, 0);
        context.clearRect(0, 0, width, height);
        const bounds = about.getBoundingClientRect();
        if (bounds.bottom <= 0 || bounds.top >= height || reducedMotion.matches) {
            reset();
            return;
        }

        const elapsed = lastFrame ? now - lastFrame : 16.7;
        lastFrame = now;
        const fade = Math.max(0, Math.min(1, 1 - (now - lastInput - fadeDelay) / fadeDuration));
        if (pointer && fade > 0) {
            const head = trail[0];
            const follow = 1 - Math.pow(inertia, elapsed / 32);
            const x = head ? head.x + (pointer.x - head.x) * follow : pointer.x;
            const y = head ? head.y + (pointer.y - head.y) * follow : pointer.y;
            if (!head || Math.hypot(x - head.x, y - head.y) > .7) {
                trail.unshift({ x, y });
                if (trail.length > trailLength) trail.pop();
            }
        } else {
            trail.length = 0;
            pointer = null;
        }

        context.save();
        context.beginPath();
        context.rect(bounds.left, bounds.top, bounds.width, bounds.height);
        context.clip();
        for (let index = trail.length - 1; index >= 0; index--) {
            const point = trail[index];
            const weight = 1 - index / trailLength;
            const wobble = Math.sin(now / 230 - index * .31) * (1 - weight) * 9;
            drawGlow(point.x + wobble, point.y + wobble * .6, size * (.42 + weight * .58),
                fade * (index === 0 ? .48 : .12 * weight));
        }
        while (puffs.length && now - puffs[0].time >= puffDuration) puffs.shift();
        for (const puff of puffs) {
            const progress = Math.max(0, (now - puff.time) / puffDuration);
            const spread = (1 - Math.pow(1 - progress, 3)) * 42;
            for (let ray = 0; ray < 7; ray++) {
                const angle = ray * 2 * Math.PI / 7;
                drawGlow(puff.x + Math.cos(angle) * spread, puff.y + Math.sin(angle) * spread,
                    size * (.28 + progress * .48), (1 - progress) * .27);
            }
        }
        context.restore();
        if (trail.length || puffs.length) schedule();
        else lastFrame = 0;
    }

    function reset() {
        cancelAnimationFrame(frame);
        frame = lastFrame = 0;
        trail.length = puffs.length = 0;
        pointer = null;
        context.clearRect(0, 0, canvas.clientWidth, canvas.clientHeight);
    }

    function followPointer(event) {
        if (event.pointerType !== "mouse" || reducedMotion.matches) return;
        pointer = { x: event.clientX, y: event.clientY };
        const now = performance.now();
        if (!trail.length && !puffs.length) puffs.push({ ...pointer, time: now });
        lastInput = now;
        schedule();
    }

    about.addEventListener("pointermove", followPointer);
    about.addEventListener("pointerdown", (event) => {
        if (event.pointerType !== "mouse" || event.button !== 0 || reducedMotion.matches) return;
        puffs.push({ x: event.clientX, y: event.clientY, time: performance.now() });
        schedule();
    });
    reducedMotion.addEventListener("change", reset);
    document.addEventListener("visibilitychange", () => {
        if (document.hidden) reset();
    });
})();
