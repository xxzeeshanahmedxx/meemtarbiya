import React, { useEffect, useRef, useState } from 'react';

function VideoTile({ stream, name, local = false }) {
  const video = useRef(null);
  const [needsPlay, setNeedsPlay] = useState(false);
  useEffect(() => {
    const element = video.current;
    element.srcObject = stream;
    return () => { element.srcObject = null; };
  }, [stream]);
  function play() {
    video.current.play().then(() => setNeedsPlay(false)).catch(() => setNeedsPlay(true));
  }
  return <div className="class-tile">
    <video ref={video} autoPlay playsInline muted={local} aria-label={name} onLoadedMetadata={play}/>
    <span>{name}</span>{needsPlay && <button type="button" onClick={play}>Play class audio and video</button>}
  </div>;
}

// The newcomer offers; existing participants answer. Both media lines are negotiated even
// when devices are off, so enabling a microphone or camera never requires another offer.
function openRoom({ onMembers, onReady, onError, onClose }) {
  const socket = new WebSocket(new URL('/api/class/room', location.href.replace(/^http/, 'ws')));
  const local = new MediaStream();
  const peers = new Map();
  let iceServers = [];
  let closed = false;

  const publish = () => onMembers([...peers.values()].map(({ name, role, stream, id, state }) => ({ name, role, stream, id, state })));
  function signal(to, fields) {
    if (socket.readyState === WebSocket.OPEN) socket.send(JSON.stringify({ type: 'signal', to, ...fields }));
  }
  function addPeer(info) {
    const pc = new RTCPeerConnection({ iceServers });
    const peer = { ...info, pc, stream: new MediaStream(), state: 'connecting', candidates: [], queue: Promise.resolve() };
    peers.set(info.id, peer);
    pc.onicecandidate = ({ candidate }) => { if (candidate) signal(info.id, { candidate }); };
    pc.ontrack = ({ track }) => { peer.stream.addTrack(track); publish(); };
    pc.onconnectionstatechange = () => { peer.state = pc.connectionState; publish(); };
    return peer;
  }
  async function offer(peer) {
    for (const kind of ['audio', 'video']) {
      const track = local.getTracks().find(t => t.kind === kind);
      peer.pc.addTransceiver(track || kind, { direction: 'sendrecv' });
    }
    await peer.pc.setLocalDescription(await peer.pc.createOffer());
    signal(peer.id, { description: peer.pc.localDescription });
  }
  async function receive(peer, message) {
    const pc = peer.pc;
    if (message.candidate) {
      if (pc.remoteDescription) await pc.addIceCandidate(message.candidate);
      else peer.candidates.push(message.candidate);
      return;
    }
    await pc.setRemoteDescription(message.description);
    if (message.description.type === 'offer') {
      for (const transceiver of pc.getTransceivers()) {
        transceiver.direction = 'sendrecv';
        const track = local.getTracks().find(t => t.kind === transceiver.receiver.track.kind);
        if (track) await transceiver.sender.replaceTrack(track);
      }
      await pc.setLocalDescription(await pc.createAnswer());
      signal(peer.id, { description: pc.localDescription });
    }
    for (const candidate of peer.candidates.splice(0)) await pc.addIceCandidate(candidate);
  }
  function mediaError() { if (!closed) onError('A media connection failed. Leave and rejoin to reconnect.'); }
  socket.onmessage = event => {
    const msg = JSON.parse(event.data);
    if (msg.type === 'welcome') {
      iceServers = msg.iceServers;
      for (const info of msg.peers) {
        const peer = addPeer(info);
        peer.queue = offer(peer).catch(mediaError);
      }
      publish(); onReady();
    } else if (msg.type === 'joined') {
      addPeer(msg.peer); publish();
    } else if (msg.type === 'left') {
      peers.get(msg.id)?.pc.close(); peers.delete(msg.id); publish();
    } else if (msg.type === 'signal') {
      const peer = peers.get(msg.from);
      if (peer) peer.queue = peer.queue.then(() => receive(peer, msg)).catch(mediaError);
    }
  };
  socket.onclose = event => { if (!closed) onClose(event.reason || 'Disconnected. Rejoin from your class page.'); };

  async function toggle(kind) {
    const previous = local.getTracks().find(t => t.kind === kind);
    let track = null;
    if (!previous) {
      const stream = await navigator.mediaDevices.getUserMedia({ [kind]: true });
      track = stream.getTracks()[0];
      if (closed) { track.stop(); return false; }
      local.addTrack(track);
    } else {
      local.removeTrack(previous); previous.stop();
    }
    await Promise.all([...peers.values()].map(async ({ pc }) => {
      const sender = pc.getTransceivers().find(t => t.receiver.track.kind === kind)?.sender;
      if (sender && pc.connectionState !== 'closed') await sender.replaceTrack(track);
    }));
    return Boolean(track);
  }
  function close() {
    closed = true;
    socket.onmessage = null;
    socket.close();
    for (const { pc } of peers.values()) pc.close();
    for (const track of local.getTracks()) track.stop();
  }
  return { local, toggle, close };
}

export function Classroom({ teacher, onLeave }) {
  const room = useRef(null);
  const leave = useRef(onLeave);
  leave.current = onLeave;
  const [members, setMembers] = useState([]);
  const [ready, setReady] = useState(false);
  const [devices, setDevices] = useState({ audio: false, video: false });
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  useEffect(() => {
    if (!window.RTCPeerConnection || !navigator.mediaDevices) {
      setError('Open your class in a browser that supports live audio and video over HTTPS.');
      return;
    }
    const connection = openRoom({ onMembers: setMembers, onReady: () => setReady(true), onError: setError, onClose: message => leave.current(false, message) });
    room.current = connection;
    return () => { connection.close(); room.current = null; };
  }, []);
  async function toggle(kind) {
    setBusy(true); setError('');
    try {
      const enabled = await room.current.toggle(kind);
      setDevices(current => ({ ...current, [kind]: enabled }));
    } catch { setError(`Could not access your ${kind === 'audio' ? 'microphone' : 'camera'}. Check your device and browser permissions.`); }
    finally { setBusy(false); }
  }
  return <div className="class-room">
    <p role="status">{!ready ? 'Connecting to class…' : members.length ? 'In class' : 'You’re in class. Waiting for others to join.'}</p>
    {error && <p role="alert">{error}</p>}
    <div className="class-videos">
      {devices.video && <VideoTile stream={room.current?.local} name="You" local/>}
      {members.map(m => <VideoTile key={m.id} stream={m.stream} name={`${m.name}${m.role === 'teacher' ? ' · Teacher' : ''}${m.state === 'failed' ? ' · Connection failed' : ''}`}/>)}
    </div>
    <div className="room-controls">
      <button type="button" disabled={!ready || busy} aria-pressed={devices.audio} onClick={() => toggle('audio')}>{devices.audio ? 'Mute microphone' : 'Turn on microphone'}</button>
      <button type="button" disabled={!ready || busy} aria-pressed={devices.video} onClick={() => toggle('video')}>{devices.video ? 'Turn off camera' : 'Turn on camera'}</button>
      <button type="button" onClick={() => onLeave(teacher)}>{teacher ? 'End class' : 'Leave class'}</button>
    </div>
  </div>;
}
