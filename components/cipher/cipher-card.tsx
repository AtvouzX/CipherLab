"use client";

import { useMemo, useState } from "react";
import { Cipher } from "@/lib/ciphers";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { MagicCard } from "@/components/ui/magic-card";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";

export interface CipherStep {
    id: string;
    cipher: Cipher | null;
    key: string;
    output: string;
    hillRows?: number;
    hillCols?: number;
    hillMatrix?: number[][];
    enigmaRotorCount?: number;
    enigmaRotors?: string[];
    enigmaStart?: number;
}

interface CipherCardProps {
    step: CipherStep;
    index: number;
    cipherChainLength: number;
    ciphers: Cipher[];
    onCipherChange: (id: string, cipher: Cipher | null) => void;
    onKeyChange: (id: string, key: string) => void;
    onHillChange: (id: string, updates: Partial<CipherStep>) => void;
    onEnigmaChange: (id: string, updates: Partial<CipherStep>) => void;
    onRemove: (id: string) => void;
}

const cipherMeta: Record<
    string,
    { description: string; placeholder: string; hint: string }
> = {
    "Vigenère": {
        description: "Polyalphabetic substitution using a keyword",
        placeholder: "e.g., LEMON",
        hint: "Letters only",
    },
    Affine: {
        description: "Mathematical cipher: E(x) = (a*x + b) mod 26",
        placeholder: "e.g., 5,8",
        hint: "Use a,b where a is coprime with 26",
    },
    Playfair: {
        description: "Digraph substitution using a 5x5 grid",
        placeholder: "e.g., PLAYFAIR",
        hint: "Keyword builds the grid (J merged into I)",
    },
    Hill: {
        description: "Matrix-based polygraphic cipher (2x2 or 3x3)",
        placeholder: "e.g., 3 3; 2 5",
        hint: "Rows separated by ; or newline",
    },
    Enigma: {
        description: "Rotor-based substitution; rotors step per character",
        placeholder: "e.g., CDEAB; BEACD; EADBC",
        hint: "First rotor defines alphabet; rotors separated by ;",
    },
};

const deriveAlphabet = (rotor: string): string =>
    Array.from(new Set(rotor.split(''))) // unique letters
        .sort()
        .join('');

const isPermutationOfAlphabet = (rotor: string, alphabet: string): boolean => {
    if (!alphabet || rotor.length !== alphabet.length) return false;
    const set = new Set(rotor.split(''));
    if (set.size !== alphabet.length) return false;
    return alphabet.split('').every((ch) => set.has(ch));
};

function renderPlayfairGrid(step: CipherStep) {
    if (step.cipher?.name !== "Playfair" || !step.key) return null;
    try {
        const grid = (step.cipher as any).getGrid?.(step.key) as string[][] | undefined;
        if (!grid) return null;
        return (
            <div className="flex justify-center">
                <div className="inline-block p-4 bg-slate-50 dark:bg-slate-800 rounded-md border">
                    <div className="grid grid-cols-5 gap-1">
                        {grid.map((row, rowIndex) =>
                            row.map((cell, colIndex) => (
                                <div
                                    key={`${rowIndex}-${colIndex}`}
                                    className="w-8 h-8 flex items-center justify-center text-xs font-mono border border-slate-300 dark:border-slate-600 rounded bg-white dark:bg-slate-700"
                                >
                                    {cell}
                                </div>
                            ))
                        )}
                    </div>
                </div>
            </div>
        );
    } catch (error) {
        return (
            <p className="text-sm text-red-500 text-center">
                {(error as Error).message}
            </p>
        );
    }
}

export function CipherCard({
    step,
    index,
    cipherChainLength,
    ciphers,
    onCipherChange,
    onKeyChange,
    onHillChange,
    onEnigmaChange,
    onRemove,
}: CipherCardProps) {
    const [hillError, setHillError] = useState<string | null>(null);
    const [enigmaError, setEnigmaError] = useState<string | null>(null);
    const meta = step.cipher ? cipherMeta[step.cipher.name] : undefined;
    const isHill = step.cipher?.name === "Hill";
    const isEnigma = step.cipher?.name === "Enigma";
    const rotorCount = useMemo(
        () => Math.max(1, step.enigmaRotorCount ?? step.enigmaRotors?.length ?? 1),
        [step.enigmaRotorCount, step.enigmaRotors]
    );
    const rotorStart = step.enigmaStart ?? 0;
    const enigmaRotors = useMemo(() => {
        const base = step.enigmaRotors ?? [];
        const firstRotor = base[0] || "ABCDE";
        return Array.from({ length: rotorCount }, (_, i) => base[i] ?? firstRotor);
    }, [step.enigmaRotors, rotorCount]);
    const enigmaAlphabet = useMemo(() => deriveAlphabet(enigmaRotors[0] ?? ""), [enigmaRotors]);

    const { hillMatrix, hillRows, hillCols } = useMemo(() => {
        const size = Math.min(Math.max(step.hillRows ?? 2, 2), 5);
        const finalSize = Math.max(2, Math.min(5, size));
        const base = step.hillMatrix?.map((row) => row.slice(0, finalSize)) ?? [];
        const matrix: number[][] = [];
        for (let r = 0; r < finalSize; r++) {
            const row = base[r] ?? [];
            const filled: number[] = [];
            for (let c = 0; c < finalSize; c++) {
                const val = row[c] ?? (r === c ? 1 : 0);
                filled.push(val);
            }
            matrix.push(filled);
        }
        return { hillMatrix: matrix, hillRows: finalSize, hillCols: finalSize };
    }, [step.hillMatrix, step.hillRows, step.hillCols]);

    const formatMatrixKey = (matrix: number[][]) =>
        matrix.map((row) => row.join(" ")).join("; ");

    const handleHillSizeChange = (raw: string) => {
        if (!/^\d*$/.test(raw)) return;
        const sizeValue = parseInt(raw, 10);
        const size = Math.max(2, Math.min(5, Number.isNaN(sizeValue) ? 2 : sizeValue));
        const newMatrix: number[][] = [];
        for (let r = 0; r < size; r++) {
            newMatrix.push([]);
            for (let c = 0; c < size; c++) {
                newMatrix[r][c] = hillMatrix[r]?.[c] ?? (r === c ? 1 : 0);
            }
        }
        const key = formatMatrixKey(newMatrix);
        onHillChange(step.id, { hillRows: size, hillCols: size, hillMatrix: newMatrix, key });
        setHillError(null);
    };

    const handleHillCellChange = (row: number, col: number, value: number) => {
        const newMatrix = hillMatrix.map((r, ri) => r.map((cell, ci) => (ri === row && ci === col ? value : cell)));
        const key = formatMatrixKey(newMatrix);
        onHillChange(step.id, { hillMatrix: newMatrix, key });
        setHillError(null);
    };

    const tryParseHillKey = (key: string) => {
        if (!isHill || !step.cipher?.getMatrix) return;
        try {
            const parsed = step.cipher.getMatrix(key);
            const size = Math.max(2, Math.min(5, parsed.length));
            const trimmed = parsed.slice(0, size).map((row) => row.slice(0, size));
            onHillChange(step.id, { key, hillMatrix: trimmed, hillRows: size, hillCols: size });
            setHillError(null);
        } catch (error) {
            setHillError((error as Error).message);
            onKeyChange(step.id, key);
        }
    };

    const serializeRotors = (rotors: string[]) => rotors.join('; ');

    const buildEnigmaKey = (rotors: string[], start: number) => {
        const base = serializeRotors(rotors);
        return start > 0 ? `${start}|${base}` : base;
    };

    const setEnigmaState = (rotors: string[], count: number, start: number = rotorStart) => {
        const alphabet = deriveAlphabet(rotors[0] ?? '');
        let error: string | null = null;
        if (!alphabet) {
            error = 'First rotor must define an alphabet (letters only)';
        } else {
            rotors.forEach((rotor, idx) => {
                if (!rotor) {
                    error = 'Rotors cannot be empty';
                    return;
                }
                if (!isPermutationOfAlphabet(rotor, alphabet)) {
                    error = `Rotor ${idx + 1} must be a permutation of alphabet ${alphabet}`;
                }
            });
        }

        onEnigmaChange(step.id, {
            enigmaRotorCount: count,
            enigmaRotors: rotors,
            enigmaStart: start,
            key: buildEnigmaKey(rotors, start),
        });
        setEnigmaError(error);
    };

    const handleRotorCountChange = (raw: string) => {
        if (!/^\d*$/.test(raw)) return;
        const countValue = parseInt(raw, 10);
        const count = Math.max(1, Number.isNaN(countValue) ? 1 : countValue);
        const existing = step.enigmaRotors ?? [];
        const fallback = existing[0] || 'ABCDE';
        const nextRotors = Array.from({ length: count }, (_, i) => existing[i] ?? fallback);
        setEnigmaState(nextRotors, count, rotorStart);
    };

    const handleRotorChange = (index: number, value: string) => {
        const clean = value.toUpperCase().replace(/[^A-Z]/g, '');
        const rotors = [...enigmaRotors];
        rotors[index] = clean;
        setEnigmaState(rotors, rotorCount, rotorStart);
    };

    const handleRotorStartChange = (raw: string) => {
        if (!/^\d*$/.test(raw)) return;
        const startVal = parseInt(raw, 10);
        const start = Math.max(0, Number.isNaN(startVal) ? 0 : startVal);
        setEnigmaState(enigmaRotors, rotorCount, start);
    };

    const tryParseEnigmaKey = (key: string) => {
        if (!isEnigma) return;
        let start = 0;
        let body = key;
        const startMatch = body.match(/^start=(\d+)\|(.*)$/i);
        if (startMatch) {
            start = parseInt(startMatch[1], 10) || 0;
            body = startMatch[2];
        } else {
            const pipeIdx = body.indexOf('|');
            if (pipeIdx !== -1) {
                const prefix = body.slice(0, pipeIdx).trim();
                const parsed = parseInt(prefix, 10);
                if (!Number.isNaN(parsed)) {
                    start = Math.max(0, parsed);
                    body = body.slice(pipeIdx + 1);
                }
            }
        }

        const parts = body
            .split(/;|\n/)
            .map((p) => p.trim().toUpperCase().replace(/\s+/g, ''))
            .filter(Boolean);
        if (parts.length === 0) {
            setEnigmaError('Provide at least one rotor');
            onKeyChange(step.id, key);
            return;
        }
        if (parts.some((p) => !/^[A-Z]+$/.test(p))) {
            setEnigmaError('Rotors must contain only A-Z');
            onKeyChange(step.id, key);
            return;
        }
        const alphabet = deriveAlphabet(parts[0]);
        if (!alphabet) {
            setEnigmaError('First rotor must define an alphabet (letters only)');
            onKeyChange(step.id, key);
            return;
        }
        const invalid = parts.findIndex((rotor) => !isPermutationOfAlphabet(rotor, alphabet));
        if (invalid !== -1) {
            setEnigmaError(`Rotor ${invalid + 1} must be a permutation of alphabet ${alphabet}`);
            onKeyChange(step.id, key);
            return;
        }
        onEnigmaChange(step.id, {
            enigmaRotorCount: parts.length,
            enigmaRotors: parts,
            enigmaStart: start,
            key: buildEnigmaKey(parts, start),
        });
        setEnigmaError(null);
    };

    const handleLoadExampleRotors = () => {
        const exampleRotors = ['CDEAB', 'BEACD', 'EADBC'];
        setEnigmaState(exampleRotors, exampleRotors.length, rotorStart);
    };

    return (
        <MagicCard
            className="p-6 rounded-xl"
            gradientOpacity={0.3}
            gradientColor="rgba(255,255,255,0.1)"
        >
            <div className="space-y-4">
                <div className="flex items-center justify-between">
                    <div>
                        <h3 className="text-lg font-semibold flex items-center gap-2">
                            Cipher {index + 1}
                            {index > 0 && (
                                <span className="text-sm font-normal text-muted-foreground">
                                    (Input: Previous cipher output)
                                </span>
                            )}
                        </h3>
                        <p className="text-sm text-muted-foreground">
                            {meta?.description}
                        </p>
                    </div>
                    {cipherChainLength > 1 && (
                        <Button
                            variant="destructive"
                            size="sm"
                            onClick={() => onRemove(step.id)}
                        >
                            Remove
                        </Button>
                    )}
                </div>

                <div className="space-y-4">
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        <div>
                            <label className="block text-sm font-medium mb-2">Cipher Type</label>
                            <Select
                                value={step.cipher?.name || ""}
                                onValueChange={(value) => {
                                    const cipher = ciphers.find((c) => c.name === value) || null;
                                    onCipherChange(step.id, cipher);
                                }}
                            >
                                <SelectTrigger>
                                    <SelectValue placeholder="Select cipher" />
                                </SelectTrigger>
                                <SelectContent>
                                    {ciphers.map((cipher) => (
                                        <SelectItem key={cipher.name} value={cipher.name}>
                                            {cipher.name}
                                        </SelectItem>
                                    ))}
                                </SelectContent>
                            </Select>
                        </div>

                        <div>
                            <label className="block text-sm font-medium mb-2">
                                Key {meta ? `(${meta.hint})` : ""}
                            </label>
                            <Input
                                placeholder={meta?.placeholder || "Enter key"}
                                value={step.key}
                                onChange={(e) => {
                                    const next = e.target.value;
                                    if (isHill) {
                                        tryParseHillKey(next);
                                    } else if (isEnigma) {
                                        tryParseEnigmaKey(next);
                                    } else {
                                        onKeyChange(step.id, next);
                                    }
                                }}
                            />
                        </div>
                    </div>

                    {isHill && (
                        <div className="space-y-3">
                            <div className="grid grid-cols-2 gap-3">
                                <div>
                                    <label className="block text-sm font-medium mb-1">Matrix Size (2-5)</label>
                                    <Input
                                        type="text"
                                        inputMode="numeric"
                                        pattern="[0-9]*"
                                        value={hillRows}
                                        onChange={(e) => handleHillSizeChange(e.target.value)}
                                        onFocus={(e) => e.target.select()}
                                        className="bg-white text-slate-900"
                                        style={{ MozAppearance: "textfield", WebkitAppearance: "none", appearance: "textfield" }}
                                    />
                                </div>
                                <p className="text-xs text-muted-foreground mt-1">Hill cipher requires a square matrix; rows and columns stay in sync.</p>
                            </div>

                            <div className="flex justify-center">
                                <div className="inline-block p-4 bg-slate-50 dark:bg-slate-800 rounded-md border">
                                    <div
                                        className="grid gap-1"
                                        style={{ gridTemplateColumns: `repeat(${hillCols}, minmax(0, 1fr))` }}
                                    >
                                        {hillMatrix.flatMap((row, rowIndex) =>
                                            row.map((cell, colIndex) => (
                                                <Input
                                                    key={`${rowIndex}-${colIndex}`}
                                                    type="text"
                                                    inputMode="numeric"
                                                    pattern="[0-9]*"
                                                    value={cell}
                                                    onFocus={(e) => e.target.select()}
                                                    onChange={(e) => {
                                                        const raw = e.target.value;
                                                        if (!/^-?\d*$/.test(raw)) return;
                                                        const next = parseInt(raw || "0", 10);
                                                        handleHillCellChange(rowIndex, colIndex, next);
                                                    }}
                                                    className="w-16 h-12 text-center font-mono text-xs bg-white text-slate-900"
                                                    style={{ MozAppearance: "textfield", WebkitAppearance: "none", appearance: "textfield" }}
                                                />
                                            ))
                                        )}
                                    </div>
                                </div>
                            </div>
                            {hillError && (
                                <p className="text-sm text-red-500 text-center">{hillError}</p>
                            )}
                        </div>
                    )}

                    {isEnigma && (
                        <div className="space-y-3">
                            <div className="grid grid-cols-2 gap-3">
                                <div>
                                    <label className="block text-sm font-medium mb-1">Rotor Count</label>
                                    <Input
                                        type="text"
                                        inputMode="numeric"
                                        pattern="[0-9]*"
                                        value={rotorCount}
                                        onChange={(e) => handleRotorCountChange(e.target.value)}
                                        onFocus={(e) => e.target.select()}
                                        className="bg-white text-slate-900"
                                        style={{ MozAppearance: "textfield", WebkitAppearance: "none", appearance: "textfield" }}
                                    />
                                </div>
                                <div>
                                    <label className="block text-sm font-medium mb-1">Rotor Start</label>
                                    <Input
                                        type="text"
                                        inputMode="numeric"
                                        pattern="[0-9]*"
                                        value={rotorStart}
                                        onChange={(e) => handleRotorStartChange(e.target.value)}
                                        onFocus={(e) => e.target.select()}
                                        className="bg-white text-slate-900"
                                        style={{ MozAppearance: "textfield", WebkitAppearance: "none", appearance: "textfield" }}
                                    />
                                </div>
                            </div>

                            <div className="space-y-2">
                                {enigmaRotors.map((rotor, idx) => (
                                    <div key={idx} className="space-y-1">
                                        <label className="block text-xs font-medium">Rotor {idx}</label>
                                        <Input
                                            type="text"
                                            inputMode="text"
                                            value={rotor}
                                            onFocus={(e) => e.target.select()}
                                            onChange={(e) => handleRotorChange(idx, e.target.value)}
                                            className="bg-white text-slate-900"
                                        />
                                    </div>
                                ))}
                            </div>
                            {enigmaError && (
                                <p className="text-sm text-red-500 text-center">{enigmaError}</p>
                            )}
                        </div>
                    )}

                    <div>
                        <label className="block text-sm font-medium mb-2">Output</label>
                        <div className="min-h-[60px] p-3 bg-slate-50 dark:bg-slate-800 rounded-md border font-mono text-sm break-all text-center">
                            {step.output || "Output will appear here"}
                        </div>
                    </div>

                    {renderPlayfairGrid(step)}
                </div>
            </div>
        </MagicCard>
    );
}
