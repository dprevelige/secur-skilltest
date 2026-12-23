import { decorateAuthoredButtons } from '../../scripts/utils.js';

/**
 * Hero: first row holds the picture, second row the text and an optional link.
 * Variants: tall, image-right. The default is a low banner with text on the image.
 * @param {Element} block
 */
export default function decorate(block) {
  const imageRight = block.classList.contains('image-right');
  const tall = block.classList.contains('tall');

  if (!imageRight) {
    block.classList.add('image-background-text-left', 'removeunderline');
  }
  block.classList.add(
    'hero--alignment-left',
    `hero--verticalalignment-${tall || imageRight ? 'bottom' : 'middle'}`,
  );

  decorateAuthoredButtons(block);
}
