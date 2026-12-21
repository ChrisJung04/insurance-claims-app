// Author: Tyler Skipworth
const agents = ["Agent John", "Agent Jane", "Agent Mike"];
const assignButtons = document.querySelectorAll(".assign-btn");

assignButtons.forEach((button) => {
  button.addEventListener("click", () => {
    const randomAgent = agents[Math.floor(Math.random() * agents.length)];
    const cell = button.parentElement;
    cell.innerHTML = `<strong>${randomAgent}</strong>`;
    alert(`Claim assigned to ${randomAgent}`);
  });
});
