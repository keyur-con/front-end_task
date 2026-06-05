const formSelectIdMap = {
  customer: "Customer",
  category: "Category",
  class: "Class",
  location: "Location",
};

loadDropdowns(formSelectIdMap);

const modal = document.getElementById("transactionModal");
const mainBtn = document.getElementById("modalBtn");
const cancelBtn = document.getElementById("cancelBtn");
const myForm = document.getElementById("myForm");
const vd_btn = document.getElementById("viewDashbtn");

mainBtn.addEventListener("click", () => {
  modal.classList.add("show");
});

vd_btn.addEventListener("click", () => {
  window.location.href = "/dashboard.html";
});

cancelBtn.addEventListener("click", () => {
  myForm.reset();
  document.getElementById("dateError").textContent = "";
  document.getElementById("customerError").textContent = "";
  document.getElementById("amountError").textContent = "";
  document.getElementById("categoryError").textContent = "";
  modal.classList.remove("show");
});

myForm.addEventListener("submit", function (e) {
  e.preventDefault();
  document.getElementById("dateError").textContent = "";
  document.getElementById("customerError").textContent = "";
  document.getElementById("amountError").textContent = "";
  document.getElementById("categoryError").textContent = "";

  let passed = true;

  const dateVal = document.getElementById("userdate").value;
  const customerVal = document.getElementById("Customer").value;
  const amountStr = document.getElementById("Amount").value;
  const amountVal = parseFloat(amountStr);
  const categoryVal = document.getElementById("Category").value;

  if (!dateVal) {
    document.getElementById("dateError").textContent =
      "Transaction date is required.";
    passed = false;
  }

  if (!customerVal) {
    document.getElementById("customerError").textContent =
      "Please select a customer.";
    passed = false;
  }

  if (amountStr === "" || isNaN(amountVal) || amountVal < 0) {
    document.getElementById("amountError").textContent =
      "Enter a valid amount ($0 or greater).";
    passed = false;
  }

  if (!categoryVal) {
    document.getElementById("categoryError").textContent =
      "Please select a category.";
    passed = false;
  }

  if (passed) {
    const payload = {
      transactionDate: dateVal,
      customer: customerVal,
      amount: amountVal,
      category: categoryVal,
      memo: document.getElementById("Memo").value,
      class: document.getElementById("Class").value,
      location: document.getElementById("Location").value,
    };

    console.log("Payload:", JSON.stringify(payload));

    fetch("/api/transactions", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    })
      .then((res) => {
        if (res.ok) return res.json();
        alert("Could not submit data to server.");
        return null;
      })
      .then((data) => {
        if (data && data.success) {
          alert("Transaction saved.");
          myForm.reset();
          modal.style.display = "none";
        }
      })
      .catch((err) => {
        console.error("Network error:", err);
        alert("Network connection lost.");
      });
  }
});
