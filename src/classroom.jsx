import React, { useEffect, useRef, useState } from 'react';

export function Classroom({ meeting, teacher, onLeave }) {
  const container = useRef(null);
  const leave = useRef(onLeave);
  leave.current = onLeave;
  const [status, setStatus] = useState('Connecting to class…');
  const [error, setError] = useState('');
  const [ending, setEnding] = useState(false);

  useEffect(() => {
    let active = true;
    let call;
    async function connect() {
      try {
        const { default: Daily } = await import('@daily-co/daily-js');
        if (!active) return;
        call = Daily.createFrame(container.current, {
          showLeaveButton: false, showFullscreenButton: true,
          iframeStyle: { width: '100%', height: '100%', border: '0' }
        });
        call.on('left-meeting', () => { if (active) leave.current(false, 'You have left the class.'); });
        call.on('error', () => { if (active) setError('The video connection was interrupted. Leave the room and rejoin from your class page.'); });
        await call.join({ url: meeting.url, token: meeting.token, startAudioOff: true, startVideoOff: true });
        if (active) setStatus('In class');
      } catch {
        if (active) setError('Could not connect to video. Leave the room and rejoin from your class page.');
      }
    }
    connect();
    return () => { active = false; if (call) void call.destroy().catch(() => {}); };
  }, [meeting]);

  async function end() {
    setEnding(true);
    try { await onLeave(true); } finally { setEnding(false); }
  }
  return <div className="class-room">
    <p role="status">{error || status}</p>
    <div className="daily-room" ref={container}/>
    <div className="room-controls">
      <button type="button" disabled={ending} onClick={() => onLeave(false)}>Leave class</button>
      {teacher && <button type="button" disabled={ending} onClick={end}>{ending ? 'Ending class…' : 'End class'}</button>}
    </div>
  </div>;
}
