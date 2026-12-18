(() => {
  'use strict';
  const post = 'article, [data-testid="tweet"]';
  const placement = '[data-testid="placementTracking"]';
  const tracker = '[data-testid$="-impression-pixel"]';
  const menu = '[data-testid="caret"], button[aria-label="More"], button[aria-label="Ещё"], button[aria-label="Еще"]';
  const exclude = 'a, button, [role="link"], [role="button"], [data-testid="User-Name"], [data-testid="tweetText"], [data-testid="card.wrapper"], [data-testid="socialContext"], time';
  const labels = new Set(['Ad', 'Promoted', 'Реклама', 'Продвигается']);

  function isAd(article) {
    const wrapper = article.closest(placement);
    if (wrapper && (wrapper.matches('[data-testid="cellInnerDiv"] > div > div[class] > div[class]') ||
        wrapper.querySelector(tracker))) return true;
    if (article.querySelector(placement + ' ' + tracker)) return true;
    const more = article.querySelector(menu);
    // A standalone disclosure can be a plain div or split across spans.
    const header = article.querySelector('[data-testid="User-Name"]');
    // X exposes an ad disclosure as a separate link to the advertiser.
    // Ignore author names, quoted posts, cards and links in the post body.
    for (const link of article.querySelectorAll('a[href], [role="link"][aria-label]')) {
      if (link.closest(post) !== article || link.closest('[data-testid="User-Name"], [data-testid="tweetText"], [data-testid="card.wrapper"], [data-testid="socialContext"]')) continue;
      if (link.parentElement.closest('a, [role="link"]')?.closest(post) === article) continue;
      const names = [link.getAttribute('aria-label'), link.textContent, link.querySelector('img')?.alt];
      if (names.some(name => labels.has(name?.trim()))) return true;
    }
    if (header || more) {
      const body = article.querySelector('[data-testid="tweetText"], [data-testid="tweetPhoto"], [data-testid="card.wrapper"]');
      for (const item of article.querySelectorAll('span,div,[aria-label]')) {
        if (item === body) break;
        if (item.childElementCount > 3 || item.closest(exclude) || item.closest(post) !== article) continue;
        if (item.children.length && item.querySelector(exclude)) continue;
        const value = (item.textContent || item.getAttribute('aria-label') || '').replace(/[\s\u200b-\u200f\u2066-\u2069]/g,'');
        if (labels.has(value)) return true;
      }
    }
    return false;
  }

  function inspect(articles) {
    for (const article of articles) {
      if (article.isConnected) article.toggleAttribute('data-quietfeed-ad', isAd(article));
    }
  }

  // React can reuse a hidden article for a regular post.
  const observer = new MutationObserver(records => {
    const changed = new Set();
    for (const record of records) {
      const node = record.target;
      const owner = (node.nodeType === 1 ? node : node.parentElement)?.closest(post);
      if (owner) changed.add(owner);
      else if (node.nodeType === 1 && node.closest(placement + ', [data-testid="cellInnerDiv"]')) {
        node.closest(placement + ', [data-testid="cellInnerDiv"]').querySelectorAll(post).forEach(el => changed.add(el));
      }
      for (const added of record.addedNodes) {
        if (added.nodeType !== 1) continue;
        if (added.matches(post)) changed.add(added);
        added.querySelectorAll(post).forEach(el => changed.add(el));
      }
    }
    inspect(changed);
  });
  observer.observe(document, {
    subtree: true, childList: true, characterData: true,
    attributeFilter: ['aria-label', 'data-testid']
  });
  inspect(document.querySelectorAll(post));
  if (globalThis.chrome?.runtime?.onMessage) {
    chrome.runtime.onMessage.addListener((message, sender, reply) => {
      if (message === 'status') reply({
        posts: document.querySelectorAll(post).length,
        hidden: document.querySelectorAll('[data-quietfeed-ad]').length
      });
    });
  }
})();
