(() => {
    const contact = document.querySelector("#contact");
    const canvas = contact.querySelector(".grid-scan");
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const reduced = matchMedia("(prefers-reduced-motion: reduce)");
    const cells = 8;
    const depth = 3;
    const duration = 2400;
    const delay = 1600;
    const line = "#4d4757";
    const light = "#7dd3fc";
    const pointer = { x: 0, y: 0 };
    const pings = [];
    let width, height;
    let x = 0, y = 0;
    let elapsed = 0;
    let previous = 0;
    let visible = false;
    let frame, wake;

    function draw(now) {
        const mobile = width <= 670;
        const cx = width * ((mobile ? .57 : .8) + x * .075);
        const cy = height * ((mobile ? .17 : .44) + y * .1);
        const entrance = reduced.matches ? 1 : 1 - (1 - Math.min(elapsed / 850, 1)) ** 3;
        if (entrance < 1 || canvas.style.opacity !== "1") canvas.style.opacity = entrance;
        ctx.clearRect(0, 0, width, height);

        // Project the same rectangular cross-section at each depth in the room.
        function plane(z) {
            const scale = 1 / (1 + z * (.75 + .25 * entrance));
            return [cx * (1 - scale), cy * (1 - scale), width * scale, height * scale];
        }

        const [left, top, w, h] = plane(depth);
        const haze = ctx.createRadialGradient(cx, cy, 0, cx, cy, Math.max(w, h) * 1.4);
        haze.addColorStop(0, "#7dd3fc30");
        haze.addColorStop(1, "#7dd3fc00");
        ctx.fillStyle = haze;
        ctx.fillRect(0, 0, width, height);
        ctx.fillStyle = "#070811b3";
        ctx.fillRect(left, top, w, h);
        ctx.strokeStyle = line;
        ctx.lineWidth = 1;
        ctx.beginPath();
        for (let i = 1; i < cells; i++) {
            const f = i / cells;
            ctx.moveTo(left + f * w, top);
            ctx.lineTo(left + f * w, top + h);
            ctx.moveTo(left, top + f * h);
            ctx.lineTo(left + w, top + f * h);
        }
        ctx.globalAlpha = .4;
        ctx.stroke();

        const rays = new Path2D();
        const nodes = new Path2D();
        for (let i = 0; i <= cells; i++) {
            const f = i / cells;
            rays.moveTo(f * width, 0);
            rays.lineTo(left + f * w, top);
            rays.moveTo(f * width, height);
            rays.lineTo(left + f * w, top + h);
            if (i === 0 || i === cells) continue;
            rays.moveTo(0, f * height);
            rays.lineTo(left, top + f * h);
            rays.moveTo(width, f * height);
            rays.lineTo(left + w, top + f * h);
        }
        ctx.globalAlpha = 1;
        ctx.stroke(rays);
        for (let i = 1; i <= cells; i++) {
            const f = i / cells;
            const [a, b, rw, rh] = plane(depth * f);
            ctx.globalAlpha = 1 - .6 * f;
            ctx.strokeRect(a, b, rw, rh);
            const size = 2.6 - f;
            for (let j = 0; j < cells; j++) {
                const u = j / cells;
                nodes.rect(a + rw * u - size / 2, b - size / 2, size, size);
                nodes.rect(a + rw * (1 - u) - size / 2, b + rh - size / 2, size, size);
                nodes.rect(a - size / 2, b + rh * (1 - u) - size / 2, size, size);
                nodes.rect(a + rw - size / 2, b + rh * u - size / 2, size, size);
            }
        }
        ctx.globalAlpha = .7;
        ctx.fillStyle = "#c6c0d0";
        ctx.fill(nodes);
        ctx.globalAlpha = 1;

        const progress = elapsed % (duration + delay) / duration;
        if (!reduced.matches && progress < 1) {
            ctx.save();
            ctx.globalAlpha = Math.min(1, progress * 8, (1 - progress) * 7);
            const z = depth * (1 - progress);
            const rect = plane(z);
            ctx.shadowColor = light;
            ctx.shadowBlur = 18;
            ctx.lineWidth = 6;
            ctx.strokeStyle = "#7dd3fc40";
            ctx.strokeRect(...rect);
            ctx.strokeStyle = light;
            ctx.lineWidth = 1;
            ctx.strokeRect(...rect);
            ctx.shadowBlur = 0;

            // A short wake follows the scan along the wires and reflects on the floor.
            const [a, b, rw, rh] = rect;
            ctx.save();
            ctx.translate(a + rw / 2, b + rh);
            ctx.scale(rw * .6, height * .25);
            const reflection = ctx.createRadialGradient(0, 0, 0, 0, 0, 1);
            reflection.addColorStop(0, "#7dd3fc59");
            reflection.addColorStop(1, "#7dd3fc00");
            ctx.fillStyle = reflection;
            ctx.fillRect(-1, 0, 2, 1);
            ctx.restore();
            ctx.beginPath();
            ctx.rect(...rect);
            ctx.rect(...plane(Math.min(depth, z + .5)));
            ctx.clip("evenodd");
            ctx.lineWidth = 2;
            ctx.globalAlpha *= .6;
            ctx.stroke(rays);
            ctx.fillStyle = light;
            ctx.fill(nodes);
            ctx.restore();
        }

        for (const ping of pings) {
            const t = Math.max(0, (now - ping.start) / 900);
            const radius = Math.min(width, height) * .58 * (1 - (1 - t) ** 2);
            ctx.globalAlpha = (1 - t) ** 2;
            ctx.strokeStyle = light;
            ctx.beginPath();
            ctx.arc(ping.x, ping.y, radius, 0, Math.PI * 2);
            ctx.stroke();
            const pulse = ctx.createRadialGradient(ping.x, ping.y, 0, ping.x, ping.y, radius);
            pulse.addColorStop(0, "#7dd3fc00");
            pulse.addColorStop(.8, light);
            pulse.addColorStop(1, "#7dd3fc00");
            ctx.strokeStyle = pulse;
            ctx.fillStyle = pulse;
            ctx.stroke(rays);
            ctx.fill(nodes);
        }
        ctx.globalAlpha = 1;
    }

    function update(now) {
        const delta = previous ? now - previous : 0;
        previous = now;
        elapsed += delta;
        while (pings.length && now - pings[0].start >= 900) pings.shift();
        const ease = 1 - Math.exp(-delta / 150);
        x += (pointer.x - x) * ease;
        y += (pointer.y - y) * ease;
        draw(now);
        if (reduced.matches) return;
        const rest = elapsed % (duration + delay) - duration;
        if (rest >= 0 && !pings.length && Math.hypot(x - pointer.x, y - pointer.y) < .001) {
            wake = setTimeout(schedule, delay - rest);
        } else {
            frame = requestAnimationFrame(update);
        }
    }

    function schedule() {
        clearTimeout(wake);
        cancelAnimationFrame(frame);
        if (visible && !document.hidden) frame = requestAnimationFrame(update);
        else previous = 0;
    }

    new ResizeObserver(() => {
        const ratio = Math.min(devicePixelRatio, 2);
        width = canvas.clientWidth;
        height = canvas.clientHeight;
        canvas.width = width * ratio;
        canvas.height = height * ratio;
        ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
        schedule();
    }).observe(canvas);

    new IntersectionObserver(([entry]) => {
        visible = entry.isIntersecting;
        schedule();
    }).observe(contact);
    document.addEventListener("visibilitychange", schedule);
    reduced.addEventListener("change", () => {
        x = y = pointer.x = pointer.y = 0;
        pings.length = 0;
        previous = elapsed = 0;
        schedule();
    });
    contact.addEventListener("pointermove", event => {
        if (reduced.matches || event.pointerType === "touch") return;
        const bounds = canvas.getBoundingClientRect();
        pointer.x = (event.clientX - bounds.left) / width * 2 - 1;
        pointer.y = (event.clientY - bounds.top) / height * 2 - 1;
        schedule();
    });
    contact.addEventListener("pointerleave", () => {
        pointer.x = pointer.y = 0;
        schedule();
    });
    contact.addEventListener("click", event => {
        if (reduced.matches || event.target.closest("a")) return;
        const bounds = canvas.getBoundingClientRect();
        if (pings.length === 4) pings.shift();
        pings.push({ x: event.clientX - bounds.left, y: event.clientY - bounds.top, start: performance.now() });
        schedule();
    });
})();
