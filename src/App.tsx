import { useState, useEffect, useRef } from 'react';
import { auth, rtdb } from './services/firebase';
import { Login } from './features/auth/Login';
import { User, signOut } from 'firebase/auth';
import { ref, onValue } from 'firebase/database';
// Services
import { sendMessage, subscribeToMessages } from './features/chat/chatService';
import { startReadyCheck, respondToReadyCheck, subscribeToReadyCheck } from './features/ready-check/readyCheckService';
// Types
import { ChatMessage, ReadyCheckState } from './types';
// Icons
import { MessageSquare, Users, Settings, Mic, Video, Phone, CheckCircle, LogOut, Paperclip, Send } from 'lucide-react';

function App() {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);
  const [isConnected, setIsConnected] = useState(false);

  // Data State
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [inputText, setInputText] = useState('');
  const [readyCheck, setReadyCheck] = useState<ReadyCheckState | null>(null);

  // Scroll ref
  const messagesEndRef = useRef<HTMLDivElement>(null);

  // Auth Listener
  useEffect(() => {
    const unsub = auth.onAuthStateChanged((u) => {
      setUser(u);
      setLoading(false);
    });
    return unsub;
  }, []);

  // Connection Status Listener
  useEffect(() => {
    const connectedRef = ref(rtdb, '.info/connected');
    const unsub = onValue(connectedRef, (snap) => {
      setIsConnected(!!snap.val());
    });
    return unsub;
  }, []);

  // Features Listeners (Only when logged in)
  useEffect(() => {
    if (!user) return;

    // 1. Subscribe to Chat (General Room)
    const unsubChat = subscribeToMessages('general', (msgs) => {
      setMessages(msgs);
      // Auto scroll
      setTimeout(() => messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' }), 100);
    });

    // 2. Subscribe to Ready Check (General Room)
    const unsubReady = subscribeToReadyCheck('general', (state) => {
      setReadyCheck(state);
    });

    return () => {
      unsubChat();
      unsubReady();
    };
  }, [user]);

  const handleSendMessage = async (e?: React.FormEvent) => {
    e?.preventDefault();
    if (!inputText.trim()) return;
    try {
      await sendMessage('general', inputText.trim());
      setInputText('');
    } catch (err) {
      console.error("Send failed", err);
    }
  };

  const handleStartReadyCheck = async () => {
    try {
      await startReadyCheck('general');
    } catch (e) {
      console.error(e);
    }
  };

  const currentReadyCount = readyCheck?.responses ? Object.values(readyCheck.responses).filter(s => s === 'ready').length : 0;
  const totalMembers = 5; // Fixed for demo, normally dynamic

  if (loading) return <div className="h-screen w-screen flex items-center justify-center bg-dark-900 text-white">Loading...</div>;
  if (!user) return <Login />;

  return (
    <div className="flex h-screen w-screen bg-dark-900 text-slate-200 font-sans overflow-hidden">
      {/* Sidebar Navigation */}
      <nav className="w-20 bg-dark-800 border-r border-white/5 flex flex-col items-center py-6 gap-6 z-20">
        <div className="w-10 h-10 bg-primary-DEFAULT rounded-xl flex items-center justify-center shadow-lg shadow-primary-DEFAULT/25">
          <span className="font-bold text-white text-lg">RC</span>
        </div>

        <div className="flex flex-col gap-4 mt-4 w-full px-2">
          <NavItem icon={MessageSquare} active />
          <NavItem icon={Users} />
          <NavItem icon={CheckCircle} />
        </div>

        <div className="mt-auto flex flex-col items-center gap-4">
          <div className={`w - 3 h - 3 rounded - full ${isConnected ? 'bg-success' : 'bg-red-500'} `} title={isConnected ? "Connected" : "Disconnected"} />
          <button onClick={() => signOut(auth)} className="text-slate-500 hover:text-white transition-colors">
            <LogOut size={20} />
          </button>
          <img src={user.photoURL || 'https://via.placeholder.com/40'} className="w-10 h-10 rounded-full border-2 border-dark-600" />
        </div>
      </nav>

      {/* Main Content Area */}
      <main className="flex-1 flex overflow-hidden relative">
        {/* Room List (Second Sidebar) */}
        <div className="w-64 bg-dark-900 border-r border-white/5 flex flex-col hidden md:flex">
          <div className="p-4 border-b border-white/5">
            <input type="text" placeholder="Search..." className="w-full bg-dark-800 rounded-lg px-3 py-2 text-sm text-slate-300 outline-none focus:ring-1 focus:ring-primary-DEFAULT transition-all" />
          </div>
          <div className="flex-1 overflow-y-auto p-2">
            <RoomItem name="General" active />
            <RoomItem name="Ranked Team" />
            <RoomItem name="Memes" />
          </div>
        </div>

        {/* Chat Area */}
        <div className="flex-1 flex flex-col bg-dark-900 relative">
          {/* Header */}
          <div className="h-16 border-b border-white/5 flex items-center justify-between px-6 bg-dark-900/50 backdrop-blur-sm sticky top-0 z-10">
            <div className="flex items-center gap-3">
              <span className="text-lg font-semibold text-white"># General</span>
              {readyCheck?.isActive && (
                <span className="text-xs px-2 py-0.5 bg-warning text-black font-bold rounded animate-pulse">
                  READY CHECK ACTIVE
                </span>
              )}
            </div>
            <div className="flex items-center gap-3">
              <button className="p-2 hover:bg-dark-700 rounded-full transition-colors text-slate-400 hover:text-white">
                <Phone size={20} />
              </button>
              <button className="p-2 hover:bg-dark-700 rounded-full transition-colors text-slate-400 hover:text-white">
                <Video size={20} />
              </button>
              <button
                onClick={handleStartReadyCheck}
                disabled={readyCheck?.isActive}
                className={`ml - 2 px - 4 py - 1.5 text - white text - sm font - medium rounded - lg transition - colors flex items - center gap - 2 ${readyCheck?.isActive ? 'bg-dark-600 cursor-not-allowed' : 'bg-primary-DEFAULT hover:bg-primary-hover'} `}
              >
                <CheckCircle size={16} />
                Ready Check
              </button>
            </div>
          </div>

          {/* Messages */}
          <div className="flex-1 overflow-y-auto p-6 flex flex-col gap-4">
            {messages.map(msg => (
              <MessageBubble
                key={msg.id}
                sender={msg.senderId === user.uid ? "You" : (msg as any).senderDisplayName || "User"}
                time={new Date(msg.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                text={msg.content}
                isMe={msg.senderId === user.uid}
              />
            ))}
            <div ref={messagesEndRef} />

            {/* Ready Check Modal (Overlay) */}
            {readyCheck?.isActive && (
              <div className="absolute top-20 left-1/2 -translate-x-1/2 w-full max-w-md z-50">
                <div className="glass-panel p-6 border-l-4 border-primary-DEFAULT animate-in zoom-in-95 duration-200 shadow-2xl">
                  <div className="flex items-center justify-between mb-4">
                    <h3 className="font-bold text-lg text-white flex items-center gap-2">
                      <CheckCircle className="text-primary-DEFAULT" /> Ready Check
                    </h3>
                    <span className="text-primary-DEFAULT font-mono font-bold">ACTIVE</span>
                  </div>
                  <p className="text-slate-300 mb-6 text-sm">Everyone in the lobby needs to accept.</p>

                  <div className="grid grid-cols-2 gap-3">
                    <button
                      onClick={() => respondToReadyCheck('general', 'not_ready')}
                      className="py-2.5 rounded-lg bg-dark-700 hover:bg-dark-600 text-slate-300 font-medium transition-colors"
                    >
                      Decline
                    </button>
                    <button
                      onClick={() => respondToReadyCheck('general', 'ready')}
                      disabled={readyCheck.responses?.[user.uid] === 'ready'}
                      className={`py - 2.5 rounded - lg font - medium transition - colors shadow - lg ${readyCheck.responses?.[user.uid] === 'ready' ? 'bg-success/50 text-white cursor-default' : 'bg-success hover:bg-emerald-600 text-white shadow-success/20'} `}
                    >
                      {readyCheck.responses?.[user.uid] === 'ready' ? 'READY!' : 'ACCEPT'}
                    </button>
                  </div>

                  <div className="mt-6 flex items-center gap-2">
                    <div className="flex -space-x-3">
                      {/* Visualize Responders */}
                      {Object.keys(readyCheck.responses || {}).map(uid => (
                        <div key={uid} className={`w - 8 h - 8 rounded - full border - 2 border - dark - 800 flex items - center justify - center text - xs text - white ${readyCheck.responses[uid] === 'ready' ? 'bg-success' : 'bg-danger'} `}>
                          {readyCheck.responses[uid] === 'ready' ? '✓' : 'x'}
                        </div>
                      ))}
                    </div>
                    <span className="text-xs text-slate-500 ml-2">{currentReadyCount} Ready</span>
                  </div>
                </div>
              </div>
            )}
          </div>

          {/* Input Area */}
          <div className="p-4 border-t border-white/5">
            <form onSubmit={handleSendMessage} className="glass-panel p-2 flex items-center gap-2">
              <button type="button" className="p-2 text-slate-400 hover:text-white transition-colors">
                <Paperclip size={20} />
              </button>
              <input
                type="text"
                value={inputText}
                onChange={(e) => setInputText(e.target.value)}
                placeholder="Type a message..."
                className="flex-1 bg-transparent outline-none text-slate-200 placeholder-slate-500 px-2"
              />
              <button type="submit" className="p-2 text-primary-DEFAULT hover:text-primary-hover transition-colors">
                <Send size={20} />
              </button>
            </form>
          </div>
        </div>

        {/* Member List */}
        <div className="w-64 bg-dark-900 border-l border-white/5 hidden xl:flex flex-col p-4">
          <h3 className="text-xs font-bold text-slate-500 uppercase tracking-wider mb-4">Online Members</h3>
          <div className="flex flex-col gap-3">
            <MemberItem name={user.displayName || "You"} status="online" isMe />
          </div>
        </div>
      </main>
    </div>
  );
}

// Sub-components
const NavItem = ({ icon: Icon, active }: any) => (
  <button className={`w - full p - 3 rounded - xl flex items - center justify - center transition - all ${active ? 'bg-primary-DEFAULT text-white shadow-lg shadow-primary-DEFAULT/20' : 'text-slate-400 hover:bg-dark-700 hover:text-slate-200'} `}>
    <Icon size={22} strokeWidth={2} />
  </button>
);

const RoomItem = ({ name, active }: any) => (
  <div className={`px - 3 py - 2.5 rounded - lg cursor - pointer flex items - center gap - 3 transition - colors ${active ? 'bg-dark-700 text-white' : 'text-slate-400 hover:bg-dark-800 hover:text-slate-200'} `}>
    <div className="w-2 h-2 rounded-full bg-slate-500"></div>
    <span className="font-medium text-sm"># {name}</span>
  </div>
);

const MemberItem = ({ name, status, isMe }: any) => {
  const statusColor = status === 'online' ? 'bg-success' : 'bg-slate-600';
  return (
    <div className="flex items-center gap-3 group cursor-pointer p-2 hover:bg-dark-800 rounded-lg transition-colors">
      <div className="relative">
        <div className="w-8 h-8 rounded-full bg-slate-700 flex items-center justify-center text-xs text-slate-300 font-bold border border-white/10">
          {name[0]}
        </div>
        <div className={`absolute bottom - 0 right - 0 w - 3 h - 3 rounded - full border - 2 border - dark - 900 ${statusColor} `}></div>
      </div>
      <div className="flex flex-col">
        <span className="text-sm font-medium text-slate-300 group-hover:text-white">{name} {isMe && "(You)"}</span>
        <span className="text-[10px] text-slate-500 uppercase">{status}</span>
      </div>
    </div>
  )
}

const MessageBubble = ({ sender, time, text, isMe }: any) => (
  <div className={`flex gap - 3 ${isMe ? 'flex-row-reverse' : ''} animate -in fade -in slide -in -from - bottom - 2 duration - 300`}>
    <div className="w-10 h-10 rounded-full bg-slate-700 flex-shrink-0 mt-1 flex items-center justify-center font-bold text-slate-300 text-sm">
      {sender[0]}
    </div>
    <div className={`flex flex - col ${isMe ? 'items-end' : 'items-start'} `}>
      <div className="flex items-center gap-2 mb-1">
        <span className="font-bold text-sm text-slate-200">{sender}</span>
        <span className="text-xs text-slate-500">{time}</span>
      </div>
      <div className={`px - 4 py - 2.5 rounded - 2xl max - w - md shadow - sm text - sm leading - relaxed ${isMe ? 'bg-primary-DEFAULT text-white rounded-tr-none' : 'bg-dark-700 text-slate-200 rounded-tl-none'} `}>
        {text}
      </div>
    </div>
  </div>
)

export default App;
