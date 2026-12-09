import {createContext, useEffect, useRef} from "react";

export const MonochromeContext = createContext(false);

export default function InkCanvas({monochrome, trailColor}: {monochrome: boolean; trailColor: string}) {
  const canvas = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const element = canvas.current!;
    const ctx = element.getContext("2d");
    if (!ctx) return;
    const motion = matchMedia("(prefers-reduced-motion: reduce), (pointer: coarse)");
    const ink: {x: number; y: number; time: number; radius: number}[] = [];
    const ripples: {x:number;y:number;time:number}[] = [];
    let frame = 0;
    const clear = () => { cancelAnimationFrame(frame); frame = 0; ink.length = 0; ripples.length = 0; ctx.clearRect(0,0,element.width,element.height); };
    const fit = () => {
      clear();
      const scale = Math.min(devicePixelRatio || 1, 2);
      element.width = Math.round(innerWidth * scale);
      element.height = Math.round(innerHeight * scale);
      ctx.setTransform(scale, 0, 0, scale, 0, 0);
    };
    function draw(now: number) {
      frame = 0;
      ctx!.clearRect(0,0,innerWidth,innerHeight);
      while (ink.length && now - ink[0].time > 490) ink.shift();
      while (ripples.length && now - ripples[0].time > 550) ripples.shift();
      if ((!ink.length && !ripples.length) || document.hidden || motion.matches) return;
      ctx!.lineCap = "round";
      ctx!.fillStyle = ctx!.strokeStyle = trailColor;
      ink.forEach((point, index) => {
        const life = Math.max(0, Math.min(1, 1 - (now - point.time)/490));
        ctx!.globalAlpha = life * .82;
        const prev = ink[index - 1] ?? point;
        const next = ink[index + 1] ?? point;
        ctx!.lineWidth = Math.max(.1, point.radius * 2 * life);
        ctx!.beginPath();
        ctx!.moveTo((prev.x + point.x)/2,(prev.y + point.y)/2);
        ctx!.quadraticCurveTo(point.x,point.y,(next.x + point.x)/2,(next.y + point.y)/2);
        ctx!.stroke();
        if (monochrome && index % 5 === 0) {
          ctx!.beginPath();
          ctx!.arc(point.x + point.radius * life * .8, point.y - 6 * life, 2.5 * life, 0, Math.PI * 2);
          ctx!.fill();
        }
        if (ink.length === 1) {
          ctx!.beginPath();
          ctx!.arc(point.x, point.y, point.radius * life, 0, Math.PI * 2);
          ctx!.fill();
        }
      });
      for (const ripple of ripples) {
        const progress = Math.max(0,(now - ripple.time)/550);
        ctx!.globalAlpha = (1-progress)*.5;
        ctx!.lineWidth = 1.5;
        ctx!.beginPath();
        ctx!.arc(ripple.x,ripple.y,5+progress*38,0,Math.PI*2);
        ctx!.stroke();
      }
      frame = requestAnimationFrame(draw);
    }
    function move(event: PointerEvent) {
      if (event.pointerType !== "mouse" || motion.matches || document.hidden) return;
      const time = performance.now();
      const prev = ink.at(-1);
      if (prev && time - prev.time > 90) ink.length = 0;
      const rect = element.getBoundingClientRect();
      const x = event.clientX - rect.left;
      const y = event.clientY - rect.top;
      const distance = prev && ink.length ? Math.hypot(x - prev.x, y - prev.y) : 0;
      ink.push({x,y,time,radius:Math.max(3,11-distance*.16)});
      if (ink.length > 75) ink.shift();
      if (!frame) frame = requestAnimationFrame(draw);
    }
    function visibility() {
      clear();
      element.parentElement?.toggleAttribute("data-paused", document.hidden);
    }
    function click(event: PointerEvent) {
      if (!monochrome || event.pointerType !== "mouse" || motion.matches || document.hidden) return;
      ripples.push({x:event.clientX,y:event.clientY,time:performance.now()});
      if (!frame) frame = requestAnimationFrame(draw);
    }
    fit();
    window.addEventListener("resize",fit);
    window.addEventListener("pointerdown",click);
    window.addEventListener("pointermove",move);
    window.addEventListener("blur",clear);
    document.addEventListener("visibilitychange",visibility);
    motion.addEventListener("change",clear);
    return () => {
      clear();
      window.removeEventListener("resize",fit);
      window.removeEventListener("pointerdown",click);
      window.removeEventListener("pointermove",move);
      window.removeEventListener("blur",clear);
      document.removeEventListener("visibilitychange",visibility);
      motion.removeEventListener("change",clear);
    };
  }, [monochrome, trailColor]);
  return <div className={monochrome ? "ink-background ink-mono" : "ink-background ink-galaxy"} aria-hidden="true">
    {monochrome && <><i/><i/><i/><i/><i/><i/></>}
    <canvas ref={canvas} data-ink-canvas />
  </div>;
}
