import React, { useState } from 'react';
import { Check, Copy, FileCode2 } from 'lucide-react';
import manifestRaw from '../../vela-app/src/manifest.json?raw';
import indexUxRaw from '../../vela-app/src/pages/index/index.ux?raw';
import mathEngineRaw from '../../vela-app/src/common/mathEngine.js?raw';
import constantsRaw from '../../vela-app/src/common/constants.js?raw';
import appUxRaw from '../../vela-app/src/app.ux?raw';
import velaPkgRaw from '../../vela-app/package.json?raw';
import workflowRaw from '../../.github/workflows/build-rpk.yml?raw';
import readmeRaw from '../../README.md?raw';

interface SourceFileEntry {
  id: string;
  path: string;
  label: string;
  role: string;
  content: string;
}

const SOURCE_FILES: SourceFileEntry[] = [
  {
    id: 'index-ux',
    path: 'vela-app/src/pages/index/index.ux',
    label: 'index.ux',
    role: '466×466 AMOLED интерфейс (Flexbox, storage, vibrator)',
    content: indexUxRaw,
  },
  {
    id: 'manifest',
    path: 'vela-app/src/manifest.json',
    label: 'manifest.json',
    role: 'Конфигурация на пакета com.custom.s5calc и designWidth: 466',
    content: manifestRaw,
  },
  {
    id: 'math-engine',
    path: 'vela-app/src/common/mathEngine.js',
    label: 'mathEngine.js',
    role: 'Shunting-Yard парсър + RPN оценител без eval()',
    content: mathEngineRaw,
  },
  {
    id: 'constants',
    path: 'vela-app/src/common/constants.js',
    label: 'constants.js',
    role: 'Физични и математически константи (c, g₀, h, Nₐ, kB)',
    content: constantsRaw,
  },
  {
    id: 'app-ux',
    path: 'vela-app/src/app.ux',
    label: 'app.ux',
    role: 'Входна точка на Xiaomi Vela OS Quick App',
    content: appUxRaw,
  },
  {
    id: 'vela-pkg',
    path: 'vela-app/package.json',
    label: 'vela-app/package.json',
    role: 'Скриптове за компилация с aiot-toolkit',
    content: velaPkgRaw,
  },
  {
    id: 'workflow',
    path: '.github/workflows/build-rpk.yml',
    label: 'build-rpk.yml',
    role: 'GitHub Actions: OpenSSL сертификати + .rpk Artifact',
    content: workflowRaw,
  },
  {
    id: 'readme',
    path: 'README.md',
    label: 'README.md',
    role: 'Документация на български и стъпки за .rpk',
    content: readmeRaw,
  },
];

export const VelaCodeInspector: React.FC = () => {
  const [selectedId, setSelectedId] = useState<string>('index-ux');
  const [copied, setCopied] = useState(false);

  const activeFile = SOURCE_FILES.find((f) => f.id === selectedId) ?? SOURCE_FILES[0];
  const lineCount = activeFile.content.split('\n').length;
  const byteSize = new TextEncoder().encode(activeFile.content).length;

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(activeFile.content);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      setCopied(false);
    }
  };

  return (
    <div className="w-full max-w-[1320px] mx-auto px-6 py-8">
      <div className="mb-6">
        <h2 className="text-2xl font-semibold text-white tracking-tight">
          Изходен код на Xiaomi Vela OS Quick App
        </h2>
        <p className="text-sm text-slate-400 mt-1">
          Всички файлове в <span className="font-mono text-slate-300">/vela-app</span> и{' '}
          <span className="font-mono text-slate-300">.github/workflows</span> са заредени директно от проекта и готови за GitHub.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-[310px_1fr] gap-6 items-start">
        {/* File selector column */}
        <div className="bg-[#11151E] border border-[#1E2533] rounded-xl overflow-hidden">
          <div className="px-4 py-3 border-b border-[#1E2533] text-xs font-medium text-slate-400">
            Файлова структура · {SOURCE_FILES.length} файла
          </div>
          <div className="divide-y divide-[#1E2533]/70">
            {SOURCE_FILES.map((file) => {
              const isSelected = file.id === activeFile.id;
              return (
                <button
                  key={file.id}
                  type="button"
                  onClick={() => setSelectedId(file.id)}
                  className={`w-full text-left px-4 py-3 transition-colors cursor-pointer flex items-start gap-3 ${
                    isSelected
                      ? 'bg-[#192030] text-white'
                      : 'text-slate-300 hover:bg-[#151A26]'
                  }`}
                >
                  <FileCode2
                    className={`w-4 h-4 mt-0.5 shrink-0 ${
                      isSelected ? 'text-amber-400' : 'text-slate-500'
                    }`}
                  />
                  <div className="min-w-0">
                    <div className="font-mono text-sm font-medium truncate">
                      {file.label}
                    </div>
                    <div className="text-xs text-slate-400 mt-0.5 line-clamp-2">
                      {file.role}
                    </div>
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        {/* Code viewer pane */}
        <div className="bg-[#11151E] border border-[#1E2533] rounded-xl overflow-hidden min-w-0">
          <div className="px-5 py-3.5 border-b border-[#1E2533] flex flex-wrap items-center justify-between gap-4">
            <div className="min-w-0">
              <div className="font-mono text-sm text-white font-medium truncate">
                {activeFile.path}
              </div>
              <div className="text-xs text-slate-400 mt-0.5 font-mono tabular-nums">
                {lineCount} реда · {(byteSize / 1024).toFixed(1)} KB · UTF-8
              </div>
            </div>
            <button
              type="button"
              onClick={handleCopy}
              className="px-3.5 py-2 rounded-lg bg-[#1A2130] hover:bg-[#232D42] border border-[#2B364D] text-xs font-medium text-slate-200 flex items-center gap-2 cursor-pointer whitespace-nowrap shrink-0 transition-colors"
            >
              {copied ? (
                <>
                  <Check className="w-3.5 h-3.5 text-emerald-400" />
                  <span>Копирано</span>
                </>
              ) : (
                <>
                  <Copy className="w-3.5 h-3.5 text-slate-400" />
                  <span>Копирай кода</span>
                </>
              )}
            </button>
          </div>

          <div className="overflow-auto max-h-[680px] p-5 bg-[#0C0F16]">
            <pre className="font-mono text-[13px] leading-relaxed text-slate-200 whitespace-pre">
              <code>{activeFile.content}</code>
            </pre>
          </div>
        </div>
      </div>
    </div>
  );
};
