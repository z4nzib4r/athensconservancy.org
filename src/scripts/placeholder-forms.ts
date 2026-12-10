/**
 * PLACEHOLDER form handling.
 *
 * The WordPress site used Contact Form 7 (newsletter sign-up, contact form)
 * and the block search form. Those forms keep their exact markup and styling,
 * but are not connected to any service yet: submitting shows a notice instead.
 *
 * To connect a form later, give it a real `action` (e.g. a form service URL)
 * and remove its `data-placeholder-form` attribute.
 */
const MESSAGE = 'This form is not connected yet. Please email info@athensconservancy.org in the meantime.';

document.querySelectorAll<HTMLFormElement>('form[data-placeholder-form]').forEach((form) => {
  form.addEventListener('submit', (e) => {
    e.preventDefault();
    const output = form.querySelector<HTMLElement>('.wpcf7-response-output');
    if (output) {
      // Contact Form 7 hides the response box while the form has the "init" class.
      form.classList.remove('init');
      form.dataset.status = 'placeholder';
      output.textContent = MESSAGE;
      output.removeAttribute('aria-hidden');
      output.setAttribute('role', 'status');
    } else {
      window.alert(MESSAGE);
    }
  });
});

// GiveWP "Donate" buttons that used to open the donation form in a pop-up.
document.querySelectorAll<HTMLButtonElement>('button[data-placeholder-donate]').forEach((button) => {
  button.addEventListener('click', () => {
    window.alert('The online donation form is not connected yet. Please email info@athensconservancy.org in the meantime.');
  });
});
