(async () => {
  const title = document.querySelector('p');
  const detail = document.querySelector('div');
  try {
    const [tab] = await chrome.tabs.query({active:true,currentWindow:true});
    const result = await chrome.tabs.sendMessage(tab.id, 'status');
    title.textContent = 'Фильтр работает';
    detail.textContent = 'Постов на странице: ' + result.posts + '\nСкрыто сейчас: ' + result.hidden;
  } catch {
    title.textContent = 'Нет связи с лентой';
    detail.textContent = 'Откройте x.com и обновите страницу. Если это не помогло, проверьте доступ QuietFeed к сайту.';
  }
})();
