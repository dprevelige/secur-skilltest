import { toClassName } from '../../scripts/aem.js';
import { decorateAuthoredButtons } from '../../scripts/utils.js';

/*
 * Product Card
 *   row 1: picture (may be empty)
 *   row 2: heading, description, link
 *   then:  product id | value   appended to the link as ?productId=
 *          category   | value   used for the data layer
 * Options: side-by-side, reverse, compact, bordered. The default is stacked.
 */

function revealProductCardWrapper(block) {
  const wrapperElement = block.closest('.product-card-wrapper');
  if (wrapperElement) wrapperElement.classList.add('show');
}

function readProduct(block) {
  const [imageRow, contentRow, ...settingRows] = block.children;
  const settings = {};
  settingRows.forEach((row) => {
    const [key, value] = row.children;
    if (key && value) settings[toClassName(key.textContent)] = value.textContent.trim();
  });
  const content = contentRow?.firstElementChild;
  const heading = content?.querySelector('h1, h2, h3, h4, h5, h6');
  const button = content ? [...content.querySelectorAll('p.button-container')].pop() : null;
  const description = content
    ? [...content.children].filter((el) => el !== heading && el !== button) : [];
  const sku = settings['product-id'] || '';
  return {
    id: sku,
    name: heading?.textContent.trim() || '',
    category: settings.category || '',
    description: description.map((el) => el.outerHTML).join(''),
    sku,
    heading,
    button,
    descriptionElements: description,
    picture: imageRow?.querySelector('picture') || null,
    image: imageRow?.querySelector('img') || null,
  };
}

function appendProductIdToButton(buttonConfig, product) {
  if (!buttonConfig?.node || !product?.sku) return buttonConfig;
  const anchor = buttonConfig.node.querySelector('a');
  if (!anchor) return buttonConfig;
  const productId = String(product.sku || product.id || '').trim();
  if (!productId) return buttonConfig;
  try {
    const url = new URL(anchor.href || window.location.href);
    url.searchParams.set('productId', productId);
    anchor.href = url.href;
  } catch (error) {
    const encodedId = encodeURIComponent(productId);
    const href = anchor.href || '';
    const separator = href.includes('?') ? '&' : '?';
    anchor.href = `${href}${separator}productId=${encodedId}`;
  }
  return buttonConfig;
}

function buildDatalayerProductPayload(product) {
  if (!product) return null;
  return {
    id: product.id || '',
    name: product.name || '',
    category: product.category || '',
    description: product.description || '',
    sku: product.sku || '',
  };
}

function publishProductToDataLayer(productPayload) {
  if (!productPayload || typeof window.updateDataLayer !== 'function') return;
  const productId = String(productPayload.sku || productPayload.id || '').trim();
  window.updateDataLayer(
    {
      product: { ...productPayload },
      productId,
    },
    true,
  );
}

function attachProductDataLayerHandler(buttonConfig, productPayload) {
  if (!buttonConfig?.node || !productPayload) return;
  const anchor = buttonConfig.node.querySelector('a');
  if (!anchor) return;
  anchor.addEventListener('click', () => publishProductToDataLayer(productPayload));
}

function makeCardClickable(card, buttonConfig, productPayload) {
  const anchor = buttonConfig?.node?.querySelector('a[href]');
  if (!card || !anchor) return;

  card.classList.add('product-card-clickable');
  card.tabIndex = 0;
  card.setAttribute('role', 'link');
  if (anchor.target === '_blank') {
    card.setAttribute('aria-label', `${anchor.textContent || 'Open product'} (opens in a new tab)`);
  }

  const triggerAnchor = () => {
    publishProductToDataLayer(productPayload);
    anchor.click();
  };

  card.addEventListener('click', (event) => {
    if (event.target.closest('a, button, input, select, textarea, summary, label')) return;
    triggerAnchor();
  });

  card.addEventListener('keydown', (event) => {
    if (event.target !== card) return;
    if (event.key !== 'Enter' && event.key !== ' ') return;
    event.preventDefault();
    triggerAnchor();
  });
}

function createCard(product, buttonConfig) {
  const photo = document.createElement('div');
  photo.className = 'product-card-image';
  if (product.image) {
    if (!product.image.alt) product.image.alt = product.name || 'Product image';
    photo.appendChild(product.picture || product.image);
  } else {
    photo.classList.add('product-card-image-hidden');
  }

  const body = document.createElement('div');
  body.className = 'product-card-body';

  let name = product.heading;
  if (name?.tagName !== 'H3') {
    name = document.createElement('h3');
    if (product.heading) name.append(...product.heading.childNodes);
  }

  const description = document.createElement('div');
  description.className = 'product-card-description';
  description.append(...product.descriptionElements);

  body.append(name, description);

  const li = document.createElement('li');
  li.append(photo, body);
  if (buttonConfig?.node) body.appendChild(buttonConfig.node);
  return li;
}

export default function decorate(block) {
  if (block.classList.contains('product-card-block')) return;
  block.classList.add('product-card-block');
  try {
    const has = (name) => block.classList.contains(name);
    decorateAuthoredButtons(block);
    const product = readProduct(block);
    let layout = 'stacked';
    if (has('side-by-side')) layout = 'side-by-side';
    if (has('compact')) layout = 'compact-stacked-card';
    const productPayload = buildDatalayerProductPayload(product);

    const wrapper = document.createElement('div');
    wrapper.className = 'cards product-card-block';
    wrapper.classList.add(`product-card-layout-${layout}`);
    if (has('compact')) wrapper.classList.add('product-card-hide-description');
    if (has('compact') || has('bordered')) wrapper.classList.add('product-card-add-border');
    const list = document.createElement('ul');
    const button = appendProductIdToButton(product.button ? { node: product.button } : null, product);
    attachProductDataLayerHandler(button, productPayload);
    const card = createCard(product, button);
    makeCardClickable(card, button, productPayload);
    list.append(card);
    wrapper.append(list);
    block.replaceChildren(wrapper);
  } finally {
    revealProductCardWrapper(block);
  }
}
