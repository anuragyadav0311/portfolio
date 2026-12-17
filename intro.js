(() => {
    const intro = document.querySelector(".intro");
    const motion = matchMedia("(prefers-reduced-motion: reduce)");
    const reloading = performance.getEntriesByType("navigation")[0]?.type === "reload";
    if (!intro.showModal || !Element.prototype.animate) return;
    if (!reloading && (location.hash || motion.matches)) return;

    // Prevent a restored scroll position or anchor jump from skipping the intro.
    const restoration = history.scrollRestoration;
    if (reloading) {
        history.scrollRestoration = "manual";
        if (location.hash) history.replaceState(history.state, "", location.href.split("#")[0]);
        window.scrollTo({ top: 0, behavior: "instant" });
    }

    const veil = intro.querySelector(".intro-veil");
    const timer = intro.querySelector(".intro-timer");
    const cells = intro.querySelectorAll(".lattice i");
    const orbit = [0, 1, 2, 5, 8, 7, 6, 3];
    const loadingTime = 2500;
    const waveTime = 1850;
    const animations = [];
    const events = new AbortController();
    const { signal } = events;
    let frame;
    let lastStep = -1;

    function finish() {
        events.abort();
        if (reloading) history.scrollRestoration = restoration;
        cancelAnimationFrame(frame);
        clearTimeout(failsafe);
        for (const animation of animations) animation.cancel();
        intro.close();
        intro.remove();
    }

    function animate(element, keyframes, options) {
        const animation = element.animate(keyframes, options);
        animations.push(animation);
        return animation;
    }

    function place({ element, bounds }, index) {
        const { left, top, width, height } = bounds;
        const x = left + width / 2;
        const y = top + height / 2;
        const cx = document.documentElement.clientWidth / 2;
        const cy = innerHeight / 2;

        // Fan out from the ripple, then carry each piece by its center.
        const angle = index * 2.4;
        const reach = Math.min(145, innerWidth * .19);
        const dx = Math.max(18 - x, Math.min(cx * 2 - 18 - x, Math.cos(angle) * reach));
        const dy = Math.max(18 - y, Math.min(innerHeight - 18 - y, Math.sin(angle) * reach));
        const delay = waveTime + index * 56;
        const approach = 430;
        const carry = 540;
        const ease = "cubic-bezier(.22,.8,.22,1)";
        const cursor = intro.querySelector("template").content.firstElementChild.cloneNode(true);
        cursor.style.color = ["#d49551", "#a4b9a0", "#bb7967", "#c4a0c4"][index % 4];
        intro.append(cursor);

        animate(cursor, [
            { translate: `${cx}px ${cy}px`, scale: .2, rotate: "-30deg", opacity: 0 },
            { translate: `${(cx + x) / 2 - dy * .6}px ${(cy + y) / 2 + dx * .6}px`, scale: 1, opacity: 1, offset: .42 },
            { translate: `${x + dx}px ${y + dy}px`, scale: .82, rotate: "0deg", opacity: 1 },
        ], { delay, duration: approach, easing: "ease-in-out" });

        const pickup = delay + approach;
        animate(element, [
            { translate: `${dx}px ${dy}px`, scale: .62, opacity: 0 },
            { opacity: 1, offset: .42 },
            { translate: "0 0", scale: 1, opacity: 1 },
        ], { delay: pickup, duration: carry, easing: ease, fill: "backwards" });
        animate(cursor, [
            { translate: `${x + dx}px ${y + dy}px`, scale: .82, opacity: 1 },
            { translate: `${x}px ${y}px`, scale: 1, opacity: 1 },
        ], { delay: pickup, duration: carry, easing: ease });
        return animate(cursor, [
            { translate: `${x}px ${y}px`, scale: 1, opacity: 1 },
            { translate: `${x}px ${y}px`, scale: .74, opacity: 1, offset: .32 },
            { translate: `${x + 22}px ${y + 26}px`, scale: .35, opacity: 0 },
        ], { delay: pickup + carry, duration: 240 });
    }

    function ripple() {
        const canvas = document.createElement("canvas");
        const ctx = canvas.getContext("2d");
        if (!ctx) return;
        const width = veil.clientWidth;
        const height = veil.clientHeight;
        const ratio = Math.min(devicePixelRatio, 1.5);
        canvas.width = width * ratio;
        canvas.height = height * ratio;
        veil.append(canvas);
        ctx.scale(ratio, ratio);
        ctx.translate(width / 2, height / 2);
        const extent = Math.hypot(width, height) / 2;
        const ink = getComputedStyle(veil).getPropertyValue("--ink");
        const start = performance.now();

        // Counter-rotating waves give the leading edge and its echoes different shapes.
        function contour(radius, phase) {
            const path = new Path2D();
            const amplitude = Math.min(radius * .13, Math.min(width, height) * .07);
            for (let i = 0; i < 240; i++) {
                const angle = i * Math.PI / 120;
                const bend = .75 * Math.sin(5 * angle + phase)
                    + .45 * Math.sin(8 * angle - phase * .8)
                    + .35 * Math.sin(3 * angle - phase * .5);
                const r = radius + amplitude * bend;
                path.lineTo(r * Math.cos(angle), r * Math.sin(angle));
            }
            path.closePath();
            return path;
        }

        function draw(now) {
            const t = Math.max(0, (now - start) / waveTime);
            if (t >= 1) {
                canvas.remove();
                return;
            }
            const radius = extent * 1.26 * t;
            const phase = t * Math.PI * 2;
            const front = contour(radius, phase);
            const cover = new Path2D(front);
            cover.rect(-width / 2, -height / 2, width, height);
            ctx.clearRect(-width / 2, -height / 2, width, height);
            ctx.fillStyle = ink;
            ctx.fill(cover, "evenodd");

            ctx.save();
            ctx.globalAlpha = Math.min(1, t * 10, (1 - t) * 8);
            ctx.shadowColor = "#f1c586";
            ctx.shadowBlur = 22 * ratio;
            ctx.strokeStyle = "#f1c58645";
            ctx.lineWidth = 9;
            ctx.stroke(front);
            ctx.shadowBlur = 0;
            ctx.lineWidth = 2;
            ctx.strokeStyle = "#ffebbd";
            ctx.stroke(front);
            ctx.lineWidth = 1;
            ctx.strokeStyle = "#ffe6b982";
            ctx.stroke(contour(radius * .93, phase - .55));
            ctx.strokeStyle = "#f1c5864d";
            ctx.stroke(contour(radius * .84, phase - 1.1));
            ctx.restore();
            frame = requestAnimationFrame(draw);
        }
        draw(start);
    }

    function reveal() {
        veil.querySelector(".lattice-loader").remove();
        veil.classList.add("is-opening");
        ripple();

        const pieces = [
            ".hero-inset", ".hero-name", ".hero-surname", ".hero-copy .eyebrow",
            ".hero-sculpture", ".hero-terminal", ".hero-summary", ".brand", ".site-nav",
            ".resume-link", ".hero-actions a:first-child", ".hero-actions a:last-child", ".hero-footer",
        ];
        const targets = pieces.map(selector => document.querySelector(selector));
        const layout = targets.map(element => ({ element, bounds: element.getBoundingClientRect() }));
        const drops = layout.map(place);
        drops.at(-1).onfinish = finish;
        window.addEventListener("resize", finish, { signal });
    }

    function tick(now) {
        const elapsed = Math.max(0, now - start);
        if (elapsed >= loadingTime) {
            if (motion.matches) finish();
            else reveal();
            return;
        }

        const step = Math.floor(elapsed / 90);
        if (!motion.matches && step !== lastStep) {
            lastStep = step;
            orbit.forEach((cell, i) => {
                const age = (step - i + orbit.length) % orbit.length;
                cells[cell].style.opacity = [1, .66, .38][age] ?? .15;
            });
        }
        const time = (elapsed / 1000).toFixed(1) + "s";
        if (timer.textContent !== time) timer.textContent = time;
        frame = requestAnimationFrame(tick);
    }

    intro.showModal();
    intro.focus();
    const start = performance.now();
    const failsafe = setTimeout(finish, 8000);
    intro.querySelector("button").addEventListener("click", finish, { signal });
    intro.addEventListener("cancel", finish, { signal });
    motion.addEventListener("change", finish, { signal });
    window.addEventListener("pagehide", finish, { signal });
    window.addEventListener("hashchange", finish, { signal });
    window.addEventListener("scroll", () => {
        if (scrollY !== 0) finish();
    }, { signal, passive: true });
    frame = requestAnimationFrame(tick);
})();
