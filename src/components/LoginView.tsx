import React, { useState } from 'react';
import { Eye, EyeOff, Lock, Shield, User } from 'lucide-react';

interface LoginViewProps {
  onLoginSuccess: () => void;
}

export const LoginView: React.FC<LoginViewProps> = ({ onLoginSuccess }) => {
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (username.trim() === 'admin' && password === 'admin123') {
      setError('');
      onLoginSuccess();
    } else {
      setError('Invalid Username or Password');
    }
  };

  return (
    <div className="min-h-screen w-full bg-[#09090B] text-white flex items-center justify-center px-6 py-12">
      <div className="w-full max-w-[460px]">
        <div className="flex flex-col items-center text-center mb-9">
          <div className="w-12 h-12 rounded-xl bg-violet-600/20 border border-violet-500/40 flex items-center justify-center mb-5">
            <Shield className="w-6 h-6 text-violet-400" />
          </div>
          <h1 className="text-4xl sm:text-5xl font-extrabold tracking-tight text-white mb-2.5">
            CrimeVision AI
          </h1>
          <p className="text-base sm:text-lg text-[#A1A1AA]">
            Welcome back. Sign in to continue.
          </p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-5">
          <div>
            <label
              htmlFor="login-username"
              className="block text-sm font-medium text-slate-200 mb-2"
            >
              Username
            </label>
            <div className="relative">
              <User className="w-4 h-4 text-slate-400 absolute left-4 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                id="login-username"
                type="text"
                value={username}
                onChange={(e) => {
                  setUsername(e.target.value);
                  if (error) setError('');
                }}
                placeholder="Enter username"
                autoComplete="username"
                className="w-full bg-[#111827] border border-[#2D3748] focus:border-[#8B5CF6] focus:ring-2 focus:ring-violet-500/25 rounded-xl text-white placeholder-slate-500 pl-11 pr-4 py-3.5 text-sm outline-none transition-colors"
              />
            </div>
          </div>

          <div>
            <label
              htmlFor="login-password"
              className="block text-sm font-medium text-slate-200 mb-2"
            >
              Password
            </label>
            <div className="relative">
              <Lock className="w-4 h-4 text-slate-400 absolute left-4 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                id="login-password"
                type={showPassword ? 'text' : 'password'}
                value={password}
                onChange={(e) => {
                  setPassword(e.target.value);
                  if (error) setError('');
                }}
                placeholder="Enter password"
                autoComplete="current-password"
                className="w-full bg-[#111827] border border-[#2D3748] focus:border-[#8B5CF6] focus:ring-2 focus:ring-violet-500/25 rounded-xl text-white placeholder-slate-500 pl-11 pr-11 py-3.5 text-sm outline-none transition-colors"
              />
              <button
                type="button"
                onClick={() => setShowPassword((prev) => !prev)}
                aria-label={showPassword ? 'Hide password' : 'Show password'}
                className="absolute right-3.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-200 p-1 cursor-pointer"
              >
                {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
            </div>
          </div>

          {error && (
            <div
              role="alert"
              className="rounded-xl bg-red-500/12 border border-red-500/35 px-4 py-3 text-sm text-red-300"
            >
              {error}
            </div>
          )}

          <button
            type="submit"
            className="w-full bg-[#7C3AED] hover:bg-[#8B5CF6] active:bg-[#6D28D9] text-white font-semibold text-base rounded-full py-3.5 transition-colors cursor-pointer shadow-lg shadow-violet-950/50"
          >
            Launch Platform
          </button>
        </form>

        <div className="mt-7 p-5 rounded-2xl bg-violet-500/[0.08] border border-violet-500/25">
          <div className="flex items-center justify-between gap-3 mb-3">
            <h2 className="text-base font-semibold text-[#C084FC]">Demo Access</h2>
            <button
              type="button"
              onClick={() => {
                setUsername('admin');
                setPassword('admin123');
                setError('');
              }}
              className="text-xs font-medium text-violet-300 hover:text-white underline underline-offset-2 cursor-pointer whitespace-nowrap"
            >
              Use demo credentials
            </button>
          </div>
          <div className="space-y-1.5 text-sm text-[#E5E7EB]">
            <p>
              <span className="font-semibold text-white">Username:</span>{' '}
              <span className="font-mono text-violet-200">admin</span>
            </p>
            <p>
              <span className="font-semibold text-white">Password:</span>{' '}
              <span className="font-mono text-violet-200">admin123</span>
            </p>
          </div>
          <hr className="border-t border-white/[0.08] my-4" />
          <p className="text-sm leading-relaxed text-[#A1A1AA]">
            This is a demonstration version of{' '}
            <strong className="text-slate-200">CrimeVision AI</strong>. Use these credentials to
            explore Dashboard, AI Prediction, Analytics, Forecasting, Heatmap and Admin Panel.
          </p>
        </div>
      </div>
    </div>
  );
};
