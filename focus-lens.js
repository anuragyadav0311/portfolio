(() => {
    const about = document.getElementById("about");
    const source = about.querySelector(".shell");
    const video = source.querySelector(".reel-video");
    const media = source.querySelector(".about-media");
    const entries = [...source.querySelectorAll(".profile-entry")];
    const revealed = [...source.querySelectorAll("[data-reveal]")];
    const reducedMotion = matchMedia("(prefers-reduced-motion: reduce)");
    const zoom = 2.4;
    let lens, mirror, mirrorMedia, mirrorEntries, mirrorRevealed, videoCopy, context;
    let x = 0;
    let y = 0;
    let frame = 0;
    let tracking = false;
    let lastVideoTime = -1;

    function createLens() {
        lens = document.createElement("div");
        lens.className = "focus-lens";
        lens.setAttribute("aria-hidden", "true");
        lens.inert = true;

        const glass = document.createElement("div");
        glass.className = "focus-lens-glass";
        mirror = source.cloneNode(true);
        mirror.classList.add("focus-lens-content");
        mirrorRevealed = [...mirror.querySelectorAll("[data-reveal]")];
        for (const element of mirror.querySelectorAll("[id], [data-reveal], .is-revealing")) {
            element.removeAttribute("id");
            element.removeAttribute("data-reveal");
            element.classList.remove("is-revealing");
        }
        mirrorMedia = mirror.querySelector(".about-media");
        mirrorEntries = [...mirror.querySelectorAll(".profile-entry")];
        mirror.querySelector(".reel-hit").remove();
        videoCopy = document.createElement("canvas");
        videoCopy.className = "reel-video";
        videoCopy.width = video.width;
        videoCopy.height = video.height;
        const duplicate = mirror.querySelector("video");
        duplicate.removeAttribute("src");
        duplicate.replaceWith(videoCopy);
        context = videoCopy.getContext("2d");

        const badge = document.createElement("span");
        badge.className = "focus-lens-badge mono";
        badge.textContent = `${zoom}×`;
        glass.append(mirror);
        lens.append(glass, badge);
        about.append(lens);
    }

    function stop() {
        tracking = false;
        cancelAnimationFrame(frame);
        frame = 0;
        if (lens) lens.hidden = true;
    }

    function paint() {
        const bounds = source.getBoundingClientRect();
        const region = about.getBoundingClientRect();
        if (x < region.left || x >= region.right || y < region.top || y >= region.bottom) {
            stop();
            return;
        }

        const center = lens.offsetWidth / 2;
        mirror.style.width = `${bounds.width}px`;
        lens.style.transform = `translate3d(${x - center}px, ${y - center}px, 0)`;
        mirror.style.transform = `translate3d(${center - (x - bounds.left) * zoom}px, ${center - (y - bounds.top) * zoom}px, 0) scale(${zoom})`;
        if (media.offsetParent) {
            const offset = media.getBoundingClientRect().top - bounds.top - mirrorMedia.offsetTop;
            mirrorMedia.style.translate = `0 ${offset}px`;
        }

        for (const [index, entry] of entries.entries()) {
            const style = entry.getAttribute("style") ?? "";
            if (mirrorEntries[index].getAttribute("style") !== style) {
                mirrorEntries[index].setAttribute("style", style);
            }
        }
        for (const [index, element] of revealed.entries()) {
            const { translate, opacity } = getComputedStyle(element);
            mirrorRevealed[index].style.translate = translate;
            mirrorRevealed[index].style.opacity = opacity;
        }

        const hasFrame = context && video.classList.contains("is-ready") && video.readyState >= 2;
        videoCopy.classList.toggle("is-ready", Boolean(hasFrame));
        if (hasFrame && lastVideoTime !== video.currentTime) {
            context.drawImage(video, 0, 0, videoCopy.width, videoCopy.height);
            lastVideoTime = video.currentTime;
        }
        frame = requestAnimationFrame(paint);
    }

    about.addEventListener("pointermove", (event) => {
        if (event.pointerType !== "mouse" || reducedMotion.matches) return;
        x = event.clientX;
        y = event.clientY;
        if (tracking) return;
        if (!lens) createLens();
        lens.hidden = false;
        tracking = true;
        frame = requestAnimationFrame(paint);
    });
    about.addEventListener("pointerleave", stop);
    document.addEventListener("visibilitychange", () => { if (document.hidden) stop(); });
    reducedMotion.addEventListener("change", stop);
})();
