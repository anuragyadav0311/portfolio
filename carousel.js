for (const carousel of document.querySelectorAll(".profile-carousel")) {
    const track = carousel.querySelector(".profile-cards");
    const cards = [...track.children];
    const controls = carousel.querySelector(".carousel-controls");
    const count = carousel.querySelector(".carousel-count");
    const play = carousel.querySelector(".carousel-play");
    const status = carousel.querySelector(".carousel-status");
    const reducedMotion = matchMedia("(prefers-reduced-motion: reduce)");
    let position = 0;
    let target = null;
    let cardWidth = 0;
    let active = -1;
    let visible = false;
    let hovered = false;
    let focused = false;
    let playing = !reducedMotion.matches;
    let frame = 0;
    let lastFrame = 0;
    let lastAction = performance.now();
    let drag = null;
    let suppressClick = false;

    const wrap = (value) => ((value % cards.length) + cards.length) % cards.length;
    const nearest = (index) => wrap(index - position + cards.length / 2) - cards.length / 2;

    function paint() {
        const radius = (cardWidth + 25) * .99;
        for (const [index, card] of cards.entries()) {
            const offset = nearest(index);
            const angle = offset * .73;
            const distance = Math.abs(offset);
            const x = Math.sin(angle) * radius;
            const z = (Math.cos(angle) - 1) * radius;
            card.style.transform = `translate3d(${x}px,${distance * 5}px,${z}px) rotateY(${-angle}rad) rotateZ(${-offset * 5}deg)`;
            card.style.opacity = Math.max(0, Math.min(1 - distance * .31, (1.86 - distance) * 3));
            card.style.zIndex = String(Math.ceil((cards.length - distance) * 100));
            card.style.visibility = distance < 1.86 ? "visible" : "hidden";
        }
        const index = wrap(Math.round(position));
        if (active !== index) {
            active = index;
            count.textContent = `${index + 1} / ${cards.length}`;
        }
    }

    function wake() {
        if (frame || !visible || document.hidden) return;
        if (target === null && (!playing || hovered || focused || drag)) return;
        frame = requestAnimationFrame(tick);
    }

    function tick(now) {
        frame = 0;
        const elapsed = lastFrame ? Math.min(now - lastFrame, 40) : 0;
        lastFrame = now;
        if (target !== null) {
            const remaining = target - position;
            if (Math.abs(remaining) < .004 || reducedMotion.matches) {
                position = wrap(target);
                target = null;
            } else {
                position += remaining * (1 - Math.exp(-elapsed / 85));
            }
        } else if (now - lastAction >= 3000) {
            position = wrap(position + elapsed * .014 / (cardWidth + 25));
        }
        paint();
        wake();
        if (!frame) lastFrame = 0;
    }

    function select(index) {
        lastAction = performance.now();
        const cardIndex = wrap(index);
        target = position + nearest(index);
        status.textContent = `${cards[cardIndex].querySelector("h4").textContent}, ${cardIndex + 1} of ${cards.length}`;
        if (reducedMotion.matches || !visible) {
            position = cardIndex;
            target = null;
            paint();
        }
        wake();
    }

    function updatePlay() {
        play.textContent = playing ? "Pause" : "Play";
        play.disabled = reducedMotion.matches;
        if (play.disabled) play.title = "Autoplay is off with reduced motion";
        else play.removeAttribute("title");
        wake();
    }

    controls.addEventListener("click", (event) => {
        const button = event.target.closest("button");
        if (!button) return;
        if (button === play) {
            playing = !playing;
            lastAction = performance.now();
            updatePlay();
        } else {
            select(Math.round(target ?? position) + Number(button.dataset.carouselStep));
        }
    });

    carousel.addEventListener("keydown", (event) => {
        if (event.key !== "ArrowLeft" && event.key !== "ArrowRight") return;
        event.preventDefault();
        select(Math.round(target ?? position) + (event.key === "ArrowRight" ? 1 : -1));
    });
    track.addEventListener("focus", () => { focused = true; });
    track.addEventListener("blur", () => {
        focused = false;
        wake();
    });
    track.addEventListener("pointerenter", (event) => { hovered = event.pointerType === "mouse"; });
    track.addEventListener("pointerleave", () => {
        hovered = false;
        if (drag && !drag.moved) drag = null;
        wake();
    });

    track.addEventListener("pointerdown", (event) => {
        if (!event.isPrimary || event.button !== 0) return;
        suppressClick = false;
        drag = { id: event.pointerId, start: event.clientX, x: event.clientX, time: event.timeStamp, velocity: 0, moved: false };
    });
    track.addEventListener("pointermove", (event) => {
        if (event.pointerId !== drag?.id) return;
        if (!drag.moved) {
            if (Math.abs(event.clientX - drag.start) < 6) return;
            drag.moved = true;
            target = null;
            track.setPointerCapture(event.pointerId);
            track.setAttribute("data-dragging", "");
        }
        const delta = drag.x - event.clientX;
        const seconds = Math.max(1, event.timeStamp - drag.time) / 1000;
        position = wrap(position + delta / (cardWidth + 25));
        drag.velocity = delta / seconds;
        drag.x = event.clientX;
        drag.time = event.timeStamp;
        paint();
    });
    function finishDrag(event) {
        if (event.pointerId !== drag?.id) return;
        const momentum = event.timeStamp - drag.time < 95 && !reducedMotion.matches
            ? Math.max(-.65, Math.min(.65, drag.velocity * .18 / (cardWidth + 25))) : 0;
        suppressClick = drag.moved;
        drag = null;
        track.removeAttribute("data-dragging");
        if (suppressClick) select(Math.round(position + momentum));
        else wake();
    }
    track.addEventListener("pointerup", finishDrag);
    track.addEventListener("pointercancel", finishDrag);
    track.addEventListener("lostpointercapture", finishDrag);
    track.addEventListener("click", (event) => {
        if (suppressClick) return;
        const card = event.target.closest(".profile-card");
        if (card) select(cards.indexOf(card));
    });

    reducedMotion.addEventListener("change", () => {
        if (reducedMotion.matches) {
            playing = false;
            select(Math.round(target ?? position));
        }
        updatePlay();
    });
    document.addEventListener("visibilitychange", wake);
    new IntersectionObserver(([entry]) => {
        visible = entry.isIntersecting;
        wake();
    }).observe(carousel);
    new ResizeObserver(() => {
        cardWidth = cards[0].offsetWidth;
        paint();
    }).observe(cards[0]);

    carousel.classList.add("has-carousel");
    track.tabIndex = 0;
    track.setAttribute("aria-label", "Use the left and right arrow keys to switch cards");
    track.setAttribute("role", "group");
    controls.hidden = false;
    updatePlay();
}
