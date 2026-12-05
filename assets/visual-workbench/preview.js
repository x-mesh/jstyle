document.body.dataset.variant = new URLSearchParams(location.search).get('variant') === 'board' ? 'board' : 'plan';
document.querySelectorAll('#tasks button').forEach(button => {
  button.onclick = () => {
    const done = button.getAttribute('aria-pressed') !== 'true';
    button.setAttribute('aria-pressed', done);
    button.closest('article').dataset.done = done;
    const count = document.querySelectorAll('#tasks button[aria-pressed="false"]').length;
    document.getElementById('summary').textContent = '남은 할 일 ' + count + '개';
  };
});
