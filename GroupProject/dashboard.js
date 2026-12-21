// Author: Tyler Skipworth
const filterBtn = document.getElementById("applyFilterBtn");
const filterSelect = document.getElementById("filterStatus");
const searchInput = document.getElementById("searchInput");
const tableRows = document.querySelectorAll("#claimsTable tbody tr");

function applyFilters() {
  const searchText = searchInput.value.toLowerCase();
  const statusFilter = filterSelect.value;

  tableRows.forEach(row => {
    const itemText = row.cells[1]?.innerText.toLowerCase() || "";
    const statusText = row.cells[2]?.innerText || "";

    const matchesSearch = itemText.includes(searchText);
    const matchesFilter = !statusFilter || statusText.includes(statusFilter);

    row.style.display = matchesSearch && matchesFilter ? "" : "none";
  });
}

filterBtn.addEventListener("click", applyFilters);
searchInput.addEventListener("input", applyFilters);

document.getElementById("newMessageBtn").addEventListener("click", () => {
  alert("Starting new message thread...");
});

document.getElementById("viewMessagesBtn").addEventListener("click", () => {
  alert("Viewing agent messages...");
});

document.getElementById("addClaimBtn").addEventListener("click", () => {
  alert("Redirecting to Add New Claim form...");
});

document.getElementById("uploadClaimBtn").addEventListener("click", () => {
  alert("Redirecting to Upload Claim Documents page...");
});
