const list = document.getElementById("jobs");
const search = document.getElementById("search");
const savedList = document.getElementById("saved-jobs");

async function show(query = "") {
  const res = await fetch(`/api/jobs?q=${encodeURIComponent(query)}`);
  const jobs = await res.json();

  list.innerHTML = "";

  for (const job of jobs) {
    const li = document.createElement("li");

    li.textContent = `${job.title} at ${job.company}, ${job.location}. Rs ${job.stipend.toLocaleString("en-IN")} a month. `;

    const button = document.createElement("button");
    button.textContent = "Save";

    button.onclick = async () => {
      const response = await fetch("/api/saved", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ jobId: job.id })
      });

      if (response.ok) {
        showSaved();
      } else {
        alert("Unable to save job");
      }
    };

    li.append(button);
    list.append(li);
  }
}

async function showSaved() {
  const res = await fetch("/api/saved");
  const jobs = await res.json();

  savedList.innerHTML = "";

  for (const job of jobs) {
    const li = document.createElement("li");

    li.textContent = `${job.title} at ${job.company} `;

    const button = document.createElement("button");
    button.textContent = "Remove";

    button.onclick = async () => {
      await fetch(`/api/saved/${job.id}`, {
        method: "DELETE"
      });

      showSaved();
    };

    li.append(button);
    savedList.append(li);
  }
}

search.addEventListener("input", () => show(search.value));

show();
showSaved();