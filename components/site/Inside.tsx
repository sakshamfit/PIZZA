'use client';
// Inside the kitchen: the hero scene and the favourites (lib/site/scene.ts), and the "how we make it" video reel.
import { useEffect, useRef, useState, type ReactNode } from 'react';
import { startScene, TOPPINGS } from '@/lib/site/scene';
import { startReel, type ReelApi } from '@/lib/site/reel';

export function SceneFx() {
  useEffect(() => startScene(), []);
  return null;
}

// the toppings that fall onto her pizza
export function Toppings() {
  return <div className="tops tops-front" id="tops-front" aria-hidden="true">{TOPPINGS.map((src, i) => <img key={i} src={src} alt="" decoding="async" draggable={false} />)}</div>;
}

type Clip = { name: string; label: string; aria: string; cap: ReactNode; line: ReactNode; short: string };
export function Reel({ clips, hintD, hintM, customize }: { clips: Clip[]; hintD: ReactNode; hintM: ReactNode; customize: ReactNode }) {
  const ref = useRef<HTMLDivElement>(null), api = useRef<ReelApi | null>(null);
  const [paused, setPaused] = useState(false);
  useEffect(() => {
    if (!ref.current) return;
    const [stop, a] = startReel(ref.current, setPaused);
    api.current = a;
    return () => { api.current = null; stop(); };
  }, []);
  return (
    <>
      <div className="r-segs rv" id="r-segs" role="tablist" aria-label="Steps">
        {clips.map((c, i) => <button type="button" role="tab" className="r-seg" aria-label={`Step ${i + 1}, ${c.label}`} key={i}><i></i></button>)}
      </div>
      <div className="reel rv" id="reel" tabIndex={0} aria-label="How we make it: four short videos that play one after another. Left and right arrows change step, space pauses." ref={ref}>
        {clips.map((c, i) => (
          <article className={'r-panel' + (i ? '' : ' on')} key={i}>
            <video muted playsInline preload="none" poster={`/assets/video/${c.name}.webp?v=44`} data-d={`/assets/video/${c.name}.mp4?v=44`} data-m={`/assets/video/${c.name}-m.mp4?v=44`} aria-label={c.aria}></video>
            <div className="r-cap r-cap-h"><b>0{i + 1}</b><h3>{c.cap}</h3><p>{c.line}</p></div>
            <div className="r-cap r-cap-v" aria-hidden="true"><b>0{i + 1}</b><span>{c.short}</span></div>
          </article>
        ))}
        <div className="r-flash" aria-hidden="true"></div>
      </div>
      <div className="r-foot rv">
        <p className="r-hint"><span className="r-hint-d">{hintD}</span><span className="r-hint-m">{hintM}</span></p>
        <p className="pills"><button type="button" className="pill pill-ink" id="r-play" aria-pressed={paused} onClick={() => api.current && api.current.toggle()}>{paused ? 'Play' : 'Pause'}</button><a className="pill pill-red" href="#build">{customize} <b></b></a></p>
      </div>
    </>
  );
}
