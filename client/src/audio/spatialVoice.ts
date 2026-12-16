import { Room as ColyseusRoom } from 'colyseus.js';
import {
  RemoteParticipant,
  RemoteTrack,
  RemoteTrackPublication,
  Room as LiveKitRoom,
  RoomEvent,
  Track,
} from 'livekit-client';
import { livePositions, useGameStore } from '../store/useGameStore';

interface SpatialAudioPipe {
  audioEl: HTMLAudioElement;
  sourceNode?: MediaStreamAudioSourceNode;
  gainNode?: GainNode;
  pannerNode?: PannerNode;
  stream?: MediaStream;
}

interface PeerAudioNode extends SpatialAudioPipe {
  pc: RTCPeerConnection;
  transceiver: RTCRtpTransceiver | null;
  pendingCandidates: RTCIceCandidateInit[];
  signalChain: Promise<void>;
}

const RTC_CONFIG: RTCConfiguration = {
  iceServers: [
    { urls: 'stun:stun.l.google.com:19302' },
    { urls: 'stun:stun1.l.google.com:19302' },
  ],
};

class SpatialVoiceManager {
  private room: ColyseusRoom | null = null;
  private mySessionId: string = '';
  private attachSeq = 0;

  // Transport mode: 'pending' while checking LiveKit token, then 'livekit' (SFU) or 'p2p' (fallback)
  private mode: 'pending' | 'livekit' | 'p2p' = 'pending';
  private pendingPeerIds: Set<string> = new Set();

  // LiveKit SFU state
  private lkRoom: LiveKitRoom | null = null;
  private lkPipes: Map<string, SpatialAudioPipe> = new Map();

  // P2P WebRTC fallback state
  private peers: Map<string, PeerAudioNode> = new Map();

  // Shared WebAudio spatial & VAD state
  private audioCtx: AudioContext | null = null;
  private localStream: MediaStream | null = null;
  private vadSource: MediaStreamAudioSourceNode | null = null;
  private vadAnalyser: AnalyserNode | null = null;
  private vadInterval: number | null = null;
  private spatialInterval: number | null = null;
  private lastSpeakingSent = false;
  private gestureBound = false;

  public attachRoom(room: ColyseusRoom, apiBase: string) {
    this.detachRoom(false);
    const seq = ++this.attachSeq;

    this.room = room;
    this.mySessionId = room.sessionId;
    this.mode = 'pending';
    this.pendingPeerIds.clear();

    this.bindGlobalAudioUnlock();

    // Always bind Colyseus rtc-signal listener so P2P fallback never misses signals
    room.onMessage(
      'rtc-signal',
      (msg: {
        fromSessionId: string;
        type: 'offer' | 'answer' | 'ice';
        sdp?: RTCSessionDescriptionInit;
        candidate?: RTCIceCandidateInit;
      }) => {
        if (this.mode === 'livekit') return;
        if (!msg?.fromSessionId || msg.fromSessionId === this.mySessionId) return;
        this.enqueueSignal(msg.fromSessionId, msg);
      }
    );

    if (!this.spatialInterval) {
      this.spatialInterval = window.setInterval(() => this.updateSpatialPositions(), 60);
    }

    // Negotiate LiveKit SFU token from backend; seamlessly falls back to P2P if not configured
    this.initVoiceTransport(room, apiBase, seq).catch(() => {
      if (this.attachSeq !== seq) return;
      this.activateP2PFallback();
    });
  }

  private async initVoiceTransport(room: ColyseusRoom, apiBase: string, seq: number) {
    const nickname = useGameStore.getState().nickname.trim() || 'ChikaMate';

    let tokenData: { mode?: string; url?: string; token?: string } | null = null;
    try {
      const res = await fetch(`${apiBase}/api/livekit-token`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          roomId: room.roomId,
          sessionId: room.sessionId,
          name: nickname,
        }),
      });
      if (res.ok) {
        tokenData = await res.json();
      }
    } catch {
      tokenData = null;
    }

    if (this.attachSeq !== seq || this.room !== room) return;

    if (tokenData?.mode === 'livekit' && tokenData.url && tokenData.token) {
      try {
        await this.connectLiveKit(tokenData.url, tokenData.token, seq);
        return;
      } catch (err) {
        console.warn('[Voice] LiveKit connect failed, falling back to P2P:', err);
      }
    }

    if (this.attachSeq !== seq || this.room !== room) return;
    this.activateP2PFallback();
  }

  private async connectLiveKit(url: string, token: string, seq: number) {
    const lkRoom = new LiveKitRoom({
      adaptiveStream: false,
      dynacast: false,
      audioCaptureDefaults: {
        echoCancellation: true,
        noiseSuppression: true,
        autoGainControl: true,
      },
    });

    lkRoom.on(
      RoomEvent.TrackSubscribed,
      (track: RemoteTrack, _pub: RemoteTrackPublication, participant: RemoteParticipant) => {
        if (track.kind !== Track.Kind.Audio) return;
        const stream =
          track.mediaStream ||
          (track.mediaStreamTrack ? new MediaStream([track.mediaStreamTrack]) : null);
        if (!stream) return;
        this.attachLiveKitRemoteAudio(participant.identity, stream);
      }
    );

    lkRoom.on(
      RoomEvent.TrackUnsubscribed,
      (track: RemoteTrack, _pub: RemoteTrackPublication, participant: RemoteParticipant) => {
        if (track.kind !== Track.Kind.Audio) return;
        this.cleanupLiveKitPipe(participant.identity);
      }
    );

    lkRoom.on(RoomEvent.ParticipantDisconnected, (participant: RemoteParticipant) => {
      this.cleanupLiveKitPipe(participant.identity);
    });

    lkRoom.on(RoomEvent.Disconnected, () => {
      this.lkPipes.forEach((pipe) => this.disposeAudioPipe(pipe));
      this.lkPipes.clear();
      this.syncConnectedPeerList();
    });

    await lkRoom.connect(url, token);

    if (this.attachSeq !== seq) {
      await lkRoom.disconnect().catch(() => {});
      return;
    }

    this.lkRoom = lkRoom;
    this.mode = 'livekit';
    this.pendingPeerIds.clear();
    useGameStore.getState().setVoiceState({ voiceMode: 'livekit' });

    // Attach any already-subscribed remote audio tracks
    lkRoom.remoteParticipants.forEach((participant) => {
      participant.audioTrackPublications.forEach((pub) => {
        const track = pub.audioTrack;
        if (track?.mediaStreamTrack) {
          this.attachLiveKitRemoteAudio(
            participant.identity,
            track.mediaStream || new MediaStream([track.mediaStreamTrack])
          );
        }
      });
    });

    // Preserve active mic if user switched rooms while unmuted
    if (useGameStore.getState().micEnabled) {
      await this.enableMic();
    }

    this.syncConnectedPeerList();
  }

  private activateP2PFallback() {
    this.mode = 'p2p';
    useGameStore.getState().setVoiceState({ voiceMode: 'p2p' });

    const queued = Array.from(this.pendingPeerIds);
    this.pendingPeerIds.clear();
    for (const peerId of queued) {
      this.connectP2PPeer(peerId);
    }
  }

  private attachLiveKitRemoteAudio(peerSessionId: string, stream: MediaStream) {
    if (!peerSessionId || peerSessionId === this.mySessionId) return;
    let pipe = this.lkPipes.get(peerSessionId);
    if (!pipe) {
      pipe = { audioEl: this.createHiddenAudioEl() };
      this.lkPipes.set(peerSessionId, pipe);
    }
    this.attachSpatialPipeline(pipe, stream);
    this.syncConnectedPeerList();
  }

  private cleanupLiveKitPipe(peerSessionId: string) {
    const pipe = this.lkPipes.get(peerSessionId);
    if (!pipe) return;
    this.disposeAudioPipe(pipe);
    this.lkPipes.delete(peerSessionId);
    this.syncConnectedPeerList();
  }

  private bindGlobalAudioUnlock() {
    if (this.gestureBound) return;
    this.gestureBound = true;

    const unlock = () => {
      const ctx = this.ensureAudioContext();
      if (ctx.state === 'suspended') {
        ctx.resume().catch(() => {});
      }
      this.lkPipes.forEach((pipe) => {
        if (pipe.stream && pipe.audioEl.paused) pipe.audioEl.play().catch(() => {});
      });
      this.peers.forEach((peer) => {
        if (peer.stream && peer.audioEl.paused) peer.audioEl.play().catch(() => {});
      });
    };

    window.addEventListener('pointerdown', unlock, { passive: true });
    window.addEventListener('keydown', unlock, { passive: true });
  }

  public detachRoom(stopMic = false) {
    this.attachSeq++;
    this.pendingPeerIds.clear();

    if (this.lkRoom) {
      this.lkRoom.disconnect().catch(() => {});
      this.lkRoom = null;
    }
    this.lkPipes.forEach((pipe) => this.disposeAudioPipe(pipe));
    this.lkPipes.clear();

    this.peers.forEach((peer) => this.cleanupP2PPeer(peer));
    this.peers.clear();

    this.room = null;
    this.mySessionId = '';
    this.mode = 'pending';
    useGameStore.getState().setVoiceState({ connectedVoicePeers: [] });

    if (stopMic) {
      this.disableMic();
      if (this.spatialInterval) {
        clearInterval(this.spatialInterval);
        this.spatialInterval = null;
      }
    }
  }

  public onPeerPresent(peerSessionId: string) {
    if (!this.room || !peerSessionId || peerSessionId === this.mySessionId) return;
    if (this.mode === 'livekit') return;
    if (this.mode === 'pending') {
      this.pendingPeerIds.add(peerSessionId);
      return;
    }
    this.connectP2PPeer(peerSessionId);
  }

  private connectP2PPeer(peerSessionId: string) {
    if (!this.room || !peerSessionId || peerSessionId === this.mySessionId) return;
    if (this.peers.has(peerSessionId)) return;

    const isInitiator = this.mySessionId < peerSessionId;
    const peerNode = this.createPeerNode(peerSessionId, isInitiator);
    this.peers.set(peerSessionId, peerNode);

    if (isInitiator) {
      peerNode.signalChain = peerNode.signalChain
        .then(() => this.negotiateOffer(peerSessionId, peerNode))
        .catch((err) => {
          console.warn('[Voice] Offer error:', err);
        });
    }
  }

  public onPeerLeft(peerSessionId: string) {
    this.pendingPeerIds.delete(peerSessionId);
    this.cleanupLiveKitPipe(peerSessionId);

    const peer = this.peers.get(peerSessionId);
    if (peer) {
      this.cleanupP2PPeer(peer);
      this.peers.delete(peerSessionId);
      this.syncConnectedPeerList();
    }
  }

  public async toggleMic(): Promise<void> {
    const { micEnabled } = useGameStore.getState();
    if (micEnabled) {
      this.disableMic();
    } else {
      await this.enableMic();
    }
  }

  public async enableMic(): Promise<void> {
    try {
      if (!window.isSecureContext || !navigator.mediaDevices?.getUserMedia) {
        useGameStore.getState().setVoiceState({
          micEnabled: false,
          isSpeaking: false,
          micLevel: 0,
          micError:
            'Browser blocks mic on insecure HTTP IPs. Open via http://localhost:5173 or HTTPS.',
        });
        return;
      }

      const ctx = this.ensureAudioContext();
      if (ctx.state === 'suspended') {
        await ctx.resume();
      }

      if (this.mode === 'livekit' && this.lkRoom) {
        await this.lkRoom.localParticipant.setMicrophoneEnabled(true);
        const pub = this.lkRoom.localParticipant.getTrackPublication(Track.Source.Microphone);
        const mediaTrack = pub?.track?.mediaStreamTrack;
        if (mediaTrack) {
          this.startVoiceActivityDetector(new MediaStream([mediaTrack]));
        }
      } else {
        if (!this.localStream) {
          this.localStream = await navigator.mediaDevices.getUserMedia({
            audio: {
              echoCancellation: true,
              noiseSuppression: true,
              autoGainControl: true,
            },
            video: false,
          });
        }

        const audioTrack = this.localStream.getAudioTracks()[0] || null;
        if (audioTrack) audioTrack.enabled = true;

        this.peers.forEach((peer) => {
          if (peer.transceiver?.sender && audioTrack) {
            peer.transceiver.sender.replaceTrack(audioTrack).catch(() => {});
          }
        });

        this.startVoiceActivityDetector(this.localStream);
      }

      useGameStore.getState().setVoiceState({ micEnabled: true, micError: null });
      this.room?.send('mic-state', { micEnabled: true, isSpeaking: false });
    } catch (err) {
      const msg =
        err instanceof Error
          ? err.name === 'NotAllowedError'
            ? 'Microphone permission blocked. Allow mic access in your browser address bar.'
            : err.message
          : 'Microphone permission denied or unavailable';
      useGameStore
        .getState()
        .setVoiceState({ micEnabled: false, isSpeaking: false, micLevel: 0, micError: msg });
    }
  }

  public disableMic(): void {
    if (this.vadInterval) {
      clearInterval(this.vadInterval);
      this.vadInterval = null;
    }

    try {
      this.vadSource?.disconnect();
    } catch {
      // Ignore
    }
    this.vadSource = null;
    this.vadAnalyser = null;

    if (this.lkRoom) {
      this.lkRoom.localParticipant.setMicrophoneEnabled(false).catch(() => {});
    }

    if (this.localStream) {
      this.localStream.getTracks().forEach((t) => t.stop());
      this.localStream = null;
    }

    this.peers.forEach((peer) => {
      if (peer.transceiver?.sender) {
        peer.transceiver.sender.replaceTrack(null).catch(() => {});
      }
    });

    this.lastSpeakingSent = false;
    useGameStore
      .getState()
      .setVoiceState({ micEnabled: false, isSpeaking: false, micLevel: 0 });
    this.room?.send('mic-state', { micEnabled: false, isSpeaking: false });
  }

  private ensureAudioContext(): AudioContext {
    if (!this.audioCtx) {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      this.audioCtx = new AudioCtx();
    }
    return this.audioCtx;
  }

  private createHiddenAudioEl(): HTMLAudioElement {
    const audioEl = document.createElement('audio');
    audioEl.autoplay = true;
    audioEl.muted = true;
    audioEl.style.display = 'none';
    audioEl.setAttribute('playsinline', 'true');
    document.body.appendChild(audioEl);
    return audioEl;
  }

  private createPeerNode(peerSessionId: string, createTransceiver: boolean): PeerAudioNode {
    const pc = new RTCPeerConnection(RTC_CONFIG);
    const audioEl = this.createHiddenAudioEl();

    let transceiver: RTCRtpTransceiver | null = null;
    const currentTrack = this.localStream?.getAudioTracks()[0] || null;

    if (createTransceiver) {
      transceiver = pc.addTransceiver(currentTrack || 'audio', {
        direction: 'sendrecv',
      });
    }

    const peerNode: PeerAudioNode = {
      pc,
      transceiver,
      audioEl,
      pendingCandidates: [],
      signalChain: Promise.resolve(),
    };

    pc.onicecandidate = (ev) => {
      if (ev.candidate && this.room) {
        this.room.send('rtc-signal', {
          targetSessionId: peerSessionId,
          type: 'ice',
          candidate: ev.candidate.toJSON(),
        });
      }
    };

    pc.onconnectionstatechange = () => this.syncConnectedPeerList();
    pc.oniceconnectionstatechange = () => this.syncConnectedPeerList();

    pc.ontrack = (ev) => {
      const stream = ev.streams?.[0] || new MediaStream([ev.track]);
      this.attachSpatialPipeline(peerNode, stream);
      this.syncConnectedPeerList();
    };

    return peerNode;
  }

  private async negotiateOffer(peerSessionId: string, peerNode: PeerAudioNode) {
    const offer = await peerNode.pc.createOffer();
    await peerNode.pc.setLocalDescription(offer);
    this.room?.send('rtc-signal', {
      targetSessionId: peerSessionId,
      type: 'offer',
      sdp: peerNode.pc.localDescription,
    });
  }

  private enqueueSignal(
    fromSessionId: string,
    msg: {
      type: 'offer' | 'answer' | 'ice';
      sdp?: RTCSessionDescriptionInit;
      candidate?: RTCIceCandidateInit;
    }
  ) {
    let peerNode = this.peers.get(fromSessionId);
    if (!peerNode) {
      peerNode = this.createPeerNode(fromSessionId, false);
      this.peers.set(fromSessionId, peerNode);
    }

    peerNode.signalChain = peerNode.signalChain
      .then(() => this.handleSignal(fromSessionId, peerNode!, msg))
      .catch((err) => {
        console.warn('[Voice] Signal chain error:', err);
      });
  }

  private async flushPendingCandidates(peerNode: PeerAudioNode) {
    if (!peerNode.pc.remoteDescription || peerNode.pendingCandidates.length === 0) return;
    const queued = peerNode.pendingCandidates.splice(0, peerNode.pendingCandidates.length);
    for (const cand of queued) {
      try {
        await peerNode.pc.addIceCandidate(new RTCIceCandidate(cand));
      } catch (err) {
        console.warn('[Voice] Buffered ICE warning:', err);
      }
    }
  }

  private async handleSignal(
    fromSessionId: string,
    peerNode: PeerAudioNode,
    msg: {
      type: 'offer' | 'answer' | 'ice';
      sdp?: RTCSessionDescriptionInit;
      candidate?: RTCIceCandidateInit;
    }
  ) {
    if (msg.type === 'offer' && msg.sdp) {
      await peerNode.pc.setRemoteDescription(new RTCSessionDescription(msg.sdp));

      const transceiver =
        peerNode.pc.getTransceivers().find((t) => t.receiver.track?.kind === 'audio') ||
        peerNode.pc.getTransceivers()[0] ||
        null;

      if (transceiver) {
        transceiver.direction = 'sendrecv';
        peerNode.transceiver = transceiver;
        const localTrack = this.localStream?.getAudioTracks()[0] || null;
        if (localTrack) {
          await transceiver.sender.replaceTrack(localTrack);
        }
      }

      await this.flushPendingCandidates(peerNode);

      const answer = await peerNode.pc.createAnswer();
      await peerNode.pc.setLocalDescription(answer);
      this.room?.send('rtc-signal', {
        targetSessionId: fromSessionId,
        type: 'answer',
        sdp: peerNode.pc.localDescription,
      });
    } else if (msg.type === 'answer' && msg.sdp) {
      if (peerNode.pc.signalingState === 'have-local-offer') {
        await peerNode.pc.setRemoteDescription(new RTCSessionDescription(msg.sdp));
        await this.flushPendingCandidates(peerNode);
      }
    } else if (msg.type === 'ice' && msg.candidate) {
      if (!peerNode.pc.remoteDescription) {
        peerNode.pendingCandidates.push(msg.candidate);
      } else {
        await peerNode.pc.addIceCandidate(new RTCIceCandidate(msg.candidate));
      }
    }
  }

  private attachSpatialPipeline(pipe: SpatialAudioPipe, stream: MediaStream) {
    const ctx = this.ensureAudioContext();
    if (ctx.state === 'suspended') {
      ctx.resume().catch(() => {});
    }

    pipe.stream = stream;
    pipe.audioEl.srcObject = stream;
    pipe.audioEl.play().catch(() => {});

    pipe.sourceNode?.disconnect();
    pipe.gainNode?.disconnect();
    pipe.pannerNode?.disconnect();

    const source = ctx.createMediaStreamSource(stream);
    const gain = ctx.createGain();
    const panner = ctx.createPanner();

    panner.panningModel = 'HRTF';
    panner.distanceModel = 'inverse';
    panner.refDistance = 3.0;
    panner.maxDistance = 26.0;
    panner.rolloffFactor = 1.35;
    panner.coneInnerAngle = 360;
    panner.coneOuterAngle = 360;

    source.connect(gain);
    gain.connect(panner);
    panner.connect(ctx.destination);

    pipe.sourceNode = source;
    pipe.gainNode = gain;
    pipe.pannerNode = panner;
  }

  private updateSpatialPositions() {
    if (!this.audioCtx || !this.mySessionId) return;

    const myPos = livePositions[this.mySessionId];
    if (!myPos) return;

    const ctx = this.audioCtx;
    const listener = ctx.listener;
    const forwardX = Math.sin(myPos.rotY);
    const forwardZ = Math.cos(myPos.rotY);

    if (listener.positionX) {
      listener.positionX.value = myPos.x;
      listener.positionY.value = myPos.y + 1.4;
      listener.positionZ.value = myPos.z;
      listener.forwardX.value = forwardX;
      listener.forwardY.value = 0;
      listener.forwardZ.value = forwardZ;
      listener.upX.value = 0;
      listener.upY.value = 1;
      listener.upZ.value = 0;
    } else {
      listener.setPosition(myPos.x, myPos.y + 1.4, myPos.z);
      listener.setOrientation(forwardX, 0, forwardZ, 0, 1, 0);
    }

    const storePlayers = useGameStore.getState().players;
    const me = storePlayers[this.mySessionId];
    const myTable = me?.tableGroup || '';

    const activePipes: Map<string, SpatialAudioPipe> =
      this.mode === 'livekit' ? this.lkPipes : this.peers;

    activePipes.forEach((pipe, peerId) => {
      if (!pipe.pannerNode || !pipe.gainNode) return;
      const pPos = livePositions[peerId];
      if (!pPos) return;

      if (pipe.pannerNode.positionX) {
        pipe.pannerNode.positionX.value = pPos.x;
        pipe.pannerNode.positionY.value = pPos.y + 1.4;
        pipe.pannerNode.positionZ.value = pPos.z;
      } else {
        pipe.pannerNode.setPosition(pPos.x, pPos.y + 1.4, pPos.z);
      }

      const peerPlayer = storePlayers[peerId];
      const peerTable = peerPlayer?.tableGroup || '';

      if (myTable) {
        if (peerTable === myTable) {
          pipe.pannerNode.refDistance = 12.0;
          pipe.gainNode.gain.value = 1.15;
        } else {
          pipe.pannerNode.refDistance = 2.0;
          pipe.gainNode.gain.value = 0.2;
        }
      } else {
        pipe.pannerNode.refDistance = 3.2;
        pipe.gainNode.gain.value = 1.0;
      }
    });
  }

  private startVoiceActivityDetector(stream: MediaStream) {
    const ctx = this.ensureAudioContext();

    try {
      this.vadSource?.disconnect();
    } catch {
      // Ignore
    }

    const src = ctx.createMediaStreamSource(stream);
    const analyser = ctx.createAnalyser();
    analyser.fftSize = 512;
    src.connect(analyser);
    this.vadSource = src;
    this.vadAnalyser = analyser;

    const waveform = new Uint8Array(analyser.fftSize);
    if (this.vadInterval) clearInterval(this.vadInterval);

    this.vadInterval = window.setInterval(() => {
      if (!this.vadAnalyser) return;
      this.vadAnalyser.getByteTimeDomainData(waveform);

      let sumSquares = 0;
      for (let i = 0; i < waveform.length; i++) {
        const norm = (waveform[i] - 128) / 128;
        sumSquares += norm * norm;
      }
      const rms = Math.sqrt(sumSquares / waveform.length);
      const level = Math.min(100, Math.round(rms * 420));
      const speaking = rms > 0.018;

      useGameStore.getState().setVoiceState({ micLevel: level, isSpeaking: speaking });

      if (speaking !== this.lastSpeakingSent) {
        this.lastSpeakingSent = speaking;
        this.room?.send('mic-state', { micEnabled: true, isSpeaking: speaking });
      }
    }, 85);
  }

  private syncConnectedPeerList() {
    if (this.mode === 'livekit' && this.lkRoom) {
      const ids = Array.from(this.lkRoom.remoteParticipants.keys());
      useGameStore.getState().setVoiceState({ connectedVoicePeers: ids });
      return;
    }

    const active: string[] = [];
    this.peers.forEach((node, id) => {
      if (
        node.pc.connectionState === 'connected' ||
        node.pc.iceConnectionState === 'connected' ||
        node.pc.iceConnectionState === 'completed'
      ) {
        active.push(id);
      }
    });
    useGameStore.getState().setVoiceState({ connectedVoicePeers: active });
  }

  private disposeAudioPipe(pipe: SpatialAudioPipe) {
    try {
      pipe.sourceNode?.disconnect();
      pipe.gainNode?.disconnect();
      pipe.pannerNode?.disconnect();
      pipe.audioEl.srcObject = null;
      pipe.audioEl.remove();
    } catch {
      // Ignore cleanup errors
    }
  }

  private cleanupP2PPeer(peer: PeerAudioNode) {
    this.disposeAudioPipe(peer);
    try {
      peer.pc.close();
    } catch {
      // Ignore
    }
  }
}

export const spatialVoice = new SpatialVoiceManager();
