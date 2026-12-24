// Bootstrap Validation
(() => {
  'use strict'
  const forms = document.querySelectorAll('.needs-validation')
  Array.from(forms).forEach(form => {
    form.addEventListener('submit', event => {
      if (!form.checkValidity()) {
        event.preventDefault()
        event.stopPropagation()
      }
      form.classList.add('was-validated')
    }, false)
  })
})()

// Tax Toggle Function
function toggleTax() {
  const isChecked = document.getElementById("taxSwitch").checked;
  const priceElements = document.querySelectorAll(".price-display");

  priceElements.forEach((el) => {
    const basePrice = Number(el.getAttribute("data-price"));
    if (isChecked) {
      const total = Math.round(basePrice * 1.18); // 18% GST
      el.innerHTML = `₹ ${total.toLocaleString("en-IN")} / night <small class="text-muted">(incl. taxes)</small>`;
    } else {
      el.innerHTML = `₹ ${basePrice.toLocaleString("en-IN")} / night`;
    }
  });
}

// Dark Mode Toggle Function
document.addEventListener("DOMContentLoaded", function () {
  const toggleBtn = document.getElementById("darkModeToggle");
  const icon = document.getElementById("darkModeIcon");

  // Set initial icon based on saved theme
  const savedTheme = localStorage.getItem("theme") || "light";
  if (icon) {
    icon.className = savedTheme === "dark" ? "fa-solid fa-sun" : "fa-solid fa-moon";
  }

  if (toggleBtn && icon) {
    toggleBtn.addEventListener("click", function () {
      const currentTheme = document.documentElement.getAttribute("data-bs-theme");
      const newTheme = currentTheme === "dark" ? "light" : "dark";
      document.documentElement.setAttribute("data-bs-theme", newTheme);
      localStorage.setItem("theme", newTheme);
      icon.className = newTheme === "dark" ? "fa-solid fa-sun" : "fa-solid fa-moon";
    });
  }
});