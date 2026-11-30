import React, { useEffect, useRef, useState } from 'react';
import './story.css';

const base = import.meta.env.BASE_URL;
const shotLength = 5;

const photos = {
  auditorium: ['Daniel Hartwig', 'Disney_Concert_Hall_(10920404614).jpg'],
  stage: ['Ilpo’s Sojourn', 'WD_concert_hall_stage.jpg'],
  lobby: ['Codera23', 'Walt_Disney_Concert_Hall_geometry.jpg'],
  construction: ['Cygnusloop99', 'Disney_Concert_Hall_-_Under_Const_01_-_2001-05.jpg'],
  skin: ['Carol M. Highsmith', 'Detail_of_the_Walt_Disney_Center_Concert_Hall_in_downtown_Los_Angeles,_California_LCCN2013631494.tif'],
  street: ['Petr Berka', 'WaltDisneyConcertHall.jpg'],
  organ: ['cultivar413', 'Glatter-Götz_Organ_at_the_Walt_Disney_Concert_Hall_-_Los_Angeles.jpg']
};

const stories = {
  interior: [
    ['auditorium', 'The balconies turn toward the players.'],
    ['stage', 'Even the seats behind the stage face the music.'],
    ['lobby', 'Outside the hall, timber gives way to daylight.']
  ],
  exterior: [
    ['construction', 'In 2001, the curves were still bare steel.'],
    ['skin', 'A fold in the facade catches the afternoon light.'],
    ['street', 'From the pavement the folds become a single silhouette.']
  ],
  organ: [
    ['organ', 'The organ rises above the orchestra.'],
    ['stage', 'The pipes lean outward in a fan.'],
    ['auditorium', 'From the balcony, the whole room frames the instrument.']
  ]
};

function StoryPlayer({ id, active, blocked, openModel }) {
  const shots = stories[id];
  const media = useRef(null);
  const pendingSeek = useRef(null);
  const motion = useRef(window.matchMedia('(prefers-reduced-motion: reduce)'));
  const [enabled, setEnabled] = useState(false);
  const [wantsPlay, setWantsPlay] = useState(() => !motion.current.matches);
  const [playing, setPlaying] = useState(false);
  const [ready, setReady] = useState(false);
  const [failed, setFailed] = useState(false);
  const [time, setTime] = useState(0);
  const [visibleTab, setVisibleTab] = useState(!document.hidden);
  const duration = shots.length * shotLength;
  const index = Math.min(shots.length - 1, Math.floor(time / shotLength));
  const [photo, caption] = shots[index];
  const [creator, source] = photos[photo];

  useEffect(() => {
    if (active) setEnabled(true);
  }, [active]);

  useEffect(() => {
    const query = motion.current;
    function visibilityChanged() { setVisibleTab(!document.hidden); }
    function preferenceChanged() { if (query.matches) setWantsPlay(false); }
    document.addEventListener('visibilitychange', visibilityChanged);
    query.addEventListener('change', preferenceChanged);
    return () => {
      document.removeEventListener('visibilitychange', visibilityChanged);
      query.removeEventListener('change', preferenceChanged);
    };
  }, []);

  useEffect(() => {
    const player = media.current;
    if (!player || !enabled) return;
    if (!active || blocked || !visibleTab || !wantsPlay || failed) {
      player.pause();
      return;
    }
    let current = true;
    player.play().catch(error => {
      if (current && error.name !== 'AbortError') setWantsPlay(false);
    });
    return () => { current = false; };
  }, [active, blocked, enabled, failed, visibleTab, wantsPlay]);

  function seekTo(seconds) {
    const player = media.current;
    setTime(seconds);
    if (!player || failed) return;
    if (player.readyState >= 1) player.currentTime = seconds;
    else {
      pendingSeek.current = seconds;
      player.preload = 'auto';
      setEnabled(true);
      player.load();
    }
  }

  function applyQueuedSeek() {
    if (pendingSeek.current === null) return;
    media.current.currentTime = pendingSeek.current;
    pendingSeek.current = null;
  }

  function togglePlay() {
    const player = media.current;
    if (!player || failed) return;
    if (playing) {
      player.pause();
      setWantsPlay(false);
    } else {
      if (player.ended || time >= duration - .01) seekTo(0);
      setEnabled(true);
      setWantsPlay(true);
      // Play in the click event as well, so Safari can use the user gesture.
      player.play().catch(error => {
        if (error.name !== 'AbortError') setWantsPlay(false);
      });
    }
  }

  function ended() {
    setPlaying(false);
    setWantsPlay(false);
    setTime(duration);
  }

  const poster = failed || !ready ? photo : shots[0][0];

  return (
    <section className="hall-film" aria-label={`${id} photographic story`}>
      <img className="hall-film__poster" src={`${base}photos/${poster}.jpg`} alt="" loading="lazy" />
      <video
        aria-hidden="true" className={'hall-film__video' + (ready && !failed ? ' is-ready' : '')}
        ref={media} src={enabled ? `${base}media/${id}.mp4` : undefined}
        muted playsInline preload="none" disablePictureInPicture
        onLoadedMetadata={applyQueuedSeek} onLoadedData={() => setReady(true)}
        onPlay={() => setPlaying(true)} onPause={() => setPlaying(false)}
        onTimeUpdate={event => { if (pendingSeek.current === null) setTime(event.currentTarget.currentTime); }}
        onEnded={ended}
        onError={() => { setFailed(true); setWantsPlay(false); setPlaying(false); }}
      />
      <div className="hall-film__shade" aria-hidden="true" />
      <div className="hall-film__footer">
        <div className="hall-film__copy">
          <a className="hall-film__byline"
            href={'https://commons.wikimedia.org/wiki/File:' + encodeURI(source)}
            target="_blank" rel="noreferrer">Photography · {creator}</a>
          <p className="hall-film__caption">{caption}</p>
        </div>
        <div className="hall-film__transport" role="group" aria-label="Story playback">
          {!failed && <button className="hall-film__toggle" type="button" onClick={togglePlay}
            aria-label={playing ? 'Pause film' : 'Play film'} title={playing ? 'Pause film' : 'Play film'}>
            <span data-playing={playing} aria-hidden="true" />
          </button>}
          <div className="hall-film__segments">
            {shots.map(([key, label], i) => {
              const progress = Math.max(0, Math.min(1, time / shotLength - i));
              return <button type="button" key={key} onClick={() => seekTo(i * shotLength)}
                aria-label={`View shot ${i + 1}: ${label}`}
                aria-current={i === index ? 'step' : undefined}
                className="hall-film__segment">
                <span><i style={{ transform: `scaleX(${progress})` }} /></span>
              </button>;
            })}
          </div>
        </div>
        <button type="button" className="hall-film__model" onClick={openModel}>[Explore the model]</button>
      </div>
    </section>
  );
}

export function Story({ chapter, active, blocked, openModel }) {
  return <StoryPlayer key={chapter.id} id={chapter.id} active={active} blocked={blocked} openModel={openModel} />;
}

export default Story;
