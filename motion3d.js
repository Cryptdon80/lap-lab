/* LapLab motion 3D driver. Auto tilt so the stage moves on a phone
   with no pointer. Pointer overrides briefly. Pauses off screen. */
(function () {
  "use strict";
  var tilt = document.getElementById("tilt");
  var stage = document.querySelector(".stage");
  if (!tilt || !stage) return;
  var reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  if (reduced) return;
  var visible = true, pointerUntil = 0, px = 0, py = 0;
  new IntersectionObserver(function (es) { visible = es[0].isIntersecting; }).observe(stage);
  window.addEventListener("pointermove", function (e) {
    px = e.clientX / window.innerWidth - 0.5;
    py = e.clientY / window.innerHeight - 0.5;
    pointerUntil = performance.now() + 2600;
  }, { passive: true });
  function frame(t) {
    if (visible) {
      var x, y;
      if (t < pointerUntil) { x = px * 18; y = -py * 14; }
      else { x = Math.sin(t / 1900) * 13; y = Math.cos(t / 2400) * 8; }
      tilt.style.transform = "rotateY(" + x.toFixed(2) + "deg) rotateX(" + y.toFixed(2) + "deg)";
    }
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
  var run = document.getElementById("run");
  if (run) run.addEventListener("click", function () {
    stage.classList.add("burst");
    setTimeout(function () { stage.classList.remove("burst"); }, 2800);
  });
})();
