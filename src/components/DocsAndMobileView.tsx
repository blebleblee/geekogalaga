import React from 'react';
import { BookOpen, ShieldCheck, Smartphone, Terminal } from 'lucide-react';
import { PWAInstallButton } from './PWAInstallButton';

interface DocsAndMobileViewProps {
  onPlayNow: () => void;
}

export const DocsAndMobileView: React.FC<DocsAndMobileViewProps> = ({ onPlayNow }) => {
  return (
    <section className="mx-auto max-w-5xl px-4 py-8 sm:px-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="font-arcade text-lg sm:text-xl leading-snug text-[#FFD700] drop-shadow-[3px_3px_0_#020306] text-balance">
            DOCS &amp; MOBILE INSTALL
          </h1>
          <p className="mt-2 max-w-2xl text-sm text-[#9BB5AA]">
            Install Geeko Galaga locally on iPhone and Android either immediately as an offline Progressive Web App or as a native local Capacitor build (.ipa / .apk).
          </p>
        </div>

        <div className="flex items-center gap-3">
          <PWAInstallButton fallbackAction={onPlayNow} fallbackLabel="Launch Game" />
        </div>
      </div>

      {/* Section 1: Instant iPhone & Android Local Install (PWA) */}
      <div className="mt-8 grid gap-6 md:grid-cols-2">
        <div className="retro-panel p-6">
          <div className="flex items-center gap-2.5">
            <Smartphone className="h-5 w-5 text-[#4ADE80]" aria-hidden="true" />
            <h2 className="font-arcade text-xs leading-relaxed text-[#F1F8F4]">
              01. iPHONE &amp; iPAD (iOS)
            </h2>
          </div>
          <p className="mt-2 font-mono text-xs text-[#9BB5AA]">
            Zero App Store required · Full-screen standalone · Works offline
          </p>
          <ol className="mt-4 space-y-2.5 text-sm leading-relaxed text-[#C2D6CD]">
            <li>1. Open this app URL in <strong className="text-[#E9F3EE]">Safari</strong> on iPhone or iPad.</li>
            <li>2. Tap the <strong className="text-[#E9F3EE]">Share</strong> icon in the bottom navigation bar.</li>
            <li>3. Select <strong className="text-[#E9F3EE]">Add to Home Screen</strong> and confirm <strong className="text-[#4ADE80]">GeekoGalaga</strong>.</li>
            <li>4. Launch from your Home Screen. All game assets and your Score Dashboard persist offline.</li>
          </ol>
        </div>

        <div className="retro-panel p-6">
          <div className="flex items-center gap-2.5">
            <Smartphone className="h-5 w-5 text-[#4ADE80]" aria-hidden="true" />
            <h2 className="font-arcade text-xs leading-relaxed text-[#F1F8F4]">
              02. ANDROID (CHROME / EDGE)
            </h2>
          </div>
          <p className="mt-2 font-mono text-xs text-[#9BB5AA]">
            Native WebAPK wrapper · Adaptive maskable icon · Works offline
          </p>
          <ol className="mt-4 space-y-2.5 text-sm leading-relaxed text-[#C2D6CD]">
            <li>1. Open this app URL in <strong className="text-[#E9F3EE]">Chrome</strong> on your Android phone.</li>
            <li>2. Tap <strong className="text-[#4ADE80]">Install App</strong> in the top bar (or Chrome Menu → Install App).</li>
            <li>3. Android generates and installs a local standalone app shortcut with full touch controls.</li>
            <li>4. Play offline anywhere with high scores preserved on device.</li>
          </ol>
        </div>
      </div>

      {/* Section 2: Native Local APK / IPA Packaging (Capacitor) */}
      <div className="retro-panel mt-8 p-6">
        <div className="flex items-center gap-2.5">
          <Terminal className="h-5 w-5 text-[#FFD700]" aria-hidden="true" />
          <h2 className="font-arcade text-xs sm:text-sm leading-relaxed text-[#F1F8F4]">
            03. NATIVE LOCAL BUILDS (APK &amp; IPA)
          </h2>
        </div>
        <p className="mt-2.5 text-sm text-[#C2D6CD]">
          This repository ships with <code className="font-mono text-[#90EBCD]">capacitor.config.ts</code> and{' '}
          <code className="font-mono text-[#90EBCD]">scripts/build-mobile.sh</code> so you can compile and sideload native binaries directly onto your local iPhone or Android device.
        </p>

        <div className="mt-5 grid gap-4 md:grid-cols-2">
          <div className="border-2 border-[#1B342D] bg-[#05080F] p-4">
            <div className="font-mono text-xs font-bold text-[#4ADE80]">Android Local Debug APK (macOS / Linux / Windows)</div>
            <pre className="mt-2.5 overflow-x-auto font-mono text-xs leading-relaxed text-[#C2D6CD]">
{`# Prerequisites: Node 20+, JDK 17+, Android SDK
npm install
npm run mobile:android
# Output: android/app/build/outputs/apk/debug/app-debug.apk
# Sideload via USB:
adb install -r android/app/build/outputs/apk/debug/app-debug.apk`}
            </pre>
          </div>

          <div className="border-2 border-[#1B342D] bg-[#05080F] p-4">
            <div className="font-mono text-xs font-bold text-[#4ADE80]">iPhone Local Xcode Build (macOS + Xcode 15+)</div>
            <pre className="mt-2.5 overflow-x-auto font-mono text-xs leading-relaxed text-[#C2D6CD]">
{`# Prerequisites: macOS, Xcode 15+, CocoaPods
npm install
npm run mobile:ios
# Opens ios/App/App.xcworkspace in Xcode:
# 1. Select your Personal Team in Signing & Capabilities
# 2. Connect iPhone via USB & press Cmd+R to install locally`}
            </pre>
          </div>
        </div>
      </div>

      {/* Section 3: Controls & Mechanics */}
      <div className="mt-8 grid gap-6 md:grid-cols-2">
        <div className="retro-panel p-6">
          <div className="flex items-center gap-2.5">
            <BookOpen className="h-5 w-5 text-[#4ADE80]" aria-hidden="true" />
            <h2 className="font-arcade text-xs leading-relaxed text-[#F1F8F4]">
              04. CONTROLS &amp; RULES
            </h2>
          </div>
          <dl className="mt-4 space-y-3 text-sm">
            <div className="flex justify-between gap-4 border-b border-[#1B342D] pb-2">
              <dt className="text-[#9BB5AA]">Move Geeko (Desktop)</dt>
              <dd className="font-mono text-[#E9F3EE]">Arrow Keys or A / D</dd>
            </div>
            <div className="flex justify-between gap-4 border-b border-[#1B342D] pb-2">
              <dt className="text-[#9BB5AA]">Fire Plasma (Desktop)</dt>
              <dd className="font-mono text-[#E9F3EE]">Space / Z / Up Arrow</dd>
            </div>
            <div className="flex justify-between gap-4 border-b border-[#1B342D] pb-2">
              <dt className="text-[#9BB5AA]">Pause / Mute</dt>
              <dd className="font-mono text-[#E9F3EE]">P or Esc / M</dd>
            </div>
            <div className="flex justify-between gap-4 border-b border-[#1B342D] pb-2">
              <dt className="text-[#9BB5AA]">Mobile Controls</dt>
              <dd className="font-mono text-[#E9F3EE] text-right">Drag Arena or Arcade Buttons</dd>
            </div>
            <div className="flex justify-between gap-4">
              <dt className="text-[#9BB5AA]">Dual Geeko Rescue</dt>
              <dd className="text-right text-[#C2D6CD]">Destroy capturing Longhorn</dd>
            </div>
          </dl>
        </div>

        <div className="retro-panel p-6">
          <div className="flex items-center gap-2.5">
            <ShieldCheck className="h-5 w-5 text-[#4ADE80]" aria-hidden="true" />
            <h2 className="font-arcade text-xs leading-relaxed text-[#F1F8F4]">
              05. QUALITY &amp; AUDITS
            </h2>
          </div>
          <p className="mt-3 text-sm leading-relaxed text-[#C2D6CD]">
            The game engine is cleanly decoupled from rendering and verified with an automated test suite (<code className="font-mono text-[#90EBCD]">npm test</code>) covering physics clamping, hit detection, NeuVector shields, Longhorn tractor beam capture and Dual Geeko rescue, boss bug resolution tickets, wave progression, and resilient score storage.
          </p>
          <p className="mt-3 text-sm leading-relaxed text-[#C2D6CD]">
            Full documentation is maintained in <code className="font-mono text-[#90EBCD]">README.md</code>,{' '}
            <code className="font-mono text-[#90EBCD]">docs/MOBILE_BUILDS.md</code>, and two full rounds of adversarial 4-reviewer / 4-attacker audits in{' '}
            <code className="font-mono text-[#90EBCD]">docs/AUDIT_REPORT.md</code>.
          </p>
        </div>
      </div>
    </section>
  );
};
