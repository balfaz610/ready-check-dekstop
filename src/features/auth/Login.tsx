import React from 'react';
import { GoogleAuthProvider, signInWithPopup } from 'firebase/auth';
import { auth } from '../../services/firebase';

export const Login = () => {
    const handleLogin = async () => {
        const provider = new GoogleAuthProvider();
        try {
            await signInWithPopup(auth, provider);
        } catch (e) {
            console.error("Login failed", e);
        }
    };

    return (
        <div className="flex h-screen w-full items-center justify-center bg-dark-900 text-white relative overflow-hidden">
            {/* Abstract background blobs */}
            <div className="absolute top-[-20%] left-[-10%] w-[500px] h-[500px] bg-primary-DEFAULT rounded-full mix-blend-multiply filter blur-[128px] opacity-20 animate-blob"></div>
            <div className="absolute bottom-[-20%] right-[-10%] w-[500px] h-[500px] bg-purple-500 rounded-full mix-blend-multiply filter blur-[128px] opacity-20 animate-blob animation-delay-2000"></div>

            <div className="glass-panel p-10 text-center z-10 max-w-sm w-full">
                <div className="mb-6 flex justify-center">
                    <div className="w-16 h-16 bg-gradient-to-tr from-primary-DEFAULT to-purple-500 rounded-xl flex items-center justify-center shadow-lg shadow-primary-DEFAULT/20">
                        <svg className="w-8 h-8 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                        </svg>
                    </div>
                </div>
                <h1 className="text-3xl font-bold mb-2 tracking-tight">ReadyCheck</h1>
                <p className="text-slate-400 mb-8">Connect, Chat, and Play together.</p>

                <button
                    onClick={handleLogin}
                    className="w-full bg-white text-dark-900 hover:bg-slate-100 flex items-center justify-center gap-3 px-6 py-3 rounded-lg font-semibold transition-all shadow-lg hover:shadow-xl transform hover:-translate-y-0.5"
                >
                    <img src="https://www.google.com/favicon.ico" alt="G" className="w-4 h-4" />
                    Sign in with Google
                </button>
            </div>
        </div>
    );
};
