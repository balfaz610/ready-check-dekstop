export interface User {
    uid: string;
    displayName: string;
    email: string;
    photoURL: string;
    status: 'online' | 'offline' | 'busy';
}

export interface ReadyCheckState {
    isActive: boolean;
    initiatorId: string;
    startedAt: number; // timestamp
    roomId: string;
    responses: Record<string, 'ready' | 'not_ready' | 'pending'>;
}

export interface ChatMessage {
    id: string;
    senderId: string;
    content: string;
    type: 'text' | 'image' | 'audio';
    fileUrl?: string; // for image/audio
    createdAt: number;
}

export interface Room {
    id: string;
    name: string;
    type: 'group' | 'dm';
    memberIds: string[];
}
