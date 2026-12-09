import React from 'react';
import { Download, GitBranch, KeyRound, PackageCheck } from 'lucide-react';

export const GithubRpkGuide: React.FC = () => {
  const steps = [
    {
      num: '01',
      title: 'Качване в GitHub',
      icon: GitBranch,
      body: 'Създайте ново GitHub репозитори и качете целия проект (включително папките /vela-app и .github/workflows/build-rpk.yml) в клон main или master.',
    },
    {
      num: '02',
      title: 'Автоматични OpenSSL сертификати',
      icon: KeyRound,
      body: 'GitHub Actions автоматично проверява за sign/release/{certificate.pem, private.pem} и ги генерира с OpenSSL (RSA-2048), ако липсват — без ръчно подписване на компютър.',
    },
    {
      num: '03',
      title: 'Компилация с aiot-toolkit / hap-toolkit',
      icon: PackageCheck,
      body: 'Workflow-ът инсталира зависимостите в /vela-app и компилира проекта за Xiaomi Watch S5 (designWidth: 466, deviceTypeList: watch) до готов .rpk пакет.',
    },
    {
      num: '04',
      title: 'Изтегляне на .rpk на телефона',
      icon: Download,
      body: 'Отворете таба Actions в GitHub → последния успешен Build Xiaomi Watch S5 Vela RPK → секция Artifacts → изтеглете xiaomi-watch-s5-scicalc-rpk и инсталирайте .rpk файла на часовника.',
    },
  ];

  return (
    <div className="w-full max-w-[1200px] mx-auto px-6 py-8">
      <div className="mb-8">
        <h2 className="text-2xl font-semibold text-white tracking-tight">
          Автоматично изграждане на .rpk чрез GitHub Actions
        </h2>
        <p className="text-sm text-slate-400 mt-1 max-w-2xl">
          Проектът включва готов CI/CD pipeline (<span className="font-mono text-slate-300">.github/workflows/build-rpk.yml</span>), който компилира Xiaomi Vela OS Quick App директно в облака при всеки push или ръчно стартиране.
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-5 mb-8">
        {steps.map((step) => {
          const Icon = step.icon;
          return (
            <div
              key={step.num}
              className="bg-[#11151E] border border-[#1E2533] rounded-xl p-6 flex flex-col gap-3"
            >
              <div className="flex items-center justify-between">
                <span className="font-mono text-xs text-amber-400 font-semibold">
                  Стъпка {step.num}
                </span>
                <Icon className="w-4 h-4 text-slate-400" />
              </div>
              <h3 className="text-base font-semibold text-white">{step.title}</h3>
              <p className="text-sm text-slate-400 leading-relaxed">{step.body}</p>
            </div>
          );
        })}
      </div>

      <div className="bg-[#11151E] border border-[#1E2533] rounded-xl p-6">
        <h3 className="text-base font-semibold text-white mb-4">
          Техническа спецификация на пакета (/vela-app)
        </h3>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6 text-sm">
          <div>
            <div className="text-xs text-slate-400 mb-1">Име на пакета</div>
            <div className="font-mono text-white">com.custom.s5calc</div>
          </div>
          <div>
            <div className="text-xs text-slate-400 mb-1">Екран и мащаб</div>
            <div className="font-mono tabular-nums text-white">466 × 466 px · watch</div>
          </div>
          <div>
            <div className="text-xs text-slate-400 mb-1">Vela системни модули</div>
            <div className="font-mono text-sky-400">@system.storage · @system.vibrator</div>
          </div>
          <div>
            <div className="text-xs text-slate-400 mb-1">Минимална платформа</div>
            <div className="font-mono tabular-nums text-white">minPlatformVersion: 1000</div>
          </div>
        </div>
      </div>
    </div>
  );
};
