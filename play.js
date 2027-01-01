(() => {
  "use strict";

  const header = document.getElementById("site-header");
  window.addEventListener("scroll", () => {
    header.classList.toggle("scrolled", window.scrollY > 16);
  }, { passive: true });

  const revealEls = Array.from(document.querySelectorAll(".reveal"));
  if ("IntersectionObserver" in window) {
    const observer = new IntersectionObserver((entries, obs) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          entry.target.classList.add("visible");
          obs.unobserve(entry.target);
        }
      });
    }, { threshold: 0.08 });
    revealEls.forEach((el) => observer.observe(el));
  } else {
    revealEls.forEach((el) => el.classList.add("visible"));
  }

  const toast = document.getElementById("toast");
  let timer = null;
  const showToast = (text) => {
    toast.textContent = text;
    toast.classList.add("show");
    clearTimeout(timer);
    timer = setTimeout(() => toast.classList.remove("show"), 2200);
  };

  document.querySelectorAll(".copy-password-btn").forEach((button) => {
    button.addEventListener("click", async () => {
      const value = button.dataset.copy || "DENG";
      try {
        await navigator.clipboard.writeText(value);
        showToast(`网盘密码 ${value} 已复制`);
      } catch {
        showToast(`网盘密码：${value}`);
      }
    });
  });
})();
