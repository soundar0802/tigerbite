/* ==========================================================================
   Tiger Bite — Christmas
   Lenis smooth scroll · GSAP (ScrollTrigger + SplitText) · light snowfall
   ========================================================================== */
(function () {
    "use strict";

    /* ---------- Common header / footer come from includes/header.js and includes/footer.js ---------- */
    function markActive() {
        var page = (location.pathname.split("/").pop() || "index.html").toLowerCase();
        document.querySelectorAll(".site-nav a, .menu-panel a").forEach(function (a) {
            if ((a.getAttribute("href") || "").toLowerCase() === page) {
                a.classList.add("active");
                a.setAttribute("aria-current", "page");
            }
        });
    }

    function init() {
    markActive();

    var doc = document.documentElement;
    var body = document.body;
    var reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    var G = typeof window.gsap !== "undefined";
    if (G) gsap.registerPlugin(ScrollTrigger, SplitText);

    /* ---------- Smooth scroll ---------- */
    var lenis = null;
    if (!reduce && typeof window.Lenis !== "undefined") {
        lenis = new Lenis({ duration: 1.15, smoothWheel: true });
        if (G) {
            lenis.on("scroll", ScrollTrigger.update);
            gsap.ticker.add(function (t) { lenis.raf(t * 1000); });
            gsap.ticker.lagSmoothing(0);
        } else {
            (function raf(t) { lenis.raf(t); requestAnimationFrame(raf); })(0);
        }
    }
    function lock() { body.classList.add("is-locked"); if (lenis) lenis.stop(); }
    function unlock() { body.classList.remove("is-locked"); if (lenis) lenis.start(); }
    function goTo(target) {
        if (lenis) lenis.scrollTo(target, { offset: target === 0 ? 0 : -80 });
        else if (target === 0) window.scrollTo({ top: 0, behavior: "smooth" });
        else document.querySelector(target).scrollIntoView({ behavior: "smooth" });
    }
    document.querySelectorAll('a[href^="#"]').forEach(function (a) {
        a.addEventListener("click", function (e) {
            var id = a.getAttribute("href");
            if (id.length > 1 && document.querySelector(id)) { e.preventDefault(); goTo(id); }
        });
    });

    /* ---------- Header + back to top ---------- */
    var header = document.querySelector(".site-header");
    var toTop = document.querySelector(".to-top");
    function onScroll() {
        var y = window.scrollY || doc.scrollTop;
        if (header) header.classList.toggle("is-scrolled", y > 30);
        if (toTop) toTop.classList.toggle("is-visible", y > window.innerHeight * 0.8);
    }
    window.addEventListener("scroll", onScroll, { passive: true });
    onScroll();
    if (toTop) toTop.addEventListener("click", function () { goTo(0); });

    /* ---------- Mobile menu ---------- */
    var burger = document.querySelector(".burger");
    var panel = document.querySelector(".menu-panel");
    function setMenu(open) {
        body.classList.toggle("menu-open", open);
        burger.setAttribute("aria-expanded", open ? "true" : "false");
        panel.setAttribute("aria-hidden", open ? "false" : "true");
        if (open) {
            lock();
            if (G && !reduce) gsap.fromTo(panel.querySelectorAll("li a, .social"), { yPercent: 100, opacity: 0 }, { yPercent: 0, opacity: 1, duration: .8, ease: "expo.out", stagger: .05, delay: .2 });
        } else unlock();
    }
    if (burger && panel) {
        burger.addEventListener("click", function () { setMenu(!body.classList.contains("menu-open")); });
        panel.querySelectorAll("a").forEach(function (a) { a.addEventListener("click", function () { setMenu(false); }); });
        window.addEventListener("resize", function () { if (window.innerWidth >= 1200 && body.classList.contains("menu-open")) setMenu(false); });
    }

    /* ---------- Snowfall (subtle, paused off-screen) ---------- */
    function Snow(canvas) {
        var ctx = canvas.getContext("2d"), flakes = [], w = 0, h = 0, dpr = 1, running = false, raf = 0;
        var global = canvas.classList.contains("snow--global");
        function size() {
            dpr = Math.min(window.devicePixelRatio || 1, 2);
            w = canvas.clientWidth; h = canvas.clientHeight;
            canvas.width = w * dpr; canvas.height = h * dpr;
            ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
            var n = global ? Math.round(Math.min(90, (w * h) / 15000)) : Math.round(Math.min(160, (w * h) / 9000));
            flakes = [];
            for (var i = 0; i < n; i++) flakes.push(make(true));
        }
        function make(any) {
            var z = Math.random();
            return { x: Math.random() * w, y: any ? Math.random() * h : -10, r: .6 + z * 2.2, vy: .25 + z * .9, a: .25 + z * .6, p: Math.random() * 6.28, s: .004 + Math.random() * .01 };
        }
        function draw() {
            ctx.clearRect(0, 0, w, h);
            ctx.fillStyle = "#fff";
            ctx.strokeStyle = "rgba(0, 90, 150, .28)";
            ctx.lineWidth = 1;
            for (var i = 0; i < flakes.length; i++) {
                var f = flakes[i];
                f.p += f.s; f.y += f.vy; f.x += Math.sin(f.p) * .35;
                if (f.y > h + 10) flakes[i] = make(false);
                ctx.globalAlpha = f.a;
                ctx.beginPath(); ctx.arc(f.x, f.y, global ? f.r + .6 : f.r, 0, 6.283); ctx.fill();
                if (global) ctx.stroke();
            }
            raf = requestAnimationFrame(draw);
        }
        function start() { if (!running && !reduce) { running = true; raf = requestAnimationFrame(draw); } }
        function stop() { running = false; cancelAnimationFrame(raf); }
        size();
        window.addEventListener("resize", size);
        if ("IntersectionObserver" in window) {
            new IntersectionObserver(function (en) { en[0].isIntersecting ? start() : stop(); }).observe(canvas);
        } else start();
        if (reduce) { // a still frame
            ctx.fillStyle = "#fff";
            flakes.forEach(function (f) { ctx.globalAlpha = f.a; ctx.beginPath(); ctx.arc(f.x, f.y, f.r, 0, 6.283); ctx.fill(); });
        }
    }
    document.querySelectorAll("canvas.snow").forEach(Snow);

    /* ---------- Lightbox ---------- */
    var lb = document.querySelector(".lb");
    if (lb) {
        var lbImg = lb.querySelector("img"), lbCount = lb.querySelector(".lb__count"), lbList = [], lbIndex = 0;
        var show = function (i) {
            lbIndex = (i + lbList.length) % lbList.length;
            lbImg.src = lbList[lbIndex].getAttribute("data-src");
            lbImg.alt = lbList[lbIndex].querySelector("img").alt;
            lbCount.textContent = (lbIndex + 1) + " / " + lbList.length;
        };
        var close = function () { lb.classList.remove("is-open"); unlock(); };
        document.querySelectorAll("[data-lb]").forEach(function (el) {
            el.addEventListener("click", function () {
                lbList = Array.prototype.slice.call(document.querySelectorAll('[data-lb="' + el.getAttribute("data-lb") + '"]'));
                show(lbList.indexOf(el));
                lb.classList.add("is-open"); lock();
                lb.querySelector(".lb__close").focus();
            });
        });
        lb.querySelector(".lb__close").addEventListener("click", close);
        lb.querySelector(".lb__prev").addEventListener("click", function () { show(lbIndex - 1); });
        lb.querySelector(".lb__next").addEventListener("click", function () { show(lbIndex + 1); });
        lb.addEventListener("click", function (e) { if (e.target === lb) close(); });
        document.addEventListener("keydown", function (e) {
            if (!lb.classList.contains("is-open")) return;
            if (e.key === "Escape") close();
            if (e.key === "ArrowLeft") show(lbIndex - 1);
            if (e.key === "ArrowRight") show(lbIndex + 1);
        });
    }

    /* ---------- Allergy popup (home: first visit + every refresh, not when navigating back) ---------- */
    var modal = document.getElementById("allergyPopup");
    var KEY = "tigerbiteAllergyPopupSeen";
    function closeModal() {
        modal.classList.remove("is-open");
        modal.setAttribute("aria-hidden", "true");
        unlock();
    }
    function maybePopup() {
        if (!modal) return;
        var isReload = false, seen = false;
        try {
            var nav = performance.getEntriesByType("navigation")[0];
            isReload = nav ? nav.type === "reload" : (performance.navigation && performance.navigation.type === 1);
        } catch (e) {}
        try { seen = sessionStorage.getItem(KEY) === "1"; sessionStorage.setItem(KEY, "1"); } catch (e) {}
        if (seen && !isReload) return;
        setTimeout(function () {
            modal.classList.add("is-open");
            modal.setAttribute("aria-hidden", "false");
            lock();
            document.getElementById("allergyPopupOk").focus();
        }, 1200);
    }
    if (modal) {
        document.getElementById("allergyPopupOk").addEventListener("click", closeModal);
        modal.addEventListener("click", function (e) { if (e.target === modal) closeModal(); });
        document.addEventListener("keydown", function (e) { if (e.key === "Escape" && modal.classList.contains("is-open")) closeModal(); });
    }

    /* ---------- Animations ---------- */
    var intro = [];
    function prepare() {
        if (!G || reduce) return;

        // Headings: masked line reveal
        document.querySelectorAll("[data-split]").forEach(function (el) {
            var split = new SplitText(el, { type: "lines", mask: "lines", linesClass: "split-line-inner" });
            gsap.set(split.lines, { yPercent: 105 });
            var play = function () { return gsap.to(split.lines, { yPercent: 0, duration: 1.2, ease: "expo.out", stagger: .1 }); };
            if (el.getAttribute("data-split") === "intro") intro.push({ at: .15, fn: play });
            else ScrollTrigger.create({ trigger: el, start: "top 88%", once: true, onEnter: play });
        });

        // Fade-up blocks
        var rev = Array.prototype.slice.call(document.querySelectorAll("[data-reveal]"));
        gsap.set(rev, { y: 40, opacity: 0 });
        rev.filter(function (el) { return el.getAttribute("data-reveal") === "intro"; }).forEach(function (el, i) {
            intro.push({ at: .45 + i * .12, fn: function () { gsap.to(el, { y: 0, opacity: 1, duration: 1.1, ease: "expo.out" }); } });
        });
        ScrollTrigger.batch(rev.filter(function (el) { return el.getAttribute("data-reveal") !== "intro"; }), {
            start: "top 90%", once: true,
            onEnter: function (b) { gsap.to(b, { y: 0, opacity: 1, duration: 1.1, ease: "expo.out", stagger: .1 }); }
        });

        // Image frames: clip reveal
        document.querySelectorAll("[data-img]").forEach(function (fr) {
            var img = fr.querySelector("img, video");
            gsap.set(fr, { clipPath: "inset(100% 0% 0% 0% round 22px)" });
            if (img && !fr.classList.contains("frame--parallax")) gsap.set(img, { scale: 1.2 });
            var play = function () {
                gsap.to(fr, { clipPath: "inset(0% 0% 0% 0% round 22px)", duration: 1.4, ease: "expo.inOut" });
                if (img && !fr.classList.contains("frame--parallax")) gsap.to(img, { scale: 1, duration: 1.8, ease: "expo.out" });
            };
            if (fr.getAttribute("data-img") === "intro") intro.push({ at: .1, fn: play });
            else ScrollTrigger.create({ trigger: fr, start: "top 85%", once: true, onEnter: play });
        });

        // Gentle parallax inside frames
        document.querySelectorAll(".frame--parallax img").forEach(function (img) {
            gsap.fromTo(img, { yPercent: -6 }, { yPercent: 6, ease: "none", scrollTrigger: { trigger: img.parentNode, start: "top bottom", end: "bottom top", scrub: true } });
        });

        // Hero media drifts slightly as the page scrolls away
        var heroBg = document.querySelector(".hero__bg");
        if (heroBg) {
            gsap.set(heroBg, { scale: 1.15 });
            intro.push({ at: 0, fn: function () { gsap.to(heroBg, { scale: 1, duration: 2.4, ease: "expo.out" }); } });
            gsap.to(heroBg.querySelector(".img-cols") || heroBg.querySelector("video, img"), { yPercent: 14, ease: "none", scrollTrigger: { trigger: ".hero", start: "top top", end: "bottom top", scrub: true } });
        }

        // Header slides in
        if (header) { gsap.set(header, { yPercent: -100 }); intro.push({ at: 0, fn: function () { gsap.to(header, { yPercent: 0, duration: 1, ease: "expo.out", clearProps: "transform" }); } }); }
    }
    function playIntro() {
        intro.forEach(function (s) { gsap.delayedCall(s.at, s.fn); });
        maybePopup();
        setTimeout(function () { ScrollTrigger.refresh(); }, 400);
    }

    /* ---------- Preloader ---------- */
    var loader = document.querySelector(".preloader");
    function begin() {
        doc.classList.add("tb-ready");
        if (G && !reduce) playIntro(); else maybePopup();
    }
    function run() {
        prepare();
        if (!loader) return begin();
        var quick = false;
        try { quick = sessionStorage.getItem("tbLoaded") === "1"; sessionStorage.setItem("tbLoaded", "1"); } catch (e) {}
        if (!G || reduce) { loader.remove(); return begin(); }
        var tl = gsap.timeline({ onComplete: function () { loader.remove(); } });
        tl.to(loader.querySelector(".preloader__bar span"), { scaleX: 1, duration: quick ? .35 : 1, ease: "power2.inOut" })
            .to(loader.querySelector(".preloader__inner"), { opacity: 0, y: -20, duration: .4, ease: "power2.in" })
            .to(loader, { clipPath: "inset(0% 0% 100% 0%)", duration: .9, ease: "expo.inOut" }, "-=.1")
            .add(begin, "-=.55");
    }
    var started = false;
    function go() { if (started) return; started = true; run(); }
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(go);
    window.addEventListener("load", go);
    setTimeout(go, 3000);
    window.addEventListener("load", function () { if (G) ScrollTrigger.refresh(); });
    }

    init();
})();
