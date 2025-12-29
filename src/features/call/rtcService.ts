import { ref, onChildAdded, push, set, onValue, off } from 'firebase/database';
import { rtdb, auth } from '../../services/firebase';

// Simple Signaling Service for WebRTC
// Path: signaling/{roomId}/{recipientId}

export class RTCService {
    private localPeer: RTCPeerConnection;
    private unsubscribe?: () => void;
    public onRemoteStream?: (stream: MediaStream) => void;

    constructor(private roomId: string, private remoteUserId: string) {
        // Public STUN servers
        const config = {
            iceServers: [
                { urls: 'stun:stun.l.google.com:19302' },
                { urls: 'stun:stun1.l.google.com:19302' }
            ]
        };
        this.localPeer = new RTCPeerConnection(config);

        this.setupPeerEvents();
    }

    private setupPeerEvents() {
        this.localPeer.onicecandidate = (event) => {
            if (event.candidate) {
                this.sendSignal('candidate', event.candidate);
            }
        };

        this.localPeer.ontrack = (event) => {
            console.log('Remote track received', event.streams[0]);
            if (this.onRemoteStream && event.streams[0]) {
                this.onRemoteStream(event.streams[0]);
            }
        };
    }

    // --- Signaling Logic ---

    private sendSignal(type: 'offer' | 'answer' | 'candidate', payload: any) {
        if (!auth.currentUser) return;
        // Send TO the remote user
        const signalRef = ref(rtdb, `signaling/${this.roomId}/${this.remoteUserId}`);
        push(signalRef, {
            type,
            payload: JSON.stringify(payload),
            senderId: auth.currentUser.uid,
            timestamp: Date.now()
        });
    }

    public async startCall(localStream: MediaStream) {
        localStream.getTracks().forEach(track => {
            this.localPeer.addTrack(track, localStream);
        });

        const offer = await this.localPeer.createOffer();
        await this.localPeer.setLocalDescription(offer);
        this.sendSignal('offer', offer);
        this.listenForSignals();
    }

    public async answerCall(localStream: MediaStream) {
        localStream.getTracks().forEach(track => {
            this.localPeer.addTrack(track, localStream);
        });
        this.listenForSignals();
    }

    private listenForSignals() {
        if (!auth.currentUser) return;
        // Listen for messages directed to ME
        const mySignalsRef = ref(rtdb, `signaling/${this.roomId}/${auth.currentUser.uid}`);

        // In a real app, handle cleanup of old signals
        const handler = onChildAdded(mySignalsRef, async (snapshot) => {
            const data = snapshot.val();
            if (data.senderId !== this.remoteUserId) return; // Ignore others

            const payload = JSON.parse(data.payload);

            if (data.type === 'offer') {
                if (this.localPeer.signalingState !== "stable") return;
                await this.localPeer.setRemoteDescription(payload);
                const answer = await this.localPeer.createAnswer();
                await this.localPeer.setLocalDescription(answer);
                this.sendSignal('answer', answer);
            }
            else if (data.type === 'answer') {
                if (this.localPeer.signalingState === "have-local-offer") {
                    await this.localPeer.setRemoteDescription(payload);
                }
            }
            else if (data.type === 'candidate') {
                try {
                    await this.localPeer.addIceCandidate(payload);
                } catch (e) {
                    console.error("Error adding candidate", e);
                }
            }
        });

        this.unsubscribe = () => off(mySignalsRef, 'child_added', handler);
    }

    public close() {
        this.localPeer.close();
        if (this.unsubscribe) this.unsubscribe();
    }
}
