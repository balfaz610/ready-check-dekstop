import {
    collection,
    addDoc,
    query,
    orderBy,
    onSnapshot,
    serverTimestamp
} from 'firebase/firestore';
import { ref, uploadBytes, getDownloadURL } from 'firebase/storage';
import { db, storage, auth } from '../../services/firebase';
import { ChatMessage } from '../../types';

export const sendMessage = async (roomId: string, content: string, type: 'text' | 'image' | 'audio' = 'text', file?: Blob) => {
    if (!auth.currentUser) throw new Error("Not authenticated");

    let fileUrl = '';

    if (file) {
        const ext = type === 'audio' ? 'webm' : 'png'; // Simplified
        const storageRef = ref(storage, `rooms/${roomId}/${Date.now()}.${ext}`);
        const snapshot = await uploadBytes(storageRef, file);
        fileUrl = await getDownloadURL(snapshot.ref);
    }

    const messagesRef = collection(db, 'rooms', roomId, 'messages');
    await addDoc(messagesRef, {
        senderId: auth.currentUser.uid,
        content: type === 'text' ? content : '',
        type,
        fileUrl,
        createdAt: serverTimestamp(), // Server side timestamp
        senderDisplayName: auth.currentUser.displayName || 'Unknown',
        senderPhotoURL: auth.currentUser.photoURL
    });
};

export const subscribeToMessages = (roomId: string, callback: (messages: ChatMessage[]) => void) => {
    const messagesRef = collection(db, 'rooms', roomId, 'messages');
    const q = query(messagesRef, orderBy('createdAt', 'asc'));

    return onSnapshot(q, (snapshot) => {
        const msgs = snapshot.docs.map(doc => ({
            id: doc.id,
            ...doc.data(),
            createdAt: doc.data().createdAt?.toMillis() || Date.now()
        })) as ChatMessage[];
        callback(msgs);
    });
};
