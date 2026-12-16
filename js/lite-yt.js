// Легкий YouTube-плеєр: спершу лише картинка, iframe вантажиться після натискання (швидке завантаження сторінки)
document.addEventListener('click', (e) => {
  const box = e.target.closest('.lite-yt'); if (!box || box.querySelector('iframe')) return;
  const src = box.dataset.list
    ? `https://www.youtube-nocookie.com/embed/videoseries?list=${box.dataset.list}&autoplay=1&rel=0&hl=uk`
    : `https://www.youtube-nocookie.com/embed/${box.dataset.id}?autoplay=1&rel=0&modestbranding=1&hl=uk`;
  box.insertAdjacentHTML('beforeend', `<iframe src="${src}" title="${box.dataset.title || ''}" allow="autoplay; encrypted-media; picture-in-picture" allowfullscreen></iframe>`);
});
