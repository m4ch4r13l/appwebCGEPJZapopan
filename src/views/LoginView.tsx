import React, { useMemo, useState } from 'react';
import { ArrowRight, Delete, KeyRound } from 'lucide-react';
import { EpjEmblem } from '../components/EpjEmblem';
import { PWAInstallButton } from '../components/PWAInstallButton';
import { useApp } from '../context/AppContext';

export const LoginView: React.FC = () => {
  const { state, loginAccounts, loginWithPin } = useApp();

  const [selectedUserId, setSelectedUserId] = useState<number>(loginAccounts[0]?.id ?? 1);
  const [pin, setPin] = useState<string>('');
  const [error, setError] = useState<string | null>(null);

  const groupedAccounts = useMemo(() => {
    return state.vocalias
      .filter((v) => v.activa && v.rol_permiso !== 'BASE')
      .sort((a, b) => a.orden_visual - b.orden_visual)
      .map((vocalia) => ({
        vocalia,
        members: loginAccounts.filter((m) => m.vocalia_id === vocalia.id),
      }))
      .filter((group) => group.members.length > 0);
  }, [state.vocalias, loginAccounts]);

  const selectedMember = useMemo(
    () => loginAccounts.find((m) => m.id === selectedUserId) ?? loginAccounts[0] ?? null,
    [loginAccounts, selectedUserId]
  );

  const selectedVocalia = useMemo(
    () => state.vocalias.find((v) => v.id === selectedMember?.vocalia_id) ?? null,
    [state.vocalias, selectedMember]
  );

  const handleSubmit = (e?: React.FormEvent, explicitPin?: string) => {
    if (e) e.preventDefault();
    if (!selectedMember) return;
    const code = explicitPin ?? pin;
    const result = loginWithPin(selectedMember.id, code);
    if (!result.ok) {
      setError(result.error ?? 'No se pudo iniciar sesión.');
      setPin('');
    } else {
      setError(null);
    }
  };

  const handleDigit = (digit: string) => {
    setError(null);
    setPin((prev) => {
      if (prev.length >= 4) return prev;
      return prev + digit;
    });
  };

  const handleBackspace = () => {
    setError(null);
    setPin((prev) => prev.slice(0, -1));
  };

  const handleClear = () => {
    setError(null);
    setPin('');
  };

  return (
    <div className="min-h-screen bg-[#F8FAFC] lg:grid lg:grid-cols-12">
      {/* Left Institutional Panel (Desktop) */}
      <section className="hidden lg:col-span-5 lg:flex lg:flex-col lg:justify-between bg-[#0F294A] px-10 py-12 text-white">
        <div className="flex items-center gap-3">
          <EpjEmblem className="h-11 w-11" />
          <div>
            <div className="font-display text-sm font-semibold tracking-tight">
              Centro Guía EPJ
            </div>
            <div className="text-xs text-slate-300">Zapopan, Jalisco</div>
          </div>
        </div>

        <div className="my-auto py-8">
          <div className="flex justify-start">
            <EpjEmblem className="h-32 w-32 shadow-md ring-2 ring-[#D4AF37]/40" />
          </div>
          <h1 className="mt-6 text-3xl font-semibold tracking-tight text-white">
            Encuentros de Promoción Juvenil
          </h1>
          <p className="mt-3 max-w-md text-sm leading-relaxed text-slate-300">
            Plataforma interna para la operación, finanzas, encuentros, asistencias y archivo
            documental del Centro Guía Zapopan.
          </p>

          <div className="mt-8 border-t border-white/12 pt-6">
            <div className="text-xs font-medium text-[#D4AF37]">
              Política de acceso por vocalía
            </div>
            <p className="mt-1.5 text-xs leading-relaxed text-slate-300">
              Solo los titulares activos de cada vocalía del Centro Guía cuentan con acceso al
              sistema, con un máximo de dos cuentas por área: <strong>Encargado</strong> y{' '}
              <strong>Sub-encargado</strong>.
            </p>
            <div className="mt-4 grid grid-cols-2 gap-x-4 gap-y-1.5 text-xs text-slate-300 font-mono tabular-nums">
              {groupedAccounts.map(({ vocalia, members }) => (
                <div key={vocalia.id} className="flex items-center justify-between gap-2 truncate">
                  <span className="truncate font-sans text-slate-200">{vocalia.nombre}</span>
                  <span className="text-slate-400 shrink-0">{members.length}/2</span>
                </div>
              ))}
            </div>
          </div>
        </div>

        <div className="flex items-center justify-between gap-4 border-t border-white/10 pt-5 text-xs text-slate-400">
          <span>Centro Guía EPJ - Zapopan</span>
          <span>Modo local de pruebas</span>
        </div>
      </section>

      {/* Right Login Workspace */}
      <section className="flex min-h-screen flex-col items-center justify-center px-4 py-10 sm:px-6 lg:col-span-7 lg:px-12">
        <div className="w-full max-w-md">
          {/* Mobile Brand Header */}
          <div className="mb-8 flex flex-col items-center text-center lg:hidden">
            <EpjEmblem className="h-24 w-24 shadow-sm ring-2 ring-[#0F294A]/10" />
            <h1 className="mt-4 text-xl font-semibold text-[#0F294A]">
              Centro Guía EPJ - Zapopan
            </h1>
            <p className="mt-1 text-xs text-slate-600">
              Acceso exclusivo para Encargados y Sub-encargados de vocalía
            </p>
          </div>

          <div className="rounded-xl border border-slate-200 bg-white p-6 sm:p-8">
            <div className="flex items-center gap-2 text-xs font-medium text-slate-500">
              <KeyRound className="h-4 w-4 text-[#0F294A]" />
              <span>Inicio de sesión con PIN</span>
            </div>
            <h2 className="mt-1 text-xl font-semibold text-[#0F294A]">
              Ingresar al Centro Guía
            </h2>
            <p className="mt-1 text-xs text-slate-500">
              Selecciona tu usuario de vocalía e introduce tu PIN de 4 dígitos.
            </p>

            <form onSubmit={(e) => handleSubmit(e)} className="mt-6 space-y-5">
              {/* Account Selector (Encargados & Sub-encargados only) */}
              <div>
                <label
                  htmlFor="login-account"
                  className="block text-xs font-medium text-slate-700"
                >
                  Encargado / Sub-encargado de vocalía
                </label>
                <select
                  id="login-account"
                  value={selectedMember?.id ?? ''}
                  onChange={(e) => {
                    setSelectedUserId(Number(e.target.value));
                    setPin('');
                    setError(null);
                  }}
                  className="mt-1.5 w-full rounded-lg border border-slate-200 bg-[#F8FAFC] px-3 py-2.5 text-sm text-slate-900 focus:border-[#0F294A] focus:bg-white focus:outline-none cursor-pointer"
                >
                  {groupedAccounts.map(({ vocalia, members }) => (
                    <optgroup key={vocalia.id} label={vocalia.nombre}>
                      {members.map((m) => (
                        <option key={m.id} value={m.id}>
                          {m.nombre} {m.apellidos} — {m.cargo_vocalia}
                        </option>
                      ))}
                    </optgroup>
                  ))}
                </select>
                {selectedMember && selectedVocalia && (
                  <p className="mt-1.5 text-xs text-slate-500">
                    {selectedMember.cargo_vocalia} · {selectedVocalia.nombre} ·{' '}
                    <span className="font-mono">{selectedMember.email}</span>
                  </p>
                )}
              </div>

              {/* 4-Digit PIN Input + Visual Slots */}
              <div>
                <div className="flex items-center justify-between">
                  <label htmlFor="login-pin" className="block text-xs font-medium text-slate-700">
                    PIN de 4 dígitos
                  </label>
                  <span className="font-mono text-xs text-slate-500">Default: 1234</span>
                </div>

                {/* Visual 4-slot indicator */}
                <div className="mt-2 grid grid-cols-4 gap-2.5">
                  {[0, 1, 2, 3].map((slot) => {
                    const filled = slot < pin.length;
                    const active = slot === pin.length;
                    return (
                      <div
                        key={slot}
                        className={`flex h-12 items-center justify-center rounded-lg border font-mono text-xl font-semibold transition-colors ${
                          filled
                            ? 'border-[#0F294A] bg-[#0F294A]/[0.04] text-[#0F294A]'
                            : active
                              ? 'border-[#D4AF37] bg-white text-slate-400'
                              : 'border-slate-200 bg-[#F8FAFC] text-slate-300'
                        }`}
                      >
                        {filled ? '•' : ''}
                      </div>
                    );
                  })}
                </div>

                {/* Keyboard numeric input */}
                <input
                  id="login-pin"
                  type="password"
                  inputMode="numeric"
                  pattern="\d{4}"
                  maxLength={4}
                  autoComplete="one-time-code"
                  value={pin}
                  onChange={(e) => {
                    const digits = e.target.value.replace(/\D/g, '').slice(0, 4);
                    setError(null);
                    setPin(digits);
                  }}
                  placeholder="Escribe tus 4 dígitos (ej. 1234)"
                  className="mt-3 w-full rounded-lg border border-slate-200 px-3 py-2 text-center font-mono text-sm tracking-[0.35em] text-slate-900 placeholder:tracking-normal placeholder:font-sans placeholder:text-slate-400 focus:border-[#0F294A] focus:outline-none"
                />

                {/* Tactile Numeric Keypad */}
                <div className="mt-3 grid grid-cols-3 gap-2">
                  {['1', '2', '3', '4', '5', '6', '7', '8', '9'].map((digit) => (
                    <button
                      key={digit}
                      type="button"
                      onClick={() => handleDigit(digit)}
                      className="h-11 rounded-lg border border-slate-200 bg-[#F8FAFC] font-mono text-base font-medium text-[#0F294A] transition-colors hover:bg-slate-100 active:bg-slate-200 cursor-pointer"
                    >
                      {digit}
                    </button>
                  ))}
                  <button
                    type="button"
                    onClick={handleClear}
                    className="h-11 rounded-lg border border-slate-200 bg-white text-xs font-medium text-slate-600 transition-colors hover:bg-slate-50 cursor-pointer"
                  >
                    Limpiar
                  </button>
                  <button
                    type="button"
                    onClick={() => handleDigit('0')}
                    className="h-11 rounded-lg border border-slate-200 bg-[#F8FAFC] font-mono text-base font-medium text-[#0F294A] transition-colors hover:bg-slate-100 active:bg-slate-200 cursor-pointer"
                  >
                    0
                  </button>
                  <button
                    type="button"
                    onClick={handleBackspace}
                    aria-label="Borrar último dígito"
                    className="flex h-11 items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-600 transition-colors hover:bg-slate-50 cursor-pointer"
                  >
                    <Delete className="h-4 w-4" />
                  </button>
                </div>
              </div>

              {error && (
                <p role="alert" className="text-xs font-medium text-rose-700">
                  {error}
                </p>
              )}

              <button
                type="submit"
                disabled={pin.length !== 4}
                className="flex w-full items-center justify-center gap-2 rounded-lg bg-[#0F294A] px-4 py-2.5 text-sm font-medium text-white transition-colors hover:bg-[#183B66] disabled:cursor-not-allowed disabled:opacity-45 cursor-pointer"
              >
                Ingresar
                <ArrowRight className="h-4 w-4" />
              </button>
            </form>

            <div className="mt-6 border-t border-slate-100 pt-4 text-xs text-slate-500 leading-relaxed">
              Los dirigentes base figuran en el padrón y asistencias, pero no tienen cuenta de
              acceso. La vinculación con inicio de sesión de Google se habilitará al conectar el
              backend.
            </div>
          </div>

          <div className="mt-4 flex justify-center">
            <PWAInstallButton variant="card" />
          </div>
        </div>
      </section>
    </div>
  );
};
