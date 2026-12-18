// Handles both the login and registration forms.
(function () {
  const form = document.querySelector('form[data-auth]');
  if (!form) return;
  const alertBox = document.getElementById('alert');
  const button = form.querySelector('button[type="submit"]');

  function clearErrors() {
    alertBox.hidden = true;
    form.querySelectorAll('[aria-invalid]').forEach((i) => i.removeAttribute('aria-invalid'));
    form.querySelectorAll('.field-error').forEach((e) => (e.textContent = ''));
  }

  function showErrors(err) {
    alertBox.textContent = err.message;
    alertBox.hidden = false;
    for (const [name, message] of Object.entries(err.fields || {})) {
      const input = form.elements[name];
      const slot = document.getElementById('err-' + name);
      if (input) input.setAttribute('aria-invalid', 'true');
      if (slot) slot.textContent = message;
    }
  }

  form.addEventListener('submit', async (event) => {
    event.preventDefault();
    clearErrors();
    const body = Object.fromEntries(new FormData(form).entries());
    if (form.dataset.auth === 'register' && body.password !== body.confirm) {
      return showErrors({ message: 'Please fix the highlighted fields.', fields: { confirm: 'Passwords do not match.' } });
    }
    delete body.confirm;
    button.disabled = true;
    try {
      await api(form.dataset.action, { method: 'POST', body });
      window.location.href = '/dashboard.html';
    } catch (err) {
      showErrors(err);
      button.disabled = false;
    }
  });
})();
