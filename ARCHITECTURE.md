# Arsitektur Aplikasi: ReadyCheck Desktop (Electron)

## 1. Overview
Aplikasi ini adalah Real-time Communications Client yang dibangun menggunakan **Electron** untuk runtime desktop, **React** untuk UI, dan **Firebase** sebagai Backend-as-a-Service (Serverless).

## 2. Tech Stack
- **Core**: Electron (Main Process), React + Vite (Renderer Process)
- **Language**: TypeScript
- **Styling**: Tailwind CSS (Modern, Dark Theme, Glassmorphism)
- **Auth**: Firebase Authentication (Google Sign-In)
- **Database**: 
  - **Firestore**: Data persisten (Users, Rooms, Chat Logs, Member Lists).
  - **Realtime Database**: Ephemeral data (Online Status, Ready Check Status, WebRTC Signaling).
- **Storage**: Firebase Storage (Images, Voice Notes).
- **Calls**: WebRTC (P2P) dengan signaling via Firebase Realtime DB.

## 3. Clean Architecture (Folder Structure)
Kita memisahkan logic **App Logic** (Domain) dari **UI** (View) dan **Infrastructure** (Firebase/Electron).

```text
/src
 ├── /main                # Electron Main Process (System integration)
 │    ├── index.ts        # Entry point
 │    ├── ipcHandlers.ts  # IPC Listeners (Notification, Window controls)
 │    └── ...
 ├── /preload             # Electron Preload Scripts (Secure Bridge)
 │    └── index.ts        # Expoes specific APIs to Renderer
 ├── /renderer            # React UI (Renderer Process)
 │    ├── /src
 │    │    ├── /assets
 │    │    ├── /components # Reusable UI Components (Button, Avatar, Modal)
 │    │    ├── /features   # Feature-based Modules
 │    │    │    ├── /auth          # Login/Register logic
 │    │    │    ├── /chat          # Chat View & Logic
 │    │    │    ├── /ready-check   # Ready Check Logic
 │    │    │    └── /call          # WebRTC Logic
 │    │    ├── /services   # Infrastructure Implementations (Firebase)
 │    │    │    ├── firebase.ts    # Firebase Init
 │    │    │    ├── authService.ts # Google Auth
 │    │    │    ├── chatService.ts # Firestore interactions
 │    │    │    └── rtcService.ts  # WebRTC signaling
 │    │    ├── /store      # State Management (Zustand)
 │    │    └── App.tsx
```

## 4. Database Schema

### Firestore (Structured Data)
*   **users/{userId}**
    *   `displayName`: string
    *   `photoURL`: string
    *   `email`: string
*   **rooms/{roomId}**
    *   `name`: string
    *   `type`: 'group' | 'dm'
    *   `members`: array of userIds
*   **rooms/{roomId}/messages/{messageId}**
    *   `senderId`: string
    *   `content`: string
    *   `type`: 'text' | 'image' | 'audio'
    *   `timestamp`: timestamp

### Realtime Database (Ephemeral/Fast Data)
*   **status/{userId}** -> "online" | "offline"
*   **ready_checks/{roomId}**
    *   `active`: boolean
    *   `initiator`: userId
    *   `startTime`: timestamp
    *   `status`: 
        *   `{userId}`: "ready" | "not_ready" | "pending"
*   **signaling/{roomId}/{userId}** (For WebRTC)
    *   `offer`: SDP
    *   `answer`: SDP
    *   `candidates`: ICE Candidates

## 5. Flow Utama

### A. Ready Check Flow
1.  **Initiator** klik "Start Ready Check".
2.  App menulis ke `ready_checks/{roomId}`: `{ active: true, initiator: 'me' }`.
3.  **Members** (via Listener) mendeteksi perubahan di node `ready_checks/{roomId}`.
4.  App memunculkan **Electron Notification** & **In-App Modal** ("Ready Check Started!").
5.  Member klik "Ready".
6.  App update `ready_checks/{roomId}/status/{memberId}` = "ready".
7.  UI semua orang terupdate real-time.

### B. Chat & Voice Note
1.  **Text**: `addDoc` ke Firestore `messages`.
2.  **Voice Note**:
    *   Record audio (MediaRecorder API).
    *   Upload Blob ke Firebase Storage.
    *   Dapat `downloadURL`.
    *   Simpan pesan tipe 'audio' dengan URL tersebut ke Firestore.

### C. WebRTC Signaling
1.  **Caller** create Offer -> Write to `signaling/{roomId}/{targetId}`.
2.  **Callee** detect Offer -> Show Incoming Call Screen.
3.  **Callee** Accept -> Create Answer -> Write to `signaling`.
4.  **Both** exchange ICE candidates via `signaling`.
5.  P2P Connection Established.
