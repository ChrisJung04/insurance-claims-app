// Author: Tyler Skipworth

document.addEventListener('DOMContentLoaded', () => {
  const faqs = document.querySelectorAll('.faq');
  faqs.forEach(faq => {
    faq.addEventListener('click', () => {
      const p = faq.querySelector('p');
      const isOpen = p.style.display === 'block';
      
      // Optional: close all others
      faqs.forEach(f => f.querySelector('p').style.display = 'none');

      // Toggle this one
      p.style.display = isOpen ? 'none' : 'block';
    });
  });
});
