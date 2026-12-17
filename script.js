function setupDesignMotion() {
    const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
    const hero = document.querySelector(".hero");

    hero.addEventListener("pointermove", (event) => {
        if (reducedMotion.matches || event.pointerType !== "mouse" || event.target.closest(".hero-sculpture")) return;
        const bounds = hero.getBoundingClientRect();
        const x = (event.clientX - bounds.left) / bounds.width;
        const y = (event.clientY - bounds.top) / bounds.height;
        hero.style.setProperty("--light-x", `${x * 100}%`);
        hero.style.setProperty("--light-y", `${y * 100}%`);
        hero.style.setProperty("--float-x", `${(x - .5) * 32}px`);
        hero.style.setProperty("--float-y", `${(y - .5) * 24}px`);
    });
    hero.addEventListener("pointerleave", () => {
        for (const property of ["--light-x", "--light-y", "--float-x", "--float-y"]) {
            hero.style.removeProperty(property);
        }
    });

    for (const artwork of document.querySelectorAll(".project-art")) {
        artwork.addEventListener("pointermove", (event) => {
            if (reducedMotion.matches || event.pointerType !== "mouse") return;
            const bounds = artwork.getBoundingClientRect();
            const x = (event.clientX - bounds.left) / bounds.width;
            const y = (event.clientY - bounds.top) / bounds.height;
            artwork.style.setProperty("--tilt-x", `${(.5 - y) * 13}deg`);
            artwork.style.setProperty("--tilt-y", `${(x - .5) * 15}deg`);
            artwork.style.setProperty("--art-x", `${x * 100}%`);
            artwork.style.setProperty("--art-y", `${y * 100}%`);
            artwork.setAttribute("data-tilting", "");
        });
        artwork.addEventListener("pointerleave", () => {
            for (const property of ["--tilt-x", "--tilt-y", "--art-x", "--art-y"]) {
                artwork.style.removeProperty(property);
            }
            artwork.removeAttribute("data-tilting");
        });
    }

    if (typeof IntersectionObserver !== "function") return;
    const observer = new IntersectionObserver((entries) => {
        for (const entry of entries) {
            if (!entry.isIntersecting) continue;
            observer.unobserve(entry.target);
            if (!reducedMotion.matches) entry.target.classList.add("is-revealing");
        }
    }, { threshold: .08 });
    for (const element of document.querySelectorAll("[data-reveal]")) observer.observe(element);
}

function setupPortraitReel() {
    const reel = document.querySelector(".reel");
    const video = reel.querySelector("video");
    if (!video.canPlayType('video/mp4; codecs="avc1.64001f"')) return;

    const controls = reel.querySelector(".reel-controls");
    const toggle = controls.querySelector(".reel-toggle");
    const count = controls.querySelector(".reel-count");
    const shots = [...controls.querySelectorAll("[data-start]")];
    const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
    let wantsPlayback = !reducedMotion.matches && !navigator.connection?.saveData;
    let inView = false;
    let selectedShot = 0;

    function loadVideo() {
        if (video.hasAttribute("src")) return;
        video.preload = "auto";
        video.src = video.dataset.src;
    }

    function updateToggle() {
        const playing = !video.paused;
        const label = playing ? "Pause portrait reel" : "Play portrait reel";
        toggle.toggleAttribute("data-playing", playing);
        toggle.setAttribute("aria-label", label);
        toggle.title = label;
    }

    function setShot(index) {
        selectedShot = index;
        for (const [shotIndex, shot] of shots.entries()) {
            if (shotIndex === index) {
                shot.setAttribute("aria-current", "true");
            } else {
                shot.removeAttribute("aria-current");
            }
        }
        count.textContent = `${String(index + 1).padStart(2, "0")} / ${String(shots.length).padStart(2, "0")}`;
    }

    function syncPlayback() {
        if (!wantsPlayback || !inView || document.hidden) {
            video.pause();
            return;
        }
        loadVideo();
        video.play().catch((error) => {
            if (error.name === "NotAllowedError") wantsPlayback = false;
            updateToggle();
        });
    }

    toggle.addEventListener("click", () => {
        wantsPlayback = video.paused;
        syncPlayback();
    });

    function seekShot(index) {
        loadVideo();
        video.currentTime = Number(shots[index].dataset.start);
        setShot(index);
        syncPlayback();
    }

    for (const [index, shot] of shots.entries()) {
        shot.addEventListener("click", () => seekShot(index));
    }
    for (const button of controls.querySelectorAll("[data-step]")) {
        button.addEventListener("click", () => {
            seekShot((selectedShot + Number(button.dataset.step) + shots.length) % shots.length);
        });
    }

    video.addEventListener("loadeddata", () => video.classList.add("is-ready"));
    video.addEventListener("play", updateToggle);
    video.addEventListener("pause", updateToggle);
    video.addEventListener("timeupdate", () => {
        if (video.seeking) return;
        const index = shots.findLastIndex((shot) => video.currentTime >= Number(shot.dataset.start));
        if (index !== selectedShot && index >= 0) setShot(index);
    });

    video.addEventListener("error", () => {
        controls.hidden = true;
        video.classList.remove("is-ready");
    });

    reducedMotion.addEventListener("change", (event) => {
        wantsPlayback = !event.matches && !navigator.connection?.saveData;
        syncPlayback();
    });
    document.addEventListener("visibilitychange", syncPlayback);

    const observer = new IntersectionObserver(([entry]) => {
        inView = entry.isIntersecting;
        syncPlayback();
    }, { threshold: 0.2 });
    observer.observe(reel);
    controls.hidden = false;
}

function setupCaseStudies() {
    const dialog = document.querySelector(".case-dialog");
    if (typeof dialog.showModal !== "function") return;

    const content = dialog.querySelector(".case-content");
    const source = dialog.querySelector(".case-source");

    for (const link of document.querySelectorAll("[data-case]")) {
        const template = document.getElementById(link.dataset.case);
        link.setAttribute("aria-haspopup", "dialog");

        link.addEventListener("click", (event) => {
            if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
            event.preventDefault();
            content.replaceChildren(template.content.cloneNode(true));
            source.href = link.href;
            dialog.scrollTop = 0;
            dialog.showModal();
        });
    }

    dialog.addEventListener("click", (event) => {
        if (event.target !== dialog) return;
        const bounds = dialog.getBoundingClientRect();
        if (event.clientX < bounds.left || event.clientX > bounds.right
            || event.clientY < bounds.top || event.clientY > bounds.bottom) {
            dialog.close();
        }
    });
}

function setupLocalTime() {
    const clock = document.querySelector("[data-clock]");
    const format = new Intl.DateTimeFormat("en-GB", {
        timeZone: "Asia/Kolkata",
        hour: "2-digit",
        minute: "2-digit",
    });

    function update() {
        clock.textContent = ` / ${format.format(new Date())} IST`;
    }

    update();
    setInterval(update, 15_000);
}

setupDesignMotion();
setupPortraitReel();
setupCaseStudies();
setupLocalTime();
