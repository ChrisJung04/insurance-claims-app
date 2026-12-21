// Author: Tyler Skipworth
const form = document.getElementById("claimForm");
const priceInput = document.getElementById("itemPrice");

// Define price range
const MIN_PRICE = 50;    // Minimum allowed price
const MAX_PRICE = 20000;  // Maximum allowed price

form.addEventListener("submit", (e) => {
  const price = parseFloat(priceInput.value);

  // Check if price is within range
  if (price < MIN_PRICE || price > MAX_PRICE) {
    e.preventDefault(); // Stop form submission
    alert(`⚠️ Please enter a price between $${MIN_PRICE} and $${MAX_PRICE}.`);
    priceInput.focus();
    return;
  }

  // If price is valid, continue
  e.preventDefault(); // Remove this if sending to backend
  alert("✅ Claim submitted successfully!");
  form.reset();
});
