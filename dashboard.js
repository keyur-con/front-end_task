const dashSelectIdMap = {
  customer: "edit-customer",
  category: "edit-category",
  class: "edit-class",
  location: "edit-location",
};

loadDropdowns(dashSelectIdMap);

let allTransactions = [];

let currentPage = 1;
const rowsPerPage = 10;

let sortField = null;
let sortDirection = "asc";

let txBeingEdited = null;
let activeFilter = "all";

const titles = {
  all: "All Transactions",
  class: "Missing Class",
  location: "Missing Location",
  memo: "Missing Memo",
};

async function loadTransactions() {
  try {
    const res = await fetch("/api/transactions");
    const data = await res.json();
    allTransactions = data.data;
    updateBadges();
    renderTable("all");
  } catch (err) {
    console.error("Failed to load transactions:", err);
    document.getElementById("table-body").innerHTML =
      '<tr><td colspan="8" style="text-align:center; color:red;">Failed to load data. Please refresh.</td></tr>';
  }
}
function countMissing(field) {
  return allTransactions.filter((tx) => !tx[field] || tx[field].trim() === "")
    .length;
}
function updateBadges() {
  document.getElementById("badge-all").textContent = allTransactions.length;
  document.getElementById("badge-class").textContent = countMissing("class");
  document.getElementById("badge-location").textContent =
    countMissing("location");
  document.getElementById("badge-memo").textContent = countMissing("memo");
}

function handleSort(field) {
  if (sortField === field) {
    if (sortDirection === "asc") {
      sortDirection = "desc";
    } else {
      sortField = null;
      sortDirection = "asc";
    }
  } else {
    sortField = field;
    sortDirection = "asc";
  }

  updateSortArrows();
  renderTable(activeFilter, 1);
}

function updateSortArrows() {
  document.querySelectorAll("th[data-sort]").forEach((th) => {
    const arrow = th.querySelector(".sort-arrow");
    if (th.dataset.sort === sortField) {
      arrow.textContent = sortDirection === "asc" ? " ↑" : " ↓";
    } else {
      arrow.textContent = "";
    }
  });
}

function renderTable(filter, page = 1) {
  let rows = [];
  if (filter === "all") {
    rows = allTransactions;
  } else {
    rows = allTransactions.filter(
      (tx) => !tx[filter] || tx[filter].trim() === "",
    );
  }

  if (sortField) {
    rows = [...rows].sort((a, b) => {
      let valA = a[sortField];
      let valB = b[sortField];

      if (valA < valB) return sortDirection === "asc" ? -1 : 1;
      if (valA > valB) return sortDirection === "asc" ? 1 : -1;
      return 0;
    });
  }

  currentPage = page;

  const startIndex = (page - 1) * rowsPerPage;
  const endIndex = startIndex + rowsPerPage;

  const paginatedRows = rows.slice(startIndex, endIndex);

  document.getElementById("page-title").textContent = titles[filter];
  document.getElementById("record-count").textContent =
    rows.length + " record(s)";
  const tbody = document.getElementById("table-body");
  const emptyMsg = document.getElementById("empty-msg");
  tbody.innerHTML = "";
  if (rows.length === 0) {
    emptyMsg.style.display = "block";
    return;
  }
  emptyMsg.style.display = "none";
  paginatedRows.forEach((tx) => {
    const tr = document.createElement("tr");

    tr.innerHTML = `
            <td>${tx.transactionDate}</td>
            <td>${tx.customer}</td>
            <td>$${tx.amount}</td>
            <td>${tx.category}</td>
            <td>${tx.class}</td>
            <td>${tx.location}</td>
            <td>${tx.memo}</td>
            <td>
                <button class="edit-btn" data-id="${tx._id}">
                    <i class="fa-solid fa-pen-to-square"></i> 
                </button>
                <button class="delete-btn" data-id="${tx._id}">
                    <i class="fa-solid fa-trash"></i>
                </button>

            </td>
        `;
    tr.querySelector(".edit-btn").addEventListener("click", () => {
      showEditForm(tx);
    });
    tr.querySelector(".delete-btn").addEventListener("click", () => {
      deleteTransaction(tx._id);
    });
    tbody.appendChild(tr);
  });
  renderPagination(rows.length, filter);
}

function renderPagination(totalRows, filter) {
  console.log(totalRows);
  const paginationContainer = document.getElementById("pagination-controls");
  paginationContainer.innerHTML = "";
  const totalPages = Math.ceil(totalRows / rowsPerPage);
  if (totalPages <= 1) return;

  const prevBtn = document.createElement("button");
  prevBtn.textContent = "Prev";
  prevBtn.disabled = currentPage === 1;
  prevBtn.addEventListener("click", () => {
    renderTable(filter, currentPage - 1);
  });
  paginationContainer.appendChild(prevBtn);

  for (let i = 1; i <= totalPages; i++) {
    const button = document.createElement("button");
    button.textContent = i;
    if (i === currentPage) {
      button.classList.add("active-page");
    }
    button.addEventListener("click", () => {
      renderTable(filter, i);
    });
    paginationContainer.appendChild(button);
  }

  const nextBtn = document.createElement("button");
  nextBtn.textContent = "Next";
  nextBtn.disabled = currentPage === totalPages;
  nextBtn.addEventListener("click", () => {
    renderTable(filter, currentPage + 1);
  });
  paginationContainer.appendChild(nextBtn);
}

const filterButtons = document.querySelectorAll(".filter-btn");
filterButtons.forEach((btn) => {
  btn.addEventListener("click", function () {
    filterButtons.forEach((b) => b.classList.remove("active"));
    this.classList.add("active");
    activeFilter = this.dataset.filter;
    renderTable(this.dataset.filter, 1);
  });
});
document.querySelectorAll("th[data-sort]").forEach((th) => {
  th.style.cursor = "pointer";
  th.addEventListener("click", () => {
    handleSort(th.dataset.sort);
  });
});

loadTransactions();

function showEditForm(tx) {
  txBeingEdited = tx;

  document.getElementById("edit-date").value = tx.transactionDate;
  document.getElementById("edit-customer").value = tx.customer;
  document.getElementById("edit-amount").value = tx.amount;
  document.getElementById("edit-category").value = tx.category;
  document.getElementById("edit-memo").value = tx.memo || "";
  document.getElementById("edit-class").value = tx.class || "";
  document.getElementById("edit-location").value = tx.location || "";

  document.getElementById("editDateErr").textContent = "";
  document.getElementById("edit-customerError").textContent = "";
  document.getElementById("edit-amountError").textContent = "";
  document.getElementById("edit-categoryError").textContent = "";

  document.getElementById("editModal").style.display = "flex";
}

async function deleteTransaction(id) {
  const confirmed = confirm(
    "Are you sure you want to delete this transaction?",
  );
  if (!confirmed) {
    return;
  }
  try {
    const res = await fetch(`/api/transactions/${id}`, {
      method: "DELETE",
    });
    const data = await res.json();
    if (!data.success) {
      alert("Failed to delete transaction");
      return;
    }
    allTransactions = allTransactions.filter((tx) => tx._id !== id);
    updateBadges();
    let filteredRows;

    if (activeFilter === "all") {
      filteredRows = allTransactions;
    } else {
      filteredRows = allTransactions.filter(
        (tx) => !tx[activeFilter] || tx[activeFilter].trim() === "",
      );
    }

    const totalPages = Math.ceil(filteredRows.length / rowsPerPage);

    if (currentPage > totalPages) {
      currentPage = totalPages;
    }

    currentPage = Math.max(1, currentPage);
    renderTable(activeFilter, currentPage);
  } catch (err) {
    console.error("Delete failed:", err);
    alert("Network error");
  }
}

document.getElementById("cancelEditBtn").addEventListener("click", () => {
  document.getElementById("editModal").style.display = "none";
  txBeingEdited = null;
});

document.getElementById("saveEditBtn").addEventListener("click", async () => {
  const saveBtn = document.getElementById("saveEditBtn");
  saveBtn.disabled = true;
  saveBtn.textContent = "Saving...";

  document.getElementById("editDateErr").textContent = "";
  document.getElementById("edit-customerError").textContent = "";
  document.getElementById("edit-amountError").textContent = "";
  document.getElementById("edit-categoryError").textContent = "";

  const dateVal = document.getElementById("edit-date").value;
  const customerVal = document.getElementById("edit-customer").value;
  const amountStr = document.getElementById("edit-amount").value;
  const amountVal = parseFloat(amountStr);
  const categoryVal = document.getElementById("edit-category").value;

  let passed = true;

  if (!dateVal) {
    document.getElementById("editDateErr").textContent =
      "Transaction date is required.";
    passed = false;
  }
  if (!customerVal) {
    document.getElementById("edit-customerError").textContent =
      "Please select a customer.";
    passed = false;
  }
  if (amountStr === "" || isNaN(amountVal) || amountVal < 0) {
    document.getElementById("edit-amountError").textContent =
      "Enter a valid amount ($0 or greater).";
    passed = false;
  }
  if (!categoryVal) {
    document.getElementById("edit-categoryError").textContent =
      "Please select a category.";
    passed = false;
  }

  if (!passed) {
    saveBtn.disabled = false;
    saveBtn.textContent = "Save Changes";
    return;
  }

  const payload = {
    transactionDate: dateVal,
    customer: customerVal,
    amount: amountVal,
    category: categoryVal,
    memo: document.getElementById("edit-memo").value,
    class: document.getElementById("edit-class").value,
    location: document.getElementById("edit-location").value,
  };
  console.log("Updated Transaction:", JSON.stringify(payload));

  try {
    const res = await fetch(`/api/transactions/${txBeingEdited._id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });

    const data = await res.json();

    if (data.success) {
      document.getElementById("editModal").style.display = "none";

      const idx = allTransactions.findIndex((t) => t._id === txBeingEdited._id);
      if (idx !== -1) {
        allTransactions[idx] = { ...allTransactions[idx], ...payload };
      }

      updateBadges();
      let filteredRows;

      if (activeFilter === "all") {
        filteredRows = allTransactions;
      } else {
        filteredRows = allTransactions.filter(
          (tx) => !tx[activeFilter] || tx[activeFilter].trim() === "",
        );
      }

      const totalPages = Math.ceil(filteredRows.length / rowsPerPage);

      if (currentPage > totalPages) {
        currentPage = totalPages;
      }

      currentPage = Math.max(1, currentPage);

      renderTable(activeFilter, currentPage);

      txBeingEdited = null;
    } else {
      alert("Failed to update transaction. Please try again.");
    }
  } catch (err) {
    console.error("Network error:", err);
    alert("Network connection lost.");
  } finally {
    saveBtn.disabled = false;
    saveBtn.textContent = "Save changes";
  }
});
