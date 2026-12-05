document.addEventListener("DOMContentLoaded", () => {
  const noteTextarea = document.getElementById("note");
  const saveBtn = document.getElementById("saveBtn");
  const savedNotesDiv = document.getElementById("savedNotes");
  const themeToggle = document.getElementById("themeToggle");
  const filterImportantBtn = document.getElementById("filterImportantBtn");
  const categorySelect = document.getElementById("category");
  const filterCategory = document.getElementById("filterCategory");
  const searchInput = document.getElementById("searchInput");
  const prevBtn = document.getElementById("prevBtn");
  const nextBtn = document.getElementById("nextBtn");
  const pageInfo = document.getElementById("pageInfo");
  const statsPill = document.getElementById("statsPill");
  const exportJsonBtn = document.getElementById("exportJsonBtn");
  const exportMdBtn = document.getElementById("exportMdBtn");

  const editModal = document.getElementById("editModal");
  const deleteConfirmation = document.getElementById("deleteConfirmation");
  const closeModalBtn = document.querySelector(".close-modal");
  const saveEditBtn = document.getElementById("saveEditBtn");
  const confirmDeleteBtn = document.getElementById("confirmDeleteBtn");
  const cancelDeleteBtn = document.getElementById("cancelDeleteBtn");
  const editNoteContent = document.getElementById("editNoteContent");
  const editNoteCategory = document.getElementById("editNoteCategory");

  let showOnlyImportant = false;
  let selectedCategory = "all";
  let searchQuery = "";
  let currentPage = 0;
  const notesPerPage = 6;
  let currentNoteId = null;

  const savedTheme = localStorage.getItem("crm_notas_theme") || "dark";
  document.body.setAttribute("data-theme", savedTheme);
  themeToggle.textContent = savedTheme === "dark" ? "☀️" : "🌙";

  function escapeHtml(str) {
    return String(str ?? "")
      .replaceAll("&", "&amp;")
      .replaceAll("<", "&lt;")
      .replaceAll(">", "&gt;")
      .replaceAll('"', "&quot;");
  }

  saveBtn.addEventListener("click", saveNoteHandler);
  noteTextarea.addEventListener("keydown", (e) => {
    if (e.ctrlKey && e.key === "Enter") {
      e.preventDefault();
      saveNoteHandler();
    }
  });

  themeToggle.addEventListener("click", () => {
    const next = document.body.getAttribute("data-theme") === "dark" ? "light" : "dark";
    document.body.setAttribute("data-theme", next);
    localStorage.setItem("crm_notas_theme", next);
    themeToggle.textContent = next === "dark" ? "☀️" : "🌙";
  });

  filterImportantBtn.addEventListener("click", () => {
    showOnlyImportant = !showOnlyImportant;
    filterImportantBtn.classList.toggle("active", showOnlyImportant);
    currentPage = 0;
    loadNotes();
  });

  filterCategory.addEventListener("change", () => {
    selectedCategory = filterCategory.value;
    currentPage = 0;
    loadNotes();
  });

  searchInput.addEventListener("input", () => {
    searchQuery = searchInput.value.trim();
    currentPage = 0;
    loadNotes();
  });

  exportJsonBtn.addEventListener("click", () => {
    window.location.href = "/api/notes/export?format=json";
  });

  exportMdBtn.addEventListener("click", () => {
    window.location.href = "/api/notes/export?format=md";
  });

  prevBtn.addEventListener("click", () => {
    if (currentPage > 0) {
      currentPage--;
      loadNotes();
    }
  });

  nextBtn.addEventListener("click", async () => {
    const notes = await fetchNotes();
    if ((currentPage + 1) * notesPerPage < notes.length) {
      currentPage++;
      loadNotes();
    }
  });

  closeModalBtn.addEventListener("click", () => editModal.classList.remove("open"));
  cancelDeleteBtn.addEventListener("click", () => deleteConfirmation.classList.remove("open"));

  saveEditBtn.addEventListener("click", async () => {
    const content = editNoteContent.value.trim();
    const category = editNoteCategory.value;
    if (!content) return alert("El contenido no puede estar vacío.");
    await fetch(`/api/notes/${currentNoteId}`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ content, category }),
    });
    editModal.classList.remove("open");
    loadNotes();
  });

  confirmDeleteBtn.addEventListener("click", async () => {
    await fetch(`/api/notes/${currentNoteId}`, { method: "DELETE" });
    deleteConfirmation.classList.remove("open");
    loadNotes();
  });

  async function saveNoteHandler() {
    const content = noteTextarea.value.trim();
    if (!content) return alert("Por favor, escribe algo antes de guardar.");
    await fetch("/api/notes", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ content, category: categorySelect.value }),
    });
    noteTextarea.value = "";
    currentPage = 0;
    loadNotes();
  }

  async function fetchNotes() {
    const params = new URLSearchParams({
      category: selectedCategory,
      important: String(showOnlyImportant),
      q: searchQuery,
    });
    const res = await fetch(`/api/notes?${params.toString()}`);
    if (!res.ok) throw new Error("Error cargando notas");
    return res.json();
  }

  async function loadNotes() {
    try {
      const notes = await fetchNotes();
      const impCount = notes.filter((n) => Boolean(n.important)).length;
      statsPill.textContent = `${notes.length} notas · ${impCount} importantes`;

      const totalPages = Math.max(1, Math.ceil(notes.length / notesPerPage));
      if (currentPage >= totalPages) currentPage = totalPages - 1;
      pageInfo.textContent = `Página ${currentPage + 1} de ${totalPages}`;

      const slice = notes.slice(currentPage * notesPerPage, (currentPage + 1) * notesPerPage);
      if (!slice.length) {
        savedNotesDiv.innerHTML = `<div class="note-card glass">No hay notas para mostrar con los filtros actuales.</div>`;
        return;
      }

      savedNotesDiv.innerHTML = slice
        .map(
          (n) => `
          <article class="note-card glass ${n.important ? "important" : ""}">
            <div>
              <div class="note-top">
                <span class="note-category">${escapeHtml(n.category)}</span>
                <button class="star-btn" data-id="${n.id}" data-imp="${n.important ? 1 : 0}" type="button" title="Marcar importante">
                  ${n.important ? "⭐" : "☆"}
                </button>
              </div>
              <p class="note-content" style="margin-top:0.7rem;">${escapeHtml(n.content)}</p>
            </div>
            <div class="note-footer">
              <span>${escapeHtml((n.created_at || "").slice(0, 16))}</span>
              <div class="note-actions">
                <button class="copy-btn" data-content="${escapeHtml(n.content)}" type="button" title="Copiar">📋</button>
                <button class="edit-btn" data-id="${n.id}" data-cat="${escapeHtml(n.category)}" data-content="${escapeHtml(n.content)}" type="button" title="Editar">✏️</button>
                <button class="del-btn" data-id="${n.id}" type="button" title="Eliminar">🗑️</button>
              </div>
            </div>
          </article>`
        )
        .join("");

      savedNotesDiv.querySelectorAll(".star-btn").forEach((b) =>
        b.addEventListener("click", async () => {
          const isImp = b.dataset.imp === "1";
          await fetch(`/api/notes/${b.dataset.id}/important`, {
            method: "PATCH",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ important: !isImp }),
          });
          loadNotes();
        })
      );

      savedNotesDiv.querySelectorAll(".copy-btn").forEach((b) =>
        b.addEventListener("click", async () => {
          await navigator.clipboard.writeText(b.dataset.content || "");
          b.textContent = "✅";
          setTimeout(() => (b.textContent = "📋"), 1200);
        })
      );

      savedNotesDiv.querySelectorAll(".edit-btn").forEach((b) =>
        b.addEventListener("click", () => {
          currentNoteId = b.dataset.id;
          editNoteContent.value = b.dataset.content || "";
          editNoteCategory.value = b.dataset.cat || "Personal";
          editModal.classList.add("open");
        })
      );

      savedNotesDiv.querySelectorAll(".del-btn").forEach((b) =>
        b.addEventListener("click", () => {
          currentNoteId = b.dataset.id;
          deleteConfirmation.classList.add("open");
        })
      );
    } catch (err) {
      savedNotesDiv.innerHTML = `<div class="note-card glass">Error: ${escapeHtml(err.message)}</div>`;
    }
  }

  loadNotes();
});
