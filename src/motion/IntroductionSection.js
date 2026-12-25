import { animation, elementRef, emitSceneEvent } from './runtime';

export function mountIntroductionSection() {
  const section = elementRef('section', 'IntroductionSection');
  animation(({ scrollTrigger }) => {
    scrollTrigger(section, {
      start: 'top bottom',
      end: 'bottom bottom',
      onUpdate: ({ progress }) => emitSceneEvent('introWall', progress),
      onRefresh: ({ progress }) => emitSceneEvent('introWall', progress),
    });
  });
}
