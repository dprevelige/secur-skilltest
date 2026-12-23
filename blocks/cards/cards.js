import { createOptimizedPicture } from '../../scripts/aem.js';
import { decorateAuthoredButtons } from '../../scripts/utils.js';

const LAYOUTS = ['image-left', 'image-right', 'image-top', 'image-bottom', 'teaser-card', 'teaser-overlay', 'icon-cards'];
const IMAGE_FITS = ['contain', 'fill', 'none', 'scale-down', 'compact-style'];
const BACKGROUNDS = ['light-blue', 'pale-blue', 'black'];

/** Ids that personalization and tests use to address card content. */
function addContentIds() {
  document.querySelectorAll('.cards').forEach((block, index) => {
    block.id = `cards-${index}`;
    block.querySelectorAll('img').forEach((img, imgIndex) => {
      img.id = `cards_${index}_image_${imgIndex}`;
    });
    block.querySelectorAll('.cards-card-body').forEach((body, bodyIndex) => {
      body.dataset.textBlockIndex = bodyIndex;
      ['h1', 'h2', 'h3', 'h4', 'h5', 'h6', 'p'].forEach((tag) => {
        body.querySelectorAll(tag).forEach((el, tagIndex) => {
          el.id = `cards_${index}_text_${bodyIndex}_${tag}_${tagIndex}`;
        });
      });
    });
  });
}

/**
 * Cards: every row is one card with a picture cell and a text cell, or only a text cell.
 * Options apply to all cards of the block.
 * @param {Element} block
 */
export default function decorate(block) {
  if (block.querySelector(':scope > ul')) return;
  const has = (name) => block.classList.contains(name);

  const cardClasses = LAYOUTS.filter(has);
  cardClasses.push(`cards-card--alignment-${has('center') ? 'center' : 'left'}`);
  if (BACKGROUNDS.some(has)) cardClasses.push('cards-card--custom-bg');
  if (has('transparent')) cardClasses.push('transparant-bg');
  if (has('no-overlay')) cardClasses.push('cards-card--overlay-background-off');
  const imageFits = IMAGE_FITS.filter(has);

  const ul = document.createElement('ul');
  [...block.children].forEach((row) => {
    const li = document.createElement('li');
    li.classList.add(...cardClasses);
    const cells = [...row.children];
    const imageCell = cells.find((cell) => cell.querySelector('picture') && !cell.textContent.trim());

    // the layouts reserve space for the image, also when a card has none
    const image = imageCell || document.createElement('div');
    image.className = 'cards-card-image';
    image.classList.add(...imageFits);
    li.append(image);

    cells.filter((cell) => cell !== imageCell).forEach((cell) => {
      cell.className = 'cards-card-body';
      li.append(cell);
    });
    ul.append(li);
  });

  decorateAuthoredButtons(ul);

  const breakpoints = document.body.classList.contains('luma-theme')
    ? [{ media: '(min-width: 600px)', width: '600' }, { width: '400' }]
    : [{ width: '750' }];
  ul.querySelectorAll('picture > img').forEach((img) => {
    img.closest('picture').replaceWith(createOptimizedPicture(img.src, img.alt, false, breakpoints));
  });

  block.replaceChildren(ul);
  addContentIds();
}
