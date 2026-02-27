"use client";

import { useState } from "react";
import { Input } from "@/components/ui/input";
import { MagicCard } from "@/components/ui/magic-card";
import { Button } from "@/components/ui/button";
import { AnimatedGridPattern } from "@/components/ui/animated-grid-pattern";
import { Particles } from "@/components/ui/particles";
import { Switch } from "@/components/ui/switch";
import { CipherCard, CipherStep } from "@/components/cipher/cipher-card";
import { ciphers } from "@/lib/ciphers";

export default function Home() {
  const [userInput, setUserInput] = useState("");
  const [mode, setMode] = useState<'encode' | 'decode'>('encode');
  const [cipherChain, setCipherChain] = useState<CipherStep[]>([
    { id: "1", cipher: ciphers[0], key: "", output: "" }
  ]);

  const updateCipherStep = (id: string, updates: Partial<CipherStep>) => {
    setCipherChain(prev => prev.map(step =>
      step.id === id ? { ...step, ...updates } : step
    ));
  };

  const addNextCipher = () => {
    const newId = (cipherChain.length + 1).toString();
    setCipherChain(prev => [...prev, {
      id: newId,
      cipher: ciphers[0],
      key: "",
      output: "",
      hillRows: 2,
      hillCols: 2,
      hillMatrix: [[1, 0], [0, 1]],
      enigmaRotorCount: 1,
      enigmaRotors: ['ABC'],
      enigmaStart: 0,
    }]);
  };

  const removeCipher = (id: string) => {
    if (cipherChain.length > 1) {
      setCipherChain(prev => prev.filter(step => step.id !== id));
    }
  };

  const processChain = () => {
    let currentInput = userInput;

    setCipherChain(prev => prev.map((step) => {
      if (!step.cipher) return step;

      try {
        const result = step.cipher.process(currentInput, step.key, mode);
        currentInput = result; // Update input for next cipher
        return { ...step, output: result };
      } catch (error) {
        return { ...step, output: `Error: ${(error as Error).message}` };
      }
    }));
  };

  return (
    <div className="min-h-screen relative overflow-hidden">
      <AnimatedGridPattern className="absolute inset-0 opacity-40" />
      <Particles className="absolute inset-0" />

      <div className="relative z-10 container mx-auto p-4">
        <div className="text-center mb-8">
          <h1 className="text-4xl font-bold mb-2 text-black drop-shadow-lg">
            CipherLab
          </h1>
          <p className="text-black-300">Encode & Decode Cipher Tool</p>
          <p className="text-black-300">by Faiz Abdul Hanif</p>
          <div className="flex justify-center items-center gap-6 mt-6">
            <div className="flex items-center gap-3 rounded-full bg-white/70 px-4 py-2 shadow-sm backdrop-blur border border-slate-200/70">
              <span className={`text-sm font-semibold transition-all duration-300 ${mode === 'encode' ? 'text-slate-900' : 'text-slate-500'}`}>
                Encode
              </span>
              <Switch
                checked={mode === 'decode'}
                onCheckedChange={(checked) => setMode(checked ? 'decode' : 'encode')}
                className="data-[state=checked]:bg-slate-800 data-[state=unchecked]:bg-slate-300 border border-slate-400/60 shadow-xs h-7 w-12"
              />
              <span className={`text-sm font-semibold transition-all duration-300 ${mode === 'decode' ? 'text-slate-900' : 'text-slate-500'}`}>
                Decode
              </span>
            </div>
          </div>
        </div>

        <div className="max-w-4xl mx-auto space-y-6">
          {/* User Input */}
          <MagicCard
            className="p-6 rounded-xl"
            gradientOpacity={0.3}
            gradientColor="rgba(255,255,255,0.1)"
          >
            <div className="space-y-4">
              <div>
                <h3 className="text-lg font-semibold">Input Text</h3>
                <p className="text-sm text-muted-foreground">
                  Enter the text you want to {mode === "encode" ? "encrypt" : "decrypt"} through the cipher chain
                </p>
              </div>
              <Input
                placeholder="Enter your message here..."
                value={userInput}
                onChange={(e) => setUserInput(e.target.value)}
                className="text-lg"
              />
            </div>
          </MagicCard>

          {/* Cipher Chain */}
          {cipherChain.map((step, index) => (
            <CipherCard
              key={step.id}
              step={step}
              index={index}
              cipherChainLength={cipherChain.length}
              ciphers={ciphers}
              onCipherChange={(id, cipher) => {
                if (cipher?.name === "Hill") {
                  updateCipherStep(id, {
                    cipher,
                    hillRows: cipherChain.find((s) => s.id === id)?.hillRows ?? 2,
                    hillCols: cipherChain.find((s) => s.id === id)?.hillCols ?? 2,
                    hillMatrix: cipherChain.find((s) => s.id === id)?.hillMatrix ?? [[1, 0], [0, 1]],
                    key: cipherChain.find((s) => s.id === id)?.key || "1 0; 0 1",
                  });
                } else if (cipher?.name === "Enigma") {
                  const existing = cipherChain.find((s) => s.id === id);
                  const rotors = existing?.enigmaRotors ?? ['ABC'];
                  const start = existing?.enigmaStart ?? 0;
                  updateCipherStep(id, {
                    cipher,
                    enigmaRotorCount: rotors.length,
                    enigmaRotors: rotors,
                    enigmaStart: start,
                    key: start > 0 ? `${start}|${rotors.join('; ')}` : rotors.join('; '),
                  });
                } else {
                  updateCipherStep(id, { cipher });
                }
              }}
              onKeyChange={(id, key) => updateCipherStep(id, { key })}
              onHillChange={(id, updates) => updateCipherStep(id, updates)}
              onEnigmaChange={(id, updates) => updateCipherStep(id, updates)}
              onRemove={removeCipher}
            />
          ))}

          {/* Controls */}
          <div className="flex gap-4 justify-center">
            <Button
              onClick={addNextCipher}
              variant="outline"
              className="relative overflow-hidden rounded-full px-6 py-3 text-sm font-semibold bg-white/70 text-slate-800 border border-slate-200/80 shadow-sm hover:bg-slate-100/90 transition-all duration-200 before:absolute before:inset-0 before:bg-gradient-to-r before:from-slate-100 before:via-transparent before:to-slate-100 before:opacity-0 hover:before:opacity-80 before:pointer-events-none"
            >
              Add Next Cipher
            </Button>
            
            <Button
              onClick={processChain}
              variant="outline"
              className="relative overflow-hidden rounded-full px-6 py-3 text-sm font-semibold bg-white/80 text-slate-900 border border-slate-200/80 shadow-sm hover:bg-slate-100/90 transition-all duration-200 before:absolute before:inset-0 before:bg-gradient-to-r before:from-slate-100 before:via-transparent before:to-slate-100 before:opacity-0 hover:before:opacity-80 before:pointer-events-none"
            >
              {mode === 'encode' ? 'Encode' : 'Decode'}
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
}
