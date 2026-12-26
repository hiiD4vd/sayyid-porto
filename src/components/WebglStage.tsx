import { useEffect, useRef } from 'react';
import { mountWebgl } from '../engine/bootstrap';
import { mountPageMotion, revealPage } from '../motion/runtime';
import { mountHeroSection } from '../motion/HeroSection';
import { mountIntroductionSection } from '../motion/IntroductionSection';
import { mountPromptLibrarySection } from '../motion/PromptLibrarySection';
import { mountCinematicMotionSection } from '../motion/CinematicMotionSection';
import { mountPromptWorkflowSection } from '../motion/PromptWorkflowSection';
import { mountSourceCodeSection } from '../motion/SourceCodeSection';
import { mountMotionDetailsSection } from '../motion/MotionDetailsSection';
import { mountOpenLetterSection } from '../motion/OpenLetterSection';
import { mountPricingSection } from '../motion/PricingSection';
import { mountFaqSection } from '../motion/FaqSection';
import { mountSiteChrome } from '../motion/SiteChrome';
import { mountButtonMotion } from '../motion/ButtonMotion';

// One stage at a time: the next waits until the previous has cleaned up.
let previousStage: Promise<void> = Promise.resolve();

export default function WebglStage() {
  const container = useRef<HTMLDivElement>(null);
  useEffect(() => {
    let disposed = false;
    let cleanup: (() => void) | undefined;
    async function initialize() {
      if (disposed) return;
      const stopMotion = await mountPageMotion([
        mountHeroSection,
        mountIntroductionSection,
        mountPromptLibrarySection,
        mountCinematicMotionSection,
        mountPromptWorkflowSection,
        mountSourceCodeSection,
        mountMotionDetailsSection,
        mountOpenLetterSection,
        mountPricingSection,
        mountFaqSection,
        mountSiteChrome,
        mountButtonMotion,
      ]);
      cleanup = stopMotion;
      if (disposed || !container.current) {
        stopMotion();
        return;
      }
      const stage = await mountWebgl(container.current);
      cleanup = () => {
        stopMotion();
        stage.destroy();
      };
      if (disposed) cleanup();
      else {
        revealPage();
        document.documentElement.dataset.sceneReady = 'true';
      }
    }
    previousStage = previousStage.then(initialize).catch((error) => {
      document.documentElement.dataset.sceneError = String(error);
      // Without the 3D scene the text must still be readable.
      if (!disposed) revealPage();
      console.error('Unable to initialize the website scene.', error);
    });
    return () => {
      disposed = true;
      cleanup?.();
    };
  }, []);
  return (
    <div
      ref={container}
      style={{
        width: '100%',
        height: '100%',
        position: 'fixed',
        top: 0,
        left: 0,
        zIndex: -1,
      }}
    />
  );
}
