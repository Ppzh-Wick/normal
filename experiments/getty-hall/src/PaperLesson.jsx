import React, {useLayoutEffect, useRef} from 'react';
import {makePaperModel} from './paper-model.js';
import './paper-lesson.css';

export default function PaperLesson({onNext, language='zh'}) {
  const en = language === 'en';
  const track = useRef(null);
  const frame = useRef(null);
  const canvas = useRef(null);

  useLayoutEffect(() => {
    const stage = frame.current;
    const section = track.current;
    const model = makePaperModel(canvas.current);
    if (!model) {
      section.classList.add('pl-static');
      return () => section.classList.remove('pl-static');
    }

    const motion = window.matchMedia('(prefers-reduced-motion: reduce)');
    let nearby = false;
    let request = 0;
    let previous = -1;
    let resized = true;
    function update() {
      request = 0;
      if (!nearby) return;
      if (resized) {
        model.resize();
        resized = false;
        previous = -1;
      }
      const rect = section.getBoundingClientRect();
      const fixed = motion.matches || document.documentElement.classList.contains('li-reading');
      const fraction = fixed ? 1 : Math.max(0, Math.min(1, -rect.top / Math.max(1, rect.height - stage.clientHeight)));
      if (fraction === previous) return;
      previous = fraction;
      model.draw(fraction);
      stage.classList.add('pl-drawn');
    }
    function queue() {
      if (nearby && !request) request = requestAnimationFrame(update);
    }
    const visibility = new IntersectionObserver(([entry]) => {
      nearby = entry.isIntersecting;
      if (nearby) queue();
    }, {rootMargin:'60% 0px'});
    const geometry = new ResizeObserver(() => {
      resized = true;
      queue();
    });
    visibility.observe(section);
    geometry.observe(stage);
    window.addEventListener('scroll', queue, {passive:true});
    motion.addEventListener('change', queue);
    return () => {
      window.removeEventListener('scroll', queue);
      motion.removeEventListener('change', queue);
      geometry.disconnect();
      visibility.disconnect();
      cancelAnimationFrame(request);
      model.dispose();
    };
  }, []);

  return <section id="classroom" className="pl-track" ref={track} aria-labelledby="pl-title" data-header-tone="dark">
    <div className="pl-frame" ref={frame}>
      <figure className="pl-model" role="img" aria-label={en?'Teaching demonstration. As sheets of paper settle, their edges reveal a sequence of layers.':'课堂演示。一叠纸逐张合拢，随着视角降低，叠纸边缘显出层理。'}>
        <img className="pl-still" src={import.meta.env.BASE_URL + 'li-paper/paper-study.webp'} alt="" loading="lazy"/>
        <canvas ref={canvas} aria-hidden="true"/>
      </figure>
      <div className="pl-caption">
        <h2 id="pl-title">{en?'Reading strata in a stack of paper':'从一叠纸看地层'}</h2>
        <p>{en?'His student Li Zhengji recalled how Li used a stack of paper to demonstrate the formation of sedimentary beds.':'学生李正积记得，李先生曾用一叠纸演示沉积岩层的形成。'}</p>
      </div>
      {onNext && <button className="pl-next" onClick={onNext}>{en?'[View the model photograph]':'[查看模型工作照]'}</button>}
    </div>
  </section>;
}
