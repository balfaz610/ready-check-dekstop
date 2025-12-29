import { ref, set, onValue, update, push, child, off } from 'firebase/database';
import { rtdb, auth } from '../../services/firebase';
import { ReadyCheckState } from '../../types';

// Path: ready_checks/{roomId}

export const startReadyCheck = async (roomId: string) => {
    const currentUser = auth.currentUser;
    if (!currentUser) throw new Error("No user logged in");

    const checkRef = ref(rtdb, `ready_checks/${roomId}`);

    // Initialize state
    const initialState: ReadyCheckState = {
        isActive: true,
        initiatorId: currentUser.uid,
        startedAt: Date.now(),
        roomId,
        responses: {
            [currentUser.uid]: 'ready' // Initiator is always ready
        }
    };

    await set(checkRef, initialState);
};

export const respondToReadyCheck = async (roomId: string, status: 'ready' | 'not_ready') => {
    const currentUser = auth.currentUser;
    if (!currentUser) return;

    const userStatusRef = ref(rtdb, `ready_checks/${roomId}/responses/${currentUser.uid}`);
    await set(userStatusRef, status);
};

export const stopReadyCheck = async (roomId: string) => {
    const checkRef = ref(rtdb, `ready_checks/${roomId}`);
    await set(checkRef, null); // Clear it
};

export const subscribeToReadyCheck = (roomId: string, onUpdate: (state: ReadyCheckState | null) => void) => {
    const checkRef = ref(rtdb, `ready_checks/${roomId}`);

    const unsub = onValue(checkRef, (snapshot) => {
        const data = snapshot.val();
        onUpdate(data);
    });

    return () => off(checkRef, 'value', unsub);
};
