async function loadDropdowns(selectMap) {
  try {
    const response = await fetch("/api/options");
    const result = await response.json();
    if (!result.success) {
      console.error("Could not load dropdown options");
      return;
    }
    for (const type in selectMap) {
      const dropdown = document.getElementById(selectMap[type]);
      if (!dropdown) continue;
      dropdown.innerHTML = `
                <option value="">Choose Options...</option>
            `;

      const options = result.data[type] || [];

      options.forEach((optionText) => {
        const option = document.createElement("option");
        option.value = optionText;
        option.textContent = optionText;
        dropdown.appendChild(option);
      });

      const addOption = document.createElement("option");
      addOption.value = "add_new";
      addOption.textContent = "+ Add New";
      dropdown.appendChild(addOption);

      dropdown.addEventListener("change", () => {
        if (dropdown.value === "add_new") {
          handleAddNew(dropdown, type);
        }
      });
    }
  } catch (error) {
    console.error("Failed loading dropdowns:", error);
  }
}

function handleAddNew(dropdown, type) {
  if (dropdown.parentElement.querySelector(".add-new-input-wrapper")) {
    return;
  }
  dropdown.value = "";

  const wrapper = document.createElement("div");
  wrapper.className = "add-new-input-wrapper";

  const input = document.createElement("input");
  input.type = "text";
  input.className = "add-new-input";
  input.placeholder = "Type new option...";

  const saveBtn = document.createElement("button");
  saveBtn.type = "button";
  saveBtn.className = "save-btn";
  saveBtn.textContent = "✓";

  const cancelBtn = document.createElement("button");
  cancelBtn.type = "button";
  cancelBtn.className = "cancel-btn";
  cancelBtn.textContent = "✗";

  wrapper.append(input, saveBtn, cancelBtn);
  dropdown.parentElement.appendChild(wrapper);

  input.focus();

  cancelBtn.addEventListener("click", () => {
    wrapper.remove();
  });
  saveBtn.addEventListener("click", async () => {
    const value = input.value.trim();
    if (value.length < 2) {
      input.style.borderColor = "red";
      input.placeholder = "Minimum 2 characters!";
      return;
    }

    saveBtn.disabled = true;
    saveBtn.textContent = "...";

    try {
      const response = await fetch(`/api/options/${type}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ value }),
      });
      const result = await response.json();

      if (!result.success) {
        throw new Error("Save failed");
      }

      const option = document.createElement("option");
      option.value = value;
      option.textContent = value;

      const addNewOption = dropdown.querySelector('option[value="add_new"]');

      dropdown.insertBefore(option, addNewOption);
      dropdown.value = value;

      wrapper.remove();
    } catch (error) {
      console.error(error);
      saveBtn.disabled = false;
      saveBtn.textContent = "✓";
      alert("Could not save option.");
    }
  });

  input.addEventListener("keydown", (event) => {
    if (event.key === "Enter") {
      saveBtn.click();
    }
    if (event.key === "Escape") {
      cancelBtn.click();
    }
  });
}
