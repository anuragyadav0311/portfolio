(() => {
    const intro = document.querySelector(".intro");
    const motion = matchMedia("(prefers-reduced-motion: reduce)");
    if (location.hash || motion.matches || !intro.showModal || !Element.prototype.animate) return;

    const veil = intro.querySelector(".intro-veil");
    const timer = intro.querySelector(".intro-timer");
    const cells = intro.querySelectorAll(".lattice i");
    const orbit = [0, 1, 2, 5, 8, 7, 6, 3];
    const loadingTime = 3800;
    const waveTime = 850;
    const animations = [];
    const events = new AbortController();
    const { signal } = events;
    let frame;
    let lastStep = -1;

    function finish() {
        events.abort();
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

    function reveal() {
        veil.querySelector(".lattice-loader").remove();
        veil.classList.add("is-opening");
        animate(veil, [
            { "--wave-radius": "-7%" },
            { "--wave-radius": "130%" },
        ], { duration: waveTime, easing: "cubic-bezier(.32,.06,.3,1)", fill: "forwards" });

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
            reveal();
            return;
        }

        const step = Math.floor(elapsed / 90);
        if (step !== lastStep) {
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
    window.addEventListener("scroll", finish, { signal, passive: true });
    frame = requestAnimationFrame(tick);
})();
